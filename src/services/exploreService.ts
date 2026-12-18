import {
  ALL_CATALOG_ZONES,
  BENGALURU_ZONES,
  INITIAL_ALERTS,
} from '@/data/bengaluruZones';
import type { ParkingZone, TelemetryAlert } from '@/types/parking';

export function getExploreZones(): ParkingZone[] {
  return BENGALURU_ZONES;
}

export function getCatalogZones(): ParkingZone[] {
  return ALL_CATALOG_ZONES;
}

export function getTelemetryAlerts(): TelemetryAlert[] {
  return INITIAL_ALERTS;
}
