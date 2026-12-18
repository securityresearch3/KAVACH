// Dashboard widget: a quick look at every city, pulled from the City security page.
// One card per city (last 24 hours or 7 days), plus the most serious recent incidents.
// Clicking a city or an incident opens the City security page on that city.
import { useState } from 'react';
import { CATEGORY_LABEL, CITIES, SEVERITIES } from '../data/schema.js';
import { Segmented, SeverityIcon, SeverityTag, StackBar } from './parts.jsx';
import { RANGES, bySeverityThenTime, countBySeverity, inWindow, timeAgo, worstSeverity } from './stats.js';

const QUICK_RANGES = RANGES.filter((r) => r.id !== '30d');

function topBy(items, key) {
  const counts = {};
  for (const i of items) counts[i[key]] = (counts[i[key]] || 0) + 1;
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best ? { value: best[0], count: best[1] } : null;
}

export default function CitySnapshot({ incidents, now, onOpenCity }) {
  const [rangeId, setRangeId] = useState('7d');
  const range = RANGES.find((r) => r.id === rangeId);

  const cards = CITIES.map((city) => {
    const all = incidents.filter((i) => i.city === city.id);
    const items = inWindow(all, now, range.hours);
    const prev = inWindow(all, now, range.hours, range.hours).length;
    const counts = countBySeverity(items);
    const serious = items.filter((i) => i.severity === 'critical' || i.severity === 'high');
    return {
      city,
      items,
      counts,
      total: items.length,
      change: prev ? Math.round(((items.length - prev) / prev) * 100) : null,
      worst: worstSeverity(items),
      hotArea: topBy(serious.length ? serious : items, 'area'),
      topType: topBy(items, 'category'),
    };
  });
  const max = Math.max(1, ...cards.map((c) => c.total));
  const latestSerious = inWindow(incidents, now, range.hours)
    .filter((i) => i.severity === 'critical' || i.severity === 'high')
    .sort(bySeverityThenTime)
    .slice(0, 5);

  return (
    <section className="card snapshot">
      <header className="card-head">
        <div>
          <span className="eyebrow">City security</span>
          <h3 className="snap-title">Your cities at a glance</h3>
        </div>
        <Segmented
          label="Time range"
          options={QUICK_RANGES.map((r) => ({ id: r.id, label: r.label }))}
          value={rangeId}
          onChange={setRangeId}
        />
      </header>

      <div className="snap-cities">
        {cards.map((c) => (
          <button
            key={c.city.id}
            type="button"
            className="snap-city"
            style={c.worst ? { '--c': `var(--sev-${c.worst})` } : undefined}
            onClick={() => onOpenCity(c.city.id)}
          >
            <div className="sc-top">
              <span className="sc-name">{c.city.name}</span>
              {c.worst && (
                <span className="sc-worst">
                  <SeverityIcon level={c.worst} size={11} />
                  {SEVERITIES.find((s) => s.id === c.worst).label}
                </span>
              )}
            </div>
            <div className="sc-num">
              {c.total}
              <span>incidents</span>
            </div>
            <StackBar counts={c.counts} total={c.total} max={max} height={6} />
            <div className="sc-sev">
              {SEVERITIES.map((s) => (
                <span key={s.id} title={s.label}>
                  <SeverityIcon level={s.id} size={10} />
                  {c.counts[s.id]}
                </span>
              ))}
            </div>
            <dl className="sc-facts">
              <div>
                <dt>Hotspot</dt>
                <dd>{c.hotArea ? c.hotArea.value : '—'}</dd>
              </div>
              <div>
                <dt>Top crime</dt>
                <dd>{c.topType ? CATEGORY_LABEL[c.topType.value] : '—'}</dd>
              </div>
              <div>
                <dt>vs previous {range.short}</dt>
                <dd>
                  {c.change === null ? '—' : c.change === 0 ? 'No change' : `${c.change > 0 ? '▲' : '▼'} ${Math.abs(c.change)}%`}
                </dd>
              </div>
            </dl>
            <span className="sc-open">Open city →</span>
          </button>
        ))}
      </div>

      <div className="snap-latest">
        <h4>Most serious, last {range.label}</h4>
        {latestSerious.length === 0 ? (
          <p className="empty">No critical or high incidents in your cities.</p>
        ) : (
          <ol>
            {latestSerious.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => onOpenCity(i.city)}>
                  <SeverityTag level={i.severity} />
                  <span className="sl-title">{i.title}</span>
                  <span className="sl-meta">
                    {CITIES.find((c) => c.id === i.city).name} · {timeAgo(i.publishedAt, now)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
