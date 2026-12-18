import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { TILE_STYLES } from './config.js';
import { TYPE_BY_ID } from './officeTypes.js';

const RING_STYLE = { color: '#39c2d2', weight: 1.2, opacity: 0.8, fillColor: '#39c2d2', fillOpacity: 0.05, dashArray: '4 6' };

function markerStyle(color, selected) {
  return selected
    ? { radius: 10, color: '#ffffff', weight: 3, fillColor: color, fillOpacity: 1 }
    : { radius: 6.5, color: '#04070b', weight: 1.5, fillColor: color, fillOpacity: 0.95 };
}

export default function MapView({ center, radiusKm, offices, selectedKey, onSelect, onMapClick, tileStyle = 'dark' }) {
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const layers = useRef(null);
  const cb = useRef({});
  cb.current = { onSelect, onMapClick };

  // Create the map once.
  useEffect(() => {
    const style = TILE_STYLES[tileStyle] || TILE_STYLES.dark;
    const map = L.map(elRef.current, { zoomControl: true, worldCopyJump: true, preferCanvas: true });
    map.setView([center.lat, center.lon], 12);
    const tiles = L.tileLayer(style.url, {
      attribution: style.attribution,
      subdomains: style.subdomains,
      maxZoom: 19,
    }).addTo(map);
    const markers = L.layerGroup().addTo(map);
    const ring = L.circle([center.lat, center.lon], { ...RING_STYLE, radius: radiusKm * 1000, interactive: false }).addTo(map);
    const pin = L.marker([center.lat, center.lon], {
      icon: L.divIcon({ className: 'kgo-center-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      interactive: false,
      keyboard: false,
    }).addTo(map);
    map.on('click', (e) => cb.current.onMapClick?.(e.latlng.lat, e.latlng.lng));

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(elRef.current);

    mapRef.current = map;
    layers.current = { tiles, markers, ring, pin, byKey: new Map(), style: tileStyle };
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layers.current = null;
    };
  }, []);

  // Tile style.
  useEffect(() => {
    const ly = layers.current;
    if (!ly || ly.style === tileStyle) return;
    const style = TILE_STYLES[tileStyle] || TILE_STYLES.dark;
    ly.tiles.setUrl(style.url);
    ly.tiles.options.subdomains = style.subdomains;
    ly.style = tileStyle;
  }, [tileStyle]);

  // Search centre and radius.
  useEffect(() => {
    const map = mapRef.current;
    const ly = layers.current;
    if (!map || !ly) return;
    const ll = [center.lat, center.lon];
    ly.ring.setLatLng(ll);
    ly.ring.setRadius(radiusKm * 1000);
    ly.pin.setLatLng(ll);
    map.fitBounds(ly.ring.getBounds(), { padding: [18, 18], animate: true });
  }, [center.lat, center.lon, radiusKm]);

  // Office markers.
  useEffect(() => {
    const ly = layers.current;
    if (!ly) return;
    ly.markers.clearLayers();
    ly.byKey.clear();
    for (const o of offices) {
      const type = TYPE_BY_ID[o.typeIds[0]];
      const color = type?.color || '#39c2d2';
      const m = L.circleMarker([o.lat, o.lon], { ...markerStyle(color, false), bubblingMouseEvents: false });
      m.bindTooltip(o.name || `Unnamed ${type?.short || 'office'}`, { direction: 'top', offset: [0, -6], className: 'kgo-tip' });
      m.on('click', () => cb.current.onSelect?.(o.key));
      m.addTo(ly.markers);
      ly.byKey.set(o.key, { m, color });
    }
  }, [offices]);

  // Highlight the selected office.
  useEffect(() => {
    const map = mapRef.current;
    const ly = layers.current;
    if (!map || !ly) return;
    for (const [key, { m, color }] of ly.byKey) {
      const sel = key === selectedKey;
      m.setStyle(markerStyle(color, sel));
      if (sel) {
        m.bringToFront();
        if (!map.getBounds().pad(-0.1).contains(m.getLatLng())) map.panTo(m.getLatLng(), { animate: true });
      }
    }
  }, [selectedKey, offices]);

  return <div ref={elRef} className="kgo-map" role="application" aria-label="Map of government offices" />;
}
