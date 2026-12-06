import { useMemo, useState } from "react";
import AddTaskForm from "../components/AddTaskForm";
import TaskItem from "../components/TaskItem";
import { ChevronLeftIcon, ChevronRightIcon } from "../components/Icons";
import { formatLong, toDateStr, todayStr } from "../utils/dates";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Builds the 6-week grid (Monday first) for the month containing `monthDate`. */
function buildGrid(monthDate) {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { date: d, str: toDateStr(d), inMonth: d.getMonth() === monthDate.getMonth() };
  });
}

/** Month calendar showing what is due on each day. */
export default function Calendar({ taskState }) {
  const { tasks, busyIds, addTask, editTask, toggle, remove, setError } = taskState;
  const today = todayStr();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState(today);

  const grid = useMemo(() => buildGrid(month), [month]);

  const byDate = useMemo(() => {
    const map = {};
    for (const t of tasks) {
      if (!t.due_date) continue;
      (map[t.due_date] ||= []).push(t);
    }
    return map;
  }, [tasks]);

  const noDateCount = tasks.filter((t) => !t.due_date && !t.completed).length;
  const selectedTasks = byDate[selected] || [];

  const shiftMonth = (n) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const goToday = () => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(today);
  };
  const pickDay = (cell) => {
    setSelected(cell.str);
    if (!cell.inMonth) setMonth(new Date(cell.date.getFullYear(), cell.date.getMonth(), 1));
  };

  const monthLabel = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="page">
      <header className="hero">
        <div>
          <h1>Calendar</h1>
          <p className="muted">See what's due and plan your days.</p>
        </div>
      </header>

      <section className="card calendar-card">
        <div className="cal-head">
          <button type="button" className="icon-btn round" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <ChevronLeftIcon size={18} />
          </button>
          <h2>{monthLabel}</h2>
          <button type="button" className="icon-btn round" onClick={() => shiftMonth(1)} aria-label="Next month">
            <ChevronRightIcon size={18} />
          </button>
          <button type="button" className="btn btn-soft btn-sm cal-today" onClick={goToday}>
            Today
          </button>
        </div>

        <div className="cal-grid" role="grid" aria-label={monthLabel}>
          {WEEKDAYS.map((w) => (
            <div key={w} className="cal-weekday" role="columnheader">{w}</div>
          ))}
          {grid.map((cell) => {
            const dayTasks = byDate[cell.str] || [];
            const open = dayTasks.filter((t) => !t.completed);
            const overdue = cell.str < today && open.length > 0;
            const classes = [
              "cal-day",
              cell.inMonth ? "" : "outside",
              cell.str === today ? "today" : "",
              cell.str === selected ? "selected" : "",
              overdue ? "has-overdue" : "",
            ].join(" ");
            return (
              <button
                key={cell.str}
                type="button"
                role="gridcell"
                className={classes}
                onClick={() => pickDay(cell)}
                aria-label={`${formatLong(cell.str)}, ${dayTasks.length} task${dayTasks.length === 1 ? "" : "s"}`}
                aria-selected={cell.str === selected}
              >
                <span className="cal-num">{cell.date.getDate()}</span>
                <span className="cal-chips">
                  {dayTasks.slice(0, 2).map((t) => (
                    <span key={t.id} className={`cal-chip ${t.completed ? "done" : ""}`}>{t.title}</span>
                  ))}
                  {dayTasks.length > 2 && <span className="cal-more">+{dayTasks.length - 2} more</span>}
                </span>
                {dayTasks.length > 0 && (
                  <span className="cal-dots" aria-hidden="true">
                    {dayTasks.slice(0, 3).map((t) => (
                      <i key={t.id} className={t.completed ? "done" : ""} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {noDateCount > 0 && (
          <p className="cal-note muted">
            {noDateCount} unfinished task{noDateCount === 1 ? " has" : "s have"} no due date and {noDateCount === 1 ? "isn't" : "aren't"} shown here.
          </p>
        )}
      </section>

      <section className="card list-card">
        <div className="list-head">
          <h2>{selected === today ? "Today" : formatLong(selected)}</h2>
          <span className="count-pill">{selectedTasks.length} due</span>
        </div>
        <div className="day-add">
          <AddTaskForm onAdd={addTask} onError={setError} fixedDate={selected} compact />
        </div>
        {selectedTasks.length === 0 ? (
          <p className="empty">Nothing due on this day 🌸</p>
        ) : (
          <ul className="task-list">
            {selectedTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                busy={busyIds.has(task.id)}
                onToggle={toggle}
                onDelete={remove}
                onSave={editTask}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
