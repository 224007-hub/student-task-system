import { useState } from "react";
import { dueInfo } from "../utils/dates";
import { CheckIcon, EditIcon, TrashIcon, XIcon } from "./Icons";

const TITLE_MAX = 100;

/**
 * One task bubble: round checkbox, title, due-date chip, edit + delete.
 * Clicking edit turns it into a small form (title + due date).
 */
export default function TaskItem({ task, busy, onToggle, onDelete, onSave }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState(task.due_date || "");
  const [formError, setFormError] = useState("");

  function startEdit() {
    setTitle(task.title);
    setDueDate(task.due_date || "");
    setFormError("");
    setEditing(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return setFormError("Title can't be empty.");
    if (clean.length > TITLE_MAX) return setFormError(`Max ${TITLE_MAX} characters.`);
    const ok = await onSave(task, clean, dueDate || null);
    if (ok) setEditing(false);
  }

  function handleDelete() {
    if (window.confirm(`Delete "${task.title}"?`)) onDelete(task);
  }

  if (editing) {
    return (
      <li className="task editing">
        <form className="edit-form" onSubmit={handleSave}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={TITLE_MAX}
            aria-label="Task title"
            autoFocus
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Due date"
          />
          <div className="edit-actions">
            {dueDate && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDueDate("")}>
                Clear date
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>
              <XIcon size={16} /> Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              <CheckIcon size={16} /> {busy ? "Saving…" : "Save"}
            </button>
          </div>
          {formError && <p className="form-error">{formError}</p>}
        </form>
      </li>
    );
  }

  const due = dueInfo(task.due_date, task.completed);

  return (
    <li className={`task ${task.completed ? "done" : ""} ${busy ? "busy" : ""}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={!!task.completed}
        aria-label={`Mark "${task.title}" as ${task.completed ? "not done" : "done"}`}
        className="round-check"
        onClick={() => onToggle(task)}
        disabled={busy}
      >
        <CheckIcon size={15} />
      </button>

      <div className="task-body">
        <span className="task-title">{task.title}</span>
        {due && <span className={`chip chip-${due.tone}`}>{due.text}</span>}
      </div>

      <div className="task-actions">
        <button
          type="button"
          className="icon-btn"
          title="Edit task"
          aria-label={`Edit "${task.title}"`}
          onClick={startEdit}
          disabled={busy}
        >
          <EditIcon size={17} />
        </button>
        <button
          type="button"
          className="icon-btn danger"
          title="Delete task"
          aria-label={`Delete "${task.title}"`}
          onClick={handleDelete}
          disabled={busy}
        >
          <TrashIcon size={17} />
        </button>
      </div>
    </li>
  );
}
