// Kavach — elected representatives (public election results), keyed by constituency.
// Constituencies are found from the map (src/geo). Names here come from:
//   Lok Sabha: June 2024 results · Maharashtra Vidhan Sabha: November 2024 results
//   (Election Commission of India, Maharashtra gazette of elected members, jalgaon.gov.in).
// Add more seats in the same format; anything missing can also be filled in from the app.

export const DATA_AS_OF = 'Lok Sabha June 2024 · Vidhan Sabha Nov 2024';

// Members of Legislative Assembly — key: "STATE|Assembly seat" (state in capitals, seat without SC/ST)
export const MLAS = {
  'MAHARASHTRA|Chopda': { name: 'Chandrakant Sonawane', party: 'Shiv Sena' },
  'MAHARASHTRA|Raver': { name: 'Amol Jawale', party: 'BJP' },
  'MAHARASHTRA|Bhusawal': { name: 'Sanjay Savkare', party: 'BJP' },
  'MAHARASHTRA|Jalgaon City': { name: 'Suresh Bhole (Raju Mama)', party: 'BJP' },
  'MAHARASHTRA|Jalgaon Rural': { name: 'Gulabrao Patil', party: 'Shiv Sena' },
  'MAHARASHTRA|Amalner': { name: 'Anil Bhaidas Patil', party: 'NCP' },
  'MAHARASHTRA|Erandol': { name: 'Amol Chimanrao Patil', party: 'Shiv Sena' },
  'MAHARASHTRA|Chalisgaon': { name: 'Mangesh Chavan', party: 'BJP' },
  'MAHARASHTRA|Pachora': { name: 'Kishor Appa Patil', party: 'Shiv Sena' },
  'MAHARASHTRA|Jamner': { name: 'Girish Mahajan', party: 'BJP' },
  'MAHARASHTRA|Muktainagar': { name: 'Chandrakant Nimba Patil', party: 'Shiv Sena' },
};

// Members of Parliament — key: "State|Lok Sabha seat"
export const MPS = {
  'Maharashtra|Jalgaon': { name: 'Smita Wagh', party: 'BJP' },
  'Maharashtra|Raver': { name: 'Raksha Khadse', party: 'BJP' },
};

export const mlaKey = (a) => (a ? `${a.state}|${a.name}` : '');
export const mpKey = (p) => (p ? `${p.state}|${p.name}` : '');

// Where to check a seat that isn't in the list yet
export const lookupLinks = (seat, state) => [
  { label: 'MyNeta', url: `https://www.myneta.info/search_myneta.php?q=${encodeURIComponent(seat)}` },
  { label: 'ECI results', url: 'https://results.eci.gov.in/' },
  { label: 'Web search', url: `https://www.google.com/search?q=${encodeURIComponent(`${seat} ${state} constituency current MLA MP`)}` },
];
