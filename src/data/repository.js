// One place the dashboard gets incidents from. It asks every enabled source
// for raw items, turns them into Incidents, merges duplicates across sources,
// and returns the result. Adding a source = adding it to SOURCES.
import { sampleSource } from './sources/sample.js';
import { telegramSource, webNewsSource, newsApiSource } from './sources/bridged.js';
import { toIncident } from './classify.js';
import { mergeDuplicates } from './dedupe.js';

export const SOURCES = [telegramSource, webNewsSource, newsApiSource, sampleSource];

/** @returns {Promise<{incidents: import('./schema.js').Incident[], sources: {id:string,name:string,count:number,error?:string}[]}>} */
export async function loadIncidents({ sinceDays = 30 } = {}) {
  const since = new Date(Date.now() - sinceDays * 24 * 3600 * 1000).toISOString();
  const active = SOURCES.filter((s) => s.enabled);
  const results = await Promise.all(
    active.map(async (s) => {
      try {
        const raw = await s.fetchRaw({ since });
        return { source: s, raw: Array.isArray(raw) ? raw : [] };
      } catch (e) {
        return { source: s, raw: [], error: String(e?.message || e) };
      }
    }),
  );
  const incidents = mergeDuplicates(
    results.flatMap((r) => r.raw.map(toIncident).filter(Boolean)).filter((i) => i.publishedAt >= since),
  );
  return {
    incidents,
    sources: results.map((r) => ({ id: r.source.id, name: r.source.name, count: r.raw.length, error: r.error })),
  };
}
