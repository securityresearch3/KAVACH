// Small building blocks used by the dashboard.
import { useCallback, useState } from 'react';
import { SEVERITIES } from '../data/schema.js';

/** Each severity has its own shape as well as its colour, so it never relies on colour alone. */
export function SeverityIcon({ level, size = 12 }) {
  const c = `var(--sev-${level})`;
  const p = { width: size, height: size, viewBox: '0 0 12 12', 'aria-hidden': true, className: 'sev-icon' };
  if (level === 'critical')
    return (
      <svg {...p}>
        <path d="M4 .8h4L11.2 4v4L8 11.2H4L.8 8V4z" fill={c} />
        <path d="M6 3v3.4M6 8.3v.4" stroke="#0b0f14" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  if (level === 'high')
    return (
      <svg {...p}>
        <path d="M6 1 11.4 10.6H.6z" fill={c} />
      </svg>
    );
  if (level === 'medium')
    return (
      <svg {...p}>
        <circle cx="6" cy="6" r="5" fill={c} />
      </svg>
    );
  return (
    <svg {...p}>
      <circle cx="6" cy="6" r="4" fill="none" stroke={c} strokeWidth="2" />
    </svg>
  );
}

export function SeverityTag({ level }) {
  const label = SEVERITIES.find((s) => s.id === level)?.label;
  return (
    <span className="sev-tag">
      <SeverityIcon level={level} />
      {label}
    </span>
  );
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={value === o.id ? 'on' : ''}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Hover tooltip that follows the pointer. */
export function useTooltip() {
  const [tip, setTip] = useState(null);
  const show = useCallback((e, content) => setTip({ x: e.clientX, y: e.clientY, content }), []);
  const hide = useCallback(() => setTip(null), []);
  return { tip, show, hide };
}

export function Tooltip({ tip }) {
  if (!tip) return null;
  const left = Math.min(tip.x + 14, window.innerWidth - 240);
  const top = Math.max(tip.y - 12, 8);
  return (
    <div className="tooltip" style={{ left, top }} role="tooltip">
      {tip.content}
    </div>
  );
}

/** Tooltip body: a heading plus one row per severity with a non-zero count. */
export function SeverityBreakdown({ heading, counts, total }) {
  return (
    <>
      <div className="tt-head">{heading}</div>
      {SEVERITIES.filter((s) => counts[s.id]).map((s) => (
        <div className="tt-row" key={s.id}>
          <SeverityIcon level={s.id} />
          <span>{s.label}</span>
          <b>{counts[s.id]}</b>
        </div>
      ))}
      <div className="tt-row tt-total">
        <span>Total</span>
        <b>{total}</b>
      </div>
    </>
  );
}

/** Thin stacked bar of severity shares, with 2px gaps between segments. */
export function StackBar({ counts, total, max = total, onHover, onLeave, height = 10 }) {
  return (
    <div className="stack" style={{ height, width: `${max ? (total / max) * 100 : 0}%` }} onMouseLeave={onLeave}>
      {SEVERITIES.filter((s) => counts[s.id]).map((s) => (
        <span
          key={s.id}
          className="stack-seg"
          style={{ flexGrow: counts[s.id], background: `var(--sev-${s.id})` }}
          onMouseMove={onHover ? (e) => onHover(e, s.id) : undefined}
        />
      ))}
    </div>
  );
}
