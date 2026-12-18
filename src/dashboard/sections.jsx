// The sections of the city overview. Each one gets the incidents it should
// count plus the current filters, and reports clicks back up.
import { useState } from 'react';
import { CATEGORIES, CATEGORY_LABEL, SEVERITIES } from '../data/schema.js';
import { SeverityBreakdown, SeverityIcon, SeverityTag, StackBar, Tooltip, useTooltip } from './parts.jsx';
import { bucketLabel, countBySeverity, pct, timeAgo, trendBuckets, worstSeverity } from './stats.js';

export function Headline({ city, range, items, previous }) {
  const counts = countBySeverity(items);
  const total = items.length;
  const prev = previous.length;
  const change = prev ? Math.round(((total - prev) / prev) * 100) : null;
  const { tip, show, hide } = useTooltip();
  return (
    <div className="headline">
      <div className="hl-num">{total}</div>
      <div className="hl-text">
        <div className="hl-title">
          incidents in {city.name} <span className="muted">· last {range.label}</span>
        </div>
        {change !== null && (
          <div className="hl-delta">
            <span className={change > 0 ? 'up' : change < 0 ? 'down' : ''} aria-hidden="true">
              {change > 0 ? '▲' : change < 0 ? '▼' : '■'}
            </span>{' '}
            {change === 0 ? 'Same as' : `${Math.abs(change)}% ${change > 0 ? 'more than' : 'fewer than'}`} the previous{' '}
            {range.label} ({prev})
          </div>
        )}
      </div>
      <div className="hl-bar">
        <StackBar
          counts={counts}
          total={total}
          height={8}
          onHover={(e) => show(e, <SeverityBreakdown heading={`${city.name}, last ${range.label}`} counts={counts} total={total} />)}
          onLeave={hide}
        />
      </div>
      <Tooltip tip={tip} />
    </div>
  );
}

export function SeverityTiles({ items, selected, onToggle }) {
  const counts = countBySeverity(items);
  return (
    <div className="sev-tiles">
      {SEVERITIES.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`sev-tile ${selected === s.id ? 'on' : ''}`}
          style={{ '--c': `var(--sev-${s.id})` }}
          aria-pressed={selected === s.id}
          onClick={() => onToggle(s.id)}
        >
          <span className="st-label">
            <SeverityIcon level={s.id} size={13} />
            {s.label}
          </span>
          <span className="st-num">{counts[s.id]}</span>
          <span className="st-share">{pct(counts[s.id], items.length)}% of incidents</span>
        </button>
      ))}
    </div>
  );
}

export function CrimeTypes({ items, selected, onToggle }) {
  const { tip, show, hide } = useTooltip();
  const rows = CATEGORIES.map((c) => {
    const its = items.filter((i) => i.category === c.id);
    return { ...c, total: its.length, counts: countBySeverity(its) };
  }).sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <section className="card">
      <header className="card-head">
        <h3>Crime types</h3>
        <span className="hint">Tap a row to filter</span>
      </header>
      <div className="types">
        {rows.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`type-row ${selected === r.id ? 'on' : ''} ${r.total ? '' : 'zero'}`}
            aria-pressed={selected === r.id}
            onClick={() => onToggle(r.id)}
          >
            <span className="type-label">{r.label}</span>
            <span className="type-track">
              <StackBar
                counts={r.counts}
                total={r.total}
                max={max}
                onHover={(e) => show(e, <SeverityBreakdown heading={r.label} counts={r.counts} total={r.total} />)}
                onLeave={hide}
              />
            </span>
            <span className="type-num">{r.total}</span>
          </button>
        ))}
      </div>
      <Tooltip tip={tip} />
    </section>
  );
}

export function AreaGrid({ city, items, selected, onToggle }) {
  const tiles = city.areas
    .map((a) => {
      const its = items.filter((i) => i.area === a);
      return { area: a, total: its.length, worst: worstSeverity(its), counts: countBySeverity(its) };
    })
    .sort((x, y) => y.total - x.total);
  const { tip, show, hide } = useTooltip();
  return (
    <section className="card">
      <header className="card-head">
        <h3>Areas</h3>
        <span className="hint">Coloured by the most serious incident</span>
      </header>
      <div className="areas">
        {tiles.map((t) => (
          <button
            key={t.area}
            type="button"
            className={`area ${selected === t.area ? 'on' : ''} ${t.total ? '' : 'zero'}`}
            style={t.worst ? { '--c': `var(--sev-${t.worst})` } : undefined}
            aria-pressed={selected === t.area}
            onClick={() => onToggle(t.area)}
            onMouseMove={(e) => t.total && show(e, <SeverityBreakdown heading={t.area} counts={t.counts} total={t.total} />)}
            onMouseLeave={hide}
          >
            <span className="area-num">{t.total}</span>
            <span className="area-name">{t.area}</span>
            {t.worst && (
              <span className="area-worst">
                <SeverityIcon level={t.worst} size={10} />
                {SEVERITIES.find((s) => s.id === t.worst).label}
              </span>
            )}
          </button>
        ))}
      </div>
      <Tooltip tip={tip} />
    </section>
  );
}

export function Trend({ items, now, range }) {
  const buckets = trendBuckets(items, now, range);
  const max = Math.max(1, ...buckets.map((b) => b.total));
  const { tip, show, hide } = useTooltip();
  const every = range.buckets > 12 ? Math.ceil(range.buckets / 6) : range.buckets > 7 ? 4 : 1;
  return (
    <section className="card">
      <header className="card-head">
        <h3>Trend</h3>
        <span className="hint">{range.bucketHours === 1 ? 'Incidents per hour' : 'Incidents per day'}</span>
      </header>
      <div className="trend">
        <div className="trend-max">{max}</div>
        <div className="trend-plot" onMouseLeave={hide}>
          {buckets.map((b) => (
            <div
              key={b.idx}
              className="trend-col"
              onMouseMove={(e) =>
                show(e, <SeverityBreakdown heading={bucketLabel(b, range)} counts={b.counts} total={b.total} />)
              }
            >
              <div className="trend-bar" style={{ height: `${(b.total / max) * 100}%` }}>
                {SEVERITIES.filter((s) => b.counts[s.id]).map((s) => (
                  <span key={s.id} style={{ flexGrow: b.counts[s.id], background: `var(--sev-${s.id})` }} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="trend-axis">
          {buckets.map((b) => (
            <span key={b.idx}>{(range.buckets - 1 - b.idx) % every === 0 ? bucketLabel(b, range) : ''}</span>
          ))}
        </div>
      </div>
      <div className="legend">
        {SEVERITIES.map((s) => (
          <span key={s.id}>
            <SeverityIcon level={s.id} size={10} />
            {s.label}
          </span>
        ))}
      </div>
      <Tooltip tip={tip} />
    </section>
  );
}

export function IncidentFeed({ items, now, filters, onClear }) {
  const [limit, setLimit] = useState(12);
  const active = [
    filters.severity && { key: 'severity', label: SEVERITIES.find((s) => s.id === filters.severity).label },
    filters.category && { key: 'category', label: CATEGORY_LABEL[filters.category] },
    filters.area && { key: 'area', label: filters.area },
  ].filter(Boolean);
  return (
    <section className="card">
      <header className="card-head">
        <h3>Incident feed</h3>
        <span className="hint">{items.length} incidents · most serious first</span>
      </header>
      {active.length > 0 && (
        <div className="chips">
          {active.map((f) => (
            <button key={f.key} type="button" className="chip" onClick={() => onClear(f.key)} aria-label={`Remove filter ${f.label}`}>
              {f.label} <span aria-hidden="true">×</span>
            </button>
          ))}
          <button type="button" className="chip-clear" onClick={() => onClear('all')}>
            Clear all
          </button>
        </div>
      )}
      {items.length === 0 ? (
        <p className="empty">Nothing matches these filters. Try another area or a longer time range.</p>
      ) : (
        <ol className="feed">
          {items.slice(0, limit).map((i) => (
            <li key={i.id} className="item" style={{ '--c': `var(--sev-${i.severity})` }}>
              <div className="item-meta">
                <SeverityTag level={i.severity} />
                <span>{CATEGORY_LABEL[i.category]}</span>
                <span>{i.area}</span>
                <span>{timeAgo(i.publishedAt, now)}</span>
              </div>
              <h4>{i.title}</h4>
              {i.summary && <p>{i.summary}</p>}
              <div className="item-src">
                {i.reports > 1 ? `${i.reports} reports merged · ` : ''}
                {i.sources.map((s) => s.name).join(', ')}
              </div>
            </li>
          ))}
        </ol>
      )}
      {items.length > limit && (
        <button type="button" className="more" onClick={() => setLimit((l) => l + 12)}>
          Show more ({items.length - limit} left)
        </button>
      )}
    </section>
  );
}
