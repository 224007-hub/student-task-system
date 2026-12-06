// POST /functions/v1/create-task   body: { "title": "...", "dueDate": "YYYY-MM-DD" | null }
import {
  admin,
  handler,
  HttpError,
  json,
  MAX_TASKS_PER_USER,
  readBody,
  requireUser,
  validateDueDate,
  validateTitle,
} from "../_shared/utils.ts";

Deno.serve(
  handler(async (req) => {
    const uid = await requireUser(req); // 1. verify the caller
    const body = await readBody(req);
    const title = validateTitle(body.title); // 2. validate input
    const dueDate = validateDueDate(body.dueDate);

    // 3. simple abuse limit
    const { count, error: countError } = await admin
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", uid);
    if (countError) throw new HttpError(500, "internal", "Could not check your tasks.");
    if ((count ?? 0) >= MAX_TASKS_PER_USER) {
      throw new HttpError(429, "resource-exhausted", `You can have at most ${MAX_TASKS_PER_USER} tasks.`);
    }

    // 4. owner ALWAYS comes from the verified token, never from the request body
    const { data, error } = await admin
      .from("tasks")
      .insert({ user_id: uid, title, due_date: dueDate, completed: false })
      .select("id")
      .single();
    if (error) throw new HttpError(500, "internal", "Could not create the task.");

    return json({ success: true, message: "Task created successfully!", taskId: data.id }, 201);
  }),
);
