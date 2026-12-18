// Kavach — City security. Uses SAMPLE data until the news feed (Telegram bot + newspapers) is connected.
// Replace SAMPLE with data from Firebase later; keep the same shape.

export const SAMPLE = {
  cities: [
    { name: 'Jalgaon', critical: 2, high: 5, medium: 9, low: 6 },
    { name: 'Bhusawal', critical: 1, high: 3, medium: 4, low: 5 },
    { name: 'Hyderabad', critical: 3, high: 8, medium: 12, low: 10 },
    { name: 'Bangalore', critical: 2, high: 7, medium: 14, low: 11 },
  ],
  types: [
    { name: 'Chain snatching', count: 14 },
    { name: 'Cybercrime', count: 21 },
    { name: 'Robbery', count: 9 },
    { name: 'Murder', count: 3 },
    { name: 'Civic', count: 17 },
  ],
  trend: [12, 15, 9, 18, 14, 20, 16], // last 7 days, oldest first
  feed: [
    { time: '10:42', city: 'Jalgaon', sev: 'high', type: 'Chain snatching', title: 'Chain snatched near bus stand (sample)' },
    { time: '09:15', city: 'Hyderabad', sev: 'critical', type: 'Cybercrime', title: 'UPI fraud ring busted (sample)' },
    { time: '08:30', city: 'Bangalore', sev: 'medium', type: 'Civic', title: 'Road closure in Whitefield (sample)' },
    { time: '07:05', city: 'Bhusawal', sev: 'low', type: 'Civic', title: 'Water supply cut tomorrow (sample)' },
  ],
};

const SEV = ['critical', 'high', 'medium', 'low'];
const total = (c) => SEV.reduce((s, k) => s + c[k], 0);

function SevBar({ c }) {
  const t = total(c) || 1;
  return (
    <div className="cs-bar" title={SEV.map((k) => `${k}: ${c[k]}`).join(', ')}>
      {SEV.map((k) => <span key={k} className={`sev-${k}`} style={{ width: `${(c[k] / t) * 100}%` }} />)}
    </div>
  );
}

function Trend({ data }) {
  const max = Math.max(...data, 1);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${40 - (v / max) * 36}`).join(' ');
  return (
    <svg className="cs-trend" viewBox="0 0 100 40" preserveAspectRatio="none" aria-label="Seven-day incident trend">
      <polyline points={pts} fill="none" stroke="#39c2d2" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Compact version for the Dashboard (about two-thirds width, next to weather)
export function CitySecuritySummary({ onOpen, data = SAMPLE }) {
  return (
    <section className="kv-card">
      <header className="kv-card-head">
        <h3>City security</h3>
        <span className="kv-tag">Sample data</span>
        {onOpen && <button type="button" className="kv-open" onClick={onOpen}>Open ›</button>}
      </header>
      <div className="cs-sum">
        <ul className="cs-cities">
          {data.cities.map((c) => (
            <li key={c.name}>
              <span className="cs-name">{c.name}</span>
              <SevBar c={c} />
              <span className="cs-num">{total(c)}</span>
              <span className="cs-crit">{c.critical} critical</span>
            </li>
          ))}
        </ul>
        <div className="cs-side">
          <div className="kv-label">Last 7 days</div>
          <Trend data={data.trend} />
          <div className="kv-label" style={{ marginTop: 10 }}>Latest</div>
          <ul className="cs-feed small">
            {data.feed.slice(0, 2).map((f, i) => (
              <li key={i}><i className={`dot sev-${f.sev}`} />{f.city}: {f.title}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// Full page from the menu bar
export default function CitySecurityPage({ data = SAMPLE }) {
  return (
    <main className="kv-page">
      <div className="cs-grid">
        <section className="kv-card">
          <header className="kv-card-head"><h3>By city and severity</h3><span className="kv-tag">Sample data</span></header>
          <table className="cs-table">
            <thead><tr><th>City</th>{SEV.map((k) => <th key={k} className={`t-${k}`}>{k}</th>)}<th>Total</th></tr></thead>
            <tbody>
              {data.cities.map((c) => (
                <tr key={c.name}><td>{c.name}</td>{SEV.map((k) => <td key={k}>{c[k]}</td>)}<td><b>{total(c)}</b></td></tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="kv-card">
          <header className="kv-card-head"><h3>By type</h3></header>
          <ul className="cs-types">
            {data.types.map((t) => {
              const max = Math.max(...data.types.map((x) => x.count));
              return (
                <li key={t.name}><span>{t.name}</span>
                  <div className="cs-tbar"><span style={{ width: `${(t.count / max) * 100}%` }} /></div><b>{t.count}</b></li>
              );
            })}
          </ul>
        </section>
        <section className="kv-card">
          <header className="kv-card-head"><h3>Seven-day trend</h3></header>
          <Trend data={data.trend} />
        </section>
        <section className="kv-card">
          <header className="kv-card-head"><h3>Incident feed</h3></header>
          <ul className="cs-feed">
            {data.feed.map((f, i) => (
              <li key={i}><i className={`dot sev-${f.sev}`} /><span className="cs-time">{f.time}</span>
                <b>{f.city}</b> · {f.type} — {f.title}</li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
