// POST /functions/v1/toggle-task   body: { "taskId": "<uuid>" }
import {
  admin,
  getOwnedTask,
  handler,
  HttpError,
  json,
  readBody,
  requireUser,
  validateTaskId,
} from "../_shared/utils.ts";

Deno.serve(
  handler(async (req) => {
    const uid = await requireUser(req);
    const body = await readBody(req);
    const taskId = validateTaskId(body.taskId);

    const task = await getOwnedTask(taskId, uid); // ownership check
    const newStatus = !task.completed;

    // Conditional update: only succeeds if the row is still owned by the
    // caller AND still has the status we read (prevents race conditions).
    const { data, error } = await admin
      .from("tasks")
      .update({ completed: newStatus, updated_at: new Date().toISOString() })
      .eq("id", taskId)
      .eq("user_id", uid)
      .eq("completed", task.completed)
      .select("id, completed");
    if (error) throw new HttpError(500, "internal", "Could not update the task.");
    if (!data || data.length === 0) {
      throw new HttpError(409, "conflict", "The task was changed by another request. Please try again.");
    }

    return json({ success: true, completed: data[0].completed });
  }),
);
