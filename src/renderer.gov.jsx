// Kavach renderer: dashboard with the Government Offices card and its full page.
// Loaded by index.html (<script type="module" src="/src/renderer.jsx">).

import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GovOfficesCard, GovOfficesPage, useGovOfficesRoute } from './features/gov-offices';

const shell = {
  page: {
    minHeight: '100vh',
    margin: 0,
    color: '#eef3f6',
    fontFamily: "'Inter', system-ui, sans-serif",
    background: 'radial-gradient(120% 90% at 50% 0%, #07202a 0%, #071019 45%, #04070b 100%)',
  },
  top: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '16px clamp(14px, 3vw, 28px)',
    borderBottom: '1px solid rgba(90,200,215,.2)',
  },
  brand: {
    fontFamily: "'Oswald', 'Arial Narrow', sans-serif",
    fontWeight: 700,
    letterSpacing: '.22em',
    fontSize: '1.3rem',
    margin: 0,
  },
  tag: {
    fontFamily: "'Space Mono', monospace",
    fontSize: '.64rem',
    letterSpacing: '.24em',
    textTransform: 'uppercase',
    color: '#39c2d2',
  },
  user: { marginLeft: 'auto', fontFamily: "'Space Mono', monospace", fontSize: '.74rem', color: 'rgba(238,243,246,.6)' },
  out: {
    cursor: 'pointer',
    background: 'transparent',
    border: '1px solid rgba(90,200,215,.26)',
    color: '#eef3f6',
    borderRadius: 8,
    padding: '7px 12px',
    fontFamily: "'Space Mono', monospace",
    fontSize: '.7rem',
    letterSpacing: '.1em',
    textTransform: 'uppercase',
  },
  grid: {
    display: 'grid',
    gap: 18,
    gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
    padding: 'clamp(14px, 3vw, 28px)',
    alignItems: 'start',
  },
};

function Dashboard({ user, onOpenGovOffices }) {
  return (
    <div style={shell.page}>
      <header style={shell.top}>
        <h1 style={shell.brand}>KAVACH</h1>
        <span style={shell.tag}>// Threat console</span>
        <span style={shell.user}>{user ? `Analyst: ${user}` : ''}</span>
        {typeof window.kavachSignOut === 'function' && (
          <button type="button" style={shell.out} onClick={() => window.kavachSignOut()}>
            Sign out
          </button>
        )}
      </header>

      <main style={shell.grid}>
        <GovOfficesCard onOpen={onOpenGovOffices} />
        {/* Add your other dashboard cards here. */}
      </main>
    </div>
  );
}

function App() {
  const [govOpen, openGov, closeGov] = useGovOfficesRoute();
  const [user, setUser] = useState('');

  useEffect(() => {
    const onIn = (e) => setUser(e.detail?.user || '');
    const onOut = () => setUser('');
    window.addEventListener('kavach:signin', onIn);
    window.addEventListener('kavach:signout', onOut);
    return () => {
      window.removeEventListener('kavach:signin', onIn);
      window.removeEventListener('kavach:signout', onOut);
    };
  }, []);

  if (govOpen) {
    return (
      <div style={shell.page}>
        <GovOfficesPage onBack={closeGov} />
      </div>
    );
  }
  return <Dashboard user={user} onOpenGovOffices={openGov} />;
}

createRoot(document.getElementById('root')).render(<App />);
