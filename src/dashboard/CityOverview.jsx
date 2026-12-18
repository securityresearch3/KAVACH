// City security page: "If I'm going to X, what has been happening there?"
// Pick a city and a time range; every section below cross-filters the others.
import { useMemo, useState } from 'react';
import { CITIES, CITY_BY_ID } from '../data/schema.js';
import { Segmented } from './parts.jsx';
import { AreaGrid, CrimeTypes, Headline, IncidentFeed, SeverityTiles, Trend } from './sections.jsx';
import { RANGES, bySeverityThenTime, inWindow } from './stats.js';

const NO_FILTERS = { severity: null, category: null, area: null };

export default function CityOverview({ incidents, now, initialCityId = 'jalgaon' }) {
  const [cityId, setCityId] = useState(initialCityId);
  const [rangeId, setRangeId] = useState('7d');
  const [filters, setFilters] = useState(NO_FILTERS);

  const city = CITY_BY_ID[cityId];
  const range = RANGES.find((r) => r.id === rangeId);

  const cityItems = useMemo(() => incidents.filter((i) => i.city === cityId), [incidents, cityId]);
  const current = useMemo(() => inWindow(cityItems, now, range.hours), [cityItems, now, range]);
  const previous = useMemo(() => inWindow(cityItems, now, range.hours, range.hours), [cityItems, now, range]);

  // Each section counts with every filter applied except its own, so you can
  // still see (and switch to) the other options in that section.
  const applyExcept = (skip) =>
    current.filter(
      (i) =>
        (skip === 'severity' || !filters.severity || i.severity === filters.severity) &&
        (skip === 'category' || !filters.category || i.category === filters.category) &&
        (skip === 'area' || !filters.area || i.area === filters.area),
    );
  const filtered = applyExcept(null);
  const previousSame = previous.filter(
    (i) => (!filters.category || i.category === filters.category) && (!filters.area || i.area === filters.area),
  );

  const toggle = (key) => (value) => setFilters((f) => ({ ...f, [key]: f[key] === value ? null : value }));
  const clear = (key) => setFilters((f) => (key === 'all' ? NO_FILTERS : { ...f, [key]: null }));
  const pickCity = (id) => {
    setCityId(id);
    setFilters(NO_FILTERS);
  };

  return (
    <div className="overview">
      <div className="ov-controls">
        <Segmented label="City" options={CITIES.map((c) => ({ id: c.id, label: c.name }))} value={cityId} onChange={pickCity} />
        <Segmented label="Time range" options={RANGES.map((r) => ({ id: r.id, label: r.label }))} value={rangeId} onChange={setRangeId} />
      </div>

      <section className="card hero">
        <div className="hero-place">
          <span className="eyebrow">{city.state}</span>
          <h2>{city.name}</h2>
        </div>
        <Headline city={city} range={range} items={applyExcept('severity')} previous={previousSame} />
        <SeverityTiles items={applyExcept('severity')} selected={filters.severity} onToggle={toggle('severity')} />
      </section>

      <div className="ov-grid">
        <CrimeTypes items={applyExcept('category')} selected={filters.category} onToggle={toggle('category')} />
        <AreaGrid city={city} items={applyExcept('area')} selected={filters.area} onToggle={toggle('area')} />
      </div>

      <Trend items={filtered} now={now} range={range} />

      <IncidentFeed key={`${cityId}-${rangeId}`} items={[...filtered].sort(bySeverityThenTime)} now={now} filters={filters} onClear={clear} />
    </div>
  );
}
