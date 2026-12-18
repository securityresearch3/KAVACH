// Example only: shows how to place the card on your dashboard and open the full page.
// Merge the marked lines into your own src/renderer.jsx rather than replacing it.

import { createRoot } from 'react-dom/client';
import { GovOfficesCard, GovOfficesPage, useGovOfficesRoute } from './features/gov-offices'; // ← add

function Dashboard({ onOpenGovOffices }) {
  return (
    <main style={{ padding: 24, display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))' }}>
      {/* ...your existing cards... */}
      <GovOfficesCard onOpen={onOpenGovOffices} /> {/* ← add */}
    </main>
  );
}

function App() {
  const [govOpen, openGov, closeGov] = useGovOfficesRoute(); // ← add
  if (govOpen) return <GovOfficesPage onBack={closeGov} />; // ← add
  return <Dashboard onOpenGovOffices={openGov} />;
}

createRoot(document.getElementById('root')).render(<App />);
