import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "../supabaseClient";

/** Error that carries the short code returned by the Edge Function. */
export class ApiError extends Error {
  constructor(message, code, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** Calls an Edge Function. supabase-js attaches the user's JWT automatically. */
async function callFunction(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return data;

  if (error instanceof FunctionsHttpError) {
    let payload = {};
    try {
      payload = await error.context.json();
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(
      payload.error || "Request failed.",
      payload.code || "error",
      error.context.status
    );
  }
  // network / relay errors (function not deployed, offline, CORS, ...)
  throw new ApiError(
    "Could not reach the server. Are the Edge Functions deployed?",
    "unavailable"
  );
}

// ---------- WRITES: Edge Functions ----------
export const createTask = (title, dueDate) =>
  callFunction("create-task", { title, dueDate: dueDate || null });
export const updateTask = (taskId, title, dueDate) =>
  callFunction("update-task", { taskId, title, dueDate: dueDate || null });
export const toggleTask = (taskId) => callFunction("toggle-task", { taskId });
export const deleteTask = (taskId) => callFunction("delete-task", { taskId });

// ---------- READS: database + Realtime ----------
/** Fetches the signed-in student's tasks (RLS also enforces this). */
export async function fetchTasks(uid) {
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, completed, due_date, created_at")
    .eq("user_id", uid)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

/**
 * Live task list: loads the tasks, then re-loads whenever the tasks table
 * changes (Supabase Realtime). Returns { refresh, unsubscribe }.
 */
export function subscribeToTasks(uid, onData, onError) {
  let active = true;
  let timer = null;

  const load = () =>
    fetchTasks(uid)
      .then((tasks) => active && onData(tasks))
      .catch((err) => active && onError(err));

  load();

  const channel = supabase
    .channel(`tasks-${uid}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => {
      // small debounce so several quick changes cause one reload
      clearTimeout(timer);
      timer = setTimeout(load, 150);
    })
    .subscribe();

  return {
    refresh: load,
    unsubscribe: () => {
      active = false;
      clearTimeout(timer);
      supabase.removeChannel(channel);
    },
  };
}
