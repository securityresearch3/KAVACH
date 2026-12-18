import { useEffect, useRef, useState } from 'react';
import { TYPE_BY_ID } from './officeTypes.js';
import { coordsText, copyText, directionsUrl, formatKm, osmUrl } from './utils.js';

export function officeTitle(o) {
  return o.name || `Unnamed ${TYPE_BY_ID[o.typeIds?.[0]]?.short || 'office'}`;
}

function detailsText(o) {
  const types = (o.typeIds || []).map((id) => TYPE_BY_ID[id]?.label).filter(Boolean).join(', ');
  return [
    officeTitle(o),
    o.localName && o.localName !== o.name ? o.localName : '',
    types && `Type: ${types}`,
    o.address && `Address: ${o.address}`,
    o.phone && `Phone: ${o.phone}`,
    o.hours && `Hours: ${o.hours}`,
    o.website && `Website: ${o.website}`,
    `Coordinates: ${coordsText(o.lat, o.lon)}`,
    `Directions: ${directionsUrl(o.lat, o.lon)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function CopyBtn({ text, children }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="kgo-btn"
      onClick={async (e) => {
        e.stopPropagation();
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        }
      }}
    >
      {done ? 'Copied' : children}
    </button>
  );
}

export default function OfficeList({ offices, selectedKey, onSelect, emptyText }) {
  const listRef = useRef(null);

  useEffect(() => {
    if (!selectedKey || !listRef.current) return;
    const row = listRef.current.querySelector(`[data-key="${CSS.escape(selectedKey)}"]`);
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedKey]);

  if (!offices.length) return <p className="kgo-empty">{emptyText}</p>;

  return (
    <ul className="kgo-list" ref={listRef}>
      {offices.map((o) => {
        const sel = o.key === selectedKey;
        const type = TYPE_BY_ID[o.typeIds[0]];
        return (
          <li key={o.key} data-key={o.key} className={'kgo-row' + (sel ? ' sel' : '')} style={{ '--c': type?.color }}>
            <button type="button" className="kgo-row-head" onClick={() => onSelect(sel ? null : o.key)} aria-expanded={sel}>
              <i className="kgo-dot" />
              <span className="kgo-row-main">
                <span className={'kgo-row-name' + (o.name ? '' : ' unnamed')}>{officeTitle(o)}</span>
                <span className="kgo-row-type">{o.typeIds.map((id) => TYPE_BY_ID[id]?.short).join(' · ')}</span>
              </span>
              <span className="kgo-row-dist">{formatKm(o.distanceKm)}</span>
            </button>
            {sel && (
              <div className="kgo-row-body">
                {o.localName && o.localName !== o.name && <p className="kgo-local">{o.localName}</p>}
                <dl>
                  <dt>Address</dt>
                  <dd>{o.address || <em>Not listed in OpenStreetMap</em>}</dd>
                  {o.phone && (
                    <>
                      <dt>Phone</dt>
                      <dd>
                        {o.phone.split(/[;,]/).map((p) => (
                          <a key={p} href={`tel:${p.trim().replace(/\s+/g, '')}`}>
                            {p.trim()}
                          </a>
                        ))}
                      </dd>
                    </>
                  )}
                  {o.hours && (
                    <>
                      <dt>Hours</dt>
                      <dd>{o.hours}</dd>
                    </>
                  )}
                  {o.email && (
                    <>
                      <dt>Email</dt>
                      <dd>
                        <a href={`mailto:${o.email}`}>{o.email}</a>
                      </dd>
                    </>
                  )}
                  {o.website && (
                    <>
                      <dt>Website</dt>
                      <dd>
                        <a href={o.website} target="_blank" rel="noreferrer">
                          {o.website.replace(/^https?:\/\//, '')}
                        </a>
                      </dd>
                    </>
                  )}
                  <dt>Coordinates</dt>
                  <dd className="kgo-mono">{coordsText(o.lat, o.lon)}</dd>
                </dl>
                <div className="kgo-actions">
                  <a className="kgo-btn primary" href={directionsUrl(o.lat, o.lon)} target="_blank" rel="noreferrer">
                    Directions
                  </a>
                  <CopyBtn text={detailsText(o)}>Copy details</CopyBtn>
                  <CopyBtn text={coordsText(o.lat, o.lon)}>Copy coordinates</CopyBtn>
                  <a className="kgo-btn" href={osmUrl(o.osmType, o.osmId)} target="_blank" rel="noreferrer">
                    View on OSM
                  </a>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
