export type UserRole = 'DRIVER' | 'GOV_EMPLOYEE' | 'ADMIN';

export type EmployeeVerificationStatus =
  | 'NOT_APPLICABLE'
  | 'PENDING_APPROVAL'
  | 'VERIFIED'
  | 'REJECTED';

export interface BackendPrincipal {
  user_id: string | null;
  firebase_uid: string;
  email: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  verified_phone_number?: string | null;
  account_verified: boolean;
  full_name: string;
  phone_number?: string | null;
  role: UserRole;
  employee_verification_status: EmployeeVerificationStatus;
  is_active: boolean;
}

export interface BackendUserIdentity {
  id: string;
  firebase_uid: string;
  email: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  account_verified: boolean;
  full_name: string;
  phone_number: string | null;
  role: UserRole;
  employee_verification_status: EmployeeVerificationStatus;
  is_active: boolean;
  created_at: string;
}

export interface PhoneVerificationPrepareResponse {
  phone_number: string;
  eligible: boolean;
  message: string;
}

export interface DriverRegisterPayload {
  full_name: string;
  phone_number?: string;
}

export interface EmployeeRegisterPayload {
  full_name: string;
  phone_number?: string;
  invite_code: string;
  employee_code: string;
  department_name: string;
  designation?: string;
  consent_acknowledged: boolean;
}

export interface ProfileUpdatePayload {
  full_name?: string;
  phone_number?: string;
}

export type AuthProfileStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'missing_profile'
  | 'disabled'
  | 'error';

export type SessionNoticeType = 'logged_out' | 'expired' | null;
