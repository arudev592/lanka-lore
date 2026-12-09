/**
 * Sri Lanka geographic bounds, simplified coastline polygon (GeoJSON [lng, lat]),
 * and regional place-name helper for pin placement.
 */

export const SRI_LANKA_CENTER = [7.8731, 80.7718];
export const SRI_LANKA_DEFAULT_ZOOM = 8;

// Generous bounds around Sri Lanka + immediate coastal waters
export const SRI_LANKA_MAX_BOUNDS = [
  [5.35, 78.85],
  [10.35, 82.65]
];

// Accurate simplified coastline polygon of Sri Lanka ([lng, lat] pairs, closed ring)
export const SRI_LANKA_OUTLINE = [
  [80.22, 9.83],  // Point Pedro (Northern tip)
  [80.38, 9.68],
  [80.52, 9.52],
  [80.82, 9.27],  // Mullaitivu
  [81.14, 8.85],
  [81.24, 8.58],  // Trincomalee
  [81.46, 8.20],
  [81.70, 7.72],  // Batticaloa
  [81.86, 7.25],  // Kalmunai / Oluvil
  [81.84, 6.84],  // Pottuvil / Arugam Bay
  [81.69, 6.53],
  [81.45, 6.29],  // Yala coast
  [81.12, 6.12],  // Hambantota
  [80.72, 5.95],  // Tangalle / Matara
  [80.54, 5.92],  // Dondra Head (Southern tip)
  [80.21, 6.03],  // Galle
  [79.99, 6.42],  // Bentota
  [79.88, 6.72],  // Panadura
  [79.84, 6.94],  // Colombo
  [79.83, 7.21],  // Negombo
  [79.81, 7.58],  // Chilaw
  [79.82, 8.03],  // Puttalam
  [79.77, 8.35],  // Kalpitiya
  [79.92, 8.65],  // Wilpattu coast
  [79.90, 8.98],  // Mannar
  [80.03, 9.25],
  [80.02, 9.55],  // Jaffna Lagoon west
  [79.88, 9.75],  // Karainagar / Jaffna
  [80.06, 9.81],
  [80.22, 9.83]
];

export const SRI_LANKA_GEOJSON = {
  type: 'Feature',
  properties: { name: 'Sri Lanka' },
  geometry: {
    type: 'Polygon',
    coordinates: [SRI_LANKA_OUTLINE]
  }
};

// Reference towns & districts for nearest-region suggestion when placing a pin
const PLACES = [
  { name: 'Colombo', province: 'Western Province', lat: 6.9271, lng: 79.8612 },
  { name: 'Negombo', province: 'Western Province', lat: 7.2008, lng: 79.8737 },
  { name: 'Kalutara', province: 'Western Province', lat: 6.5854, lng: 79.9607 },
  { name: 'Kandy', province: 'Central Province', lat: 7.2906, lng: 80.6337 },
  { name: 'Matale', province: 'Central Province', lat: 7.4675, lng: 80.6234 },
  { name: 'Nuwara Eliya', province: 'Central Province', lat: 6.9497, lng: 80.7891 },
  { name: 'Dambulla', province: 'Central Province', lat: 7.8731, lng: 80.6517 },
  { name: 'Galle', province: 'Southern Province', lat: 6.0535, lng: 80.2210 },
  { name: 'Matara', province: 'Southern Province', lat: 5.9549, lng: 80.5550 },
  { name: 'Hambantota', province: 'Southern Province', lat: 6.1429, lng: 81.1212 },
  { name: 'Tissamaharama', province: 'Southern Province', lat: 6.2800, lng: 81.2875 },
  { name: 'Jaffna', province: 'Northern Province', lat: 9.6615, lng: 80.0255 },
  { name: 'Point Pedro', province: 'Northern Province', lat: 9.8167, lng: 80.2333 },
  { name: 'Mannar', province: 'Northern Province', lat: 8.9810, lng: 79.9044 },
  { name: 'Kilinochchi', province: 'Northern Province', lat: 9.3803, lng: 80.3770 },
  { name: 'Vavuniya', province: 'Northern Province', lat: 8.7542, lng: 80.4982 },
  { name: 'Mullaitivu', province: 'Northern Province', lat: 9.2671, lng: 80.8142 },
  { name: 'Trincomalee', province: 'Eastern Province', lat: 8.5874, lng: 81.2152 },
  { name: 'Batticaloa', province: 'Eastern Province', lat: 7.7310, lng: 81.6747 },
  { name: 'Ampara', province: 'Eastern Province', lat: 7.2912, lng: 81.6724 },
  { name: 'Anuradhapura', province: 'North Central Province', lat: 8.3114, lng: 80.4037 },
  { name: 'Polonnaruwa', province: 'North Central Province', lat: 7.9403, lng: 81.0188 },
  { name: 'Kurunegala', province: 'North Western Province', lat: 7.4863, lng: 80.3647 },
  { name: 'Puttalam', province: 'North Western Province', lat: 8.0408, lng: 79.8394 },
  { name: 'Ratnapura', province: 'Sabaragamuwa Province', lat: 6.7056, lng: 80.3847 },
  { name: 'Kegalle', province: 'Sabaragamuwa Province', lat: 7.2513, lng: 80.3464 },
  { name: 'Badulla', province: 'Uva Province', lat: 6.9934, lng: 81.0550 },
  { name: 'Ella', province: 'Uva Province', lat: 6.8667, lng: 81.0466 },
  { name: 'Kataragama', province: 'Uva Province', lat: 6.4134, lng: 81.3326 },
  { name: 'Monaragala', province: 'Uva Province', lat: 6.8728, lng: 81.3507 }
];

export function suggestLocationName(lat, lng) {
  let closest = PLACES[0];
  let bestDist = Infinity;

  for (const place of PLACES) {
    const dLat = lat - place.lat;
    const dLng = lng - place.lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      closest = place;
    }
  }

  // Roughly > 0.35 deg away (~38 km) implies off-coast or remote waters
  if (bestDist > 0.35 * 0.35) {
    return `Off the coast of ${closest.name}, Sri Lanka`;
  }
  return `${closest.name}, ${closest.province}`;
}

export function isNearSriLanka(lat, lng) {
  return lat >= 5.5 && lat <= 10.2 && lng >= 79.2 && lng <= 82.2;
}
