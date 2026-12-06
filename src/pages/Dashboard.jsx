import { useMemo, useState } from "react";
import AddTaskForm from "../components/AddTaskForm";
import TaskItem from "../components/TaskItem";
import { AlertIcon, ClockIcon, HeartCheckIcon, ListIcon } from "../components/Icons";
import { daysUntil } from "../utils/dates";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "To do" },
  { id: "completed", label: "Done" },
];

/**
 * Dashboard: stats, add form, and the task list.
 * Order: closest due date on top, finished tasks at the bottom.
 */
export default function Dashboard({ user, taskState }) {
  const { tasks, loading, busyIds, addTask, editTask, toggle, remove, setError } = taskState;
  const [filter, setFilter] = useState("all");

  const stats = useMemo(() => {
    const completed = tasks.filter((t) => t.completed).length;
    const overdue = tasks.filter((t) => !t.completed && t.due_date && daysUntil(t.due_date) < 0).length;
    return { total: tasks.length, completed, pending: tasks.length - completed, overdue };
  }, [tasks]);

  const pendingTasks = tasks.filter((t) => !t.completed);
  const doneTasks = tasks.filter((t) => t.completed);
  const showPending = filter !== "completed";
  const showDone = filter !== "pending";

  const name = user.user_metadata?.full_name || (user.email || "Student").split("@")[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const renderItem = (task) => (
    <TaskItem
      key={task.id}
      task={task}
      busy={busyIds.has(task.id)}
      onToggle={toggle}
      onDelete={remove}
      onSave={editTask}
    />
  );

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="hero-kicker">{greeting},</p>
          <h1>
            {name} <span aria-hidden="true">🌷</span>
          </h1>
          <p className="muted">
            {stats.pending === 0
              ? "You're all caught up. Nice work!"
              : `You have ${stats.pending} task${stats.pending === 1 ? "" : "s"} to do.`}
          </p>
        </div>
      </header>

      <section className="stats" aria-label="Task statistics">
        <div className="stat stat-purple">
          <span className="stat-icon"><ListIcon /></span>
          <strong>{stats.total}</strong>
          <span>Total</span>
        </div>
        <div className="stat stat-pink">
          <span className="stat-icon"><ClockIcon /></span>
          <strong>{stats.pending}</strong>
          <span>To do</span>
        </div>
        <div className="stat stat-mint">
          <span className="stat-icon"><HeartCheckIcon /></span>
          <strong>{stats.completed}</strong>
          <span>Done</span>
        </div>
        <div className="stat stat-rose">
          <span className="stat-icon"><AlertIcon /></span>
          <strong>{stats.overdue}</strong>
          <span>Overdue</span>
        </div>
      </section>

      <section className="card">
        <AddTaskForm onAdd={addTask} onError={setError} />
      </section>

      <section className="card list-card">
        <div className="list-head">
          <h2>My Tasks</h2>
          <div className="pill-tabs" role="tablist" aria-label="Filter tasks">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                className={filter === f.id ? "active" : ""}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="empty">Loading your tasks…</p>
        ) : tasks.length === 0 ? (
          <p className="empty">No tasks yet. Add your first one above ✨</p>
        ) : (
          <>
            {showPending &&
              (pendingTasks.length > 0 ? (
                <ul className="task-list">{pendingTasks.map(renderItem)}</ul>
              ) : (
                filter === "pending" && <p className="empty">Nothing left to do 🎉</p>
              ))}

            {showDone && doneTasks.length > 0 && (
              <>
                {filter === "all" && <p className="section-label">Completed · {doneTasks.length}</p>}
                <ul className="task-list">{doneTasks.map(renderItem)}</ul>
              </>
            )}
            {filter === "completed" && doneTasks.length === 0 && (
              <p className="empty">No finished tasks yet.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
