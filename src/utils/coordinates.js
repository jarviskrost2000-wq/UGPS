export function isValidCoordinate(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

// Haversine distance in meters between two { latitude, longitude } points
export function calculateDistance(a, b) {
  const R = 6371000;
  const toRadians = (value) => (value * Math.PI) / 180;

  const dLat = toRadians(b.latitude - a.latitude);
  const dLng = toRadians(b.longitude - a.longitude);

  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(h));
}

// Returns the center [lng, lat] of any GeoJSON feature
export function getFeatureCenter(feature) {
  const { type, coordinates } = feature.geometry;

  if (type === 'Point') {
    return coordinates;
  }

  if (type === 'LineString') {
    const mid = Math.floor(coordinates.length / 2);
    return coordinates[mid];
  }

  if (type === 'Polygon') {
    const ring = coordinates[0];
    if (!ring || !ring.length) return [8.340589, 4.952711];

    let sumLng = 0;
    let sumLat = 0;
    const count = ring.length - 1 || ring.length;

    for (let i = 0; i < count; i++) {
      sumLng += ring[i][0];
      sumLat += ring[i][1];
    }

    return [sumLng / count, sumLat / count];
  }

  return [8.340589, 4.952711];
}

// Shortest distance (meters) from point [lng, lat] to a polyline [[lng, lat], ...]
export function distanceToPolyline(pointLngLat, coords) {
  if (!coords || coords.length === 0) return Infinity;
  if (coords.length === 1) {
    return calculateDistance(
      { latitude: pointLngLat[1], longitude: pointLngLat[0] },
      { latitude: coords[0][1], longitude: coords[0][0] }
    );
  }

  let minDist = Infinity;
  const pLat = pointLngLat[1];
  const pLng = pointLngLat[0];

  for (let i = 0; i < coords.length - 1; i++) {
    const a = coords[i];
    const b = coords[i + 1];

    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lenSq = dx * dx + dy * dy;

    let t = 0;
    if (lenSq > 0) {
      t = ((pLng - a[0]) * dx + (pLat - a[1]) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
    }

    const closestLng = a[0] + t * dx;
    const closestLat = a[1] + t * dy;

    const d = calculateDistance(
      { latitude: pLat, longitude: pLng },
      { latitude: closestLat, longitude: closestLng }
    );

    if (d < minDist) minDist = d;
  }

  return minDist;
}
