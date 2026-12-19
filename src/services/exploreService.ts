import {
  fetchNagpurZoneDetail,
  fetchNagpurZones,
  fetchSavedNagpurZones,
  mapBackendLocationToParkingZone,
  type ParkingZonesQueryParams,
} from '@/services/parkingApi';
import type { LatLngTuple, ParkingZone, TelemetryAlert } from '@/types/parking';

export async function loadNagpurZones(
  params: ParkingZonesQueryParams = {},
  referencePoint?: LatLngTuple | null
): Promise<ParkingZone[]> {
  const raw = await fetchNagpurZones(params);
  return raw.map((loc) => mapBackendLocationToParkingZone(loc, referencePoint));
}

export async function loadNagpurZoneById(
  locationId: string,
  referencePoint?: LatLngTuple | null
): Promise<ParkingZone> {
  const raw = await fetchNagpurZoneDetail(locationId);
  return mapBackendLocationToParkingZone(raw, referencePoint);
}

export async function loadSavedNagpurZones(
  referencePoint?: LatLngTuple | null
): Promise<ParkingZone[]> {
  const raw = await fetchSavedNagpurZones();
  return raw.map((loc) => mapBackendLocationToParkingZone(loc, referencePoint));
}

export function deriveNagpurAlerts(zones: ParkingZone[]): TelemetryAlert[] {
  const alerts: TelemetryAlert[] = [];
  for (const zone of zones) {
    if (zone.status === 'unknown' || zone.isStale) {
      alerts.push({
        id: `stale-${zone.id}`,
        zoneId: zone.id,
        title: `${zone.title} · Status UNKNOWN`,
        detail: zone.savedWarning || 'Telemetry expired or unverified.',
        timestamp: zone.verifiedAgo,
        severity: 'warning',
      });
    } else if (zone.status === 'restricted' || zone.status === 'temporarily_claimed') {
      alerts.push({
        id: `restrict-${zone.id}`,
        zoneId: zone.id,
        title: `${zone.title} · ${zone.badgeLabel}`,
        detail: zone.savedWarning || 'Restricted zone.',
        timestamp: zone.verifiedAgo,
        severity: 'warning',
      });
    } else if (zone.status === 'available') {
      alerts.push({
        id: `avail-${zone.id}`,
        zoneId: zone.id,
        title: `${zone.title} · ${zone.desktopMarkerLabel}`,
        detail: `${zone.locality} · ${zone.shortAuthority}`,
        timestamp: zone.verifiedAgo,
        severity: 'info',
      });
    }
    if (alerts.length >= 6) break;
  }
  return alerts;
}
