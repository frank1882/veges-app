export const STORE = {
  name: 'Veges Main Store',
  lat: -1.286389,
  lng: 36.817223,
};

export function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function deliveryFee(km) {
  if (km <= 1) return 0;
  return Math.round(50 + (km - 1) * 20);
}
