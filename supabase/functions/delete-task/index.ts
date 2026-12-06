// POST /functions/v1/delete-task   body: { "taskId": "<uuid>" }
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

    await getOwnedTask(taskId, uid); // ownership check

    // user_id filter repeated as a second safety net
    const { error } = await admin
      .from("tasks")
      .delete()
      .eq("id", taskId)
      .eq("user_id", uid);
    if (error) throw new HttpError(500, "internal", "Could not delete the task.");

    return json({ success: true, message: "Task deleted successfully!" });
  }),
);
