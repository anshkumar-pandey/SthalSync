import type { VehicleMode } from './parking';

export type PermitDemoState =
  | 'active'
  | 'expiring'
  | 'pending'
  | 'none'
  | 'empty-history';

export type PermitStatusTone =
  | 'approved'
  | 'pending'
  | 'expiring'
  | 'expired'
  | 'rejected';

export interface PermitCategory {
  id: 'residential' | 'visitor' | 'commercial' | 'temporary' | 'accessible';
  name: string;
  shortDescription: string;
  mobileDescription: string;
  eligibility: string;
  mobileEligibility: string;
  validityLabel: string;
  illustrativeFeeLabel: string;
  mobileFeeLabel: string;
  requiredDocs: string;
  mobileRequiredDocs: string;
  iconName: string;
  supportedVehicles: VehicleMode[];
}

export interface DemoPermitRecord {
  id: string;
  categoryId: PermitCategory['id'];
  type: string;
  vehicle: string;
  mobileVehicle: string;
  zone: string;
  validFrom: string;
  validUntil: string;
  mobileValidity: string;
  statusLabel: string;
  tone: PermitStatusTone;
  note: string;
  complianceNote: string;
}

export interface PermitApplicationRecord {
  ref: string;
  category: string;
  submitted: string;
  statusLabel: string;
  tone: PermitStatusTone;
  updated: string;
}
