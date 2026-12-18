// Kavach — renderer (React). Full replacement: menu bar + Dashboard + City security + City weather
// + Government offices.
// The login gate lives in index.html; it fires "kavach:signin" and window.kavachSignOut() signs out.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import WeatherWidget from './components/WeatherWidget.jsx';
import CityWeatherPage from './pages/CityWeatherPage.jsx';
import CitySecurityPage, { CitySecuritySummary } from './pages/CitySecurityPage.jsx';
import RepresentativesPage, { RepresentativesSummary } from './pages/RepresentativesPage.jsx';
import { PoliceSummary, PolicePage, HospitalsSummary, HospitalsPage } from './pages/NearbyHelpPage.jsx';
import InsurancePage, { InsuranceSummary } from './pages/InsurancePage.jsx';
import { GovOfficesCard, GovOfficesPage } from './features/gov-offices';
import './app.css';

const PAGES = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'city-security', label: 'City security' },
  { id: 'city-weather', label: 'City weather' },
  { id: 'representatives', label: 'My representatives' },
  { id: 'police', label: 'Police stations' },
  { id: 'hospitals', label: 'Hospitals' },
  { id: 'gov-offices', label: 'Govt offices' },
  { id: 'insurance', label: 'Mediclaim' },
];

function MenuBar({ page, setPage, user }) {
  return (
    <nav className="kv-menu">
      <span className="kv-brand">KAVACH</span>
      {PAGES.map((p) => (
        <button key={p.id} type="button" className={page === p.id ? 'on' : ''} onClick={() => setPage(p.id)}>
          {p.label}
        </button>
      ))}
      <span className="kv-user">{user}</span>
      <button type="button" className="kv-signout" onClick={() => window.kavachSignOut?.()}>Sign out</button>
    </nav>
  );
}

function Dashboard({ setPage }) {
  return (
    <main className="kv-page">
      <div className="dash-top-row">
        <div className="dash-main">
          <CitySecuritySummary onOpen={() => setPage('city-security')} />
          <PoliceSummary onOpen={() => setPage('police')} />
          <HospitalsSummary onOpen={() => setPage('hospitals')} />
          <GovOfficesCard onOpen={() => setPage('gov-offices')} />
          <InsuranceSummary onOpen={() => setPage('insurance')} />
        </div>
        <div className="dash-side">
          <WeatherWidget variant="compact" onOpen={() => setPage('city-weather')} />
          <RepresentativesSummary onOpen={() => setPage('representatives')} />
        </div>
      </div>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('dashboard');

  useEffect(() => {
    const onIn = (e) => { setUser(e.detail?.user || 'Analyst'); setPage('dashboard'); };
    const onOut = () => setUser(null);
    window.addEventListener('kavach:signin', onIn);
    window.addEventListener('kavach:signout', onOut);
    return () => {
      window.removeEventListener('kavach:signin', onIn);
      window.removeEventListener('kavach:signout', onOut);
    };
  }, []);

  if (!user) return null; // login gate is showing

  return (
    <div className="kv-app">
      <MenuBar page={page} setPage={setPage} user={user} />
      {page === 'dashboard' && <Dashboard setPage={setPage} />}
      {page === 'city-security' && <CitySecurityPage />}
      {page === 'city-weather' && <CityWeatherPage />}
      {page === 'representatives' && <RepresentativesPage />}
      {page === 'police' && <PolicePage />}
      {page === 'hospitals' && <HospitalsPage />}
      {page === 'gov-offices' && <GovOfficesPage onBack={() => setPage('dashboard')} />}
      {page === 'insurance' && <InsurancePage />}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);