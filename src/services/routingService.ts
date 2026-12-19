import { NAGPUR_CENTER_LAT, NAGPUR_CENTER_LNG, isWithinNagpurBounds } from '@/data/nagpurCartography';
import type { DemoRouteOption, LatLngTuple, ParkingZone } from '@/types/parking';

export type GpsPermissionState =
  | 'idle'
  | 'locating'
  | 'granted'
  | 'denied'
  | 'outside-nagpur'
  | 'unavailable';

export interface RouteFetchResult {
  source: 'osrm' | 'geodesic-fallback';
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

function formatEta(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins} min`;
}

export async function fetchNagpurOsrmRoutes(
  origin: LatLngTuple,
  zone: ParkingZone,
  reversed = false
): Promise<RouteFetchResult> {
  const start = reversed ? zone.coordinates : origin;
  const end = reversed ? origin : zone.coordinates;

  const url = `https://router.project-osrm.org/route/v1/driving/${start[1].toFixed(
    6
  )},${start[0].toFixed(6)};${end[1].toFixed(6)},${end[0].toFixed(
    6
  )}?overview=full&geometries=geojson&alternatives=true`;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`OSRM routing returned HTTP ${response.status}.`);
    }
    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{
        distance: number;
        duration: number;
        geometry?: { coordinates?: Array<[number, number]> };
      }>;
    };

    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('No drivable OSRM route returned for Nagpur coordinates.');
    }

    const mapped: DemoRouteOption[] = data.routes.slice(0, 3).map((r, idx) => {
      const path: LatLngTuple[] = (r.geometry?.coordinates ?? []).map(
        ([lng, lat]) => [lat, lng]
      );
      const distMeters = Math.round(r.distance);
      const distText = formatDistance(distMeters);
      const etaText = formatEta(r.duration);
      const ids: Array<DemoRouteOption['id']> = ['fastest', 'alternative', 'shortest'];
      const routeId = ids[idx] ?? 'fastest';

      return {
        id: routeId,
        title: idx === 0 ? 'Primary Road Route' : `Alternative Route ${idx}`,
        shortTitle: idx === 0 ? 'Primary' : `Alt ${idx}`,
        tag: 'OSRM OSM',
        eta: etaText,
        distance: distText,
        via: `Via OpenStreetMap road network (${zone.locality})`,
        shortVia: zone.locality,
        note: 'OpenStreetMap driving path without live traffic.',
        shortNote: 'OSM road estimate · open Maps for traffic',
        path: path.length >= 2 ? path : [start, end],
        maneuverDistance: distText,
        maneuverInstruction: reversed
          ? `Return to ${origin[0].toFixed(4)}° N, ${origin[1].toFixed(4)}° E`
          : `Head toward ${zone.title} (${zone.address})`,
        avoidTollsCompatible: true,
        wideEntryCompatible: zone.covered || zone.category !== 'ON_STREET_CURB',
      };
    });

    return {
      source: 'osrm',
      routes: mapped,
      warning: null,
    };
  } catch {
    const fallbackMeters = haversineMeters(start, end);
    const distText = formatDistance(fallbackMeters);
    return {
      source: 'geodesic-fallback',
      routes: [
        {
          id: 'fastest',
          title: 'Direct Geodesic Reference',
          shortTitle: 'Direct',
          tag: 'GEODESIC',
          eta: `${Math.max(2, Math.round(fallbackMeters / 350))} min est`,
          distance: distText,
          via: `Straight-line Nagpur vector to ${zone.locality}`,
          shortVia: zone.locality,
          note: 'OpenStreetMap router unavailable; launch Google Maps or OSM for turn-by-turn roads.',
          shortNote: 'Geodesic fallback · launch Maps for turn-by-turn',
          path: [start, end],
          maneuverDistance: distText,
          maneuverInstruction: `Navigate via external map app to ${zone.title}`,
          avoidTollsCompatible: true,
          wideEntryCompatible: true,
        },
      ],
      warning:
        'OpenStreetMap road routing server is currently unreachable. Showing direct geodesic line — use Google Maps or OpenStreetMap for turn-by-turn directions.',
    };
  } finally {
    window.clearTimeout(timeout);
  }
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
      message: 'Browser geolocation is not supported on this device. Using Nagpur Zero Mile anchor.',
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
            message:
              'GPS signal unavailable. Using Nagpur Zero Mile anchor.',
          });
        }
      },
      { enableHighAccuracy: false, timeout: 4500, maximumAge: 60000 }
    );
  });
}
