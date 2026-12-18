import { SEVERITIES, SEVERITY_RANK } from '../data/schema.js';

export const RANGES = [
  { id: '24h', label: '24 hours', short: '24h', hours: 24, buckets: 24, bucketHours: 1 },
  { id: '7d', label: '7 days', short: '7d', hours: 24 * 7, buckets: 7, bucketHours: 24 },
  { id: '30d', label: '30 days', short: '30d', hours: 24 * 30, buckets: 30, bucketHours: 24 },
];

const HOUR = 3600 * 1000;
export const hoursAgo = (iso, now) => (now - Date.parse(iso)) / HOUR;

/** Items whose age is in [offset, offset + hours) hours. */
export function inWindow(items, now, hours, offset = 0) {
  return items.filter((i) => {
    const h = hoursAgo(i.publishedAt, now);
    return h >= offset && h < offset + hours;
  });
}

export function countBySeverity(items) {
  const out = Object.fromEntries(SEVERITIES.map((s) => [s.id, 0]));
  for (const i of items) out[i.severity]++;
  return out;
}

export function worstSeverity(items) {
  let worst = null;
  for (const i of items) if (!worst || SEVERITY_RANK[i.severity] > SEVERITY_RANK[worst]) worst = i.severity;
  return worst;
}

export const bySeverityThenTime = (a, b) =>
  SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || Date.parse(b.publishedAt) - Date.parse(a.publishedAt);

export function timeAgo(iso, now) {
  const h = hoursAgo(iso, now);
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min ago`;
  if (h < 24) return `${Math.round(h)} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

/** Splits the range into buckets (oldest first), each with severity counts. */
export function trendBuckets(items, now, range) {
  const buckets = Array.from({ length: range.buckets }, (_, idx) => {
    const offset = (range.buckets - 1 - idx) * range.bucketHours;
    const end = new Date(now - offset * HOUR);
    return { idx, offset, end, counts: countBySeverity([]), total: 0 };
  });
  for (const i of items) {
    const h = hoursAgo(i.publishedAt, now);
    const k = range.buckets - 1 - Math.floor(h / range.bucketHours);
    if (k < 0 || k >= range.buckets) continue;
    buckets[k].counts[i.severity]++;
    buckets[k].total++;
  }
  return buckets;
}

export function bucketLabel(bucket, range) {
  if (range.bucketHours === 1) return bucket.end.toLocaleTimeString('en-IN', { hour: 'numeric', hour12: true });
  return bucket.end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0);
