// Place, taluka, district and PIN code search (OpenStreetMap Nominatim).
// Called only when you press Search, to respect Nominatim's 1 request/second rule.

import { COUNTRY_CODES, NOMINATIM_EMAIL, NOMINATIM_URL, RADIUS_OPTIONS_KM } from './config.js';
import { haversineKm } from './utils.js';

async function nominatim(path, params, signal) {
  const url = new URL(NOMINATIM_URL + path);
  const all = { format: 'jsonv2', addressdetails: 1, 'accept-language': 'en', ...params };
  if (NOMINATIM_EMAIL) all.email = NOMINATIM_EMAIL;
  for (const [k, v] of Object.entries(all)) {
    if (v !== '' && v != null) url.searchParams.set(k, String(v));
  }
  let res;
  try {
    res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('Could not reach the place search server. Check your internet connection.');
  }
  if (!res.ok) {
    throw new Error(
      res.status === 429 ? 'Place search is busy. Wait a few seconds and try again.' : `Place search error (${res.status}).`,
    );
  }
  return res.json();
}

function shortLabel(r) {
  const a = r.address || {};
  const first = r.name || (r.display_name || '').split(',')[0];
  const parts = [
    first,
    a.county || a.state_district || a.city || a.town,
    a.state,
    a.postcode && !String(first).includes(a.postcode) ? a.postcode : '',
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean);
  return [...new Set(parts)].join(', ');
}

// Pick a radius that roughly covers the place (a taluka or district is much bigger than a street).
function suggestRadiusKm(bbox) {
  if (!bbox) return null;
  const [s, n, w, e] = bbox;
  const halfDiag = haversineKm(s, w, n, e) / 2;
  if (halfDiag < 1.5) return null;
  return RADIUS_OPTIONS_KM.find((r) => r >= halfDiag) ?? RADIUS_OPTIONS_KM[RADIUS_OPTIONS_KM.length - 1];
}

function toPlace(r) {
  const bbox = Array.isArray(r.boundingbox) ? r.boundingbox.map(Number) : null;
  return {
    id: `${r.osm_type || 'x'}/${r.osm_id || r.place_id}`,
    lat: Number(r.lat),
    lon: Number(r.lon),
    label: shortLabel(r),
    full: r.display_name || '',
    kind: (r.addresstype || r.type || '').replace(/_/g, ' '),
    suggestedRadiusKm: suggestRadiusKm(bbox),
  };
}

/** Search a place name, area, taluka, district or 6-digit PIN code. */
export async function searchPlaces(query, { signal } = {}) {
  const text = String(query || '').trim();
  if (!text) return [];
  const pin = text.replace(/\s+/g, '');
  const base = { limit: 6, countrycodes: COUNTRY_CODES };

  let rows = [];
  if (/^\d{6}$/.test(pin)) {
    rows = await nominatim('/search', { ...base, postalcode: pin }, signal);
    if (!rows.length) rows = await nominatim('/search', { ...base, q: pin }, signal);
    // PIN results are often the PIN boundary only; give it a sensible area.
    return rows.map((r) => {
      const p = toPlace(r);
      if (!p.label.includes(pin)) p.label = `PIN ${pin} · ${p.label}`;
      return { ...p, suggestedRadiusKm: p.suggestedRadiusKm ?? 10 };
    });
  }

  rows = await nominatim('/search', { ...base, q: text }, signal);
  if (!rows.length && !/taluka|tehsil|tahsil|district/i.test(text)) {
    rows = await nominatim('/search', { ...base, q: `${text} taluka` }, signal);
  }
  return rows.map(toPlace);
}

/** Turn a map click or GPS point into a readable label. Falls back to coordinates. */
export async function reverseLabel(lat, lon, { signal } = {}) {
  try {
    const r = await nominatim('/reverse', { lat, lon, zoom: 14 }, signal);
    if (r && !r.error) return shortLabel(r);
  } catch (e) {
    if (e.name === 'AbortError') throw e;
  }
  return `Map point ${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}
