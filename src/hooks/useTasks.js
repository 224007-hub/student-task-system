import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createTask,
  deleteTask,
  subscribeToTasks,
  toggleTask,
  updateTask,
} from "../services/tasks";
import { friendlyError } from "../utils/errors";
import { sortTasks } from "../utils/dates";

/**
 * All task state in one place, shared by the Dashboard and the Calendar.
 *  - reads: live list from the database (RLS = only my tasks)
 *  - writes: Edge Functions (create / update / toggle / delete)
 */
export function useTasks(user) {
  const uid = user?.id;
  const [rawTasks, setRawTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyIds, setBusyIds] = useState(() => new Set());
  const subRef = useRef(null);

  useEffect(() => {
    if (!uid) {
      setRawTasks([]);
      return undefined;
    }
    setLoading(true);
    const sub = subscribeToTasks(
      uid,
      (list) => {
        setRawTasks(list);
        setLoading(false);
      },
      (err) => {
        setError(friendlyError(err));
        setLoading(false);
      }
    );
    subRef.current = sub;
    return () => sub.unsubscribe();
  }, [uid]);

  // success messages disappear after a few seconds
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(t);
  }, [notice]);

  const setBusy = (id, on) =>
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  /** Runs a write, then reloads the list (in case Realtime is slow). */
  const run = useCallback(async (id, action, successMessage) => {
    setError("");
    if (id) setBusy(id, true);
    try {
      await action();
      subRef.current?.refresh();
      if (successMessage) setNotice(successMessage);
      return true;
    } catch (err) {
      setError(friendlyError(err));
      return false;
    } finally {
      if (id) setBusy(id, false);
    }
  }, []);

  const tasks = useMemo(() => sortTasks(rawTasks), [rawTasks]);

  return {
    tasks,
    loading,
    error,
    notice,
    busyIds,
    clearError: () => setError(""),
    setError,
    addTask: (title, dueDate) => run(null, () => createTask(title, dueDate), "Task added ✨"),
    editTask: (task, title, dueDate) =>
      run(task.id, () => updateTask(task.id, title, dueDate), "Task updated"),
    toggle: (task) => run(task.id, () => toggleTask(task.id)),
    remove: (task) => run(task.id, () => deleteTask(task.id), "Task deleted"),
  };
}
