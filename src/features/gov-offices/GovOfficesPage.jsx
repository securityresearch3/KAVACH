import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_CENTER, DEFAULT_RADIUS_KM, DEFAULT_TILE_STYLE, RADIUS_OPTIONS_KM } from './config.js';
import { DEFAULT_TYPE_IDS, TYPE_BY_ID, sortTypeIds } from './officeTypes.js';
import { reverseLabel } from './geocode.js';
import { loadPrefs, savePrefs, useGovOffices } from './store.js';
import { getMyLocation, sameSpot } from './utils.js';
import MapView from './MapView.jsx';
import SearchBox from './SearchBox.jsx';
import TypePicker from './TypePicker.jsx';
import OfficeList from './OfficeList.jsx';
import './gov-offices.css';

/** Full page: search, type chips, map and distance-sorted list. */
export default function GovOfficesPage({ onBack, initialCenter, initialTypes, title = 'Government Offices' }) {
  const prefs = useMemo(loadPrefs, []);
  const [center, setCenter] = useState(initialCenter || prefs.center || DEFAULT_CENTER);
  const [radiusKm, setRadiusKm] = useState(prefs.radiusKm || DEFAULT_RADIUS_KM);
  const [typeIds, setTypeIds] = useState(sortTypeIds(initialTypes || prefs.typeIds || DEFAULT_TYPE_IDS));
  const [tileStyle, setTileStyle] = useState(prefs.tileStyle || DEFAULT_TILE_STYLE);
  const [selectedKey, setSelectedKey] = useState(null);
  const [filter, setFilter] = useState('');
  const [locMsg, setLocMsg] = useState('');
  const labelAc = useRef(null);

  const { byType, loading, error, reload } = useGovOffices(center, radiusKm, typeIds);

  useEffect(() => {
    savePrefs({ center, radiusKm, typeIds, tileStyle });
  }, [center, radiusKm, typeIds, tileStyle]);

  // One list, one row per office even if it matches several types.
  const offices = useMemo(() => {
    const m = new Map();
    for (const id of typeIds) {
      for (const o of byType[id] || []) {
        const ex = m.get(o.key);
        if (ex) {
          if (!ex.typeIds.includes(id)) ex.typeIds.push(id);
        } else m.set(o.key, { ...o, typeIds: [id] });
      }
    }
    return [...m.values()].sort((a, b) => a.distanceKm - b.distanceKm);
  }, [byType, typeIds]);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return offices;
    return offices.filter((o) =>
      [o.name, o.localName, o.address, o.operator].some((s) => s && s.toLowerCase().includes(f)),
    );
  }, [offices, filter]);

  const counts = useMemo(() => {
    const c = {};
    for (const id of typeIds) if (byType[id]) c[id] = byType[id].length;
    return c;
  }, [byType, typeIds]);

  function moveTo(lat, lon, label, radius) {
    setSelectedKey(null);
    setLocMsg('');
    const next = { lat, lon, label: label || `Map point ${lat.toFixed(4)}, ${lon.toFixed(4)}` };
    setCenter(next);
    if (radius) setRadiusKm(radius);
    if (!label) {
      labelAc.current?.abort();
      const ac = new AbortController();
      labelAc.current = ac;
      reverseLabel(lat, lon, { signal: ac.signal })
        .then((l) => setCenter((c) => (sameSpot(c, next) ? { ...c, label: l } : c)))
        .catch(() => {});
    }
  }

  async function useMyLocation() {
    setLocMsg('Finding your location…');
    try {
      const p = await getMyLocation();
      moveTo(p.lat, p.lon, null);
    } catch (e) {
      setLocMsg(e.message);
    }
  }

  function toggleType(id) {
    setTypeIds((ids) => sortTypeIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  const status = !typeIds.length
    ? 'Pick at least one office type.'
    : loading
      ? 'Loading offices from OpenStreetMap…'
      : error
        ? null
        : `${offices.length} office${offices.length === 1 ? '' : 's'} within ${radiusKm} km`;

  const named = offices.filter((o) => o.name).length;

  return (
    <div className="kgo kgo-page">
      <header className="kgo-head">
        {onBack && (
          <button type="button" className="kgo-back" onClick={onBack} aria-label="Back to dashboard">
            ← Dashboard
          </button>
        )}
        <div>
          <p className="kgo-eyebrow">// Civic directory</p>
          <h1 className="kgo-title">{title}</h1>
        </div>
        <div className="kgo-where">
          <span className="kgo-where-label">Centre</span>
          <span className="kgo-where-value" title={`${center.lat.toFixed(5)}, ${center.lon.toFixed(5)}`}>
            {center.label}
          </span>
        </div>
      </header>

      <section className="kgo-toolbar">
        <SearchBox onPick={(p) => moveTo(p.lat, p.lon, p.label, p.suggestedRadiusKm)} />
        <div className="kgo-tools">
          <button type="button" className="kgo-btn" onClick={useMyLocation}>
            My location
          </button>
          <label className="kgo-select">
            Radius
            <select value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))}>
              {RADIUS_OPTIONS_KM.map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          </label>
          <label className="kgo-select">
            Map
            <select value={tileStyle} onChange={(e) => setTileStyle(e.target.value)}>
              <option value="dark">Dark</option>
              <option value="light">Street</option>
            </select>
          </label>
        </div>
      </section>
      {locMsg && <p className="kgo-note">{locMsg}</p>}

      <TypePicker
        selected={typeIds}
        counts={counts}
        loading={loading}
        onToggle={toggleType}
        onDefaults={() => setTypeIds(sortTypeIds(DEFAULT_TYPE_IDS))}
        onClear={() => setTypeIds([])}
      />

      <div className="kgo-statusbar" aria-live="polite">
        {error ? (
          <span className="kgo-error">
            {error}{' '}
            <button type="button" className="kgo-link" onClick={reload}>
              Retry
            </button>
          </span>
        ) : (
          <span>
            {loading && <i className="kgo-spin" />}
            {status}
            {!loading && offices.length > 0 && named < offices.length && ` · ${offices.length - named} unnamed`}
          </span>
        )}
        <span className="kgo-hint">Click the map to move the search centre.</span>
      </div>

      <div className="kgo-body">
        <div className="kgo-map-wrap">
          <MapView
            center={center}
            radiusKm={radiusKm}
            offices={shown}
            selectedKey={selectedKey}
            onSelect={setSelectedKey}
            onMapClick={(lat, lon) => moveTo(lat, lon, null)}
            tileStyle={tileStyle}
          />
        </div>
        <aside className="kgo-side">
          <input
            className="kgo-filter"
            type="search"
            placeholder="Filter this list by name or address"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter offices"
          />
          <OfficeList
            offices={shown}
            selectedKey={selectedKey}
            onSelect={setSelectedKey}
            emptyText={
              loading
                ? 'Loading…'
                : filter
                  ? 'Nothing matches that filter.'
                  : typeIds.length
                    ? `No ${typeIds.map((id) => TYPE_BY_ID[id]?.short).join(', ')} mapped within ${radiusKm} km. Try a larger radius or search the district headquarters town.`
                    : 'Pick an office type above.'
            }
          />
        </aside>
      </div>

      <footer className="kgo-foot">
        Data © OpenStreetMap contributors, via Overpass and Nominatim. Coverage varies by area and some offices are unnamed
        or missing. Check details before you visit.
      </footer>
    </div>
  );
}
