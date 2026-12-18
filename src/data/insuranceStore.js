// Kavach — mediclaim policies + cashless network hospital lists.
//
// STORAGE: right now everything is saved on this computer in IndexedDB (database "kavach", stores
// "policies" and "network"). It can hold large insurer lists (tens of thousands of rows).
// FIREBASE (tomorrow): every read/write goes through the 6 functions marked "STORE API" below.
// Replace their bodies with Firestore calls; the pages don't need to change. Schema: INSURANCE_SCHEMA.md.

const DB_NAME = 'kavach';
const DB_VERSION = 1;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('policies')) db.createObjectStore('policies', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('network')) {
        const s = db.createObjectStore('network', { keyPath: 'id' });
        s.createIndex('policyId', 'policyId');
        s.createIndex('pincode', 'pincode');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx(store, mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => resolve(out?.result ?? out);
    t.onerror = () => reject(t.error);
  });
}
const changed = () => window.dispatchEvent(new Event('kavach:insurance-changed'));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

// ---------------- STORE API (swap these for Firebase) ----------------

/** Policy: { id, insurer, planName, policyNumber, tpa, helpline, validTill, members: ["Prafull", ...], createdAt } */
export async function listPolicies() {
  return tx('policies', 'readonly', (s) => s.getAll());
}
export async function savePolicy(p) {
  const policy = { id: p.id || uid(), createdAt: p.createdAt || Date.now(), members: [], ...p };
  await tx('policies', 'readwrite', (s) => s.put(policy));
  changed();
  return policy;
}
export async function deletePolicy(id) {
  await clearNetwork(id);
  await tx('policies', 'readwrite', (s) => s.delete(id));
  changed();
}
/** Network row: { id, policyId, name, address, city, district, state, pincode, phone, lat, lon, type } */
export async function replaceNetwork(policyId, rows) {
  await clearNetwork(policyId);
  await tx('network', 'readwrite', (s) => rows.forEach((r) => s.put({ ...r, id: `${policyId}:${r.id}`, policyId })));
  const policies = await listPolicies();
  const p = policies.find((x) => x.id === policyId);
  if (p) await tx('policies', 'readwrite', (s) => s.put({ ...p, networkCount: rows.length, networkUpdated: Date.now() }));
  changed();
}
export async function listNetwork(policyId) {
  return tx('network', 'readonly', (s) => s.index('policyId').getAll(policyId));
}
export async function clearNetwork(policyId) {
  const rows = await listNetwork(policyId);
  await tx('network', 'readwrite', (s) => rows.forEach((r) => s.delete(r.id)));
}

// ---------------- CSV import ----------------

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',' || c === '\t') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

// Insurer lists use many header names; match them to our fields
const HEADER_HINTS = {
  name: ['hospital name', 'name of hospital', 'provider name', 'hospital', 'provider', 'name'],
  address: ['address', 'hospital address', 'addr', 'location'],
  city: ['city', 'town', 'city name'],
  district: ['district'],
  state: ['state', 'state name'],
  pincode: ['pin code', 'pincode', 'pin', 'postal code', 'zip'],
  phone: ['phone', 'contact', 'telephone', 'mobile', 'contact no', 'phone no'],
  lat: ['latitude', 'lat'],
  lon: ['longitude', 'long', 'lng', 'lon'],
  type: ['type', 'category', 'speciality', 'specialty', 'network type'],
};
const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Find the header row (insurer files often have title rows first) and guess each column. */
export function detectColumns(rows) {
  let best = { row: 0, score: -1, map: {} };
  rows.slice(0, 15).forEach((r, ri) => {
    const map = {};
    let score = 0;
    r.forEach((h, ci) => {
      const n = norm(h);
      for (const [field, hints] of Object.entries(HEADER_HINTS)) {
        if (map[field] != null) continue;
        if (hints.some((x) => n === x || (x.length > 3 && n.includes(x)))) { map[field] = ci; score++; break; }
      }
    });
    if (score > best.score) best = { row: ri, score, map };
  });
  return { headerRow: best.row, map: best.map, headers: rows[best.row] || [] };
}

export function rowsToHospitals(rows, headerRow, map) {
  const get = (r, f) => (map[f] != null ? String(r[map[f]] ?? '').trim() : '');
  return rows.slice(headerRow + 1).map((r, i) => {
    const address = get(r, 'address');
    const pin = (get(r, 'pincode') || address.match(/\b\d{6}\b/)?.[0] || '').replace(/\D/g, '').slice(0, 6);
    const lat = parseFloat(get(r, 'lat')), lon = parseFloat(get(r, 'lon'));
    return {
      id: String(i), name: get(r, 'name'), address, city: get(r, 'city'), district: get(r, 'district'),
      state: get(r, 'state'), pincode: pin, phone: get(r, 'phone'), type: get(r, 'type'),
      lat: Number.isFinite(lat) ? lat : null, lon: Number.isFinite(lon) ? lon : null,
    };
  }).filter((h) => h.name);
}

// ---------------- Matching: "is this nearby hospital cashless for me?" ----------------

const STOP = new Set(['hospital', 'hospitals', 'multispeciality', 'multi', 'speciality', 'specialty', 'super', 'pvt', 'ltd',
  'private', 'limited', 'the', 'and', 'of', 'centre', 'center', 'clinic', 'nursing', 'home', 'medical', 'research',
  'institute', 'healthcare', 'health', 'care', 'llp', 'trust', 'dr', 'shri', 'shree', 'sri']);
export const nameTokens = (s) => new Set(norm(s).split(' ').filter((t) => t.length > 1 && !STOP.has(t)));

function similarity(a, b) {
  const A = nameTokens(a), B = nameTokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((t) => { if (B.has(t)) inter++; });
  const score = inter / Math.min(A.size, B.size); // 1 = all words of the shorter name appear in the other
  return inter < 2 ? score * 0.85 : score; // a single shared word (e.g. "Sai") is weaker evidence
}

const km = (a, b, c, d) => {
  const R = 6371, r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};

/**
 * For a place and the hospitals found near it (OpenStreetMap), work out:
 *  - nearby: each nearby hospital + which policies it is cashless under (name match, same PIN/city boosts)
 *  - inArea: network hospitals in the same PIN code / city / district, even if they aren't on the map
 * networks: { [policyId]: rows[] }, policies: [...]
 */
export function matchCashless({ place, nearby, networks, policies }) {
  const placeWords = nameTokens(`${place.name} ${place.admin}`);
  const pin = place.pin || '';

  const nearbyOut = nearby.map((h) => {
    const cashless = [];
    for (const p of policies) {
      const rows = networks[p.id] || [];
      let best = null, bestScore = 0;
      for (const r of rows) {
        let s = similarity(h.name, r.name);
        if (s < 0.5) continue;
        if (h.postcode && r.pincode && h.postcode === r.pincode) s += 0.3;
        else if (r.lat != null && km(h.lat, h.lon, r.lat, r.lon) < 1) s += 0.3;
        else if ([...nameTokens(`${r.city} ${r.district} ${r.address}`)].some((t) => placeWords.has(t))) s += 0.15;
        if (s > bestScore) { bestScore = s; best = r; }
      }
      if (best && bestScore >= 0.8) cashless.push({ policy: p, row: best, sure: bestScore >= 1.1 });
    }
    return { ...h, cashless };
  });

  const inArea = [];
  for (const p of policies) {
    for (const r of networks[p.id] || []) {
      let why = '';
      let dist = null;
      if (r.lat != null) { dist = km(place.lat, place.lon, r.lat, r.lon); if (dist <= 15) why = 'within 15 km'; }
      if (!why && pin && r.pincode === pin) why = 'same PIN code';
      if (!why && pin && r.pincode && r.pincode.slice(0, 4) === pin.slice(0, 4)) why = 'nearby PIN code';
      if (!why && [...nameTokens(`${r.city} ${r.district}`)].some((t) => placeWords.has(t))) why = 'same city/district';
      if (why) inArea.push({ ...r, policy: p, why, dist });
    }
  }
  const rank = { 'within 15 km': 0, 'same PIN code': 1, 'nearby PIN code': 2, 'same city/district': 3 };
  inArea.sort((a, b) => (rank[a.why] - rank[b.why]) || ((a.dist ?? 99) - (b.dist ?? 99)) || a.name.localeCompare(b.name));
  return { nearby: nearbyOut, inArea };
}
