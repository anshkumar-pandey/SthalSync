export type ZoneStatus = 'available' | 'occupied' | 'unknown' | 'restricted';

export type VehicleMode = 'car' | 'bike' | 'ev';

export type ZoneFilterId = 'all' | 'open' | 'legal' | 'near' | 'covered';

export type SavedStatusFilterId = 'all' | 'available' | 'occupied' | 'unknown';

export type SavedDesktopViewMode = 'split' | 'list';

export type SavedMobileViewMode = 'list' | 'map';

export type RoutePreferenceId = 'verified' | 'tolls' | 'wide';

export type RoutePlannerState =
  | 'ready'
  | 'calculating'
  | 'no-route'
  | 'location-unavailable';

export interface DemoRouteOption {
  id: 'fastest' | 'shortest' | 'alternative';
  title: string;
  shortTitle: string;
  tag: string;
  eta: string;
  distance: string;
  via: string;
  shortVia: string;
  note: string;
  shortNote: string;
  path: LatLngTuple[];
  congestionPath?: LatLngTuple[];
  maneuverDistance: string;
  maneuverInstruction: string;
  avoidTollsCompatible: boolean;
  wideEntryCompatible: boolean;
}

export type NavSectionId = 'explore' | 'saved' | 'routes' | 'permits';

export type LatLngTuple = [number, number];

export interface ParkingZone {
  id: string;
  title: string;
  locality: string;
  address: string;
  mobileAddress: string;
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
  rateLabel: string;
  scheduleLabel: string;
  note: string;
  supportedVehicles: VehicleMode[];
  coordinates: LatLngTuple;
  routeFromUser: LatLngTuple[];
  routeSteps: string[];
  desktopMarkerLabel: string;
  mobileMarkerLabel: string;
  savedStatusLabel: string;
  savedCapacityDisplay: string;
  savedLastVerified: string;
  savedConfidence: number | null;
  savedRateLabel: string;
  savedWarning?: string;
  mobileWarning?: string;
  routeDistanceFromUser: string;
  routePillPosition: LatLngTuple;
  routeWarning?: string;
  routeOptions: DemoRouteOption[];
}

export interface TelemetryAlert {
  id: string;
  zoneId: string;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'warning';
}
