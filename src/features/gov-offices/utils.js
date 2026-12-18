// Small helpers shared by the card and the page.

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function formatKm(km) {
  if (km == null || Number.isNaN(km)) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export function buildAddress(tags = {}) {
  if (tags['addr:full']) return tags['addr:full'];
  const parts = [
    [tags['addr:housenumber'], tags['addr:housename']].filter(Boolean).join(' '),
    tags['addr:street'],
    tags['addr:place'],
    tags['addr:suburb'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:district'],
    tags['addr:state'],
    tags['addr:postcode'],
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean);
  return [...new Set(parts)].join(', ');
}

export function pickPhone(tags = {}) {
  return tags.phone || tags['contact:phone'] || tags['phone:mobile'] || tags['contact:mobile'] || '';
}

export function pickWebsite(tags = {}) {
  const w = tags.website || tags['contact:website'] || tags.url || '';
  if (!w) return '';
  return /^https?:\/\//i.test(w) ? w : `https://${w}`;
}

export function directionsUrl(lat, lon) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
}

export function osmUrl(osmType, osmId) {
  return `https://www.openstreetmap.org/${osmType}/${osmId}`;
}

export function coordsText(lat, lon) {
  return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
}

export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the old method */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function getMyLocation(timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location is not available here. Search a place or click the map instead.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () =>
        reject(
          new Error('Could not get your location on this computer. Search a place or PIN, or click the map instead.'),
        ),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 },
    );
  });
}

export function sameSpot(a, b) {
  return a && b && Math.abs(a.lat - b.lat) < 1e-7 && Math.abs(a.lon - b.lon) < 1e-7;
}
