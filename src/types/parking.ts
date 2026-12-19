export type BackendParkingStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'UNKNOWN'
  | 'NOT_ALLOWED'
  | 'TEMPORARILY_CLAIMED';

export type LegalVerificationStatus =
  | 'UNVERIFIED'
  | 'VERIFIED_LEGAL'
  | 'RESTRICTED_NO_PARKING'
  | 'TEMPORARILY_CLAIMED';

export type BackendParkingCategory =
  | 'ON_STREET_CURB'
  | 'OFF_STREET_LOT'
  | 'MULTI_LEVEL'
  | 'METRO_PARK_AND_RIDE'
  | 'EV_HUB';

export type BackendVehicleType = 'TWO_WHEELER' | 'FOUR_WHEELER' | 'EV';

export interface BackendParkingSpaceOut {
  id: string;
  space_code: string;
  vehicle_type: BackendVehicleType;
  total_slots: number;
  available_slots: number | null;
  effective_status: BackendParkingStatus;
  confidence_score: number | null;
  last_observed_at: string | null;
  observation_expires_at: string | null;
}

export interface BackendParkingLocationOut {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  ward_or_locality: string;
  address: string;
  postal_code: string;
  category: BackendParkingCategory;
  latitude: number;
  longitude: number;
  legal_verification_status: LegalVerificationStatus;
  authority_name: string | null;
  is_covered: boolean;
  operating_hours: string | null;
  restrictions_summary: string | null;
  effective_status: BackendParkingStatus;
  confidence_score: number | null;
  is_stale: boolean;
  last_observed_at: string | null;
  observation_expires_at: string | null;
  spaces: BackendParkingSpaceOut[];
}

export type ZoneStatus =
  | 'available'
  | 'occupied'
  | 'unknown'
  | 'restricted'
  | 'temporarily_claimed';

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
  slug: string;
  title: string;
  locality: string;
  address: string;
  mobileAddress: string;
  category: BackendParkingCategory;
  badgeLabel: string;
  legalAuthority: string;
  shortAuthority: string;
  legalVerificationStatus: LegalVerificationStatus;
  backendStatus: BackendParkingStatus;
  status: ZoneStatus;
  isStale: boolean;
  legallyVerified: boolean;
  covered: boolean;
  availableBays: number | null;
  totalBays: number | null;
  baysDisplay: string;
  distanceMeters: number;
  walkMinutes: number;
  distanceSummary: string;
  confidencePercent: number | null;
  verifiedAgo: string;
  lastObservedAt: string | null;
  observationExpiresAt: string | null;
  rateLabel: string;
  scheduleLabel: string;
  note: string;
  restrictionsSummary: string | null;
  supportedVehicles: VehicleMode[];
  spaces: BackendParkingSpaceOut[];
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
