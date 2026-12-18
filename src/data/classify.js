// Turns a RawItem into an Incident: works out city, area, category and severity
// when the source did not say. This is a simple keyword pass (English, Marathi,
// Hindi) so the pipeline works end to end today. Later it can be swapped for an
// AI summariser/classifier without changing anything else: keep the same
// function signature.
import { CATEGORIES, CITIES, SEVERITY_RANK } from './schema.js';

const CATEGORY_KEYWORDS = {
  'chain-snatching': ['chain snatch', 'mangalsutra', 'gold chain', 'सोनसाखळी', 'चेन स्नॅचिंग', 'चेन'],
  snatching: ['snatch', 'phone snatch', 'mobile snatch', 'bag snatch', 'purse', 'मोबाईल हिसकावला', 'झपटमारी'],
  cybercrime: ['cyber', 'online fraud', 'otp', 'upi', 'phishing', 'fake link', 'loan app', 'sextortion', 'ऑनलाइन फसवणूक', 'सायबर'],
  theft: ['theft', 'stolen', 'burglary', 'break-in', 'house break', 'two-wheeler', 'चोरी', 'घरफोडी'],
  robbery: ['robbery', 'robbed', 'loot', 'dacoity', 'armed', 'दरोडा', 'लूट'],
  assault: ['assault', 'attack', 'beaten', 'stabbed', 'clash', 'molest', 'मारहाण', 'हल्ला'],
  murder: ['murder', 'killed', 'homicide', 'body found', 'खून', 'हत्या'],
  civic: ['traffic', 'water supply', 'road', 'protest', 'pothole', 'power cut', 'garbage', 'वाहतूक', 'पाणीपुरवठा'],
};

// Default severity per category, nudged by words in the text.
const BASE_SEVERITY = {
  murder: 'critical',
  robbery: 'high',
  assault: 'high',
  'chain-snatching': 'high',
  snatching: 'medium',
  cybercrime: 'medium',
  theft: 'medium',
  civic: 'low',
};
const ESCALATE = ['gang', 'series', 'multiple', 'weapon', 'knife', 'gun', 'firing', 'child', 'women', 'injured', 'critical'];
const ORDER = ['low', 'medium', 'high', 'critical'];

const has = (text, words) => words.some((w) => text.includes(w));

export function classifyCategory(text) {
  for (const c of CATEGORIES) if (has(text, CATEGORY_KEYWORDS[c.id])) return c.id;
  return 'civic';
}

export function classifySeverity(category, text) {
  let level = ORDER.indexOf(BASE_SEVERITY[category] || 'low');
  if (has(text, ESCALATE)) level = Math.min(level + 1, ORDER.length - 1);
  return ORDER[level];
}

export function detectPlace(text) {
  for (const city of CITIES) {
    const area = city.areas.find((a) => text.includes(a.toLowerCase()));
    if (area) return { city: city.id, area };
    if (text.includes(city.name.toLowerCase())) return { city: city.id, area: city.areas[0] };
  }
  return { city: null, area: null };
}

/** @param {import('./schema.js').RawItem} raw @returns {import('./schema.js').Incident|null} */
export function toIncident(raw) {
  const text = `${raw.title} ${raw.summary || ''} ${raw.text || ''}`.toLowerCase();
  const place = raw.city ? { city: raw.city, area: raw.area } : detectPlace(text);
  if (!place.city) return null; // not about a city we watch
  const category = raw.category || classifyCategory(text);
  const severity = raw.severity && SEVERITY_RANK[raw.severity] ? raw.severity : classifySeverity(category, text);
  return {
    id: `${raw.sourceId}:${raw.externalId}`,
    city: place.city,
    area: place.area || 'Unknown area',
    category,
    severity,
    title: raw.title.trim(),
    summary: (raw.summary || raw.text || '').trim(),
    publishedAt: raw.publishedAt,
    reports: 1,
    sources: [{ name: raw.sourceName, url: raw.url }],
  };
}
