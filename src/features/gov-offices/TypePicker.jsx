import { OFFICE_TYPES } from './officeTypes.js';

export default function TypePicker({ selected, counts, loading, onToggle, onDefaults, onClear }) {
  return (
    <div className="kgo-chips" role="group" aria-label="Office types">
      {OFFICE_TYPES.map((t) => {
        const on = selected.includes(t.id);
        const c = counts[t.id];
        return (
          <button
            key={t.id}
            type="button"
            className={'kgo-chip' + (on ? ' on' : '')}
            style={{ '--c': t.color }}
            aria-pressed={on}
            onClick={() => onToggle(t.id)}
          >
            <i className="kgo-dot" />
            {t.label}
            {on && <span className="kgo-count">{c == null ? (loading ? '…' : '') : c}</span>}
          </button>
        );
      })}
      <span className="kgo-chip-actions">
        <button type="button" className="kgo-link" onClick={onDefaults}>
          Defaults
        </button>
        <button type="button" className="kgo-link" onClick={onClear}>
          Clear
        </button>
      </span>
    </div>
  );
}
