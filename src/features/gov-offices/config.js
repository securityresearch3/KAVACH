// Kavach · Government Offices: settings you are likely to change.

// Where the map opens on first run (later runs remember the last place you searched).
export const DEFAULT_CENTER = { lat: 18.5204, lon: 73.8567, label: 'Pune, Maharashtra' };

// Search radius choices for the full page. Large values suit a whole taluka or district.
export const RADIUS_OPTIONS_KM = [2, 5, 10, 25, 40];
export const DEFAULT_RADIUS_KM = 10;

// The dashboard card looks a little wider so it usually finds a district office.
export const CARD_RADIUS_KM = 25;

// Free public Overpass servers, tried in order. If one is busy, the next one is used.
export const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
export const OVERPASS_TIMEOUT_S = 60;

// Place / taluka / PIN search (OpenStreetMap Nominatim).
export const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
// Optional: Nominatim asks heavy users to identify themselves. Put your email here if you like.
export const NOMINATIM_EMAIL = '';
// Restrict place search to India. Use '' to search worldwide.
export const COUNTRY_CODES = 'in';

// Map tiles. "dark" matches the Kavach console.
export const TILE_STYLES = {
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    subdomains: 'abcd',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  light: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: 'abc',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
};
export const DEFAULT_TILE_STYLE = 'dark';

// localStorage key shared by the card and the page (last place, radius, chosen types).
export const STORAGE_KEY = 'kavach.govOffices.v1';
