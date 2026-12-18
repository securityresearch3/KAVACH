// Kavach — find the Assembly (MLA) and Lok Sabha (MP) constituency for any point in India.
// Boundaries: DataMeet (datameet/maps) — assembly-constituencies (CC BY 2.5 IN) and
// india_pc_2019_simplified (CC0). Bundled with the app, so lookups work offline.
let cache = null;

async function load() {
  if (!cache) {
    const [ac, pc] = await Promise.all([import('./ac.json'), import('./pc.json')]);
    cache = { ac: ac.default.features, pc: pc.default.features };
  }
  return cache;
}

function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inPolygon(x, y, poly) {
  if (!inRing(x, y, poly[0])) return false;
  for (let k = 1; k < poly.length; k++) if (inRing(x, y, poly[k])) return false; // holes
  return true;
}
function contains(feature, lon, lat) {
  const g = feature.geometry;
  if (!g) return false;
  if (g.type === 'Polygon') return inPolygon(lon, lat, g.coordinates);
  if (g.type === 'MultiPolygon') return g.coordinates.some((p) => inPolygon(lon, lat, p));
  return false;
}

const clean = (s) => (s || '').replace(/\s*\((SC|ST)\)\s*$/i, '').trim();

export async function findConstituencies(lat, lon) {
  const { ac, pc } = await load();
  const af = ac.find((f) => contains(f, lon, lat));
  const pf = pc.find((f) => contains(f, lon, lat));
  const a = af?.properties;
  const p = pf?.properties;
  return {
    assembly: a ? { name: clean(a.ac), label: a.ac, no: a.ac_no, district: a.dist, state: a.st, geometry: af.geometry } : null,
    parliament: p
      ? { name: p.pc, no: p.pc_no, state: p.st }
      : a ? { name: a.pc, no: a.pc_no, state: a.st } : null,
  };
}
