export type ZoneStatus = 'available' | 'occupied' | 'unknown' | 'restricted';

export type VehicleMode = 'car' | 'bike' | 'ev';

export type ZoneFilterId = 'all' | 'open' | 'legal' | 'near' | 'covered';

export type NavSectionId = 'explore' | 'saved' | 'routes' | 'permits';

export type LatLngTuple = [number, number];

export interface ParkingZone {
  id: string;
  title: string;
  badgeLabel: string;
  legalAuthority: string;
  shortAuthority: string;
  status: ZoneStatus;
  legallyVerified: boolean;
  covered: boolean;
  availableBays: number | null;
  totalBays: number;
  baysDisplay: string;
  distanceMeters: number;
  walkMinutes: number;
  distanceSummary: string;
  confidencePercent: number;
  verifiedAgo: string;
  note: string;
  supportedVehicles: VehicleMode[];
  coordinates: LatLngTuple;
  routeFromUser: LatLngTuple[];
  routeSteps: string[];
  desktopMarkerLabel: string;
  mobileMarkerLabel: string;
}

export interface TelemetryAlert {
  id: string;
  zoneId: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'warning';
}
