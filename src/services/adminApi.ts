import { apiRequest } from '@/services/apiClient';
import type {
  AdminAnalyticsSummaryOut,
  AdminAuditLogItem,
  AdminCitizenReport,
  AdminEmployeeInviteItem,
  AdminEmployeeVerificationItem,
  AdminObservationDraft,
  AdminParkingZone,
  AdminReportStatus,
  AdminSpaceFormDraft,
  AdminUserVerificationItem,
  AdminZoneFormDraft,
} from '@/types/admin';
import type {
  BackendParkingLocationOut,
  BackendParkingSpaceOut,
  LegalVerificationStatus,
} from '@/types/parking';

interface BackendAdminReportOut {
  id: string;
  location_id: string;
  location_name: string;
  ward_or_locality: string;
  reporter_user_id: string;
  category: string;
  claimed_condition: string | null;
  description: string | null;
  status: AdminReportStatus;
  auto_modified_availability: boolean;
  latest_review_notes: string | null;
  latest_reviewer_id: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface BackendEmployeesDirectoryOut {
  verifications: AdminEmployeeVerificationItem[];
  invites: AdminEmployeeInviteItem[];
}

function formatTimestampShort(isoString: string | null): string {
  if (!isoString) return 'Not recorded';
  const parsed = Date.parse(isoString);
  if (Number.isNaN(parsed)) return 'Unknown';
  const diffMins = Math.max(0, Math.floor((Date.now() - parsed) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return new Date(parsed).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function mapLocationToAdminZone(loc: BackendParkingLocationOut): AdminParkingZone {
  const totalCapacity = loc.spaces.reduce((sum, sp) => sum + sp.total_slots, 0);
  const availableSpaces =
    loc.spaces.length === 0
      ? null
      : loc.effective_status === 'AVAILABLE'
        ? loc.spaces.reduce((sum, sp) => sum + (sp.available_slots ?? 0), 0)
        : loc.effective_status === 'OCCUPIED'
          ? 0
          : null;

  const vehicleTags =
    loc.spaces.length > 0
      ? Array.from(new Set(loc.spaces.map((sp) => sp.vehicle_type))).join(', ')
      : 'None configured';

  const lastVerifiedLabel = loc.is_stale
    ? loc.last_observed_at
      ? `Expired (${formatTimestampShort(loc.last_observed_at)})`
      : 'No observation'
    : formatTimestampShort(loc.last_observed_at);

  return {
    id: loc.id,
    slug: loc.slug,
    name: loc.name,
    location: `${loc.address}, Nagpur`,
    localityShort: loc.ward_or_locality,
    address: loc.address,
    postalCode: loc.postal_code,
    coordinatesLabel: `${loc.latitude.toFixed(4)}° N, ${loc.longitude.toFixed(4)}° E`,
    latitude: loc.latitude,
    longitude: loc.longitude,
    mapPosition: [loc.latitude, loc.longitude],
    category: loc.category,
    totalCapacity,
    availableSpaces,
    status: loc.effective_status,
    isStale: loc.is_stale,
    confidencePercent:
      loc.confidence_score !== null && loc.confidence_score !== undefined
        ? Math.round(loc.confidence_score * 100)
        : null,
    lastObservedAt: loc.last_observed_at,
    observationExpiresAt: loc.observation_expires_at,
    lastVerifiedLabel,
    permittedVehicles: vehicleTags,
    operatingSchedule: loc.operating_hours || 'Not specified',
    restrictionsSummary: loc.restrictions_summary || '',
    isCovered: loc.is_covered,
    authorityName: loc.authority_name || '',
    verificationStatus: loc.legal_verification_status,
    spaces: loc.spaces,
  };
}

function mapReportToAdminReport(
  rpt: BackendAdminReportOut,
  zonesById: Map<string, AdminParkingZone>
): AdminCitizenReport {
  const zone = zonesById.get(rpt.location_id);
  return {
    id: rpt.id,
    zoneId: rpt.location_id,
    zoneName: rpt.location_name,
    zoneShort: rpt.ward_or_locality,
    reporterUserId: rpt.reporter_user_id,
    category: rpt.category,
    claimedCondition: rpt.claimed_condition,
    description: rpt.description,
    status: rpt.status,
    autoModifiedAvailability: rpt.auto_modified_availability,
    latestReviewNotes: rpt.latest_review_notes,
    latestReviewerId: rpt.latest_reviewer_id,
    reviewedAt: rpt.reviewed_at,
    createdAt: rpt.created_at,
    updatedAt: rpt.updated_at,
    submittedDate: formatTimestampShort(rpt.created_at),
    submittedTimeline: rpt.reviewed_at
      ? `Reviewed ${formatTimestampShort(rpt.reviewed_at)}`
      : `Submitted ${formatTimestampShort(rpt.created_at)}`,
    mapPosition: zone?.mapPosition,
  };
}

export const adminApi = {
  async fetchZones(): Promise<AdminParkingZone[]> {
    const raw = await apiRequest<BackendParkingLocationOut[]>('/parking/zones', {
      method: 'GET',
      requireAuth: true,
    });
    return raw.map(mapLocationToAdminZone);
  },

  async createZone(draft: AdminZoneFormDraft): Promise<AdminParkingZone> {
    const created = await apiRequest<BackendParkingLocationOut>('/admin/zones', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({
        slug: draft.slug.trim().toLowerCase(),
        name: draft.name.trim(),
        city: 'Nagpur',
        state: 'Maharashtra',
        ward_or_locality: draft.wardOrLocality.trim(),
        address: draft.address.trim(),
        postal_code: draft.postalCode.trim(),
        category: draft.category,
        latitude: Number.parseFloat(draft.latitude),
        longitude: Number.parseFloat(draft.longitude),
        is_covered: draft.isCovered,
        operating_hours: draft.operatingSchedule.trim() || null,
        restrictions_summary: draft.restrictionsSummary.trim() || null,
        authority_name: draft.authorityName.trim() || null,
      }),
    });
    return mapLocationToAdminZone(created);
  },

  async updateZoneMetadata(
    locationId: string,
    draft: AdminZoneFormDraft
  ): Promise<AdminParkingZone> {
    const updated = await apiRequest<BackendParkingLocationOut>(
      `/admin/zones/${locationId}`,
      {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({
          name: draft.name.trim(),
          ward_or_locality: draft.wardOrLocality.trim(),
          address: draft.address.trim(),
          postal_code: draft.postalCode.trim(),
          category: draft.category,
          is_covered: draft.isCovered,
          operating_hours: draft.operatingSchedule.trim() || null,
          restrictions_summary: draft.restrictionsSummary.trim() || null,
          authority_name: draft.authorityName.trim() || null,
        }),
      }
    );
    return mapLocationToAdminZone(updated);
  },

  async updateLegalVerification(
    locationId: string,
    payload: {
      legal_verification_status: LegalVerificationStatus;
      authority_name?: string;
      authority_reference?: string;
      reason: string;
    }
  ): Promise<AdminParkingZone> {
    const updated = await apiRequest<BackendParkingLocationOut>(
      `/admin/zones/${locationId}/verification`,
      {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify(payload),
      }
    );
    return mapLocationToAdminZone(updated);
  },

  async addParkingSpace(
    locationId: string,
    draft: AdminSpaceFormDraft
  ): Promise<BackendParkingSpaceOut> {
    return apiRequest<BackendParkingSpaceOut>(
      `/admin/zones/${locationId}/spaces`,
      {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({
          space_code: draft.spaceCode.trim().toUpperCase(),
          vehicle_type: draft.vehicleType,
          total_slots: Number.parseInt(draft.totalSlots, 10),
        }),
      }
    );
  },

  async recordObservation(locationId: string, draft: AdminObservationDraft) {
    const parsedSlots = draft.availableSlotsCount.trim()
      ? Number.parseInt(draft.availableSlotsCount, 10)
      : null;
    const confidence = Math.max(
      0,
      Math.min(1, Number.parseFloat(draft.confidencePercent) / 100)
    );
    return apiRequest(`/parking/zones/${locationId}/observations`, {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({
        space_id: draft.spaceId || null,
        observed_status: draft.observedStatus,
        available_slots_count: parsedSlots,
        confidence_score: Number.isNaN(confidence) ? 0.5 : confidence,
        source_type: draft.sourceType,
        ttl_seconds: Number.parseInt(draft.ttlSeconds, 10) || 900,
        notes: draft.notes.trim() || null,
      }),
    });
  },

  async fetchReports(zones: AdminParkingZone[]): Promise<AdminCitizenReport[]> {
    const raw = await apiRequest<BackendAdminReportOut[]>('/admin/reports', {
      method: 'GET',
      requireAuth: true,
    });
    const byId = new Map(zones.map((z) => [z.id, z]));
    return raw.map((r) => mapReportToAdminReport(r, byId));
  },

  async decideReport(
    reportId: string,
    decisionStatus: AdminReportStatus,
    reviewNotes: string
  ) {
    return apiRequest(`/admin/reports/${reportId}/decision`, {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({
        decision_status: decisionStatus,
        review_notes: reviewNotes.trim(),
      }),
    });
  },

  async fetchEmployeesDirectory(): Promise<BackendEmployeesDirectoryOut> {
    return apiRequest<BackendEmployeesDirectoryOut>('/admin/employees', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async fetchUsersDirectory(): Promise<AdminUserVerificationItem[]> {
    return apiRequest<AdminUserVerificationItem[]>('/admin/users', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async issueEmployeeInvite(payload: {
    department_name: string;
    assigned_ward?: string;
    target_email?: string;
    expires_in_hours: number;
  }): Promise<{ invite_id: string; invite_code: string; expires_at: string }> {
    return apiRequest<{
      invite_id: string;
      invite_code: string;
      expires_at: string;
    }>('/admin/employees/invites', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(payload),
    });
  },

  async decideEmployeeVerification(
    userId: string,
    decision: 'VERIFIED' | 'REJECTED',
    reviewNotes: string
  ): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(
      `/admin/employees/${userId}/decision`,
      {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({
          decision,
          review_notes: reviewNotes.trim(),
        }),
      }
    );
  },

  async fetchAnalyticsSummary(): Promise<AdminAnalyticsSummaryOut> {
    return apiRequest<AdminAnalyticsSummaryOut>('/admin/analytics/summary', {
      method: 'GET',
      requireAuth: true,
    });
  },

  async fetchAuditLogs(limit = 40): Promise<AdminAuditLogItem[]> {
    return apiRequest<AdminAuditLogItem[]>(`/admin/audit-logs?limit=${limit}`, {
      method: 'GET',
      requireAuth: true,
    });
  },
};
