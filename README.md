# Kavach · Government Offices (card + full page)

Find Tahsil/Taluka offices, the Collector office, SP office / Police HQ, civil and
government hospitals, government medical colleges and more near any place in India.
Search by place, area, taluka, district or 6-digit PIN code.

- **Dashboard card**: shows the nearest office of each key type, with a quick place/PIN search
  and a button that opens the full page.
- **Full page**: search, office-type chips with counts, radius (2 to 40 km), a dark map,
  a distance-sorted list, and details with Copy, Directions and View on OSM buttons.

Data is live from OpenStreetMap (Overpass API for offices, Nominatim for place and PIN
search). It needs no API keys and costs nothing.

## Install

1. Copy `src/features/gov-offices` into your project's `src/features/` folder.
2. Install Leaflet (the map):
   ```bash
   npm install leaflet
   ```
3. Add the card and page to `src/renderer.jsx`. See `examples/renderer.example.jsx`.
   The short version:
   ```jsx
   import { GovOfficesCard, GovOfficesPage, useGovOfficesRoute } from './features/gov-offices';

   function App() {
     const [govOpen, openGov, closeGov] = useGovOfficesRoute();
     if (govOpen) return <GovOfficesPage onBack={closeGov} />;
     return (
       <Dashboard>
         {/* ...other cards... */}
         <GovOfficesCard onOpen={openGov} />
       </Dashboard>
     );
   }
   ```
   If you already use a router, ignore `useGovOfficesRoute`. Render `<GovOfficesPage />`
   on your own route and pass `onOpen={() => navigate('/gov-offices')}` to the card.
4. Recommended: make links open in the system browser by adding
   `examples/main.window-open.example.js` to `src/main.js`.
5. Run `npm start`.

## Searching

| You type | What happens |
| --- | --- |
| `411001` | PIN code lookup. The radius is set to fit the PIN area. |
| `Haveli taluka` or `Haveli, Pune` | Taluka search. The radius grows to cover the taluka. |
| `Satara` | Town or district. Pick from the list if several match. |
| Click on the map | Moves the search centre there. |
| My location | Uses your computer's location, if Electron can get one. |

The card and page share the last place you searched, so they stay in sync.

## Office types

Default selection: Tahsil / Taluka office, Collector office, SP / Police HQ,
Civil / Govt hospital, Govt medical college. Also available: police stations, PHC/CHC,
ZP / Panchayat / Municipal, courts, RTO, post offices, fire stations and passport offices.

Edit `officeTypes.js` to add or tune types. Many Indian government offices are mapped
only by name, so the name patterns include English spellings plus Marathi and Hindi words
(तहसील, जिल्हाधिकारी, पोलीस अधीक्षक…). Add the spelling your area uses if an office is missing.
`CARD_TYPE_IDS` controls which rows the card shows.

## Settings (`config.js`)

- `DEFAULT_CENTER`: where it opens the first time (Pune; change it to your town).
- `RADIUS_OPTIONS_KM`, `DEFAULT_RADIUS_KM`, `CARD_RADIUS_KM`.
- `OVERPASS_ENDPOINTS`: servers tried in order if one is busy.
- `COUNTRY_CODES`: `'in'` limits place search to India.
- `TILE_STYLES`: Dark (CARTO) and Street (OSM) maps.

## Only if you add a Content-Security-Policy

- `connect-src`: `https://overpass-api.de https://overpass.kumi.systems https://overpass.private.coffee https://nominatim.openstreetmap.org`
- `img-src`: `https://*.basemaps.cartocdn.com https://tile.openstreetmap.org data: blob:`
- `style-src`: `'unsafe-inline'` (Leaflet sets inline positions)

## Good to know

- OpenStreetMap coverage in India varies. A Tahsil or SP office may be missing, unnamed or
  mapped under a local spelling. The panel shows "Unnamed …" rather than guessing. Verify
  phone numbers and hours before you visit.
- For district-level offices such as the Collector and SP, search the district
  headquarters town or use a 25 to 40 km radius.
- The public Overpass and Nominatim servers are free community services. Results are cached
  per area and type, and place search runs only when you press Search.
- "My location" often fails in Electron on Windows and Linux. Search or click the map instead.

## Files

`index.js` (exports) · `GovOfficesCard.jsx` · `GovOfficesPage.jsx` · `MapView.jsx` ·
`SearchBox.jsx` · `TypePicker.jsx` · `OfficeList.jsx` · `overpass.js` (office data) ·
`geocode.js` (place/PIN search) · `store.js` (saved settings + data hook) · `route.js` ·
`officeTypes.js` · `config.js` · `utils.js` · `gov-offices.css`
