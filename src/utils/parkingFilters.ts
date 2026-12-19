import type {
  LatLngTuple,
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

    if (options.filter === 'open') {
      if (zone.backendStatus !== 'AVAILABLE' || !zone.legallyVerified) {
        return false;
      }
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

    const haystack =
      `${zone.title} ${zone.locality} ${zone.address} ${zone.legalAuthority} ${zone.note}`.toLowerCase();
    return haystack.includes(query);
  });
}

export function countOpenBays(zones: ParkingZone[]): number {
  return zones.reduce((total, zone) => {
    if (
      zone.backendStatus === 'AVAILABLE' &&
      zone.legallyVerified &&
      typeof zone.availableBays === 'number'
    ) {
      return total + zone.availableBays;
    }
    return total;
  }, 0);
}

export function buildGoogleMapsDirectionsUrl(
  zone: ParkingZone,
  origin?: LatLngTuple | null
): string {
  const [destLat, destLng] = zone.coordinates;
  const originParam = origin
    ? `&origin=${origin[0].toFixed(6)},${origin[1].toFixed(6)}`
    : '';
  return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${destLat.toFixed(6)},${destLng.toFixed(6)}&travelmode=driving`;
}

export function buildOpenStreetMapDirectionsUrl(
  zone: ParkingZone,
  origin?: LatLngTuple | null
): string {
  const [destLat, destLng] = zone.coordinates;
  if (origin) {
    return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${origin[0].toFixed(6)}%2C${origin[1].toFixed(6)}%3B${destLat.toFixed(6)}%2C${destLng.toFixed(6)}`;
  }
  return `https://www.openstreetmap.org/?mlat=${destLat.toFixed(6)}&mlon=${destLng.toFixed(6)}#map=17/${destLat.toFixed(6)}/${destLng.toFixed(6)}`;
}
