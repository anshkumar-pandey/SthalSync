import { apiRequest } from '@/services/apiClient';
import type { BackendVehicleType } from '@/types/parking';
import type {
  BackendPermitStatus,
  IssuedPermitItem,
  PermitApplicationCreatePayload,
  PermitCategoryItem,
  PermitStatusTone,
  SubmittedPermitApplicationItem,
} from '@/types/permit';

interface BackendPermitRecordRaw {
  id: string;
  user_id: string;
  category_id: string;
  category_name?: string | null;
  vehicle_registration: string;
  vehicle_type: BackendVehicleType;
  nagpur_zone_label: string;
  status: BackendPermitStatus;
  valid_from: string | null;
  valid_until: string | null;
  created_at: string;
}

interface BackendPermitApplicationRaw {
  id: string;
  user_id: string;
  category_id: string;
  category_name?: string | null;
  vehicle_registration: string;
  supporting_notes: string | null;
  status: BackendPermitStatus;
  review_notes: string | null;
  submitted_at: string;
  updated_at: string;
}

export function permitStatusToTone(status: BackendPermitStatus): PermitStatusTone {
  switch (status) {
    case 'APPROVED':
      return 'approved';
    case 'EXPIRING_SOON':
      return 'expiring';
    case 'EXPIRED':
      return 'expired';
    case 'REJECTED':
    case 'REVOKED':
      return 'rejected';
    case 'PENDING':
    default:
      return 'pending';
  }
}

function mapIssuedPermit(raw: BackendPermitRecordRaw): IssuedPermitItem {
  return {
    id: raw.id,
    user_id: raw.user_id,
    category_id: raw.category_id,
    category_name: raw.category_name || 'Municipal Permit',
    vehicle_registration: raw.vehicle_registration,
    vehicle_type: raw.vehicle_type,
    nagpur_zone_label: raw.nagpur_zone_label,
    status: raw.status,
    tone: permitStatusToTone(raw.status),
    valid_from: raw.valid_from,
    valid_until: raw.valid_until,
    created_at: raw.created_at,
  };
}

function mapPermitApplication(
  raw: BackendPermitApplicationRaw
): SubmittedPermitApplicationItem {
  return {
    id: raw.id,
    user_id: raw.user_id,
    category_id: raw.category_id,
    category_name: raw.category_name || 'Permit Category',
    vehicle_registration: raw.vehicle_registration,
    supporting_notes: raw.supporting_notes,
    status: raw.status,
    tone: permitStatusToTone(raw.status),
    review_notes: raw.review_notes,
    submitted_at: raw.submitted_at,
    updated_at: raw.updated_at,
  };
}

export const permitsApi = {
  async fetchCategories(): Promise<PermitCategoryItem[]> {
    return apiRequest<PermitCategoryItem[]>('/permits/categories', {
      method: 'GET',
      requireAuth: false,
    });
  },

  async fetchMyPermits(): Promise<IssuedPermitItem[]> {
    const raw = await apiRequest<BackendPermitRecordRaw[]>('/permits/me', {
      method: 'GET',
      requireAuth: true,
    });
    return raw.map(mapIssuedPermit);
  },

  async fetchMyApplications(): Promise<SubmittedPermitApplicationItem[]> {
    const raw = await apiRequest<BackendPermitApplicationRaw[]>(
      '/permits/applications/me',
      {
        method: 'GET',
        requireAuth: true,
      }
    );
    return raw.map(mapPermitApplication);
  },

  async submitApplication(
    payload: PermitApplicationCreatePayload
  ): Promise<SubmittedPermitApplicationItem> {
    const raw = await apiRequest<BackendPermitApplicationRaw>(
      '/permits/applications',
      {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify(payload),
      }
    );
    return mapPermitApplication(raw);
  },
};
