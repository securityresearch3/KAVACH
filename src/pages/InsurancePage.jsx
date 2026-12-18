// Kavach — Mediclaim: your family's policies + their cashless hospital lists, matched to hospitals near you.
// Location is shared with "Police & hospitals" (same PIN code / place).
import { useEffect, useMemo, useState } from 'react';
import { useNearby, PinSearch } from './NearbyHelpPage.jsx';
import {
  listPolicies, savePolicy, deletePolicy, listNetwork, replaceNetwork,
  parseCsv, detectColumns, rowsToHospitals, matchCashless,
} from '../data/insuranceStore.js';

const FIELDS = ['name', 'address', 'city', 'district', 'state', 'pincode', 'phone', 'type', 'lat', 'lon'];
const LABELS = { name: 'Hospital name', address: 'Address', city: 'City', district: 'District', state: 'State',
  pincode: 'PIN code', phone: 'Phone', type: 'Type', lat: 'Latitude', lon: 'Longitude' };
const dirUrl = (x) => (x.lat != null
  ? `https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lon}`
  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${x.name} ${x.address || ''} ${x.city || ''}`)}`);
const who = (p) => (p.members?.length ? p.members.join(', ') : p.insurer);

function useInsurance() {
  const [policies, setPolicies] = useState([]);
  const [networks, setNetworks] = useState({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const ps = await listPolicies();
        const nets = {};
        for (const p of ps) nets[p.id] = await listNetwork(p.id);
        if (live) { setPolicies(ps.sort((a, b) => a.createdAt - b.createdAt)); setNetworks(nets); }
      } finally { if (live) setReady(true); }
    };
    load();
    window.addEventListener('kavach:insurance-changed', load);
    return () => { live = false; window.removeEventListener('kavach:insurance-changed', load); };
  }, []);
  return { policies, networks, ready };
}

function useCashless() {
  const near = useNearby();
  const ins = useInsurance();
  const result = useMemo(() => matchCashless({
    place: near.place, nearby: near.data?.hospitals || [], networks: ins.networks, policies: ins.policies,
  }), [near.place, near.data, ins.networks, ins.policies]);
  return { ...near, ...ins, ...result };
}

function Badges({ cashless }) {
  if (!cashless.length) return <span className="ins-badge none">Not on your lists</span>;
  return cashless.map((c) => (
    <span key={c.policy.id} className={`ins-badge ok${c.sure ? '' : ' maybe'}`} title={c.sure ? 'Matched on name and location' : 'Name matches — confirm with the insurer'}>
      Cashless · {who(c.policy)}{c.sure ? '' : ' ?'}
    </span>
  ));
}

// Best pick per policy: nearest mapped hospital that matched, else first in-area list entry
function bestPerPolicy(policies, nearby, inArea) {
  return policies.map((p) => {
    const m = nearby.find((h) => h.cashless.some((c) => c.policy.id === p.id));
    if (m) return { policy: p, name: m.name, dist: m.dist, target: m, how: 'nearest on map' };
    const a = inArea.find((h) => h.policy.id === p.id);
    if (a) return { policy: p, name: a.name, dist: a.dist, target: a, how: a.why };
    return { policy: p, none: true };
  });
}

// ---------------- Dashboard card ----------------
export function InsuranceSummary({ onOpen }) {
  const { place, busy, policies, ready, nearby, inArea } = useCashless();
  const picks = bestPerPolicy(policies, nearby, inArea);
  const nearest = nearby[0];
  return (
    <section className="kv-card">
      <header className="kv-card-head">
        <h3>Mediclaim · cashless near you</h3>
        {onOpen && <button type="button" className="kv-open" onClick={onOpen}>Open ›</button>}
      </header>
      <div className="rp-where"><b>{place.name}</b> <span>{place.admin}</span>{busy && <span className="rp-busy"> · finding…</span>}</div>
      {ready && !policies.length ? (
        <p className="kw-muted">Add your family's mediclaim policies and import each insurer's cashless hospital list. <button type="button" className="rp-edit" onClick={onOpen}>Set up</button></p>
      ) : (
        <ul className="ins-picks">
          {picks.map((x) => (
            <li key={x.policy.id}>
              <div className="kv-label">{who(x.policy)} · {x.policy.insurer}</div>
              {x.none
                ? <div className="kw-muted">{x.policy.networkCount ? 'No cashless hospital found near here' : 'Cashless list not imported yet'}</div>
                : <div className="ins-pick"><b>{x.name}</b>
                    <span className="nh-dist">{x.dist != null ? `${x.dist.toFixed(1)} km` : x.how}</span>
                    <a href={dirUrl(x.target)} target="_blank" rel="noreferrer">Directions</a></div>}
            </li>
          ))}
        </ul>
      )}
      {nearest && (
        <p className="rp-asof">Nearest hospital overall: <b>{nearest.name}</b> ({nearest.dist.toFixed(1)} km){nearest.cashless.length ? ' — cashless for you' : ''}. In an emergency go to the nearest one and call 108.</p>
      )}
    </section>
  );
}

// ---------------- Policy form ----------------
function PolicyForm({ initial, onDone }) {
  const [f, setF] = useState(() => ({ insurer: '', planName: '', policyNumber: '', tpa: '', helpline: '', validTill: '', ...initial,
    membersText: (initial?.members || []).join(', ') }));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    if (!f.insurer.trim()) return;
    const { membersText, ...rest } = f;
    await savePolicy({ ...rest, members: membersText.split(',').map((s) => s.trim()).filter(Boolean) });
    onDone();
  }
  return (
    <form className="ins-form" onSubmit={submit}>
      <label>Insurer*<input value={f.insurer} onChange={set('insurer')} placeholder="e.g. Star Health" required /></label>
      <label>Plan<input value={f.planName} onChange={set('planName')} placeholder="Plan name" /></label>
      <label>Covers<input value={f.membersText} onChange={set('membersText')} placeholder="Names, comma separated" /></label>
      <label>Policy no.<input value={f.policyNumber} onChange={set('policyNumber')} /></label>
      <label>TPA<input value={f.tpa} onChange={set('tpa')} placeholder="If any" /></label>
      <label>Cashless helpline<input value={f.helpline} onChange={set('helpline')} /></label>
      <label>Valid till<input type="date" value={f.validTill} onChange={set('validTill')} /></label>
      <div className="ins-actions"><button type="submit">Save policy</button><button type="button" onClick={onDone}>Cancel</button></div>
    </form>
  );
}

// ---------------- CSV import with column check ----------------
function ImportList({ policy, onDone }) {
  const [rows, setRows] = useState(null);
  const [det, setDet] = useState(null);
  const [map, setMap] = useState({});
  const [msg, setMsg] = useState('');
  async function pick(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) { setMsg('Please save the Excel/PDF list as CSV first (File → Save As → CSV).'); return; }
    const r = parseCsv(await file.text());
    const d = detectColumns(r);
    setRows(r); setDet(d); setMap(d.map); setMsg('');
  }
  const preview = useMemo(() => (rows && det ? rowsToHospitals(rows, det.headerRow, map) : []), [rows, det, map]);
  async function save() {
    if (map.name == null) { setMsg('Choose which column has the hospital name.'); return; }
    await replaceNetwork(policy.id, preview);
    onDone(`Imported ${preview.length} hospitals for ${policy.insurer}.`);
  }
  return (
    <div className="ins-import">
      <p className="kw-muted">Import the cashless (network) hospital list for <b>{policy.insurer}</b>. Download it from the insurer's or TPA's website/app, save it as CSV, then choose it here. Importing again replaces the old list.</p>
      <input type="file" accept=".csv,.tsv,.txt" onChange={pick} />
      {msg && <p className="kw-err">{msg}</p>}
      {det && (
        <>
          <div className="ins-map">
            {FIELDS.map((k) => (
              <label key={k}>{LABELS[k]}
                <select value={map[k] ?? ''} onChange={(e) => setMap({ ...map, [k]: e.target.value === '' ? undefined : Number(e.target.value) })}>
                  <option value="">— not in file —</option>
                  {det.headers.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p className="kw-muted">{preview.length} hospitals found. First rows:</p>
          <table className="cs-table"><tbody>
            {preview.slice(0, 4).map((h) => <tr key={h.id}><td>{h.name}</td><td>{h.city || h.district}</td><td>{h.pincode}</td></tr>)}
          </tbody></table>
          <div className="ins-actions"><button type="button" onClick={save}>Save {preview.length} hospitals</button><button type="button" onClick={() => onDone()}>Cancel</button></div>
        </>
      )}
      {!det && <div className="ins-actions"><button type="button" onClick={() => onDone()}>Cancel</button></div>}
    </div>
  );
}

// ---------------- Dedicated page ----------------
export default function InsurancePage() {
  const { place, setPlace, busy, err, policies, nearby, inArea } = useCashless();
  const [editing, setEditing] = useState(null); // policy object or {} for new
  const [importing, setImporting] = useState(null);
  const [note, setNote] = useState('');
  const picks = bestPerPolicy(policies, nearby, inArea);

  return (
    <main className="kv-page nh-page">
      <section className="kv-card">
        <header className="kv-card-head">
          <h3>Family mediclaim policies</h3>
          {!editing && <button type="button" className="kv-open" onClick={() => setEditing({})}>+ Add policy</button>}
        </header>
        {note && <p className="kw-muted">{note}</p>}
        {editing && <PolicyForm initial={editing} onDone={() => setEditing(null)} />}
        {importing && <ImportList policy={importing} onDone={(m) => { setImporting(null); if (m) setNote(m); }} />}
        {!policies.length && !editing && <p className="kw-muted">No policies yet. Add one for each family member's mediclaim, then import its cashless hospital list.</p>}
        <div className="ins-policies">
          {policies.map((p) => (
            <div key={p.id} className="rp-person">
              <div className="kv-label">{who(p)}</div>
              <div className="rp-name">{p.insurer}</div>
              <div className="rp-meta">{[p.planName, p.tpa && `TPA ${p.tpa}`, p.validTill && `valid till ${p.validTill}`].filter(Boolean).join(' · ')}</div>
              {p.helpline && <div className="rp-meta">Cashless helpline: <a href={`tel:${p.helpline}`} target="_blank" rel="noreferrer">{p.helpline}</a></div>}
              <div className="rp-seat">{p.networkCount ? `${p.networkCount} cashless hospitals imported` : 'Cashless list not imported'}</div>
              <div className="ins-actions">
                <button type="button" onClick={() => { setEditing(null); setImporting(p); }}>Import list</button>
                <button type="button" onClick={() => { setImporting(null); setEditing(p); }}>Edit</button>
                <button type="button" onClick={() => { if (confirm(`Delete ${p.insurer} and its hospital list?`)) deletePolicy(p.id); }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="kv-card">
        <header className="kv-card-head"><h3>Cashless hospitals near you</h3></header>
        <PinSearch onPick={setPlace} />
        <div className="rp-where"><b>{place.name}</b> <span>{place.admin}</span>{busy && <span className="rp-busy"> · finding…</span>}</div>
        {err && <p className="kw-err">{err}</p>}
        {policies.length > 0 && (
          <ul className="ins-picks">
            {picks.map((x) => (
              <li key={x.policy.id}>
                <div className="kv-label">Best for {who(x.policy)} · {x.policy.insurer}</div>
                {x.none ? <div className="kw-muted">None found near here on this list</div>
                  : <div className="ins-pick"><b>{x.name}</b><span className="nh-dist">{x.dist != null ? `${x.dist.toFixed(1)} km` : x.how}</span>
                      <a href={dirUrl(x.target)} target="_blank" rel="noreferrer">Directions</a></div>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="nh-cols">
        <section className="kv-card">
          <header className="kv-card-head"><h3>Nearest hospitals</h3><span className="kv-tag">from the map</span></header>
          {!nearby.length && <p className="kw-muted">No hospitals found on the map near here.</p>}
          <ul className="nh-list">
            {nearby.slice(0, 12).map((h) => (
              <li key={h.id}>
                <i className="nh-ico hospital" aria-hidden="true" />
                <div className="nh-main"><div className="nh-name">{h.name}</div><div className="ins-badges"><Badges cashless={h.cashless} /></div></div>
                <div className="nh-side"><span className="nh-dist">{h.dist.toFixed(1)} km</span><a href={dirUrl(h)} target="_blank" rel="noreferrer">Directions</a></div>
              </li>
            ))}
          </ul>
          <p className="rp-asof">"Cashless ?" means the name matches but the location couldn't be confirmed — check with the insurer.</p>
        </section>
        <section className="kv-card">
          <header className="kv-card-head"><h3>From your cashless lists</h3><span className="kv-tag">this area</span></header>
          {!inArea.length && <p className="kw-muted">{policies.some((p) => p.networkCount) ? 'No listed hospital matches this PIN code or city. Try searching by PIN code.' : 'Import a cashless list to see hospitals here.'}</p>}
          <ul className="nh-list">
            {inArea.slice(0, 30).map((h) => (
              <li key={h.id}>
                <i className="nh-ico hospital" aria-hidden="true" />
                <div className="nh-main"><div className="nh-name">{h.name}</div>
                  <div className="nh-addr">{[h.address, h.city, h.pincode].filter(Boolean).join(', ')}</div>
                  <div className="ins-badges"><span className="ins-badge ok">Cashless · {who(h.policy)}</span></div></div>
                <div className="nh-side"><span className="nh-dist">{h.dist != null ? `${h.dist.toFixed(1)} km` : h.why}</span>
                  {h.phone && <a href={`tel:${h.phone.split(/[;,/]/)[0].trim()}`} target="_blank" rel="noreferrer">Call</a>}
                  <a href={dirUrl(h)} target="_blank" rel="noreferrer">Directions</a></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="rp-asof" style={{ textAlign: 'center' }}>Policies and lists are stored on this computer for now. Always confirm cashless approval with your insurer or TPA before admission, except in an emergency.</p>
    </main>
  );
}
