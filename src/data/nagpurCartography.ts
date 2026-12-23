import type { LatLngTuple } from '../types/parking.ts';

/**
 * Nagpur, Maharashtra, India geographic boundaries and defaults.
 * Aligned strictly with backend app/core/constants.py WGS84 bounds.
 */
export const NAGPUR_CITY_LABEL = 'Nagpur, MH';
export const NAGPUR_COORDS_LABEL = '21.1458° N';
export const NAGPUR_COORDS_FULL = '21.1458° N · 79.0882° E';

export const NAGPUR_CENTER_LAT = 21.1458;
export const NAGPUR_CENTER_LNG = 79.0882;

export const NAGPUR_MIN_LAT = 20.95;
export const NAGPUR_MAX_LAT = 21.3;
export const NAGPUR_MIN_LNG = 78.9;
export const NAGPUR_MAX_LNG = 79.25;

export const DESKTOP_MAP_CENTER: LatLngTuple = [NAGPUR_CENTER_LAT, NAGPUR_CENTER_LNG];
export const MOBILE_MAP_CENTER: LatLngTuple = [NAGPUR_CENTER_LAT, NAGPUR_CENTER_LNG];

export const MAP_BOUNDS: [LatLngTuple, LatLngTuple] = [
  [NAGPUR_MIN_LAT, NAGPUR_MIN_LNG],
  [NAGPUR_MAX_LAT, NAGPUR_MAX_LNG],
];

export const DEFAULT_DESKTOP_ZOOM = 13.5;
export const DEFAULT_MOBILE_ZOOM = 13;

export function isWithinNagpurBounds(lat: number, lng: number): boolean {
  return (
    lat >= NAGPUR_MIN_LAT &&
    lat <= NAGPUR_MAX_LAT &&
    lng >= NAGPUR_MIN_LNG &&
    lng <= NAGPUR_MAX_LNG
  );
}
