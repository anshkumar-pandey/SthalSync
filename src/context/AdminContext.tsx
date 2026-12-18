import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ADMIN_INITIAL_UPDATES,
  INITIAL_ADMIN_REPORTS,
  INITIAL_ADMIN_ZONES,
} from '@/data/adminDemoData';
import type {
  AdminActivityItem,
  AdminCitizenReport,
  AdminFormDraft,
  AdminParkingStatus,
  AdminParkingZone,
  AdminReportStatus,
} from '@/types/admin';
import { gridToLatLng } from '@/data/bengaluruCartography';

export function enforceStaleUnknownRule(
  status: AdminParkingStatus,
  isStale: boolean
): AdminParkingStatus {
  // Stale telemetry can never be advertised as AVAILABLE
  if (isStale) return 'UNKNOWN';
  return status;
}

interface AdminContextValue {
  zones: AdminParkingZone[];
  reports: AdminCitizenReport[];
  updates: AdminActivityItem[];
  selectedZoneId: string;
  setSelectedZoneId: (id: string) => void;
  selectedReportId: string;
  setSelectedReportId: (id: string) => void;
  regionId: string;
  setRegionId: (id: string) => void;
  unreadNotifications: number;
  markNotificationsRead: () => void;
  saveDemoZone: (
    mode: 'add' | 'edit',
    targetId: string | null,
    draft: AdminFormDraft
  ) => AdminParkingZone;
  updateReportReview: (
    reportId: string,
    nextStatus: AdminReportStatus,
    notes: string
  ) => void;
  toastMessage: string | null;
  showAdminToast: (msg: string) => void;
  dismissAdminToast: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [zones, setZones] = useState<AdminParkingZone[]>(INITIAL_ADMIN_ZONES);
  const [reports, setReports] = useState<AdminCitizenReport[]>(
    INITIAL_ADMIN_REPORTS
  );
  const [updates, setUpdates] = useState<AdminActivityItem[]>(
    ADMIN_INITIAL_UPDATES
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string>('ZN-104');
  const [selectedReportId, setSelectedReportId] = useState<string>('RPT-882');
  const [regionId, setRegionId] = useState<string>('bengaluru-central');
  const [unreadNotifications, setUnreadNotifications] = useState<number>(3);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showAdminToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }, []);

  const dismissAdminToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const markNotificationsRead = useCallback(() => {
    setUnreadNotifications(0);
  }, []);

  const saveDemoZone = useCallback(
    (
      mode: 'add' | 'edit',
      targetId: string | null,
      draft: AdminFormDraft
    ): AdminParkingZone => {
      const cap = Math.max(1, Number.parseInt(draft.totalCapacity, 10) || 20);
      const shortLoc = draft.location.split(',')[0].trim() || draft.location.trim();

      if (mode === 'edit' && targetId) {
        let updatedZone: AdminParkingZone | null = null;
        setZones((prev) =>
          prev.map((z) => {
            if (z.id !== targetId) return z;
            const enforcedStatus = enforceStaleUnknownRule(
              draft.status,
              z.isStale
            );
            const nextAvail =
              enforcedStatus === 'UNKNOWN'
                ? null
                : enforcedStatus === 'OCCUPIED' || enforcedStatus === 'NOT_ALLOWED'
                  ? 0
                  : Math.min(cap, z.availableSpaces ?? Math.round(cap * 0.35));
            updatedZone = {
              ...z,
              name: draft.name.trim(),
              location: draft.location.trim(),
              localityShort: shortLoc,
              coordinatesLabel: draft.coordinatesLabel.trim(),
              category: draft.category,
              totalCapacity: cap,
              availableSpaces: nextAvail,
              status: enforcedStatus,
              permittedVehicles: draft.permittedVehicles.trim(),
              operatingSchedule: draft.operatingSchedule.trim(),
              verificationStatus: draft.verificationStatus,
              lastVerifiedLabel: 'Just now',
            };
            return updatedZone;
          })
        );
        const fallback = updatedZone ?? zones[0];
        setUpdates((prev) => [
          {
            id: `upd-${Date.now()}`,
            message: `${targetId} metadata updated in demo prototype`,
            mobileMessage: `${targetId} updated (Demo)`,
            timestamp: 'Just now',
            tone: 'neutral',
          },
          ...prev.slice(0, 3),
        ]);
        showAdminToast(
          `Prototype update saved for ${targetId} (${draft.name.trim()}). Not persisted to a municipal backend.`
        );
        return fallback;
      }

      // Add mode
      const nextNum = 600 + zones.length * 7;
      const newId = `ZN-${nextNum}`;
      const newZone: AdminParkingZone = {
        id: newId,
        name: draft.name.trim(),
        location: draft.location.trim(),
        localityShort: shortLoc,
        coordinatesLabel: draft.coordinatesLabel.trim(),
        mapPosition: gridToLatLng(
          340 + ((zones.length * 85) % 420),
          230 + ((zones.length * 70) % 340)
        ),
        category: draft.category,
        totalCapacity: cap,
        availableSpaces:
          draft.status === 'UNKNOWN'
            ? null
            : draft.status === 'OCCUPIED' || draft.status === 'NOT_ALLOWED'
              ? 0
              : Math.max(1, Math.round(cap * 0.4)),
        status: enforceStaleUnknownRule(draft.status, false),
        isStale: false,
        confidencePercent:
          draft.verificationStatus === 'DEMO / ADMIN REVIEWED' ? 92 : 68,
        confidenceSource:
          draft.verificationStatus === 'DEMO / ADMIN REVIEWED'
            ? 'ADMIN DEMO'
            : 'UNVERIFIED DEMO',
        lastVerifiedLabel: 'Just now',
        permittedVehicles: draft.permittedVehicles.trim(),
        operatingSchedule: draft.operatingSchedule.trim(),
        verificationStatus: draft.verificationStatus,
        utilisationPercent: 60.0,
      };
      setZones((prev) => [newZone, ...prev]);
      setSelectedZoneId(newId);
      setUpdates((prev) => [
        {
          id: `upd-${Date.now()}`,
          message: `${newId} added to demo inventory (${cap} bays)`,
          mobileMessage: `${newId} added (Demo)`,
          timestamp: 'Just now',
          tone: 'available',
        },
        ...prev.slice(0, 3),
      ]);
      showAdminToast(
        `Added demo zone ${newId} (${newZone.name}). Prototype state only.`
      );
      return newZone;
    },
    [showAdminToast, zones]
  );

  const updateReportReview = useCallback(
    (reportId: string, nextStatus: AdminReportStatus, notes: string) => {
      // Business guardrail: citizen report review NEVER automatically alters zone parking availability
      setReports((prev) =>
        prev.map((rpt) =>
          rpt.id === reportId
            ? {
                ...rpt,
                status: nextStatus,
                adminNotes: notes.trim() || rpt.adminNotes,
                submittedTimeline: `Reviewed Just now (${nextStatus})`,
              }
            : rpt
        )
      );
      setUpdates((prev) => [
        {
          id: `upd-rpt-${Date.now()}`,
          message: `${reportId} marked ${nextStatus} (zone availability unchanged)`,
          mobileMessage: `${reportId} -> ${nextStatus}`,
          timestamp: 'Just now',
          tone: 'neutral',
        },
        ...prev.slice(0, 3),
      ]);
      showAdminToast(
        `${reportId} updated to ${nextStatus} (Demo). Underlying zone parking availability was NOT modified.`
      );
    },
    [showAdminToast]
  );

  const value = useMemo<AdminContextValue>(
    () => ({
      zones,
      reports,
      updates,
      selectedZoneId,
      setSelectedZoneId,
      selectedReportId,
      setSelectedReportId,
      regionId,
      setRegionId,
      unreadNotifications,
      markNotificationsRead,
      saveDemoZone,
      updateReportReview,
      toastMessage,
      showAdminToast,
      dismissAdminToast,
    }),
    [
      zones,
      reports,
      updates,
      selectedZoneId,
      selectedReportId,
      regionId,
      unreadNotifications,
      markNotificationsRead,
      saveDemoZone,
      updateReportReview,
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
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return ctx;
}
