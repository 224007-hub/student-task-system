// Shared helpers for the task Edge Functions (Deno runtime).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export const TITLE_MAX = 100;
export const MAX_TASKS_PER_USER = 200;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/** Error with an HTTP status + short code, turned into a JSON response. */
export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/**
 * Admin client using the SECRET key (bypasses RLS). It only lives on the
 * server, and every function checks the caller and ownership before using it.
 * Prefers the new sb_secret_ key and falls back to the legacy service_role key.
 */
function getSecretKey(): string {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) {
    try {
      const parsed = JSON.parse(keys);
      if (parsed.default) return parsed.default;
      const first = Object.values(parsed)[0];
      if (typeof first === "string") return first;
    } catch {
      // fall through to the legacy key
    }
  }
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  throw new HttpError(500, "server-misconfigured", "Server key is not configured.");
}

export const admin: SupabaseClient = createClient(
  Deno.env.get("SUPABASE_URL")!,
  getSecretKey(),
  { auth: { persistSession: false, autoRefreshToken: false } },
);

/** Verifies the caller's JWT with Supabase Auth and returns their user id. */
export async function requireUser(req: Request): Promise<string> {
  const header = req.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "unauthenticated", "Please log in first.");

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) {
    throw new HttpError(401, "unauthenticated", "Your session is invalid or expired. Please log in again.");
  }
  return data.user.id;
}

/** Parses the JSON body and makes sure it is a plain object. */
export async function readBody(req: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "invalid-argument", "Request body must be JSON.");
  }
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "invalid-argument", "Request body must be an object.");
  }
  return body as Record<string, unknown>;
}

export function validateTitle(title: unknown): string {
  if (typeof title !== "string") {
    throw new HttpError(400, "invalid-argument", "Task title must be text.");
  }
  // strip control characters, collapse whitespace
  const clean = title.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
  if (clean.length < 1 || clean.length > TITLE_MAX) {
    throw new HttpError(400, "invalid-argument", `Task title must contain 1-${TITLE_MAX} characters.`);
  }
  return clean;
}

/** Optional due date: null/"" = no due date, otherwise a real YYYY-MM-DD date. */
export function validateDueDate(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new HttpError(400, "invalid-argument", "Due date must be in YYYY-MM-DD format.");
  }
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const isRealDate =
    date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  if (!isRealDate || y < 2000 || y > 2100) {
    throw new HttpError(400, "invalid-argument", "Please choose a valid due date.");
  }
  return value;
}

export function validateTaskId(taskId: unknown): string {
  if (typeof taskId !== "string" || !UUID_PATTERN.test(taskId)) {
    throw new HttpError(400, "invalid-argument", "Invalid task ID.");
  }
  return taskId;
}

/** Ownership check: the task must exist AND belong to the caller. */
export async function getOwnedTask(taskId: string, uid: string) {
  const { data, error } = await admin
    .from("tasks")
    .select("id, user_id, completed")
    .eq("id", taskId)
    .maybeSingle();
  if (error) throw new HttpError(500, "internal", "Could not load the task.");
  if (!data) throw new HttpError(404, "not-found", "Task not found.");
  if (data.user_id !== uid) {
    throw new HttpError(403, "permission-denied", "You can only modify your own tasks.");
  }
  return data as { id: string; user_id: string; completed: boolean };
}

/** Wraps a handler with CORS, method check and error handling. */
export function handler(fn: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    if (req.method !== "POST") return json({ error: "Method not allowed.", code: "method-not-allowed" }, 405);
    try {
      return await fn(req);
    } catch (err) {
      if (err instanceof HttpError) {
        return json({ error: err.message, code: err.code }, err.status);
      }
      console.error(err);
      return json({ error: "Internal server error.", code: "internal" }, 500);
    }
  };
}
