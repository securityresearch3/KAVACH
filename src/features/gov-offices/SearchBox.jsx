import { useRef, useState } from 'react';
import { searchPlaces } from './geocode.js';

/** Search a place, area, taluka, district or 6-digit PIN, then pick a result. */
export default function SearchBox({ onPick, compact = false, autoPickFirst = false, placeholder }) {
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const acRef = useRef(null);

  async function submit(e) {
    e.preventDefault();
    const qy = text.trim();
    if (!qy) return;
    acRef.current?.abort();
    const ac = new AbortController();
    acRef.current = ac;
    setBusy(true);
    setMsg('');
    setResults([]);
    try {
      const found = await searchPlaces(qy, { signal: ac.signal });
      if (!found.length) {
        setMsg('No match. Try adding the district or state, for example "Haveli, Pune".');
      } else if (autoPickFirst || found.length === 1) {
        pick(found[0]);
      } else {
        setResults(found);
      }
    } catch (err) {
      if (err.name !== 'AbortError') setMsg(err.message);
    } finally {
      if (acRef.current === ac) setBusy(false);
    }
  }

  function pick(p) {
    setResults([]);
    setMsg('');
    setText(p.label);
    onPick(p);
  }

  return (
    <div className={'kgo-search' + (compact ? ' compact' : '')}>
      <form onSubmit={submit} role="search">
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder || 'Place, taluka, district or PIN code'}
          aria-label="Search a place, taluka, district or PIN code"
          onKeyDown={(e) => e.key === 'Escape' && setResults([])}
        />
        <button type="submit" disabled={busy}>
          {busy ? '…' : 'Search'}
        </button>
      </form>
      {msg && <p className="kgo-search-msg">{msg}</p>}
      {results.length > 0 && (
        <ul className="kgo-results" role="listbox">
          {results.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => pick(r)} title={r.full}>
                <span className="kgo-r-label">{r.label}</span>
                {r.kind && <span className="kgo-r-kind">{r.kind}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
