// Remembers the last place, radius and chosen types, and keeps the card and page in sync.

import { useEffect, useState } from 'react';
import { STORAGE_KEY } from './config.js';
import { fetchOffices, clearCache } from './overpass.js';

const EVT = 'kavach:gov-offices-prefs';

export function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function savePrefs(patch) {
  const next = { ...loadPrefs(), ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: keep working without saving */
  }
  window.dispatchEvent(new CustomEvent(EVT, { detail: next }));
  return next;
}

export function onPrefsChange(cb) {
  const h = (e) => cb(e.detail || loadPrefs());
  window.addEventListener(EVT, h);
  return () => window.removeEventListener(EVT, h);
}

/** Loads offices for a centre, radius and set of types. */
export function useGovOffices(center, radiusKm, typeIds) {
  const [state, setState] = useState({ byType: {}, loading: false, error: null });
  const [nonce, setNonce] = useState(0);
  const typesKey = [...typeIds].sort().join(',');
  const lat = center?.lat;
  const lon = center?.lon;

  useEffect(() => {
    if (lat == null || lon == null || !typesKey) {
      setState({ byType: {}, loading: false, error: null });
      return undefined;
    }
    const ac = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    // Short wait so tapping several chips quickly sends one request.
    const t = setTimeout(() => {
      fetchOffices({ lat, lon, radiusKm, typeIds: typesKey.split(','), signal: ac.signal })
        .then((byType) => setState({ byType, loading: false, error: null }))
        .catch((e) => {
          if (e.name !== 'AbortError') setState((s) => ({ ...s, loading: false, error: e.message }));
        });
    }, 350);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [lat, lon, radiusKm, typesKey, nonce]);

  const reload = () => {
    if (lat != null) clearCache(lat, lon, radiusKm);
    setNonce((n) => n + 1);
  };

  return { ...state, reload };
}
