// POST /functions/v1/update-task
// body: { "taskId": "<uuid>", "title": "...", "dueDate": "YYYY-MM-DD" | null }
import {
  admin,
  getOwnedTask,
  handler,
  HttpError,
  json,
  readBody,
  requireUser,
  validateDueDate,
  validateTaskId,
  validateTitle,
} from "../_shared/utils.ts";

Deno.serve(
  handler(async (req) => {
    const uid = await requireUser(req); // 1. verify the caller
    const body = await readBody(req);
    const taskId = validateTaskId(body.taskId); // 2. validate input
    const title = validateTitle(body.title);
    const dueDate = validateDueDate(body.dueDate);

    await getOwnedTask(taskId, uid); // 3. ownership check

    const { data, error } = await admin
      .from("tasks")
      .update({ title, due_date: dueDate, updated_at: new Date().toISOString() })
      .eq("id", taskId)
      .eq("user_id", uid) // second safety net
      .select("id, title, due_date");
    if (error) throw new HttpError(500, "internal", "Could not update the task.");
    if (!data || data.length === 0) throw new HttpError(404, "not-found", "Task not found.");

    return json({ success: true, message: "Task updated successfully!", task: data[0] });
  }),
);
