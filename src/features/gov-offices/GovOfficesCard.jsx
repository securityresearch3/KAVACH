import { useEffect, useState } from 'react';
import { CARD_RADIUS_KM, DEFAULT_CENTER } from './config.js';
import { CARD_TYPE_IDS, TYPE_BY_ID, sortTypeIds } from './officeTypes.js';
import { loadPrefs, onPrefsChange, savePrefs, useGovOffices } from './store.js';
import { directionsUrl, formatKm } from './utils.js';
import { openGovOfficesPage } from './route.js';
import { officeTitle } from './OfficeList.jsx';
import SearchBox from './SearchBox.jsx';
import './gov-offices.css';

/** Small dashboard card: the nearest office of each key type, plus a quick place/PIN search. */
export default function GovOfficesCard({ onOpen, types = CARD_TYPE_IDS, radiusKm = CARD_RADIUS_KM, title = 'Government offices near me' }) {
  const [center, setCenter] = useState(() => loadPrefs().center || DEFAULT_CENTER);
  const typeIds = sortTypeIds(types);

  // Follow changes made on the full page.
  useEffect(
    () =>
      onPrefsChange((p) => {
        if (p.center) setCenter((c) => (c.lat === p.center.lat && c.lon === p.center.lon && c.label === p.center.label ? c : p.center));
      }),
    [],
  );

  const { byType, loading, error, reload } = useGovOffices(center, radiusKm, typeIds);

  function pick(p) {
    const next = { lat: p.lat, lon: p.lon, label: p.label };
    setCenter(next);
    savePrefs({ center: next });
  }

  const open = onOpen || openGovOfficesPage;

  return (
    <section className="kgo kgo-card" aria-label={title}>
      <header className="kgo-card-head">
        <div>
          <p className="kgo-eyebrow">// Civic directory</p>
          <h2 className="kgo-card-title">{title}</h2>
        </div>
        <span className="kgo-card-radius">{radiusKm} km</span>
      </header>

      <p className="kgo-card-where" title={center.label}>
        <span className="kgo-pin-mini" /> {center.label}
      </p>

      <SearchBox compact autoPickFirst onPick={pick} placeholder="Place, taluka or PIN" />

      {error ? (
        <p className="kgo-error kgo-card-msg">
          {error}{' '}
          <button type="button" className="kgo-link" onClick={reload}>
            Retry
          </button>
        </p>
      ) : (
        <ul className="kgo-card-list">
          {typeIds.map((id) => {
            const t = TYPE_BY_ID[id];
            const list = byType[id];
            const o = list?.[0];
            return (
              <li key={id} style={{ '--c': t.color }}>
                <i className="kgo-dot" />
                <span className="kgo-card-type">{t.short}</span>
                {o ? (
                  <>
                    <span className="kgo-card-name" title={o.address || officeTitle({ ...o, typeIds: [id] })}>
                      {officeTitle({ ...o, typeIds: [id] })}
                    </span>
                    <span className="kgo-card-dist">{formatKm(o.distanceKm)}</span>
                    <a className="kgo-card-go" href={directionsUrl(o.lat, o.lon)} target="_blank" rel="noreferrer" title="Directions">
                      ↗
                    </a>
                  </>
                ) : (
                  <span className="kgo-card-none">{loading || !list ? 'Loading…' : 'None mapped nearby'}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <button type="button" className="kgo-card-open" onClick={open}>
        Open full page · map &amp; all offices →
      </button>
    </section>
  );
}
