import {
  NAGPUR_CENTER_LAT,
  NAGPUR_CENTER_LNG,
  isWithinNagpurBounds,
} from '@/data/nagpurCartography';
import { apiRequest } from '@/services/apiClient';
import type {
  BackendParkingCategory,
  BackendParkingLocationOut,
  BackendParkingStatus,
  BackendVehicleType,
  LatLngTuple,
  ParkingZone,
  VehicleMode,
  ZoneStatus,
} from '@/types/parking';

export interface ParkingZonesQueryParams {
  locality?: string;
  category?: BackendParkingCategory;
  status?: BackendParkingStatus;
  covered?: boolean;
}

export interface DriverReportPayload {
  location_id: string;
  category: string;
  claimed_condition?: string;
  description?: string;
  reporter_latitude?: number;
  reporter_longitude?: number;
}

function haversineDistanceMeters(a: LatLngTuple, b: LatLngTuple): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusMeters = 6371000;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return Math.round(2 * earthRadiusMeters * Math.asin(Math.sqrt(h)));
}

function formatRelativeTime(isoString: string | null): string {
  if (!isoString) return 'Not verified';
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return 'Unknown';
  const diffSeconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

function mapVehicleTypeToMode(vt: BackendVehicleType): VehicleMode {
  if (vt === 'TWO_WHEELER') return 'bike';
  if (vt === 'EV') return 'ev';
  return 'car';
}

function resolveClientSideStatus(loc: BackendParkingLocationOut): BackendParkingStatus {
  if (
    loc.legal_verification_status === 'RESTRICTED_NO_PARKING' ||
    loc.effective_status === 'NOT_ALLOWED'
  ) {
    return 'NOT_ALLOWED';
  }
  if (
    loc.legal_verification_status === 'TEMPORARILY_CLAIMED' ||
    loc.effective_status === 'TEMPORARILY_CLAIMED'
  ) {
    return 'TEMPORARILY_CLAIMED';
  }
  if (loc.is_stale) {
    return 'UNKNOWN';
  }
  if (
    loc.legal_verification_status === 'UNVERIFIED' &&
    loc.effective_status === 'AVAILABLE'
  ) {
    return 'UNKNOWN';
  }
  return loc.effective_status;
}

function mapBackendStatusToZoneStatus(status: BackendParkingStatus): ZoneStatus {
  switch (status) {
    case 'AVAILABLE':
      return 'available';
    case 'OCCUPIED':
      return 'occupied';
    case 'NOT_ALLOWED':
      return 'restricted';
    case 'TEMPORARILY_CLAIMED':
      return 'temporarily_claimed';
    case 'UNKNOWN':
    default:
      return 'unknown';
  }
}

function buildStatusLabels(
  backendStatus: BackendParkingStatus,
  availableBays: number | null,
  totalBays: number | null,
  isStale: boolean
) {
  switch (backendStatus) {
    case 'AVAILABLE': {
      const openText = availableBays !== null ? `${availableBays} OPEN` : 'AVAILABLE';
      const baysDisplay =
        availableBays !== null && totalBays !== null
          ? `${availableBays}/${totalBays}`
          : availableBays !== null
            ? `${availableBays} OPEN`
            : 'OPEN';
      return {
        badgeLabel: 'AVAILABLE',
        baysDisplay,
        desktopMarkerLabel: openText,
        mobileMarkerLabel: openText,
        savedStatusLabel: openText,
        savedCapacityDisplay:
          availableBays !== null && totalBays !== null
            ? `${availableBays} / ${totalBays} BAYS`
            : openText,
      };
    }
    case 'OCCUPIED': {
      const baysDisplay = totalBays !== null ? `0/${totalBays}` : 'FULL';
      return {
        badgeLabel: 'OCCUPIED',
        baysDisplay,
        desktopMarkerLabel: 'FULL',
        mobileMarkerLabel: 'FULL',
        savedStatusLabel: 'FULL',
        savedCapacityDisplay: totalBays !== null ? `0 / ${totalBays} BAYS` : 'FULL',
      };
    }
    case 'NOT_ALLOWED':
      return {
        badgeLabel: 'NOT ALLOWED',
        baysDisplay: 'NO PARK',
        desktopMarkerLabel: 'NOT ALLOWED',
        mobileMarkerLabel: 'NO PARK',
        savedStatusLabel: 'NOT ALLOWED',
        savedCapacityDisplay: 'RESTRICTED',
      };
    case 'TEMPORARILY_CLAIMED':
      return {
        badgeLabel: 'TEMP CLAIMED',
        baysDisplay: 'CLAIMED',
        desktopMarkerLabel: 'CLAIMED',
        mobileMarkerLabel: 'CLAIMED',
        savedStatusLabel: 'TEMP CLAIMED',
        savedCapacityDisplay: 'TEMPORARILY CLAIMED',
      };
    case 'UNKNOWN':
    default:
      return {
        badgeLabel: isStale ? 'STALE · UNKNOWN' : 'UNKNOWN',
        baysDisplay: totalBays !== null ? `--/${totalBays}` : 'UNKNOWN',
        desktopMarkerLabel: 'UNKNOWN',
        mobileMarkerLabel: 'UNKNOWN',
        savedStatusLabel: 'UNKNOWN',
        savedCapacityDisplay:
          totalBays !== null ? `-- / ${totalBays} BAYS` : 'UNVERIFIED',
      };
  }
}

export function mapBackendLocationToParkingZone(
  loc: BackendParkingLocationOut,
  referencePoint?: LatLngTuple | null
): ParkingZone {
  const effectiveBackendStatus = resolveClientSideStatus(loc);
  const status = mapBackendStatusToZoneStatus(effectiveBackendStatus);
  const legallyVerified = loc.legal_verification_status === 'VERIFIED_LEGAL';

  const hasSpaces = loc.spaces.length > 0;
  const totalBays = hasSpaces
    ? loc.spaces.reduce((sum, sp) => sum + sp.total_slots, 0)
    : null;

  const availableBays =
    effectiveBackendStatus === 'AVAILABLE' && hasSpaces
      ? loc.spaces.reduce((sum, sp) => sum + (sp.available_slots ?? 0), 0)
      : effectiveBackendStatus === 'OCCUPIED'
        ? 0
        : null;

  const supportedVehicles: VehicleMode[] = hasSpaces
    ? Array.from(new Set(loc.spaces.map((sp) => mapVehicleTypeToMode(sp.vehicle_type))))
    : ['car', 'bike', 'ev'];

  const origin: LatLngTuple =
    referencePoint ?? [NAGPUR_CENTER_LAT, NAGPUR_CENTER_LNG];
  const coords: LatLngTuple = [loc.latitude, loc.longitude];
  const distanceMeters = haversineDistanceMeters(origin, coords);
  const walkMinutes = Math.max(1, Math.round(distanceMeters / 80));
  const distanceLabel =
    distanceMeters >= 1000
      ? `${(distanceMeters / 1000).toFixed(1)} km`
      : `${distanceMeters} m`;

  const confidencePercent =
    loc.confidence_score !== null && loc.confidence_score !== undefined
      ? Math.round(loc.confidence_score * 100)
      : null;

  const verifiedAgo = loc.is_stale
    ? loc.last_observed_at
      ? `Expired (${formatRelativeTime(loc.last_observed_at)})`
      : 'No observation'
    : formatRelativeTime(loc.last_observed_at);

  const labels = buildStatusLabels(
    effectiveBackendStatus,
    availableBays,
    totalBays,
    loc.is_stale
  );

  const legalAuthority =
    loc.legal_verification_status === 'RESTRICTED_NO_PARKING'
      ? `${loc.authority_name ?? 'TRAFFIC AUTHORITY'} · NO PARKING`
      : loc.legal_verification_status === 'TEMPORARILY_CLAIMED'
        ? `${loc.authority_name ?? 'MUNICIPAL ORDER'} · TEMP CLAIMED`
        : legallyVerified
          ? `${loc.authority_name ?? 'VERIFIED'} · LEGAL`
          : 'UNVERIFIED LOCATION';

  const shortAuthority =
    loc.legal_verification_status === 'RESTRICTED_NO_PARKING'
      ? 'Restricted · No Parking'
      : loc.legal_verification_status === 'TEMPORARILY_CLAIMED'
        ? 'Temporarily Claimed'
        : legallyVerified
          ? loc.authority_name ?? 'Verified Legal'
          : 'Unverified';

  const warningMessage =
    effectiveBackendStatus === 'NOT_ALLOWED'
      ? 'No public parking permitted at this location.'
      : effectiveBackendStatus === 'TEMPORARILY_CLAIMED'
        ? 'Zone is temporarily claimed under municipal or event restriction.'
        : loc.is_stale || effectiveBackendStatus === 'UNKNOWN'
          ? 'Availability telemetry is stale or unverified. Check posted Nagpur signage on site.'
          : undefined;

  const categoryLabel = loc.category.replace(/_/g, ' ');

  return {
    id: loc.id,
    slug: loc.slug,
    title: loc.name,
    locality: loc.ward_or_locality,
    address: `${loc.address}, ${loc.city} ${loc.postal_code}`,
    mobileAddress: loc.address,
    category: loc.category,
    badgeLabel: labels.badgeLabel,
    legalAuthority,
    shortAuthority,
    legalVerificationStatus: loc.legal_verification_status,
    backendStatus: effectiveBackendStatus,
    status,
    isStale: loc.is_stale,
    legallyVerified,
    covered: loc.is_covered,
    availableBays,
    totalBays,
    baysDisplay: labels.baysDisplay,
    distanceMeters,
    walkMinutes,
    distanceSummary: `${distanceLabel} · ${walkMinutes}m`,
    confidencePercent,
    verifiedAgo,
    lastObservedAt: loc.last_observed_at,
    observationExpiresAt: loc.observation_expires_at,
    rateLabel: categoryLabel,
    scheduleLabel: loc.operating_hours || 'HOURS NOT SPECIFIED',
    note:
      loc.restrictions_summary ||
      (legallyVerified
        ? `${loc.ward_or_locality}, Nagpur (${categoryLabel}). Verify posted curb signage on arrival.`
        : 'Unverified location record. Do not assume legal parking permission without on-site signage.'),
    restrictionsSummary: loc.restrictions_summary,
    supportedVehicles,
    spaces: loc.spaces,
    coordinates: coords,
    routeFromUser: [origin, coords],
    routeSteps: [
      `Head toward ${loc.ward_or_locality}, Nagpur (${distanceLabel}).`,
      `Verify posted municipal signage at ${loc.address}.`,
    ],
    desktopMarkerLabel: labels.desktopMarkerLabel,
    mobileMarkerLabel: labels.mobileMarkerLabel,
    savedStatusLabel: labels.savedStatusLabel,
    savedCapacityDisplay: labels.savedCapacityDisplay,
    savedLastVerified: verifiedAgo,
    savedConfidence: confidencePercent,
    savedRateLabel: categoryLabel,
    savedWarning: warningMessage,
    mobileWarning: warningMessage,
    routeDistanceFromUser: distanceLabel,
    routePillPosition: [
      (origin[0] + coords[0]) / 2,
      (origin[1] + coords[1]) / 2,
    ],
    routeWarning: warningMessage,
    routeOptions: [
      {
        id: 'fastest',
        title: 'Direct Approach',
        shortTitle: 'Direct',
        tag: legallyVerified ? 'VERIFIED ZONE' : 'UNVERIFIED',
        eta: `${Math.max(2, Math.round(distanceMeters / 350))} min`,
        distance: distanceLabel,
        via: `Via ${loc.ward_or_locality}`,
        shortVia: loc.ward_or_locality,
        note: 'Open Google Maps for turn-by-turn Nagpur road navigation.',
        shortNote: 'Turn-by-turn via Google Maps',
        path: [origin, coords],
        maneuverDistance: distanceLabel,
        maneuverInstruction: `Navigate to ${loc.name} in ${loc.ward_or_locality}`,
        avoidTollsCompatible: true,
        wideEntryCompatible: true,
      },
    ],
  };
}

export async function fetchNagpurZones(
  params: ParkingZonesQueryParams = {}
): Promise<BackendParkingLocationOut[]> {
  const search = new URLSearchParams();
  if (params.locality?.trim()) search.set('locality', params.locality.trim());
  if (params.category) search.set('category', params.category);
  if (params.status) search.set('status', params.status);
  if (params.covered !== undefined) search.set('covered', String(params.covered));

  const qs = search.toString();
  const locations = await apiRequest<BackendParkingLocationOut[]>(
    `/parking/zones${qs ? `?${qs}` : ''}`,
    {
      method: 'GET',
      requireAuth: false,
    }
  );

  // Client-side guard: strictly enforce Nagpur city and coordinate bounds
  return locations.filter(
    (loc) =>
      loc.city === 'Nagpur' && isWithinNagpurBounds(loc.latitude, loc.longitude)
  );
}

export async function fetchNagpurZoneDetail(
  locationId: string
): Promise<BackendParkingLocationOut> {
  return apiRequest<BackendParkingLocationOut>(`/parking/zones/${locationId}`, {
    method: 'GET',
    requireAuth: false,
  });
}

export interface DriverReportOut {
  id: string;
  location_id: string;
  location_name: string | null;
  ward_or_locality: string | null;
  reporter_user_id: string;
  category: string;
  claimed_condition: string | null;
  description: string | null;
  status: 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED' | 'RESOLVED';
  auto_modified_availability: boolean;
  latest_review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function fetchSavedNagpurZones(): Promise<BackendParkingLocationOut[]> {
  const locations = await apiRequest<BackendParkingLocationOut[]>('/parking/saved', {
    method: 'GET',
    requireAuth: true,
  });
  return locations.filter(
    (loc) =>
      loc.city === 'Nagpur' && isWithinNagpurBounds(loc.latitude, loc.longitude)
  );
}

export async function saveNagpurZoneBookmark(
  locationId: string
): Promise<BackendParkingLocationOut> {
  return apiRequest<BackendParkingLocationOut>(`/parking/saved/${locationId}`, {
    method: 'POST',
    requireAuth: true,
  });
}

export async function removeNagpurZoneBookmark(locationId: string): Promise<void> {
  await apiRequest<{ message: string }>(`/parking/saved/${locationId}`, {
    method: 'DELETE',
    requireAuth: true,
  });
}

export async function submitDriverReport(
  payload: DriverReportPayload
): Promise<DriverReportOut> {
  return apiRequest<DriverReportOut>('/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
    requireAuth: true,
  });
}

export async function fetchMyDriverReports(): Promise<DriverReportOut[]> {
  return apiRequest<DriverReportOut[]>('/reports/me', {
    method: 'GET',
    requireAuth: true,
  });
}
