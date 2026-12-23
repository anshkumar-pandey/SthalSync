import type {
  BackendParkingCategory,
  BackendParkingSpaceOut,
  BackendParkingStatus,
  BackendVehicleType,
  LatLngTuple,
  LegalVerificationStatus,
} from './parking';

export type AdminSectionId =
  | 'overview'
  | 'inventory'
  | 'reports'
  | 'analytics'
  | 'governance';

export type AdminParkingStatus = BackendParkingStatus;

export type AdminParkingCategory = BackendParkingCategory;

export type AdminReportStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'RESOLVED';

export type AdminAnalyticsCategoryFilter = 'all' | BackendParkingCategory;

export interface AdminParkingZone {
  id: string;
  slug: string;
  name: string;
  location: string;
  localityShort: string;
  address: string;
  postalCode: string;
  coordinatesLabel: string;
  latitude: number;
  longitude: number;
  mapPosition: LatLngTuple;
  category: AdminParkingCategory;
  totalCapacity: number;
  availableSpaces: number | null;
  status: AdminParkingStatus;
  isStale: boolean;
  confidencePercent: number | null;
  lastObservedAt: string | null;
  observationExpiresAt: string | null;
  lastVerifiedLabel: string;
  permittedVehicles: string;
  operatingSchedule: string;
  restrictionsSummary: string;
  isCovered: boolean;
  authorityName: string;
  verificationStatus: LegalVerificationStatus;
  spaces: BackendParkingSpaceOut[];
}

export interface AdminCitizenReport {
  id: string;
  zoneId: string;
  zoneName: string;
  zoneShort: string;
  reporterUserId: string;
  category: string;
  claimedCondition: string | null;
  description: string | null;
  status: AdminReportStatus;
  autoModifiedAvailability: boolean;
  latestReviewNotes: string | null;
  latestReviewerId: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  submittedDate: string;
  submittedTimeline: string;
  mapPosition?: LatLngTuple;
}

export interface AdminEmployeeVerificationItem {
  verification_id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  email_verified?: boolean;
  phone_verified?: boolean;
  account_verified?: boolean;
  is_active?: boolean;
  role: 'DRIVER' | 'GOV_EMPLOYEE' | 'ADMIN';
  employee_code: string;
  department_name: string;
  designation: string | null;
  status: 'PENDING_APPROVAL' | 'VERIFIED' | 'REJECTED';
  consent_recorded_at: string | null;
  reviewed_by_admin_id: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export type AdminUserVerificationFilter =
  | 'ALL'
  | 'VERIFIED'
  | 'UNVERIFIED'
  | 'EMAIL_PENDING'
  | 'MOBILE_PENDING';

export interface AdminUserVerificationItem {
  id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  role: 'DRIVER' | 'GOV_EMPLOYEE' | 'ADMIN';
  employee_verification_status: 'NOT_APPLICABLE' | 'PENDING_APPROVAL' | 'VERIFIED' | 'REJECTED';
  email_verified: boolean;
  phone_verified: boolean;
  account_verified: boolean;
  is_active: boolean;
  created_at: string;
}

export interface AdminEmployeeInviteItem {
  id: string;
  department_name: string;
  assigned_ward: string | null;
  target_email: string | null;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export interface AdminAuditLogItem {
  id: string;
  actor_user_id: string | null;
  actor_name: string | null;
  actor_email: string | null;
  actor_role: 'DRIVER' | 'GOV_EMPLOYEE' | 'ADMIN' | null;
  action: string;
  target_type: string;
  target_id: string;
  summary: string;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface AdminZoneUtilisationItem {
  location_id: string;
  name: string;
  ward_or_locality: string;
  effective_status: AdminParkingStatus;
  utilisation_percent: number;
  confidence_score: number | null;
}

export interface AdminAnalyticsSummaryOut {
  city: string;
  total_locations: number;
  verified_legal_locations: number;
  open_reports_count: number;
  freshness: {
    total_zones: number;
    fresh_zones: number;
    stale_or_unknown_zones: number;
  };
  zone_utilisation: AdminZoneUtilisationItem[];
}

export interface AdminNotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  targetSection: AdminSectionId;
}

export interface AdminZoneFormDraft {
  slug: string;
  name: string;
  wardOrLocality: string;
  address: string;
  postalCode: string;
  category: AdminParkingCategory;
  latitude: string;
  longitude: string;
  isCovered: boolean;
  operatingSchedule: string;
  restrictionsSummary: string;
  authorityName: string;
}

export interface AdminSpaceFormDraft {
  spaceCode: string;
  vehicleType: BackendVehicleType;
  totalSlots: string;
}

export interface AdminObservationDraft {
  spaceId: string;
  observedStatus: AdminParkingStatus;
  availableSlotsCount: string;
  confidencePercent: string;
  sourceType: 'GOV_WARDEN' | 'ADMIN_MANUAL' | 'AUTHORIZED_SENSOR';
  ttlSeconds: string;
  notes: string;
}
