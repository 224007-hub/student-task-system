import { CalendarIcon, HomeIcon, LogoutIcon, Logo, UserIcon } from "./Icons";

export const APP_NAME = "Student Task System";

// ONE menu list used by both layouts, so laptop and phone always have the
// same features: Dashboard, Calendar, Profile, Logout.
const NAV = [
  { id: "dashboard", label: "Dashboard", Icon: HomeIcon },
  { id: "calendar", label: "Calendar", Icon: CalendarIcon },
  { id: "profile", label: "Profile", Icon: UserIcon },
];

/**
 * Responsive shell:
 *  - laptop / tablet (>= 768px): floating rounded sidebar on the left
 *  - phone (< 768px): top bar + the same menu as a floating bottom bar
 */
export default function Layout({ view, onNavigate, onLogout, children }) {
  const items = NAV.map(({ id, label, Icon }) => ({
    key: id,
    label,
    Icon,
    active: view === id,
    onClick: () => onNavigate(id),
  }));
  items.push({ key: "logout", label: "Logout", Icon: LogoutIcon, active: false, onClick: onLogout });

  return (
    <div className="shell">
      {/* Laptop / tablet */}
      <aside className="sidebar">
        <div className="brand">
          <Logo size={42} />
          <span>Student Task<br />System</span>
        </div>
        <nav aria-label="Main">
          {items.map(({ key, label, Icon, active, onClick }) => (
            <button
              key={key}
              type="button"
              className={`nav-item ${active ? "active" : ""} ${key === "logout" ? "logout" : ""}`}
              onClick={onClick}
              aria-current={active ? "page" : undefined}
            >
              <span className="nav-icon"><Icon size={19} /></span> {label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Phone: top bar */}
      <header className="topbar">
        <div className="brand">
          <Logo size={32} />
          <span>{APP_NAME}</span>
        </div>
      </header>

      <main className="content">{children}</main>

      {/* Phone: same menu at the bottom */}
      <nav className="bottom-nav" aria-label="Main">
        {items.map(({ key, label, Icon, active, onClick }) => (
          <button
            key={key}
            type="button"
            className={active ? "active" : ""}
            onClick={onClick}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
