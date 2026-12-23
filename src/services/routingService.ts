import { NAGPUR_CENTER_LAT, NAGPUR_CENTER_LNG, isWithinNagpurBounds } from '../data/nagpurCartography.ts';
import type { DemoRouteOption, LatLngTuple, ParkingZone } from '../types/parking.ts';

export type GpsPermissionState =
  | 'idle'
  | 'locating'
  | 'granted'
  | 'denied'
  | 'outside-nagpur'
  | 'unavailable';

export interface RouteFetchResult {
  source: 'local-vector';
  routes: DemoRouteOption[];
  warning: string | null;
}

function haversineMeters(a: LatLngTuple, b: LatLngTuple): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return Math.round(2 * earthRadius * Math.asin(Math.sqrt(h)));
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Compute zero-cost Nagpur vector approach previews locally without calling paid Routes APIs.
 * Turn-by-turn navigation opens directly in Google Maps via URL parameters.
 */
export function computeNagpurApproachOptions(
  origin: LatLngTuple,
  zone: ParkingZone,
  reversed = false
): RouteFetchResult {
  const start = reversed ? zone.coordinates : origin;
  const end = reversed ? origin : zone.coordinates;
  const directMeters = haversineMeters(start, end);
  const estRoadMeters = Math.round(directMeters * 1.24);
  const distText = formatDistance(estRoadMeters);
  const minsEst = Math.max(2, Math.round(estRoadMeters / 360));

  return {
    source: 'local-vector',
    routes: [
      {
        id: 'fastest',
        title: 'Nagpur Driving Approach',
        shortTitle: 'Approach',
        tag: 'GOOGLE MAPS',
        eta: `~${minsEst} min est`,
        distance: distText,
        via: `Via Nagpur arterial corridor (${zone.locality})`,
        shortVia: zone.locality,
        note: 'Click Get Directions to open turn-by-turn driving navigation in Google Maps.',
        shortNote: 'Launch Google Maps for live turn-by-turn directions',
        path: [start, end],
        maneuverDistance: distText,
        maneuverInstruction: reversed
          ? `Return toward ${origin[0].toFixed(4)}° N, ${origin[1].toFixed(4)}° E`
          : `Drive toward ${zone.title} (${zone.address})`,
        avoidTollsCompatible: true,
        wideEntryCompatible: zone.covered || zone.category !== 'ON_STREET_CURB',
      },
    ],
    warning: null,
  };
}

export function requestNagpurGpsLocation(): Promise<{
  status: GpsPermissionState;
  coords: LatLngTuple | null;
  message: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve({
      status: 'unavailable',
      coords: null,
      message:
        'Browser geolocation is not supported on this device. Using Nagpur Zero Mile anchor.',
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (isWithinNagpurBounds(lat, lng)) {
          resolve({
            status: 'granted',
            coords: [lat, lng],
            message: `GPS active (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`,
          });
        } else {
          resolve({
            status: 'outside-nagpur',
            coords: [NAGPUR_CENTER_LAT, NAGPUR_CENTER_LNG],
            message:
              'Your GPS location is outside Nagpur service bounds. Anchored to Nagpur Zero Mile (21.1458° N, 79.0882° E).',
          });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({
            status: 'denied',
            coords: null,
            message:
              'Location permission denied. Using Nagpur Zero Mile anchor until permission is enabled.',
          });
        } else {
          resolve({
            status: 'unavailable',
            coords: null,
            message: 'GPS signal unavailable. Using Nagpur Zero Mile anchor.',
          });
        }
      },
      { enableHighAccuracy: false, timeout: 4500, maximumAge: 60000 }
    );
  });
}
