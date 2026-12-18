import { useEffect, useMemo, useRef, useState } from 'react';
import MapView from './MapView';
import OfficeList from './OfficeList';
import TypePicker from './TypePicker';
import {
  DEFAULT_CENTER,
  DEFAULT_RADIUS_KM,
  RADIUS_OPTIONS_KM,
  TILE_STYLES,
} from './config';
import { searchPlaces } from './geocode';
import { fetchOffices } from './overpass';
import { DEFAULT_TYPE_IDS, OFFICE_TYPES, TYPE_BY_ID } from './officeTypes';
import { shortLabel } from './utils';
import './gov-offices.css';

const CACHE_LIMIT = 6;
const areaKeyOf = (center, radiusKm) =>
  `${center.lat.toFixed(4)},${center.lon.toFixed(4)},${radiusKm}`;

export default function GovOffices({
  initialCenter = DEFAULT_CENTER,
  initialTypes = DEFAULT_TYPE_IDS,
}) {
  const [center, setCenter] = useState(initialCenter);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [selectedTypes, setSelectedTypes] = useState(
    () => new Set(initialTypes),
  );
  const [tileStyle, setTileStyle] = useState('dark');
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState('');
  const [notice, setNotice] = useState('');
  const [locating, setLocating] = useState(false);
  const [retry, setRetry] = useState(0);

  // cache: Map<areaKey, Map<typeId, Office[]>>. Toggling a type that was
  // already loaded for this area is instant and needs no network call.
  const [cache, setCache] = useState(() => new Map());
  const [status, setStatus] = useState({ state: 'loading', message: '' });

  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState({
    state: 'idle',
    items: [],
    message: '',
  });
  const placeAbort = useRef(null);

  const areaKey = areaKeyOf(center, radiusKm);

  useEffect(() => () => placeAbort.current?.abort(), []);

  // Load whichever selected types are missing for the current area.
  useEffect(() => {
    const loaded = cache.get(areaKey);
    const missing = OFFICE_TYPES.filter(
      (type) => selectedTypes.has(type.id) && !loaded?.has(type.id),
    );
    if (missing.length === 0) {
      setStatus({ state: 'ready', message: '' });
      return undefined;
    }
    setStatus({ state: 'loading', message: '' });
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await fetchOffices(
          missing,
          center,
          radiusKm,
          controller.signal,
        );
        setCache((previous) => {
          const next = new Map(previous);
          const area = new Map(next.get(areaKey) ?? []);
          for (const [typeId, list] of result) area.set(typeId, list);
          next.delete(areaKey);
          next.set(areaKey, area);
          while (next.size > CACHE_LIMIT) next.delete(next.keys().next().value);
          return next;
        });
      } catch (error) {
        if (error.name === 'AbortError') return;
        setStatus({ state: 'error', message: error.message });
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cache, areaKey, selectedTypes, center, radiusKm, retry]);

  const offices = useMemo(() => {
    const area = cache.get(areaKey);
    if (!area) return [];
    const byId = new Map();
    for (const type of OFFICE_TYPES) {
      if (!selectedTypes.has(type.id)) continue;
      for (const office of area.get(type.id) ?? []) {
        if (!byId.has(office.id))
          byId.set(office.id, { ...office, typeId: type.id });
      }
    }
    return [...byId.values()].sort((a, b) => a.distanceKm - b.distanceKm);
  }, [cache, areaKey, selectedTypes]);

  const counts = useMemo(() => {
    const area = cache.get(areaKey);
    const result = {};
    if (area) for (const [typeId, list] of area) result[typeId] = list.length;
    return result;
  }, [cache, areaKey]);

  const shown = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return offices;
    return offices.filter((office) =>
      [office.name, office.address, TYPE_BY_ID[office.typeId].short]
        .filter(Boolean)
        .some((text) => text.toLowerCase().includes(needle)),
    );
  }, [offices, filter]);

  const activeId = shown.some((office) => office.id === selectedId)
    ? selectedId
    : null;

  function toggleType(id) {
    setSelectedTypes((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function moveCenter(next) {
    setCenter(next);
    setSelectedId(null);
    setNotice('');
  }

  async function onSearch(event) {
    event.preventDefault();
    const text = query.trim();
    if (text.length < 2) return;
    placeAbort.current?.abort();
    const controller = new AbortController();
    placeAbort.current = controller;
    setPlaces({ state: 'loading', items: [], message: '' });
    try {
      const items = await searchPlaces(text, controller.signal);
      setPlaces({
        state: 'done',
        items,
        message: items.length
          ? ''
          : 'No places found. Try a nearby landmark or a pincode.',
      });
    } catch (error) {
      if (error.name === 'AbortError') return;
      setPlaces({
        state: 'error',
        items: [],
        message: 'Place search failed. Check your connection and try again.',
      });
    }
  }

  function pickPlace(place) {
    const label = shortLabel(place.label);
    moveCenter({ lat: place.lat, lon: place.lon, label });
    setQuery(label);
    setPlaces({ state: 'idle', items: [], message: '' });
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setNotice(
        'Location is not available here. Search a place or click the map.',
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        moveCenter({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          label: 'My location',
        });
      },
      () => {
        setLocating(false);
        setNotice(
          'Could not get your location. Search a place or click the map to set it.',
        );
      },
      { timeout: 8000 },
    );
  }

  const selectedCount = selectedTypes.size;
  let summary;
  if (selectedCount === 0) summary = 'Select at least one office type.';
  else if (status.state === 'loading') summary = 'Searching map data…';
  else if (status.state === 'error') summary = '';
  else
    summary = `${shown.length} ${shown.length === 1 ? 'office' : 'offices'} within ${radiusKm} km of ${center.label}`;

  return (
    <section className="kgo" aria-labelledby="kgo-title">
      <header className="kgo-head">
        <div>
          <h2 id="kgo-title">Government offices</h2>
          <p>Choose the office types you need and see them on the map.</p>
        </div>
        <div className="kgo-seg" role="group" aria-label="Map style">
          {Object.entries(TILE_STYLES).map(([id, style]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tileStyle === id}
              onClick={() => setTileStyle(id)}
            >
              {style.label}
            </button>
          ))}
        </div>
      </header>

      <div className="kgo-bar">
        <div className="kgo-search-wrap">
          <form className="kgo-search" onSubmit={onSearch} role="search">
            <label className="kgo-sr" htmlFor="kgo-q">
              Search a place
            </label>
            <input
              id="kgo-q"
              type="search"
              value={query}
              placeholder="Search a place, area or pincode"
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit" className="kgo-btn">
              Search
            </button>
          </form>
          {places.state !== 'idle' && (
            <ul className="kgo-places" aria-label="Place results">
              {places.state === 'loading' && (
                <li className="kgo-place-note">Searching…</li>
              )}
              {places.message && (
                <li className="kgo-place-note">{places.message}</li>
              )}
              {places.items.map((place) => (
                <li key={`${place.lat},${place.lon},${place.label}`}>
                  <button type="button" onClick={() => pickPlace(place)}>
                    {place.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          className="kgo-btn"
          onClick={locateMe}
          disabled={locating}
        >
          {locating ? 'Locating…' : 'My location'}
        </button>
        <div className="kgo-seg" role="group" aria-label="Search radius">
          {RADIUS_OPTIONS_KM.map((km) => (
            <button
              key={km}
              type="button"
              aria-pressed={radiusKm === km}
              onClick={() => setRadiusKm(km)}
            >
              {km} km
            </button>
          ))}
        </div>
      </div>
      <p className="kgo-note" role="status">
        {notice || 'Click anywhere on the map to move the search centre.'}
      </p>

      <div className="kgo-body">
        <aside className="kgo-side">
          <TypePicker
            selected={selectedTypes}
            counts={counts}
            onToggle={toggleType}
            onClear={() => setSelectedTypes(new Set())}
            onAll={() =>
              setSelectedTypes(new Set(OFFICE_TYPES.map((type) => type.id)))
            }
          />
          <div className="kgo-results">
            <div className="kgo-results-head" role="status" aria-live="polite">
              {status.state === 'error' ? (
                <span className="kgo-error">
                  {status.message}{' '}
                  <button
                    type="button"
                    className="kgo-link"
                    onClick={() => setRetry((n) => n + 1)}
                  >
                    Try again
                  </button>
                </span>
              ) : (
                <span>{summary}</span>
              )}
            </div>
            {offices.length > 0 && (
              <input
                className="kgo-filter"
                type="search"
                value={filter}
                placeholder="Filter by name or address"
                aria-label="Filter results"
                onChange={(event) => setFilter(event.target.value)}
              />
            )}
            {shown.length > 0 ? (
              <OfficeList
                key={areaKey}
                offices={shown}
                typeById={TYPE_BY_ID}
                activeId={activeId}
                onSelect={setSelectedId}
              />
            ) : (
              status.state === 'ready' &&
              selectedCount > 0 && (
                <p className="kgo-empty">
                  No offices found here. Try a larger radius, another type, or a
                  different centre. Map coverage varies by area.
                </p>
              )
            )}
            <p className="kgo-credit">
              Data from OpenStreetMap contributors. Verify details before you
              visit.
            </p>
          </div>
        </aside>

        <div className="kgo-map">
          <MapView
            center={center}
            radiusKm={radiusKm}
            offices={shown}
            typeById={TYPE_BY_ID}
            selectedId={activeId}
            tileStyle={tileStyle}
            onSelect={setSelectedId}
            onPickCenter={(point) =>
              moveCenter({ ...point, label: 'Dropped pin' })
            }
          />
        </div>
      </div>
    </section>
  );
}
