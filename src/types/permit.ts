import type { BackendVehicleType } from './parking';

export type BackendPermitStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'EXPIRING_SOON'
  | 'EXPIRED'
  | 'REJECTED'
  | 'REVOKED';

export type PermitStatusTone =
  | 'approved'
  | 'pending'
  | 'expiring'
  | 'expired'
  | 'rejected';

export interface PermitCategoryItem {
  id: string;
  code: string;
  name: string;
  description: string;
  eligibility_notes: string | null;
  is_active: boolean;
}

export interface IssuedPermitItem {
  id: string;
  user_id: string;
  category_id: string;
  category_name: string;
  vehicle_registration: string;
  vehicle_type: BackendVehicleType;
  nagpur_zone_label: string;
  status: BackendPermitStatus;
  tone: PermitStatusTone;
  valid_from: string | null;
  valid_until: string | null;
  created_at: string;
}

export interface SubmittedPermitApplicationItem {
  id: string;
  user_id: string;
  category_id: string;
  category_name: string;
  vehicle_registration: string;
  supporting_notes: string | null;
  status: BackendPermitStatus;
  tone: PermitStatusTone;
  review_notes: string | null;
  submitted_at: string;
  updated_at: string;
}

export interface PermitApplicationCreatePayload {
  category_id: string;
  vehicle_registration: string;
  vehicle_type: BackendVehicleType;
  supporting_notes?: string;
}
