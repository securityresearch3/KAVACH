// Kavach data model. Every source (Telegram/Instagram reels, local news sites,
// national news APIs, sample data) ends up as an `Incident` in this shape, so the
// dashboard never needs to know where an item came from.

/**
 * @typedef {'critical'|'high'|'medium'|'low'} Severity
 *
 * @typedef {Object} RawItem            What a source adapter returns, before cleanup.
 * @property {string}  sourceId          Adapter id, e.g. 'telegram', 'web-news', 'news-api'.
 * @property {string}  sourceName        Human name, e.g. 'Lokmat Jalgaon', 'Telegram: reels'.
 * @property {string}  externalId        Id inside that source (message id, article URL...).
 * @property {string}  title
 * @property {string}  [summary]
 * @property {string}  [text]            Full text or transcript (Marathi/Hindi/English).
 * @property {string}  [url]
 * @property {string}  publishedAt       ISO date string.
 * @property {string}  [city]            City id if the source already knows it.
 * @property {string}  [area]            Locality if known.
 * @property {string}  [category]        Optional hint; the classifier fills it if missing.
 * @property {Severity} [severity]       Optional hint; the classifier fills it if missing.
 *
 * @typedef {Object} Incident            What the dashboard renders.
 * @property {string}   id
 * @property {string}   city
 * @property {string}   area
 * @property {string}   category         One of CATEGORIES[].id
 * @property {Severity} severity
 * @property {string}   title
 * @property {string}   summary
 * @property {string}   publishedAt      ISO date of the newest report.
 * @property {number}   reports          How many reports were merged into this incident.
 * @property {{name:string,url?:string}[]} sources
 */

export const SEVERITIES = [
  { id: 'critical', label: 'Critical', rank: 4 },
  { id: 'high', label: 'High', rank: 3 },
  { id: 'medium', label: 'Medium', rank: 2 },
  { id: 'low', label: 'Low', rank: 1 },
];
export const SEVERITY_RANK = Object.fromEntries(SEVERITIES.map((s) => [s.id, s.rank]));

export const CATEGORIES = [
  { id: 'chain-snatching', label: 'Chain snatching' },
  { id: 'snatching', label: 'Phone & bag snatching' },
  { id: 'cybercrime', label: 'Cybercrime' },
  { id: 'theft', label: 'Theft & burglary' },
  { id: 'robbery', label: 'Robbery' },
  { id: 'assault', label: 'Assault' },
  { id: 'murder', label: 'Murder' },
  { id: 'civic', label: 'Civic & public order' },
];
export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

export const CITIES = [
  {
    id: 'jalgaon',
    name: 'Jalgaon',
    state: 'Maharashtra',
    areas: ['Jalgaon city', 'Bhusawal', 'Chalisgaon', 'Amalner', 'Pachora', 'Chopda', 'Yawal', 'Raver', 'Jamner', 'Erandol'],
  },
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    areas: ['Hinjewadi', 'Kothrud', 'Hadapsar', 'Viman Nagar', 'Shivajinagar', 'Wakad', 'Kharadi', 'Swargate', 'Pimpri', 'Baner'],
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    areas: ['Gachibowli', 'Madhapur', 'Kukatpally', 'Secunderabad', 'Ameerpet', 'Banjara Hills', 'LB Nagar', 'Charminar', 'Kondapur', 'Begumpet'],
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    areas: ['Whitefield', 'Marathahalli', 'Koramangala', 'Indiranagar', 'HSR Layout', 'Electronic City', 'Yelahanka', 'Jayanagar', 'Hebbal', 'KR Puram'],
  },
];
export const CITY_BY_ID = Object.fromEntries(CITIES.map((c) => [c.id, c]));
