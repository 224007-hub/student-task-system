// Date helpers. Due dates are stored as "YYYY-MM-DD" strings (no time zone issues).

const pad = (n) => String(n).padStart(2, "0");

/** Date -> "YYYY-MM-DD" using the LOCAL calendar day. */
export function toDateStr(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "YYYY-MM-DD" -> local Date at midnight. */
export function parseDateStr(str) {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const todayStr = () => toDateStr(new Date());

/** Whole days from today until the date (negative = in the past). */
export function daysUntil(str) {
  const ms = parseDateStr(str) - parseDateStr(todayStr());
  return Math.round(ms / 86400000);
}

/** "4 Dec" (adds the year if it's not this year). */
export function formatShort(str) {
  const date = parseDateStr(str);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/** "Friday, 4 December 2026" */
export function formatLong(str) {
  return parseDateStr(str).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Label + colour tone for a task's due date chip. */
export function dueInfo(dueDate, completed) {
  if (!dueDate) return null;
  if (completed) return { text: formatShort(dueDate), tone: "done" };
  const d = daysUntil(dueDate);
  if (d < 0) return { text: `Overdue · ${formatShort(dueDate)}`, tone: "overdue" };
  if (d === 0) return { text: "Due today", tone: "soon" };
  if (d === 1) return { text: "Due tomorrow", tone: "soon" };
  if (d <= 7) return { text: `Due in ${d} days`, tone: "upcoming" };
  return { text: `Due ${formatShort(dueDate)}`, tone: "later" };
}

/**
 * Order: unfinished tasks first, closest due date on top (overdue first,
 * tasks without a due date after those), finished tasks at the bottom.
 */
export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const ad = a.due_date;
    const bd = b.due_date;
    if (ad && bd && ad !== bd) return ad < bd ? -1 : 1;
    if (ad && !bd) return -1;
    if (!ad && bd) return 1;
    return (b.created_at || "").localeCompare(a.created_at || "");
  });
}
