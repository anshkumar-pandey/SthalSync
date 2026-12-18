import type {
  ParkingZone,
  VehicleMode,
  ZoneFilterId,
} from '@/types/parking';

export function filterParkingZones(
  zones: ParkingZone[],
  options: {
    vehicle: VehicleMode;
    filter: ZoneFilterId;
    searchQuery: string;
    savedOnly?: boolean;
    savedZoneIds?: Set<string>;
  }
): ParkingZone[] {
  const query = options.searchQuery.trim().toLowerCase();

  return zones.filter((zone) => {
    if (!zone.supportedVehicles.includes(options.vehicle)) {
      return false;
    }

    if (options.savedOnly && options.savedZoneIds && !options.savedZoneIds.has(zone.id)) {
      return false;
    }

    if (options.filter === 'open' && zone.status !== 'available') {
      return false;
    }
    if (options.filter === 'legal' && !zone.legallyVerified) {
      return false;
    }
    if (options.filter === 'near' && zone.distanceMeters >= 500) {
      return false;
    }
    if (options.filter === 'covered' && !zone.covered) {
      return false;
    }

    if (!query) {
      return true;
    }

    const haystack = `${zone.title} ${zone.legalAuthority} ${zone.note}`.toLowerCase();
    return haystack.includes(query);
  });
}

export function countOpenBays(zones: ParkingZone[]): number {
  return zones.reduce((total, zone) => {
    if (zone.status === 'available' && typeof zone.availableBays === 'number') {
      return total + zone.availableBays;
    }
    return total;
  }, 0);
}

export function buildGoogleMapsDirectionsUrl(zone: ParkingZone): string {
  const [lat, lng] = zone.coordinates;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}&travelmode=driving`;
}
