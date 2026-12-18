import { useEffect, useState } from 'react';
import Sidebar from './Sidebar.jsx';
import CityOverview from './CityOverview.jsx';
import CitySnapshot from './CitySnapshot.jsx';
import { useIncidents } from './useIncidents.js';
import { SOURCES } from '../data/repository.js';

// The login screen in index.html announces sign-in and sign-out with window
// events. Nothing of the app is rendered until someone has signed in.
export default function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const onIn = (e) => setUser(e.detail?.user || 'Analyst');
    const onOut = () => setUser(null);
    window.addEventListener('kavach:signin', onIn);
    window.addEventListener('kavach:signout', onOut);
    return () => {
      window.removeEventListener('kavach:signin', onIn);
      window.removeEventListener('kavach:signout', onOut);
    };
  }, []);

  if (!user) return null;
  return <Shell user={user} onSignOut={() => window.kavachSignOut?.()} />;
}

const PAGE_TITLES = { dashboard: 'Dashboard', 'city-security': 'City security' };

function Shell({ user, onSignOut }) {
  // Every page reads from the same incidents, loaded once.
  const data = useIncidents();
  const [page, setPage] = useState('dashboard');
  const [cityId, setCityId] = useState('jalgaon');
  const now = data.updatedAt ? data.updatedAt.getTime() : Date.now();

  const openCity = (id) => {
    setCityId(id);
    setPage('city-security');
    window.scrollTo(0, 0);
  };
  const navigate = (id) => {
    setPage(id);
    window.scrollTo(0, 0);
  };

  return (
    <div className="shell">
      <Sidebar user={user} page={page} onNavigate={navigate} onSignOut={onSignOut} />
      <main className="main">
        <TopBar title={PAGE_TITLES[page]} data={data} />
        {data.error && <p className="error">Couldn’t load incidents: {data.error}</p>}
        {data.updatedAt && page === 'dashboard' && <DashboardPage incidents={data.incidents} now={now} onOpenCity={openCity} />}
        {data.updatedAt && page === 'city-security' && (
          <CityOverview key={cityId} incidents={data.incidents} now={now} initialCityId={cityId} />
        )}
      </main>
    </div>
  );
}

function DashboardPage({ incidents, now, onOpenCity }) {
  return (
    <div className="columns">
      <div className="col-left">
        <CitySnapshot incidents={incidents} now={now} onOpenCity={onOpenCity} />
      </div>
      <aside className="col-right" aria-label="Reserved">
        <div className="reserved">
          <span className="eyebrow">Next</span>
          <p>This side is reserved for the next part of the dashboard.</p>
        </div>
      </aside>
    </div>
  );
}

function TopBar({ title, data }) {
  const { updatedAt, loading, refresh } = data;
  return (
    <header className="topbar">
      <div>
        <h1>{title}</h1>
        <p className="sub">
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : 'Loading…'} ·
          Sample data until the real sources are connected
        </p>
      </div>
      <div className="top-right">
        <ul className="sources" aria-label="Data sources">
          {SOURCES.map((s) => (
            <li key={s.id} className={s.enabled ? 'live' : ''} title={s.description || s.name}>
              <span className="dot" aria-hidden="true" />
              {s.name.replace(/ \(.*\)/, '')}
              <span className="src-state">{s.enabled ? 'on' : 'not connected'}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="ghost" onClick={refresh} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
    </header>
  );
}
