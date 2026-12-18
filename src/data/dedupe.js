// The same incident often arrives from a reel, a Marathi paper and a national
// paper. Merge items with the same city, area and category whose titles share
// enough words and that happened within 48 hours of each other.
import { SEVERITY_RANK } from './schema.js';

const WINDOW_MS = 48 * 3600 * 1000;
const words = (s) => new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3));

function similar(a, b) {
  const A = words(a.title);
  const B = words(b.title);
  if (!A.size || !B.size) return false;
  let shared = 0;
  for (const w of A) if (B.has(w)) shared++;
  return shared / Math.min(A.size, B.size) >= 0.5;
}

/** @param {import('./schema.js').Incident[]} items */
export function mergeDuplicates(items) {
  const sorted = [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const out = [];
  for (const item of sorted) {
    const match = out.find(
      (o) =>
        o.city === item.city &&
        o.area === item.area &&
        o.category === item.category &&
        Math.abs(Date.parse(o.publishedAt) - Date.parse(item.publishedAt)) < WINDOW_MS &&
        similar(o, item),
    );
    if (!match) {
      out.push({ ...item, sources: [...item.sources] });
      continue;
    }
    match.reports += item.reports;
    if (SEVERITY_RANK[item.severity] > SEVERITY_RANK[match.severity]) match.severity = item.severity;
    for (const s of item.sources) if (!match.sources.some((m) => m.name === s.name)) match.sources.push(s);
  }
  return out;
}
