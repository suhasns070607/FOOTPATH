export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  if (
    lat1 == null ||
    lng1 == null ||
    lat2 == null ||
    lng2 == null ||
    Number.isNaN(Number(lat1)) ||
    Number.isNaN(Number(lng1)) ||
    Number.isNaN(Number(lat2)) ||
    Number.isNaN(Number(lng2))
  ) {
    return Infinity;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findNearestWard(lat, lng, wards = []) {
  if (!wards.length || lat == null || lng == null) return null;
  let closest = wards[0];
  let minDistance = Infinity;
  for (const ward of wards) {
    const dist = haversineDistanceMeters(lat, lng, ward.centerLat, ward.centerLng);
    if (dist < minDistance) {
      minDistance = dist;
      closest = ward;
    }
  }
  return closest;
}

export function formatDistance(meters) {
  if (!Number.isFinite(meters)) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

const STREET_SNIPPETS = [
  '100 Feet Road',
  '12th Main Road',
  '80 Feet Road',
  'CMH Road',
  'Outer Ring Road Service Lane',
  'Sampige Road',
  '4th Block Cross',
  'DB Sandra Main Road',
  'Church Street',
  'Residency Road',
  'Bull Temple Road',
  '27th Main Road',
];

export async function reverseGeocode(lat, lng, fallbackWardName = 'Bengaluru') {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      if (data?.display_name) {
        return data.display_name.split(',').slice(0, 3).join(', ').trim();
      }
    }
  } catch {
    // Offline or Nominatim rate limit: fall back to deterministic Bengaluru address
  }
  const idx = Math.abs(Math.round((Number(lat) * 1000 + Number(lng) * 1000))) % STREET_SNIPPETS.length;
  return `Near ${STREET_SNIPPETS[idx]}, ${fallbackWardName}, Bengaluru`;
}
