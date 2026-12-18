// Kavach: City weather report widget for the dashboard.
// Data: Open-Meteo (open source, no API key for non-commercial use).
//   Search:   https://geocoding-api.open-meteo.com/v1/search  (filtered to India with countryCode=IN)
//   Forecast: https://api.open-meteo.com/v1/forecast
// Any Indian city, district, taluka or village that GeoNames knows can be searched and pinned.
import { useEffect, useRef, useState } from 'react';
import './WeatherWidget.css';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WX_URL = 'https://api.open-meteo.com/v1/forecast';
const STORE_KEY = 'kavach.weather.places';
const REFRESH_MS = 30 * 60 * 1000; // refresh every 30 minutes

// Starting cities (Stage 1 focus areas). The user can remove these and add any place.
const DEFAULT_PLACES = [
  { id: 1269300, name: 'Jalgaon', admin: 'Maharashtra', lat: 21.0049, lon: 75.5626 },
  { id: 1259229, name: 'Pune', admin: 'Maharashtra', lat: 18.5196, lon: 73.8553 },
  { id: 1269843, name: 'Hyderabad', admin: 'Telangana', lat: 17.384, lon: 78.4564 },
  { id: 1277333, name: 'Bengaluru', admin: 'Karnataka', lat: 12.9716, lon: 77.5946 },
];

// WMO weather codes -> label + icon
const WMO = {
  0: ['Clear', '☀️'], 1: ['Mostly clear', '🌤️'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'], 48: ['Rime fog', '🌫️'],
  51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'],
  61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'],
  66: ['Freezing rain', '🌧️'], 67: ['Freezing rain', '🌧️'],
  71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'], 77: ['Snow grains', '❄️'],
  80: ['Showers', '🌦️'], 81: ['Showers', '🌧️'], 82: ['Violent showers', '⛈️'],
  95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm, hail', '⛈️'], 99: ['Severe thunderstorm', '⛈️'],
};
const wmo = (c) => WMO[c] || ['Unknown', '❔'];

// Simple local alerts worth surfacing on a safety console
function alertsFor(cur, today) {
  const a = [];
  if (!cur || !today) return a;
  if (today.tmax >= 40) a.push({ lvl: 'high', text: `Heat: ${Math.round(today.tmax)}°C expected` });
  if (today.tmin <= 5) a.push({ lvl: 'medium', text: `Cold: ${Math.round(today.tmin)}°C expected` });
  if (today.rainProb >= 70) a.push({ lvl: 'medium', text: `Rain likely (${today.rainProb}%)` });
  if ([95, 96, 99, 82, 65].includes(today.code)) a.push({ lvl: 'high', text: wmo(today.code)[0] });
  if (cur.wind >= 40) a.push({ lvl: 'medium', text: `Strong wind ${Math.round(cur.wind)} km/h` });
  return a;
}

function loadPlaces() {
  try {
    const p = JSON.parse(localStorage.getItem(STORE_KEY));
    if (Array.isArray(p) && p.length) return p;
  } catch { /* ignore */ }
  return DEFAULT_PLACES;
}

async function fetchWeather(p, signal) {
  const q = new URLSearchParams({
    latitude: p.lat, longitude: p.lon, timezone: 'Asia/Kolkata', forecast_days: '7',
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
  });
  const r = await fetch(`${WX_URL}?${q}`, { signal });
  if (!r.ok) throw new Error(`Weather service error ${r.status}`);
  const d = await r.json();
  const days = d.daily.time.map((t, i) => ({
    date: t,
    code: d.daily.weather_code[i],
    tmax: d.daily.temperature_2m_max[i],
    tmin: d.daily.temperature_2m_min[i],
    rainProb: d.daily.precipitation_probability_max[i] ?? 0,
    sunrise: d.daily.sunrise[i],
    sunset: d.daily.sunset[i],
  }));
  const c = d.current;
  return {
    cur: {
      temp: c.temperature_2m, feels: c.apparent_temperature, hum: c.relative_humidity_2m,
      code: c.weather_code, wind: c.wind_speed_10m, rain: c.precipitation, time: c.time,
    },
    days,
  };
}

const dayName = (iso, i) =>
  i === 0 ? 'Today' : new Date(iso + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short' });
const hhmm = (iso) => (iso ? iso.slice(11, 16) : '--:--');

// variant="compact": small card for the Dashboard (no search, 3-day outlook, "Open" link).
// variant="full": the dedicated City weather page (search, all pinned places, 7-day outlook).
export default function WeatherWidget({ variant = 'full', onOpen }) {
  const compact = variant === 'compact';
  const [places, setPlaces] = useState(loadPlaces);
  const [activeId, setActiveId] = useState(() => loadPlaces()[0]?.id);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const debounce = useRef();

  const active = places.find((p) => p.id === activeId) || places[0];

  useEffect(() => {
    localStorage.setItem(STORE_KEY, JSON.stringify(places));
  }, [places]);

  // Load weather for the active place, and refresh it on a timer
  useEffect(() => {
    if (!active) return;
    let ctl;
    const load = () => {
      ctl?.abort();
      ctl = new AbortController();
      setLoading(true);
      setErr('');
      fetchWeather(active, ctl.signal)
        .then(setData)
        .catch((e) => { if (e.name !== 'AbortError') setErr('Could not load weather. Check your connection.'); })
        .finally(() => setLoading(false));
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => { clearInterval(timer); ctl?.abort(); };
  }, [active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Search any place in India (city, district, taluka, village)
  useEffect(() => {
    clearTimeout(debounce.current);
    const name = query.trim();
    if (name.length < 2) { setResults([]); return; }
    const ctl = new AbortController();
    debounce.current = setTimeout(async () => {
      setSearching(true);
      try {
        const q = new URLSearchParams({ name, count: '10', language: 'en', format: 'json', countryCode: 'IN' });
        const r = await fetch(`${GEO_URL}?${q}`, { signal: ctl.signal });
        const d = await r.json();
        setResults(
          (d.results || []).map((x) => ({
            id: x.id, name: x.name, lat: x.latitude, lon: x.longitude,
            admin: [x.admin3, x.admin2, x.admin1].filter(Boolean).join(', '),
          })),
        );
      } catch (e) {
        if (e.name !== 'AbortError') setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => { clearTimeout(debounce.current); ctl.abort(); };
  }, [query]);

  function addPlace(p) {
    setPlaces((ps) => (ps.some((x) => x.id === p.id) ? ps : [...ps, p]));
    setActiveId(p.id);
    setQuery('');
    setResults([]);
  }
  function removePlace(id) {
    setPlaces((ps) => {
      const next = ps.filter((x) => x.id !== id);
      if (id === activeId) setActiveId(next[0]?.id);
      return next;
    });
  }

  const today = data?.days?.[0];
  const alerts = alertsFor(data?.cur, today);
  const [label, icon] = wmo(data?.cur?.code);

  return (
    <section className={`kw-card ${compact ? 'kw-compact' : 'kw-full'}`} aria-label="City weather report">
      <header className="kw-head">
        <h3>City weather</h3>
        {compact && onOpen && (
          <button type="button" className="kw-open" onClick={onOpen}>Open ›</button>
        )}
        <span className="kw-src">Open-Meteo · {loading ? 'updating…' : `updated ${hhmm(data?.cur?.time)} IST`}</span>
      </header>

      {!compact && (
      <div className="kw-search">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Add city, district, taluka or village in India"
          aria-label="Search place in India"
        />
        {(results.length > 0 || searching) && (
          <ul className="kw-results">
            {searching && <li className="kw-muted">Searching…</li>}
            {results.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => addPlace(r)}>
                  <b>{r.name}</b> <span>{r.admin}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      )}

      <div className="kw-chips">
        {places.map((p) => (
          <span key={p.id} className={`kw-chip${p.id === active?.id ? ' on' : ''}`}>
            <button type="button" onClick={() => setActiveId(p.id)} title={p.admin}>{p.name}</button>
            {!compact && <button type="button" className="kw-x" onClick={() => removePlace(p.id)} aria-label={`Remove ${p.name}`}>×</button>}
          </span>
        ))}
      </div>

      {!active && <p className="kw-muted">Add a place to see its weather.</p>}
      {err && <p className="kw-err">{err}</p>}

      {active && data && (
        <>
          <div className="kw-now">
            <div className="kw-icon" aria-hidden="true">{icon}</div>
            <div>
              <div className="kw-temp">{Math.round(data.cur.temp)}°C</div>
              <div className="kw-label">{label} · feels {Math.round(data.cur.feels)}°</div>
            </div>
            <dl className="kw-stats">
              <div><dt>Humidity</dt><dd>{data.cur.hum}%</dd></div>
              <div><dt>Wind</dt><dd>{Math.round(data.cur.wind)} km/h</dd></div>
              <div><dt>Rain chance</dt><dd>{today.rainProb}%</dd></div>
              <div><dt>Sun</dt><dd>{hhmm(today.sunrise)}–{hhmm(today.sunset)}</dd></div>
            </dl>
          </div>

          {alerts.length > 0 && (
            <ul className="kw-alerts">
              {alerts.map((a, i) => <li key={i} className={a.lvl}>⚠ {a.text}</li>)}
            </ul>
          )}

          <ol className="kw-days">
            {(compact ? data.days.slice(0, 3) : data.days).map((d, i) => (
              <li key={d.date}>
                <span>{dayName(d.date, i)}</span>
                <span aria-hidden="true">{wmo(d.code)[1]}</span>
                <span className="kw-range">{Math.round(d.tmax)}° <i>{Math.round(d.tmin)}°</i></span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
