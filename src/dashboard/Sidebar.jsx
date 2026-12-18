// Left menu bar. Add an entry to MENU (and a page in App.jsx) for each new page.
export const MENU = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: (
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
        <rect x="2" y="2" width="7" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="11" y="2" width="7" height="5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="11" y="9" width="7" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="2" y="13" width="7" height="5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: 'city-security',
    label: 'City security',
    icon: (
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
        <path d="M2 18V8l4-2v12M6 18V4l6-2v16M12 18V7l6 2v9M1 18h18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export default function Sidebar({ user, page, onNavigate, onSignOut }) {
  return (
    <aside className="sidebar" aria-label="Main menu">
      <div className="brand-mark">
        <svg viewBox="0 0 120 140" width="30" height="35" aria-hidden="true">
          <path d="M60 4 L108 22 V64 C108 100 88 122 60 136 C32 122 12 100 12 64 V22 Z" fill="#0f1f2b" stroke="#5fd6e0" strokeWidth="7" />
          <circle cx="60" cy="68" r="15" fill="none" stroke="#5fd6e0" strokeWidth="6" />
          <circle cx="60" cy="68" r="5" fill="#ff9f3a" />
        </svg>
        <span>KAVACH</span>
      </div>

      <nav className="menu">
        {MENU.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`menu-item ${page === m.id ? 'on' : ''}`}
            aria-current={page === m.id ? 'page' : undefined}
            onClick={() => onNavigate(m.id)}
          >
            {m.icon}
            <span className="menu-label">{m.label}</span>
          </button>
        ))}
      </nav>

      <div className="side-foot">
        <div className="who">
          <span className="avatar" aria-hidden="true">
            {(user || '?').slice(0, 1).toUpperCase()}
          </span>
          <span className="who-name">{user}</span>
        </div>
        <button type="button" className="signout" onClick={onSignOut}>
          Sign out
        </button>
      </div>
    </aside>
  );
}
