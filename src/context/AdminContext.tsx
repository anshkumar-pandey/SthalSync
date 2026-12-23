import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/services/adminApi';
import type {
  AdminAnalyticsSummaryOut,
  AdminAuditLogItem,
  AdminCitizenReport,
  AdminEmployeeInviteItem,
  AdminEmployeeVerificationItem,
  AdminNotificationItem,
  AdminObservationDraft,
  AdminParkingZone,
  AdminReportStatus,
  AdminSpaceFormDraft,
  AdminUserVerificationItem,
  AdminZoneFormDraft,
} from '@/types/admin';
import type { LegalVerificationStatus } from '@/types/parking';

interface AdminContextValue {
  zones: AdminParkingZone[];
  reports: AdminCitizenReport[];
  verifications: AdminEmployeeVerificationItem[];
  invites: AdminEmployeeInviteItem[];
  userAccounts: AdminUserVerificationItem[];
  auditLogs: AdminAuditLogItem[];
  analyticsSummary: AdminAnalyticsSummaryOut | null;
  notifications: AdminNotificationItem[];
  loading: boolean;
  error: string | null;
  adminOnlyError: string | null;
  lastSyncedAt: string | null;
  selectedZoneId: string;
  setSelectedZoneId: (id: string) => void;
  selectedReportId: string;
  setSelectedReportId: (id: string) => void;
  wardFilter: string;
  setWardFilter: (ward: string) => void;
  unreadNotifications: number;
  markNotificationsRead: () => void;
  refreshAll: () => Promise<void>;
  createZone: (draft: AdminZoneFormDraft) => Promise<AdminParkingZone>;
  updateZoneMetadata: (
    zoneId: string,
    draft: AdminZoneFormDraft
  ) => Promise<AdminParkingZone>;
  updateLegalVerification: (
    zoneId: string,
    payload: {
      legal_verification_status: LegalVerificationStatus;
      authority_name?: string;
      authority_reference?: string;
      reason: string;
    }
  ) => Promise<AdminParkingZone>;
  addParkingSpace: (zoneId: string, draft: AdminSpaceFormDraft) => Promise<void>;
  recordObservation: (zoneId: string, draft: AdminObservationDraft) => Promise<void>;
  updateReportReview: (
    reportId: string,
    nextStatus: AdminReportStatus,
    notes: string
  ) => Promise<void>;
  issueEmployeeInvite: (payload: {
    department_name: string;
    assigned_ward?: string;
    target_email?: string;
    expires_in_hours: number;
  }) => Promise<{ invite_id: string; invite_code: string; expires_at: string }>;
  decideEmployeeVerification: (
    userId: string,
    decision: 'VERIFIED' | 'REJECTED',
    reviewNotes: string
  ) => Promise<void>;
  toastMessage: string | null;
  showAdminToast: (msg: string) => void;
  dismissAdminToast: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const { backendUser } = useAuth();
  const isAdmin = backendUser?.role === 'ADMIN';

  const [zones, setZones] = useState<AdminParkingZone[]>([]);
  const [reports, setReports] = useState<AdminCitizenReport[]>([]);
  const [verifications, setVerifications] = useState<AdminEmployeeVerificationItem[]>([]);
  const [invites, setInvites] = useState<AdminEmployeeInviteItem[]>([]);
  const [userAccounts, setUserAccounts] = useState<AdminUserVerificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogItem[]>([]);
  const [analyticsSummary, setAnalyticsSummary] =
    useState<AdminAnalyticsSummaryOut | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [adminOnlyError, setAdminOnlyError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [selectedReportId, setSelectedReportId] = useState<string>('');
  const [wardFilter, setWardFilter] = useState<string>('ALL');
  const [notificationsDismissed, setNotificationsDismissed] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showAdminToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3800);
  }, []);

  const dismissAdminToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const refreshAll = useCallback(async () => {
    if (!backendUser) {
      setZones([]);
      setReports([]);
      setVerifications([]);
      setInvites([]);
      setUserAccounts([]);
      setAuditLogs([]);
      setAnalyticsSummary(null);
      setSelectedZoneId('');
      setSelectedReportId('');
      setWardFilter('ALL');
      setLastSyncedAt(null);
      setError(null);
      setAdminOnlyError(null);
      setToastMessage(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setAdminOnlyError(null);

    try {
      const [fetchedZones, fetchedSummary] = await Promise.all([
        adminApi.fetchZones(),
        adminApi.fetchAnalyticsSummary(),
      ]);
      const fetchedReports = await adminApi.fetchReports(fetchedZones);

      setZones(fetchedZones);
      setAnalyticsSummary(fetchedSummary);
      setReports(fetchedReports);
      setSelectedZoneId((prev) =>
        prev && fetchedZones.some((z) => z.id === prev)
          ? prev
          : fetchedZones[0]?.id ?? ''
      );
      setSelectedReportId((prev) =>
        prev && fetchedReports.some((r) => r.id === prev)
          ? prev
          : fetchedReports[0]?.id ?? ''
      );

      if (isAdmin) {
        try {
          const [empDir, usersDir, logs] = await Promise.all([
            adminApi.fetchEmployeesDirectory(),
            adminApi.fetchUsersDirectory(),
            adminApi.fetchAuditLogs(40),
          ]);
          setVerifications(empDir.verifications);
          setInvites(empDir.invites);
          setUserAccounts(usersDir);
          setAuditLogs(logs);
        } catch (adminErr) {
          setAdminOnlyError(
            adminErr instanceof Error
              ? adminErr.message
              : 'Unable to load admin-only governance endpoints.'
          );
        }
      } else {
        setVerifications([]);
        setInvites([]);
        setUserAccounts([]);
        setAuditLogs([]);
      }

      setLastSyncedAt(new Date().toISOString());
      setNotificationsDismissed(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load Nagpur operations data from backend.'
      );
    } finally {
      setLoading(false);
    }
  }, [backendUser, isAdmin]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const notifications = useMemo<AdminNotificationItem[]>(() => {
    const items: AdminNotificationItem[] = [];
    const pendingEmp = verifications.filter((v) => v.status === 'PENDING_APPROVAL');
    if (pendingEmp.length > 0) {
      items.push({
        id: 'notif-emp',
        title: `${pendingEmp.length} Pending Employee Approval${pendingEmp.length > 1 ? 's' : ''}`,
        detail: 'Requires administrator identity verification decision.',
        timestamp: 'LIVE',
        targetSection: 'governance',
      });
    }
    const pendingRpts = reports.filter(
      (r) => r.status === 'PENDING' || r.status === 'UNDER_REVIEW'
    );
    if (pendingRpts.length > 0) {
      items.push({
        id: 'notif-rpt',
        title: `${pendingRpts.length} Open Citizen Report${pendingRpts.length > 1 ? 's' : ''}`,
        detail: 'Awaiting operator verification (never auto-modifies availability).',
        timestamp: 'LIVE',
        targetSection: 'reports',
      });
    }
    const staleCount = zones.filter((z) => z.isStale || z.status === 'UNKNOWN').length;
    if (staleCount > 0) {
      items.push({
        id: 'notif-stale',
        title: `${staleCount} Unknown / Stale Zone${staleCount > 1 ? 's' : ''}`,
        detail: 'Expired or unverified telemetry evaluates to UNKNOWN.',
        timestamp: 'LIVE',
        targetSection: 'inventory',
      });
    }
    return items;
  }, [reports, verifications, zones]);

  const unreadNotifications = notificationsDismissed ? 0 : notifications.length;

  const markNotificationsRead = useCallback(() => {
    setNotificationsDismissed(true);
  }, []);

  const createZone = useCallback(
    async (draft: AdminZoneFormDraft): Promise<AdminParkingZone> => {
      const created = await adminApi.createZone(draft);
      await refreshAll();
      setSelectedZoneId(created.id);
      showAdminToast(
        `Created Nagpur location '${created.name}' (UNVERIFIED / UNKNOWN).`
      );
      return created;
    },
    [refreshAll, showAdminToast]
  );

  const updateZoneMetadata = useCallback(
    async (zoneId: string, draft: AdminZoneFormDraft): Promise<AdminParkingZone> => {
      const updated = await adminApi.updateZoneMetadata(zoneId, draft);
      await refreshAll();
      showAdminToast(`Updated metadata for '${updated.name}'.`);
      return updated;
    },
    [refreshAll, showAdminToast]
  );

  const updateLegalVerification = useCallback(
    async (
      zoneId: string,
      payload: {
        legal_verification_status: LegalVerificationStatus;
        authority_name?: string;
        authority_reference?: string;
        reason: string;
      }
    ): Promise<AdminParkingZone> => {
      const updated = await adminApi.updateLegalVerification(zoneId, payload);
      await refreshAll();
      showAdminToast(
        `Updated legal verification to ${updated.verificationStatus}.`
      );
      return updated;
    },
    [refreshAll, showAdminToast]
  );

  const addParkingSpace = useCallback(
    async (zoneId: string, draft: AdminSpaceFormDraft): Promise<void> => {
      await adminApi.addParkingSpace(zoneId, draft);
      await refreshAll();
      showAdminToast(`Added parking space '${draft.spaceCode.trim().toUpperCase()}'.`);
    },
    [refreshAll, showAdminToast]
  );

  const recordObservation = useCallback(
    async (zoneId: string, draft: AdminObservationDraft): Promise<void> => {
      await adminApi.recordObservation(zoneId, draft);
      await refreshAll();
      showAdminToast(
        `Recorded ${draft.observedStatus} observation (${draft.sourceType}).`
      );
    },
    [refreshAll, showAdminToast]
  );

  const updateReportReview = useCallback(
    async (reportId: string, nextStatus: AdminReportStatus, notes: string) => {
      await adminApi.decideReport(reportId, nextStatus, notes);
      await refreshAll();
      showAdminToast(
        `Report updated to ${nextStatus}. Zone availability was NOT automatically altered.`
      );
    },
    [refreshAll, showAdminToast]
  );

  const issueEmployeeInvite = useCallback(
    async (payload: {
      department_name: string;
      assigned_ward?: string;
      target_email?: string;
      expires_in_hours: number;
    }) => {
      const created = await adminApi.issueEmployeeInvite(payload);
      await refreshAll();
      showAdminToast(`Single-use invite issued (${created.invite_code}).`);
      return created;
    },
    [refreshAll, showAdminToast]
  );

  const decideEmployeeVerification = useCallback(
    async (
      userId: string,
      decision: 'VERIFIED' | 'REJECTED',
      reviewNotes: string
    ) => {
      await adminApi.decideEmployeeVerification(userId, decision, reviewNotes);
      await refreshAll();
      showAdminToast(`Employee verification marked ${decision}.`);
    },
    [refreshAll, showAdminToast]
  );

  const value = useMemo<AdminContextValue>(
    () => ({
      zones,
      reports,
      verifications,
      invites,
      userAccounts,
      auditLogs,
      analyticsSummary,
      notifications,
      loading,
      error,
      adminOnlyError,
      lastSyncedAt,
      selectedZoneId,
      setSelectedZoneId,
      selectedReportId,
      setSelectedReportId,
      wardFilter,
      setWardFilter,
      unreadNotifications,
      markNotificationsRead,
      refreshAll,
      createZone,
      updateZoneMetadata,
      updateLegalVerification,
      addParkingSpace,
      recordObservation,
      updateReportReview,
      issueEmployeeInvite,
      decideEmployeeVerification,
      toastMessage,
      showAdminToast,
      dismissAdminToast,
    }),
    [
      zones,
      reports,
      verifications,
      invites,
      userAccounts,
      auditLogs,
      analyticsSummary,
      notifications,
      loading,
      error,
      adminOnlyError,
      lastSyncedAt,
      selectedZoneId,
      selectedReportId,
      wardFilter,
      unreadNotifications,
      markNotificationsRead,
      refreshAll,
      createZone,
      updateZoneMetadata,
      updateLegalVerification,
      addParkingSpace,
      recordObservation,
      updateReportReview,
      issueEmployeeInvite,
      decideEmployeeVerification,
      toastMessage,
      showAdminToast,
      dismissAdminToast,
    ]
  );

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used inside an AdminProvider');
  }
  return ctx;
}
