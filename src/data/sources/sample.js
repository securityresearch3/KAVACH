// Sample source: realistic made-up reports so the dashboard works before any
// real source is connected. It returns RawItems exactly like a real adapter
// would, so the same cleanup, classification and merging run on it.
import { CITIES } from '../schema.js';

const TEMPLATES = {
  'chain-snatching': [
    ['Chain snatched from woman walking near {area}', 'Two riders on a bike pulled a gold chain and sped away. Police checking CCTV on the route.'],
    ['Chain snatching gang active around {area}', 'Several cases in the evening this week. Police have increased patrols.'],
  ],
  snatching: [
    ['Phone snatched from commuter at {area} bus stop', 'Rider grabbed the phone while the victim was on a call.'],
    ['Bag snatching reported near {area} market', 'Purse with cash and cards taken by a man on a scooter.'],
  ],
  cybercrime: [
    ['Residents of {area} lose money to fake electricity bill SMS', 'Victims clicked a link claiming their power would be cut. Cyber cell warns not to pay via links.'],
    ['UPI refund scam reported in {area}', 'Caller posing as customer care asked for a screen-sharing app. Money moved out in minutes.'],
    ['Fake loan app harassing borrowers in {area}', 'Users report threats and morphed photos after missing payments.'],
  ],
  theft: [
    ['Two-wheeler thefts from {area} housing societies', 'Bikes taken at night from outside buildings. Police ask residents to use steering locks.'],
    ['House break-in at {area}, jewellery stolen', 'Family was away for a wedding. Neighbours noticed the broken lock in the morning.'],
  ],
  robbery: [
    ['Shopkeeper robbed at knifepoint in {area}', 'Three men took the day’s cash. One suspect identified from CCTV.'],
    ['Petrol pump robbery near {area}', 'Armed men threatened staff late at night and fled with cash.'],
  ],
  assault: [
    ['Youth attacked after argument in {area}', 'Victim admitted to hospital with injuries. Two people detained.'],
    ['Clash between groups near {area} chowk', 'Police dispersed the crowd. Case registered against both sides.'],
  ],
  murder: [
    ['Man found murdered on outskirts of {area}', 'Police suspect a personal dispute. Investigation under way.'],
  ],
  civic: [
    ['Road repairs divert traffic around {area}', 'Expect delays for two weeks; diversion via the market road.'],
    ['Water supply cut in parts of {area} on Saturday', 'Pipeline repair work. Supply resumes Sunday morning.'],
    ['Protest blocks main road in {area}', 'Traffic was held up for two hours. Situation now normal.'],
  ],
};

// How often each type turns up, and how likely each severity is.
const MIX = [
  ['cybercrime', 22], ['theft', 20], ['civic', 18], ['snatching', 12],
  ['chain-snatching', 10], ['assault', 9], ['robbery', 6], ['murder', 1.5],
];
const SEVERITY_ODDS = {
  murder: [['critical', 1]],
  robbery: [['critical', 0.3], ['high', 0.7]],
  assault: [['high', 0.5], ['medium', 0.5]],
  'chain-snatching': [['critical', 0.15], ['high', 0.55], ['medium', 0.3]],
  snatching: [['high', 0.25], ['medium', 0.6], ['low', 0.15]],
  cybercrime: [['high', 0.2], ['medium', 0.55], ['low', 0.25]],
  theft: [['high', 0.1], ['medium', 0.5], ['low', 0.4]],
  civic: [['medium', 0.25], ['low', 0.75]],
};
// Placeholder source names; real names come from the real sources.
const PAPERS = ['Sample: Marathi daily', 'Sample: city news site', 'Sample: national daily', 'Sample: shared reel'];
// Reports per city over the last 60 days.
const VOLUME = { jalgaon: 140, pune: 240, hyderabad: 260, bengaluru: 280 };

function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function pickWeighted(r, list) {
  const total = list.reduce((t, [, w]) => t + w, 0);
  let x = r() * total;
  for (const [v, w] of list) if ((x -= w) <= 0) return v;
  return list[list.length - 1][0];
}

export const sampleSource = {
  id: 'sample',
  name: 'Sample data',
  enabled: true,
  async fetchRaw({ now = Date.now() } = {}) {
    const r = rng(20261218);
    const items = [];
    for (const city of CITIES) {
      for (let i = 0; i < VOLUME[city.id]; i++) {
        const category = pickWeighted(r, MIX);
        const tpls = TEMPLATES[category];
        const [title, summary] = tpls[Math.floor(r() * tpls.length)];
        // Busier areas get more reports: weight towards the first few areas.
        const area = city.areas[Math.floor(Math.pow(r(), 1.6) * city.areas.length)];
        const hoursAgo = Math.pow(r(), 1.15) * 60 * 24; // last 60 days, a little busier recently
        items.push({
          sourceId: 'sample',
          sourceName: PAPERS[Math.floor(r() * PAPERS.length)],
          externalId: `${city.id}-${i}`,
          title: title.replace('{area}', area),
          summary,
          publishedAt: new Date(now - hoursAgo * 3600 * 1000).toISOString(),
          city: city.id,
          area,
          category,
          severity: pickWeighted(r, SEVERITY_ODDS[category]),
        });
      }
    }
    return items;
  },
};
