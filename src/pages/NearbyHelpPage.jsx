// Kavach — "Police & hospitals": enter a PIN code (or any place in India) -> nearest police stations and hospitals.
// Data:
//   PIN code / place -> location: Open-Meteo geocoding (GeoNames), fallback India Post PIN API (api.postalpincode.in)
//   Police stations & hospitals: OpenStreetMap via the Overpass API (© OpenStreetMap contributors, ODbL)
// Important: OpenStreetMap gives the NEAREST stations, not official jurisdiction. Always confirm with the state police.
import { useEffect, useMemo, useState } from 'react';
import '../components/WeatherWidget.css';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const PIN_URL = 'https://api.postalpincode.in/pincode/';
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const PLACE_KEY = 'kavach.help.place';
const CACHE_KEY = 'kavach.help.cache.v2';
const CACHE_MS = 24 * 60 * 60 * 1000; // stations/hospitals change rarely: cache a day
const DEFAULT_PLACE = { name: 'Jalgaon', admin: 'Jalgaon, Maharashtra', lat: 21.0049, lon: 75.5626 };

export const EMERGENCY = [
  { label: 'Emergency (all services)', num: '112' },
  { label: 'Police', num: '100' },
  { label: 'Ambulance', num: '108' },
  { label: 'Women helpline', num: '1091' },
  { label: 'Cyber crime', num: '1930' },
];

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

function km(a, b, c, d) {
  const R = 6371, r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// --- PIN code or place name -> location ---
export async function geocode(q) {
  const s = q.trim();
  const u = new URLSearchParams({ name: s, count: '8', language: 'en', format: 'json', countryCode: 'IN' });
  const d = await (await fetch(`${GEO_URL}?${u}`)).json();
  let out = (d.results || []).map((x) => ({
    name: /^\d{6}$/.test(s) ? `${s} · ${x.name}` : x.name, lat: x.latitude, lon: x.longitude,
    pin: /^\d{6}$/.test(s) ? s : (x.postcodes || []).find((p) => /^\d{6}$/.test(p)) || '',
    admin: [x.admin3, x.admin2, x.admin1].filter(Boolean).join(', '),
  }));
  if (!out.length && /^\d{6}$/.test(s)) {
    // Fallback: India Post knows every PIN; geocode its first post office / district
    const p = await (await fetch(PIN_URL + s)).json();
    const po = p?.[0]?.PostOffice?.[0];
    if (po) {
      for (const name of [po.Name, po.Block, po.District]) {
        const g = new URLSearchParams({ name, count: '1', language: 'en', format: 'json', countryCode: 'IN' });
        const r = (await (await fetch(`${GEO_URL}?${g}`)).json()).results?.[0];
        if (r) { out = [{ name: `${s} · ${po.Name}`, admin: `${po.District}, ${po.State}`, lat: r.latitude, lon: r.longitude, pin: s }]; break; }
      }
    }
  }
  return out;
}

// --- OpenStreetMap: police + hospitals around a point ---
export async function fetchNearby(lat, lon) {
  const cache = read(CACHE_KEY, {});
  const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
  if (cache[key] && Date.now() - cache[key].t < CACHE_MS) return cache[key].d;

  const q = `[out:json][timeout:25];(
    nwr["amenity"="police"](around:15000,${lat},${lon});
    nwr["amenity"="hospital"](around:10000,${lat},${lon});
    nwr["healthcare"="hospital"](around:10000,${lat},${lon});
  );out center tags;`;
  let json = null, lastErr;
  for (const url of OVERPASS) {
    try {
      const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
      if (r.ok) { json = await r.json(); break; }
      lastErr = new Error(`HTTP ${r.status}`);
    } catch (e) { lastErr = e; }
  }
  if (!json) throw lastErr || new Error('Map service unavailable');

  const seen = new Set();
  const items = json.elements.map((e) => {
    const t = e.tags || {};
    const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
    if (la == null) return null;
    const kind = t.amenity === 'police' ? 'police' : 'hospital';
    const name = t.name || t['name:en'] || (kind === 'police' ? 'Police station (unnamed)' : 'Hospital (unnamed)');
    const id = `${kind}:${name}:${la.toFixed(3)}`;
    if (seen.has(id)) return null;
    seen.add(id);
    return {
      id, kind, name, lat: la, lon: lo, dist: km(lat, lon, la, lo),
      phone: t.phone || t['contact:phone'] || '',
      postcode: t['addr:postcode'] || '',
      city: t['addr:city'] || '',
      address: [t['addr:street'], t['addr:suburb'] || t['addr:city'], t['addr:postcode']].filter(Boolean).join(', '),
      emergency: t.emergency === 'yes',
      type: t['healthcare:speciality'] || t.operator_type || (t.operator ? t.operator : ''),
    };
  }).filter(Boolean).sort((a, b) => a.dist - b.dist);

  const d = { police: items.filter((x) => x.kind === 'police'), hospitals: items.filter((x) => x.kind === 'hospital') };
  cache[key] = { t: Date.now(), d };
  // keep cache small
  const keys = Object.keys(cache);
  if (keys.length > 20) keys.slice(0, keys.length - 20).forEach((k) => delete cache[k]);
  write(CACHE_KEY, cache);
  return d;
}

export function useNearby() {
  const [place, setPlaceState] = useState(() => read(PLACE_KEY, DEFAULT_PLACE));
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () => setPlaceState(read(PLACE_KEY, DEFAULT_PLACE));
    window.addEventListener('kavach:help-changed', sync);
    return () => window.removeEventListener('kavach:help-changed', sync);
  }, []);

  useEffect(() => {
    let live = true;
    setBusy(true); setErr('');
    fetchNearby(place.lat, place.lon)
      .then((d) => live && setData(d))
      .catch(() => live && setErr('Could not reach the map service. Check your connection and try again.'))
      .finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [place.lat, place.lon]);

  const setPlace = (p) => { write(PLACE_KEY, p); setPlaceState(p); window.dispatchEvent(new Event('kavach:help-changed')); };
  return { place, setPlace, data, err, busy };
}

export function PinSearch({ onPick }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState([]);
  const [msg, setMsg] = useState('');
  async function go(e) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setMsg('Searching…'); setRes([]);
    try {
      const r = await geocode(q);
      if (r.length === 1) { onPick(r[0]); setQ(''); setMsg(''); }
      else if (r.length) { setRes(r); setMsg(''); }
      else setMsg('No match. Try a nearby town or another PIN code.');
    } catch { setMsg('Search failed. Check your connection.'); }
  }
  return (
    <form className="kw-search" onSubmit={go}>
      <input value={q} onChange={(e) => setQ(e.target.value)} inputMode="search"
        placeholder="PIN code (e.g. 425001) or place in India" aria-label="PIN code or place" />
      {msg && <p className="kw-muted" style={{ margin: '6px 0 0' }}>{msg}</p>}
      {res.length > 0 && (
        <ul className="kw-results">
          {res.map((r, i) => (
            <li key={i}><button type="button" onClick={() => { onPick(r); setQ(''); setRes([]); }}>
              <b>{r.name}</b> <span>{r.admin}</span></button></li>
          ))}
        </ul>
      )}
    </form>
  );
}

// Radar-style map: you at the centre, places plotted by direction and distance
function Radar({ place, items, height = 180, radius = 10 }) {
  const pts = useMemo(() => items.filter((x) => x.dist <= radius).map((x) => {
    const dx = (x.lon - place.lon) * 111 * Math.cos((place.lat * Math.PI) / 180);
    const dy = (x.lat - place.lat) * 111;
    return { ...x, x: 50 + (dx / radius) * 45, y: 50 - (dy / radius) * 45 };
  }), [items, place, radius]);
  return (
    <svg className="rp-map" viewBox="0 0 100 100" style={{ height }} role="img" aria-label="Map of nearby police stations and hospitals">
      {[15, 30, 45].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="rgba(57,194,210,.18)" strokeWidth=".4" />)}
      <text x="51" y="5" fontSize="3" fill="rgba(238,243,246,.4)">{radius} km</text>
      {pts.map((p) => (
        <g key={p.id}>
          <title>{p.name} — {p.dist.toFixed(1)} km</title>
          {p.kind === 'police'
            ? <rect x={p.x - 1.4} y={p.y - 1.4} width="2.8" height="2.8" fill="#4d8dff" />
            : <path d={`M${p.x - 1.6},${p.y}h3.2M${p.x},${p.y - 1.6}v3.2`} stroke="#ff4d6a" strokeWidth="1.1" />}
        </g>
      ))}
      <circle cx="50" cy="50" r="1.8" fill="#ff9f3a" />
      <circle cx="50" cy="50" r="3.6" fill="none" stroke="#ff9f3a" strokeWidth=".5" />
    </svg>
  );
}

const dirUrl = (x) => `https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lon}`;

function List({ items, max, kind }) {
  if (!items.length) {
    return <p className="kw-muted">No {kind === 'police' ? 'police stations' : 'hospitals'} found on OpenStreetMap near here. Call {kind === 'police' ? '100 or 112' : '108 or 112'}.</p>;
  }
  return (
    <ul className="nh-list">
      {items.slice(0, max).map((x) => (
        <li key={x.id}>
          <i className={`nh-ico ${x.kind}`} aria-hidden="true" />
          <div className="nh-main">
            <div className="nh-name">{x.name}{x.emergency && <span className="nh-tag">24×7 emergency</span>}</div>
            {x.address && <div className="nh-addr">{x.address}</div>}
          </div>
          <div className="nh-side">
            <span className="nh-dist">{x.dist.toFixed(1)} km</span>
            {x.phone && <a href={`tel:${x.phone.split(/[;,]/)[0].trim()}`} target="_blank" rel="noreferrer">Call</a>}
            <a href={dirUrl(x)} target="_blank" rel="noreferrer">Directions</a>
          </div>
        </li>
      ))}
    </ul>
  );
}

const Where = ({ place, busy }) => (
  <div className="rp-where"><b>{place.name}</b> <span>{place.admin}</span>{busy && <span className="rp-busy"> · finding…</span>}</div>
);

const KIND = {
  police: {
    title: 'Police stations', key: 'police', radius: 15, noun: 'police station',
    numbers: ['112', '100', '1091', '1930'],
    note: 'These are the closest stations on the map. The station that officially covers your address can be a different one. Confirm on your state police website, or ask at the nearest station.',
  },
  hospital: {
    title: 'Hospitals', key: 'hospitals', radius: 10, noun: 'hospital',
    numbers: ['108', '112'],
    note: 'Call ahead to check emergency and ICU availability. In an emergency call 108 or 112.',
  },
};

function Numbers({ only }) {
  return (
    <div className="nh-numbers">
      {EMERGENCY.filter((e) => !only || only.includes(e.num)).map((e) => (
        <a key={e.num} href={`tel:${e.num}`} target="_blank" rel="noreferrer"><b>{e.num}</b><span>{e.label}</span></a>
      ))}
    </div>
  );
}

// Dashboard card (kind = "police" or "hospital")
function Summary({ kind, onOpen }) {
  const k = KIND[kind];
  const { place, setPlace, data, err, busy } = useNearby();
  const items = data?.[k.key] || [];
  return (
    <section className="kv-card">
      <header className="kv-card-head">
        <h3>{kind === 'police' ? 'My police station' : 'Hospitals near me'}</h3>
        {onOpen && <button type="button" className="kv-open" onClick={onOpen}>Open ›</button>}
      </header>
      <PinSearch onPick={setPlace} />
      <Where place={place} busy={busy} />
      {err && <p className="kw-err">{err}</p>}
      {data && (
        <div className="nh-sum">
          <div>
            <div className="kv-label">Nearest {k.noun}s</div>
            <List items={items} max={3} kind={kind} />
          </div>
          <Radar place={place} items={items} height={150} radius={k.radius === 15 ? 10 : 8} />
        </div>
      )}
      <p className="rp-asof">
        {kind === 'police' ? 'Nearest by distance (OpenStreetMap). Your official station may differ. Emergency: 112 / 100.'
          : 'Nearest by distance (OpenStreetMap). Ambulance: 108 / 112.'}
      </p>
    </section>
  );
}

// Dedicated page
function Page({ kind }) {
  const k = KIND[kind];
  const { place, setPlace, data, err, busy } = useNearby();
  const items = data?.[k.key] || [];
  return (
    <main className="kv-page nh-page">
      <section className="kv-card">
        <header className="kv-card-head"><h3>Emergency numbers</h3></header>
        <Numbers only={k.numbers} />
      </section>
      <section className="kv-card">
        <header className="kv-card-head"><h3>{k.title} near you</h3><span className="kv-tag">within {k.radius} km</span></header>
        <PinSearch onPick={setPlace} />
        <Where place={place} busy={busy} />
        {err && <p className="kw-err">{err}</p>}
        {data && (
          <div className="nh-cols">
            <div className="nh-grid">
              <Radar place={place} items={items} height={320} radius={k.radius} />
              <div className="nh-legend">
                <span><i className={`nh-ico ${kind}`} /> {k.title}</span>
                <span><i className="nh-ico you" /> Your place</span>
              </div>
            </div>
            <div>
              <List items={items} max={15} kind={kind} />
              <p className="rp-asof">
                {k.note}
                {kind === 'police' && (<><br /><a href={`https://www.google.com/search?q=${encodeURIComponent(`${place.name} ${place.admin} police station jurisdiction`)}`} target="_blank" rel="noreferrer">Check jurisdiction online</a></>)}
              </p>
            </div>
          </div>
        )}
      </section>
      <p className="rp-asof" style={{ textAlign: 'center' }}>Map data © OpenStreetMap contributors (ODbL). Locations via Open-Meteo and India Post.</p>
    </main>
  );
}

export const PoliceSummary = (p) => <Summary kind="police" {...p} />;
export const HospitalsSummary = (p) => <Summary kind="hospital" {...p} />;
export const PolicePage = () => <Page kind="police" />;
export const HospitalsPage = () => <Page kind="hospital" />;
