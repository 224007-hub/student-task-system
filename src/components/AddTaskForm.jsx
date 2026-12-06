import { useEffect, useState } from "react";
import { PlusIcon } from "./Icons";

const TITLE_MAX = 100;

/** Title + optional due date. `fixedDate` pre-fills the date (used by the calendar). */
export default function AddTaskForm({ onAdd, onError, fixedDate = "", compact = false }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(fixedDate);
  const [adding, setAdding] = useState(false);

  // when the calendar's selected day changes, follow it
  useEffect(() => setDueDate(fixedDate), [fixedDate]);

  async function handleSubmit(e) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return onError("Please enter a task title.");
    if (clean.length > TITLE_MAX) return onError(`Title must be ${TITLE_MAX} characters or less.`);
    setAdding(true);
    const ok = await onAdd(clean, dueDate || null);
    setAdding(false);
    if (ok) {
      setTitle("");
      if (!fixedDate) setDueDate("");
    }
  }

  return (
    <form className={`add-task ${compact ? "compact" : ""}`} onSubmit={handleSubmit}>
      <input
        type="text"
        className="add-title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={compact ? "Add a task for this day…" : "What do you need to do?"}
        maxLength={TITLE_MAX}
        aria-label="New task title"
        disabled={adding}
      />
      {!compact && (
        <label className="date-field">
          <span>Due date</span>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="Due date (optional)"
            disabled={adding}
          />
        </label>
      )}
      <button type="submit" className="btn btn-primary" disabled={adding || !title.trim()}>
        <PlusIcon size={18} /> {adding ? "Adding…" : "Add"}
      </button>
    </form>
  );
}
