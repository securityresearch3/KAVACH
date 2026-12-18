// Kavach — "My representatives": pick any place in India -> map finds its Assembly and Lok Sabha seat
// -> shows your MLA and MP. Dashboard card + dedicated page share the same saved place.
import { useEffect, useMemo, useRef, useState } from 'react';
import { findConstituencies } from '../geo/lookup.js';
import '../components/WeatherWidget.css';
import { MLAS, MPS, DATA_AS_OF, mlaKey, mpKey, lookupLinks } from '../data/representatives.js';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const PLACE_KEY = 'kavach.reps.place';
const CUSTOM_KEY = 'kavach.reps.custom';
const DEFAULT_PLACE = { id: 1269300, name: 'Jalgaon', admin: 'Jalgaon, Maharashtra', lat: 21.0049, lon: 75.5626 };

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

// Shared state: chosen place + constituencies + representatives (built-in list + your own entries)
function useRepresentatives() {
  const [place, setPlaceState] = useState(() => read(PLACE_KEY, DEFAULT_PLACE));
  const [seats, setSeats] = useState(null);
  const [custom, setCustom] = useState(() => read(CUSTOM_KEY, {}));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () => { setPlaceState(read(PLACE_KEY, DEFAULT_PLACE)); setCustom(read(CUSTOM_KEY, {})); };
    window.addEventListener('kavach:reps-changed', sync);
    return () => window.removeEventListener('kavach:reps-changed', sync);
  }, []);

  useEffect(() => {
    let live = true;
    setBusy(true);
    findConstituencies(place.lat, place.lon)
      .then((s) => live && setSeats(s))
      .finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [place.lat, place.lon]);

  const setPlace = (p) => { write(PLACE_KEY, p); setPlaceState(p); window.dispatchEvent(new Event('kavach:reps-changed')); };
  const saveCustom = (key, person) => {
    const next = { ...custom, [key]: person };
    write(CUSTOM_KEY, next); setCustom(next); window.dispatchEvent(new Event('kavach:reps-changed'));
  };

  const a = seats?.assembly;
  const p = seats?.parliament;
  const mla = a && (custom[`mla:${mlaKey(a)}`] || MLAS[mlaKey(a)]);
  const mp = p && (custom[`mp:${mpKey(p)}`] || MPS[mpKey(p)]);
  return { place, setPlace, seats, a, p, mla, mp, busy, saveCustom };
}

function PlaceSearch({ onPick }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState([]);
  const t = useRef();
  useEffect(() => {
    clearTimeout(t.current);
    const name = q.trim();
    if (name.length < 2) { setRes([]); return; }
    const ctl = new AbortController();
    t.current = setTimeout(async () => {
      try {
        const u = new URLSearchParams({ name, count: '10', language: 'en', format: 'json', countryCode: 'IN' });
        const d = await (await fetch(`${GEO_URL}?${u}`, { signal: ctl.signal })).json();
        setRes((d.results || []).map((x) => ({
          id: x.id, name: x.name, lat: x.latitude, lon: x.longitude,
          admin: [x.admin3, x.admin2, x.admin1].filter(Boolean).join(', '),
        })));
      } catch (e) { if (e.name !== 'AbortError') setRes([]); }
    }, 350);
    return () => { clearTimeout(t.current); ctl.abort(); };
  }, [q]);
  return (
    <div className="kw-search">
      <input value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="City, taluka, village or district in India" aria-label="Search place" />
      {res.length > 0 && (
        <ul className="kw-results">
          {res.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => { onPick(r); setQ(''); setRes([]); }}>
                <b>{r.name}</b> <span>{r.admin}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Outline of the assembly seat with a pin on the chosen place
function SeatMap({ geometry, lat, lon, height = 150 }) {
  const svg = useMemo(() => {
    if (!geometry) return null;
    const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    polys.forEach((p) => p[0].forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    const k = Math.cos((((y0 + y1) / 2) * Math.PI) / 180); // keep shape proportions
    const w = (x1 - x0) * k || 1, h = y1 - y0 || 1, pad = 0.08, s = 100 / Math.max(w, h);
    const X = (x) => ((x - x0) * k * s) + pad * 100, Y = (y) => ((y1 - y) * s) + pad * 100;
    const d = polys.map((p) => p.map((ring) => 'M' + ring.map(([x, y]) => `${X(x).toFixed(2)},${Y(y).toFixed(2)}`).join('L') + 'Z').join('')).join('');
    return { d, vw: w * s + pad * 200, vh: h * s + pad * 200, px: X(lon), py: Y(lat) };
  }, [geometry, lat, lon]);
  if (!svg) return <div className="rp-map rp-empty" style={{ height }}>No boundary found for this point</div>;
  return (
    <svg className="rp-map" viewBox={`0 0 ${svg.vw} ${svg.vh}`} style={{ height }} role="img" aria-label="Constituency boundary">
      <path d={svg.d} fill="rgba(57,194,210,.12)" stroke="#39c2d2" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
      <circle cx={svg.px} cy={svg.py} r="2.2" fill="#ff9f3a" />
      <circle cx={svg.px} cy={svg.py} r="5" fill="none" stroke="#ff9f3a" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Person({ role, seat, person, state, onSave, editable }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [party, setParty] = useState('');
  if (!seat) return null;
  return (
    <div className="rp-person">
      <div className="kv-label">{role}</div>
      {person ? (
        <>
          <div className="rp-name">{person.name}</div>
          <div className="rp-meta">{person.party}{person.mine ? ' · added by you' : ''}</div>
        </>
      ) : (
        <div className="rp-meta">Not in Kavach's list yet</div>
      )}
      <div className="rp-seat">{seat}</div>
      {!person && (
        <div className="rp-links">
          {lookupLinks(seat, state).map((l) => <a key={l.label} href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}
        </div>
      )}
      {editable && !editing && (
        <button type="button" className="rp-edit" onClick={() => { setName(person?.name || ''); setParty(person?.party || ''); setEditing(true); }}>
          {person ? 'Correct' : 'Add name'}
        </button>
      )}
      {editing && (
        <form className="rp-form" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSave({ name: name.trim(), party: party.trim(), mine: true }); setEditing(false); }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
          <input value={party} onChange={(e) => setParty(e.target.value)} placeholder="Party" />
          <button type="submit">Save</button>
          <button type="button" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      )}
    </div>
  );
}

function Body({ r, editable, mapHeight }) {
  const { place, a, p, mla, mp, busy, saveCustom } = r;
  return (
    <>
      <div className="rp-where">
        <b>{place.name}</b> <span>{place.admin}</span>
        {busy && <span className="rp-busy"> · locating…</span>}
      </div>
      <div className="rp-body">
        <SeatMap geometry={a?.geometry} lat={place.lat} lon={place.lon} height={mapHeight} />
        <div className="rp-pair">
          <Person role="Your MLA · Vidhan Sabha" seat={a && `${a.label} (${a.no})`} person={mla} state={a?.state}
            editable={editable} onSave={(v) => saveCustom(`mla:${mlaKey(a)}`, v)} />
          <Person role="Your MP · Lok Sabha" seat={p && `${p.name} (${p.no})`} person={mp} state={p?.state}
            editable={editable} onSave={(v) => saveCustom(`mp:${mpKey(p)}`, v)} />
        </div>
      </div>
      {!busy && !a && <p className="rp-note">This point isn't inside a mapped assembly seat. Try a nearby town.</p>}
    </>
  );
}

// Dashboard card
export function RepresentativesSummary({ onOpen }) {
  const r = useRepresentatives();
  return (
    <section className="kv-card">
      <header className="kv-card-head">
        <h3>My representatives</h3>
        {onOpen && <button type="button" className="kv-open" onClick={onOpen}>Open ›</button>}
      </header>
      <PlaceSearch onPick={r.setPlace} />
      <Body r={r} editable={false} mapHeight={120} />
    </section>
  );
}

// Dedicated page
export default function RepresentativesPage() {
  const r = useRepresentatives();
  return (
    <main className="kv-page rp-page">
      <section className="kv-card">
        <header className="kv-card-head"><h3>My representatives</h3></header>
        <PlaceSearch onPick={r.setPlace} />
        <Body r={r} editable mapHeight={280} />
        <p className="rp-asof">
          Seats found from constituency boundary maps by DataMeet (open data). Names: {DATA_AS_OF} results
          (Election Commission of India). Seats not yet in Kavach's list show links to check, and you can add the name yourself.
        </p>
      </section>
    </main>
  );
}
