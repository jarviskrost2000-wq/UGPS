// stuff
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

export function calculateDistance(a, b) {

    const R = 6371000;

    const toRadians = value =>
        value * Math.PI / 180;

    const dLat = toRadians(b.latitude - a.latitude);

    const dLng = toRadians(b.longitude - a.longitude);

    const lat1 = toRadians(a.latitude);

    const lat2 = toRadians(b.latitude);

    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1) *
        Math.cos(lat2) *
        Math.sin(dLng / 2) ** 2;

    return 2 * R * Math.asin(Math.sqrt(h));

}