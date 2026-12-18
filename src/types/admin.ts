import type { LatLngTuple } from './parking';

export type AdminSectionId = 'overview' | 'inventory' | 'reports' | 'analytics';

export type AdminParkingStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'UNKNOWN'
  | 'NOT_ALLOWED'
  | 'TEMPORARILY_CLAIMED';

export type AdminParkingCategory =
  | 'Multi-Bay'
  | 'Curbside'
  | 'Surface Lot'
  | 'EV Hub';

export type AdminVerificationStatus =
  | 'DEMO / UNVERIFIED'
  | 'DEMO / ADMIN REVIEWED';

export type AdminReportStatus =
  | 'PENDING'
  | 'UNDER REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'RESOLVED';

export type AdminAnalyticsRange = '24H' | '7D' | '30D' | '90D';

export type AdminAnalyticsCategoryFilter =
  | 'all'
  | 'street'
  | 'garage'
  | 'lot'
  | 'permit';

export type AdminAnalyticsViewState = 'live' | 'loading' | 'empty';

export interface AdminParkingZone {
  id: string;
  name: string;
  location: string;
  localityShort: string;
  coordinatesLabel: string;
  mapPosition: LatLngTuple;
  category: AdminParkingCategory;
  totalCapacity: number;
  availableSpaces: number | null;
  status: AdminParkingStatus;
  isStale: boolean;
  confidencePercent: number;
  confidenceSource: string;
  lastVerifiedLabel: string;
  permittedVehicles: string;
  operatingSchedule: string;
  verificationStatus: AdminVerificationStatus;
  utilisationPercent: number;
}

export interface AdminCitizenReport {
  id: string;
  zoneId: string;
  zoneName: string;
  zoneShort: string;
  category: string;
  submittedDate: string;
  submittedTimeline: string;
  submittedInfo: string;
  evidenceFile: string;
  evidenceConfidence: number;
  status: AdminReportStatus;
  assignedAdmin: string;
  adminNotes: string;
  mapPosition?: LatLngTuple;
}

export interface AdminActivityItem {
  id: string;
  message: string;
  mobileMessage: string;
  timestamp: string;
  tone: 'neutral' | 'warning' | 'available';
}

export interface AdminNotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  targetSection: AdminSectionId;
}

export interface AdminFormDraft {
  name: string;
  location: string;
  coordinatesLabel: string;
  category: AdminParkingCategory;
  totalCapacity: string;
  permittedVehicles: string;
  operatingSchedule: string;
  verificationStatus: AdminVerificationStatus;
  status: AdminParkingStatus;
}
