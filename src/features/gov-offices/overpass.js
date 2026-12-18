// Loads offices from OpenStreetMap through the free Overpass API.
// Results are cached per area + type, so toggling types you already loaded makes no new request.

import { OVERPASS_ENDPOINTS, OVERPASS_TIMEOUT_S } from './config.js';
import { NAME_RULE_EXCLUDE, TYPE_BY_ID } from './officeTypes.js';
import { buildAddress, haversineKm, pickPhone, pickWebsite } from './utils.js';

const NAME_KEYS = ['name', 'name:en', 'official_name', 'alt_name'];
const NAME_KEY_RE = `^(${NAME_KEYS.join('|')})$`;
const MAX_CACHED_AREAS = 30;

const cache = new Map(); // areaKey -> Map(typeId -> office[])
const reCache = new Map();
let preferredEndpoint = 0;

function getRe(src) {
  let re = reCache.get(src);
  if (!re) {
    re = new RegExp(src, 'i');
    reCache.set(src, re);
  }
  return re;
}

// Quote a string for Overpass QL.
function q(s) {
  return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tagFilter(k, v) {
  if (v === true) return `[${q(k)}]`;
  if (Array.isArray(v)) return `[${q(k)}~${q('^(' + v.map(escapeRe).join('|') + ')$')}]`;
  return `[${q(k)}=${q(v)}]`;
}

function ruleToQL(rule, around) {
  let f = 'nwr';
  for (const [k, v] of Object.entries(rule.tags || {})) f += tagFilter(k, v);
  if (rule.name) {
    f += `[~${q(NAME_KEY_RE)}~${q(rule.name)},i]`;
    if (!rule.tags) f += NAME_RULE_EXCLUDE.map((k) => `[!${q(k)}]`).join('');
  }
  return `${f}${around};`;
}

function matchRule(rule, tags) {
  for (const [k, v] of Object.entries(rule.tags || {})) {
    const t = tags[k];
    if (v === true) {
      if (t == null) return false;
    } else if (Array.isArray(v)) {
      if (!v.includes(t)) return false;
    } else if (t !== v) {
      return false;
    }
  }
  if (rule.name) {
    const re = getRe(rule.name);
    if (!NAME_KEYS.some((k) => tags[k] && re.test(tags[k]))) return false;
    if (!rule.tags && NAME_RULE_EXCLUDE.some((k) => tags[k] != null)) return false;
  }
  if (rule.notName) {
    const nre = getRe(rule.notName);
    const nm = tags.name || tags['name:en'] || '';
    if (nm && nre.test(nm)) return false;
  }
  return true;
}

export function matchesType(typeId, tags) {
  const t = TYPE_BY_ID[typeId];
  return !!t && t.rules.some((r) => matchRule(r, tags || {}));
}

export function areaKey(lat, lon, radiusKm) {
  return `${lat.toFixed(3)},${lon.toFixed(3)},${radiusKm}`;
}

export function clearCache(lat, lon, radiusKm) {
  if (lat == null) cache.clear();
  else cache.delete(areaKey(lat, lon, radiusKm));
}

function toOffice(el, cLat, cLon) {
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (lat == null || lon == null) return null;
  const tags = el.tags || {};
  return {
    key: `${el.type}/${el.id}`,
    osmType: el.type,
    osmId: el.id,
    lat,
    lon,
    name: tags.name || tags['name:en'] || tags.official_name || '',
    localName: tags['name:mr'] || tags['name:hi'] || '',
    address: buildAddress(tags),
    phone: pickPhone(tags),
    email: tags.email || tags['contact:email'] || '',
    website: pickWebsite(tags),
    hours: tags.opening_hours || '',
    operator: tags.operator || '',
    tags,
    distanceKm: haversineKm(cLat, cLon, lat, lon),
  };
}

async function runOverpass(ql, signal) {
  let lastErr = null;
  for (let i = 0; i < OVERPASS_ENDPOINTS.length; i++) {
    const idx = (preferredEndpoint + i) % OVERPASS_ENDPOINTS.length;
    const url = OVERPASS_ENDPOINTS[idx];
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: 'data=' + encodeURIComponent(ql),
        signal,
      });
      if (!res.ok) {
        lastErr = new Error(
          res.status === 429
            ? 'The map data server is busy. Wait a minute and press Retry.'
            : res.status === 504
              ? 'The map data server timed out. Try a smaller radius or fewer office types.'
              : `Map data server error (${res.status}).`,
        );
        continue;
      }
      const json = await res.json();
      if (json.remark && /runtime error|timed out|out of memory/i.test(json.remark) && !(json.elements || []).length) {
        lastErr = new Error('The search took too long. Try a smaller radius or fewer office types.');
        continue;
      }
      preferredEndpoint = idx;
      return json;
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      lastErr = new Error('Could not reach the map data server. Check your internet connection.');
    }
  }
  throw lastErr || new Error('Could not reach the map data server.');
}

/**
 * Fetch offices of the given types around a point.
 * Returns { [typeId]: office[] } with each list sorted by distance.
 */
export async function fetchOffices({ lat, lon, radiusKm, typeIds, signal }) {
  const key = areaKey(lat, lon, radiusKm);
  let entry = cache.get(key);
  if (!entry) {
    entry = new Map();
    cache.set(key, entry);
    if (cache.size > MAX_CACHED_AREAS) cache.delete(cache.keys().next().value);
  }

  const missing = typeIds.filter((id) => TYPE_BY_ID[id] && !entry.has(id));
  if (missing.length) {
    const around = `(around:${Math.round(radiusKm * 1000)},${lat.toFixed(6)},${lon.toFixed(6)})`;
    const lines = [...new Set(missing.flatMap((id) => TYPE_BY_ID[id].rules.map((r) => ruleToQL(r, around))))];
    const ql = `[out:json][timeout:${OVERPASS_TIMEOUT_S}];\n(\n${lines.join('\n')}\n);\nout center tags qt;`;
    const json = await runOverpass(ql, signal);

    const results = new Map(missing.map((id) => [id, []]));
    const seen = new Set();
    for (const el of json.elements || []) {
      const k = `${el.type}/${el.id}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const office = toOffice(el, lat, lon);
      if (!office) continue;
      for (const id of missing) {
        if (matchesType(id, el.tags)) results.get(id).push(office);
      }
    }
    for (const [id, list] of results) {
      list.sort((a, b) => a.distanceKm - b.distanceKm);
      entry.set(id, list);
    }
  }

  const byType = {};
  for (const id of typeIds) byType[id] = entry.get(id) || [];
  return byType;
}
