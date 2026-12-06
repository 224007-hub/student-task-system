/** Profile page: the signed-in student's account details. */
export default function Profile({ user, taskState }) {
  const name = user.user_metadata?.full_name;
  const joined = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";
  const total = taskState.tasks.length;
  const done = taskState.tasks.filter((t) => t.completed).length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="page">
      <header className="hero">
        <div>
          <h1>Profile</h1>
        </div>
      </header>

      <section className="card profile-card">
        <div className="avatar" aria-hidden="true">
          {(name || user.email || "?")[0].toUpperCase()}
        </div>
        <div className="profile-main">
          <h2>{name || "Student"}</h2>
          <p className="muted">{user.email}</p>
        </div>
      </section>

      <section className="card">
        <dl className="profile-details">
          <div>
            <dt>Name</dt>
            <dd>{name || "—"}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{joined}</dd>
          </div>
          <div>
            <dt>Progress</dt>
            <dd>
              {done} of {total} tasks done
              <span className="progress" aria-hidden="true">
                <span style={{ width: `${percent}%` }} />
              </span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
