import { useEffect, useState, type FormEvent } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import { useAuth } from '@/context/AuthContext';
import type {
  AdminCitizenReport,
  AdminObservationDraft,
  AdminParkingStatus,
  AdminParkingZone,
  AdminSpaceFormDraft,
} from '@/types/admin';
import type { BackendVehicleType, LegalVerificationStatus } from '@/types/parking';

interface AdminZoneInspectorProps {
  mode: 'overview' | 'inventory';
  zone: AdminParkingZone | null;
  selectedReport?: AdminCitizenReport | null;
  onOpenInventory?: () => void;
  onReviewReports?: () => void;
  onEditZone?: () => void;
  onUpdateVerification?: (
    zoneId: string,
    payload: {
      legal_verification_status: LegalVerificationStatus;
      authority_name?: string;
      reason: string;
    }
  ) => Promise<void>;
  onAddSpace?: (zoneId: string, draft: AdminSpaceFormDraft) => Promise<void>;
  onRecordObservation?: (
    zoneId: string,
    draft: AdminObservationDraft
  ) => Promise<void>;
}

const LEGAL_STATUSES: LegalVerificationStatus[] = [
  'UNVERIFIED',
  'VERIFIED_LEGAL',
  'RESTRICTED_NO_PARKING',
  'TEMPORARILY_CLAIMED',
];

const OBS_STATUSES: AdminParkingStatus[] = [
  'AVAILABLE',
  'OCCUPIED',
  'UNKNOWN',
  'NOT_ALLOWED',
  'TEMPORARILY_CLAIMED',
];

export function AdminZoneInspector({
  mode,
  zone,
  selectedReport,
  onOpenInventory,
  onReviewReports,
  onEditZone,
  onUpdateVerification,
  onAddSpace,
  onRecordObservation,
}: AdminZoneInspectorProps) {
  const { backendUser } = useAuth();
  const isAdmin = backendUser?.role === 'ADMIN';

  const [verifStatus, setVerifStatus] =
    useState<LegalVerificationStatus>('UNVERIFIED');
  const [verifReason, setVerifReason] = useState('');
  const [verifBusy, setVerifBusy] = useState(false);

  const [spaceCode, setSpaceCode] = useState('');
  const [spaceVehicleType, setSpaceVehicleType] =
    useState<BackendVehicleType>('FOUR_WHEELER');
  const [spaceTotalSlots, setSpaceTotalSlots] = useState('10');
  const [spaceBusy, setSpaceBusy] = useState(false);

  const [obsSpaceId, setObsSpaceId] = useState('');
  const [obsStatus, setObsStatus] = useState<AdminParkingStatus>('AVAILABLE');
  const [obsSlots, setObsSlots] = useState('');
  const [obsConfidence, setObsConfidence] = useState('85');
  const [obsSource, setObsSource] = useState<
    'GOV_WARDEN' | 'ADMIN_MANUAL' | 'AUTHORIZED_SENSOR'
  >(isAdmin ? 'ADMIN_MANUAL' : 'GOV_WARDEN');
  const [obsTtl, setObsTtl] = useState('900');
  const [obsNotes, setObsNotes] = useState('');
  const [obsBusy, setObsBusy] = useState(false);

  const [panelError, setPanelError] = useState<string | null>(null);

  useEffect(() => {
    if (zone) {
      setVerifStatus(zone.verificationStatus);
      setVerifReason('');
      setObsSpaceId('');
      setObsSource(isAdmin ? 'ADMIN_MANUAL' : 'GOV_WARDEN');
      setPanelError(null);
    }
  }, [zone?.id, zone?.verificationStatus, isAdmin]);

  if (!zone && !selectedReport) {
    return (
      <aside
        aria-label="Zone inspector"
        className="rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container-low/90 backdrop-blur-md p-5 flex flex-col gap-2 shadow-sm"
      >
        <span className="font-mono text-mono-sm text-on-surface-variant">
          INSPECTOR READY
        </span>
        <h2 className="font-headline text-headline-md text-on-surface">
          No Location Selected
        </h2>
        <p className="font-body text-body-sm text-on-surface-variant">
          Register or select a Nagpur parking location to inspect legal verification, spaces, and availability observations.
        </p>
      </aside>
    );
  }

  const isReportInspect = mode === 'overview' && Boolean(selectedReport);

  if (mode === 'inventory' && zone) {
    const handleVerifySubmit = async (e: FormEvent) => {
      e.preventDefault();
      if (!onUpdateVerification) return;
      if (verifReason.trim().length < 3) {
        setPanelError('Verification reason must be at least 3 characters.');
        return;
      }
      setPanelError(null);
      setVerifBusy(true);
      try {
        await onUpdateVerification(zone.id, {
          legal_verification_status: verifStatus,
          authority_name: zone.authorityName || undefined,
          reason: verifReason.trim(),
        });
        setVerifReason('');
      } catch (err) {
        setPanelError(
          err instanceof Error ? err.message : 'Failed to update legal verification.'
        );
      } finally {
        setVerifBusy(false);
      }
    };

    const handleAddSpaceSubmit = async (e: FormEvent) => {
      e.preventDefault();
      if (!onAddSpace) return;
      if (spaceCode.trim().length < 2) {
        setPanelError('Space code must be at least 2 characters.');
        return;
      }
      setPanelError(null);
      setSpaceBusy(true);
      try {
        await onAddSpace(zone.id, {
          spaceCode: spaceCode.trim(),
          vehicleType: spaceVehicleType,
          totalSlots: spaceTotalSlots,
        });
        setSpaceCode('');
      } catch (err) {
        setPanelError(
          err instanceof Error ? err.message : 'Failed to add parking space.'
        );
      } finally {
        setSpaceBusy(false);
      }
    };

    const handleObsSubmit = async (e: FormEvent) => {
      e.preventDefault();
      if (!onRecordObservation) return;
      setPanelError(null);
      setObsBusy(true);
      try {
        await onRecordObservation(zone.id, {
          spaceId: obsSpaceId,
          observedStatus: obsStatus,
          availableSlotsCount: obsSlots,
          confidencePercent: obsConfidence,
          sourceType: obsSource,
          ttlSeconds: obsTtl,
          notes: obsNotes,
        });
        setObsNotes('');
        setObsSlots('');
      } catch (err) {
        setPanelError(
          err instanceof Error ? err.message : 'Observation rejected by backend.'
        );
      } finally {
        setObsBusy(false);
      }
    };

    return (
      <aside
        aria-label="Zone details inspector"
        className="rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container-low/90 backdrop-blur-md p-5 flex flex-col gap-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
          <div className="min-w-0">
            <span className="font-mono text-mono-sm text-primary block truncate">
              {zone.slug}
            </span>
            <h2 className="font-headline text-headline-md text-on-surface truncate">
              {zone.name}
            </h2>
          </div>
          <AdminStatusBadge status={zone.status} />
        </div>

        {panelError ? (
          <div
            role="alert"
            className="rounded border border-restricted bg-restricted-container/70 text-on-restricted-container px-3 py-2 font-body text-body-sm"
          >
            {panelError}
          </div>
        ) : null}

        <div className="flex flex-col gap-2 text-body-sm">
          <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Coordinates</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {zone.coordinatesLabel}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Legal Status</span>
            <span className="font-mono text-mono-sm text-primary">
              {zone.verificationStatus}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Confidence (Separate)</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {zone.confidencePercent !== null ? `${zone.confidencePercent}%` : 'N/A'}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Last Observed</span>
            <span className="font-mono text-mono-sm text-on-surface">
              {zone.lastVerifiedLabel}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Schedule</span>
            <span className="font-mono text-mono-sm text-on-surface">
              {zone.operatingSchedule}
            </span>
          </div>
        </div>

        {/* Spaces Breakdown */}
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-on-surface-variant">
            PARKING SPACES ({zone.spaces.length})
          </span>
          {zone.spaces.length === 0 ? (
            <span className="font-body text-body-sm text-on-surface-variant">
              No vehicle spaces configured yet.
            </span>
          ) : (
            <div className="flex flex-col gap-1">
              {zone.spaces.map((sp) => (
                <div
                  key={sp.id}
                  className="px-2.5 py-1.5 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-2 font-mono text-mono-sm"
                >
                  <span className="text-on-surface">
                    {sp.space_code} · {sp.vehicle_type}
                  </span>
                  <span className="text-primary">
                    {sp.effective_status === 'AVAILABLE' && sp.available_slots !== null
                      ? `${sp.available_slots}/${sp.total_slots} OPEN`
                      : `${sp.effective_status} (${sp.total_slots})`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {onEditZone ? (
          <button
            type="button"
            onClick={onEditZone}
            className="w-full min-h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm flex items-center justify-center gap-1.5 hover:border-primary"
          >
            <MaterialIcon name="edit" size={16} />
            <span>Edit Location Metadata</span>
          </button>
        ) : null}

        {/* Add Space Form */}
        {onAddSpace ? (
          <form
            onSubmit={handleAddSpaceSubmit}
            className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3 flex flex-col gap-2"
          >
            <span className="font-mono text-mono-sm text-primary">
              ADD VEHICLE SPACE
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="text"
                placeholder="4W-A1"
                value={spaceCode}
                onChange={(e) => setSpaceCode(e.target.value)}
                aria-label="Space code"
                className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              />
              <select
                value={spaceVehicleType}
                onChange={(e) =>
                  setSpaceVehicleType(e.target.value as BackendVehicleType)
                }
                aria-label="Vehicle type"
                className="min-h-8 px-1.5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              >
                <option value="FOUR_WHEELER">4W</option>
                <option value="TWO_WHEELER">2W</option>
                <option value="EV">EV</option>
              </select>
              <input
                type="number"
                min={1}
                value={spaceTotalSlots}
                onChange={(e) => setSpaceTotalSlots(e.target.value)}
                aria-label="Total slots"
                className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              />
            </div>
            <button
              type="submit"
              disabled={spaceBusy}
              className="min-h-8 rounded bg-primary text-on-primary font-label text-label-sm disabled:opacity-60"
            >
              {spaceBusy ? 'Adding...' : 'Add Space'}
            </button>
          </form>
        ) : null}

        {/* Legal Verification Form (ADMIN only) */}
        {onUpdateVerification ? (
          isAdmin ? (
            <form
              onSubmit={handleVerifySubmit}
              className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3 flex flex-col gap-2"
            >
              <span className="font-mono text-mono-sm text-primary">
                LEGAL VERIFICATION (ADMIN ONLY)
              </span>
              <select
                aria-label="Legal verification status"
                value={verifStatus}
                onChange={(e) =>
                  setVerifStatus(e.target.value as LegalVerificationStatus)
                }
                className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              >
                {LEGAL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={verifReason}
                onChange={(e) => setVerifReason(e.target.value)}
                placeholder="Reason / NMC gazette ref..."
                aria-label="Verification reason"
                className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-body text-body-sm"
              />
              <button
                type="submit"
                disabled={verifBusy}
                className="min-h-8 rounded bg-primary text-on-primary font-label text-label-sm disabled:opacity-60"
              >
                {verifBusy ? 'Updating...' : 'Apply Legal Verification'}
              </button>
            </form>
          ) : (
            <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3">
              <span className="font-mono text-mono-sm text-on-surface-variant block">
                LEGAL VERIFICATION RESTRICTED
              </span>
              <p className="font-body text-body-sm text-on-surface-variant">
                Only an ADMIN account may approve or restrict legal parking status.
              </p>
            </div>
          )
        ) : null}

        {/* Record Observation Form */}
        {onRecordObservation ? (
          <form
            onSubmit={handleObsSubmit}
            className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3 flex flex-col gap-2"
          >
            <span className="font-mono text-mono-sm text-primary">
              RECORD AVAILABILITY OBSERVATION
            </span>
            <select
              aria-label="Observation target scope"
              value={obsSpaceId}
              onChange={(e) => setObsSpaceId(e.target.value)}
              className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
            >
              <option value="">Location-Level</option>
              {zone.spaces.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  Space: {sp.space_code} ({sp.total_slots} slots)
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                aria-label="Observed status"
                value={obsStatus}
                onChange={(e) =>
                  setObsStatus(e.target.value as AdminParkingStatus)
                }
                className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              >
                {OBS_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                placeholder="Open slots"
                value={obsSlots}
                onChange={(e) => setObsSlots(e.target.value)}
                aria-label="Observed open slots"
                className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="number"
                min={0}
                max={100}
                value={obsConfidence}
                onChange={(e) => setObsConfidence(e.target.value)}
                aria-label="Confidence percentage"
                placeholder="Conf %"
                className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              />
              <select
                aria-label="Observation source type"
                value={obsSource}
                onChange={(e) =>
                  setObsSource(
                    e.target.value as
                      | 'GOV_WARDEN'
                      | 'ADMIN_MANUAL'
                      | 'AUTHORIZED_SENSOR'
                  )
                }
                className="min-h-8 px-1.5 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              >
                {isAdmin ? (
                  <>
                    <option value="ADMIN_MANUAL">ADMIN_MANUAL</option>
                    <option value="AUTHORIZED_SENSOR">AUTHORIZED_SENSOR</option>
                  </>
                ) : (
                  <option value="GOV_WARDEN">GOV_WARDEN</option>
                )}
              </select>
              <input
                type="number"
                min={60}
                max={86400}
                value={obsTtl}
                onChange={(e) => setObsTtl(e.target.value)}
                aria-label="TTL seconds"
                placeholder="TTL s"
                className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-mono text-mono-sm"
              />
            </div>
            <input
              type="text"
              value={obsNotes}
              onChange={(e) => setObsNotes(e.target.value)}
              placeholder="Field observation notes (optional)"
              aria-label="Observation notes"
              className="min-h-8 px-2 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface text-on-surface font-body text-body-sm"
            />
            <button
              type="submit"
              disabled={obsBusy}
              className="min-h-8 rounded border border-primary bg-primary text-on-primary font-label text-label-sm disabled:opacity-60"
            >
              {obsBusy ? 'Recording...' : 'Submit Observation'}
            </button>
          </form>
        ) : null}
      </aside>
    );
  }

  const targetZone = zone!;
  const headerTag =
    isReportInspect && selectedReport
      ? `REPORT · ${selectedReport.zoneShort.toUpperCase()}`
      : `${targetZone.slug.toUpperCase()} · ${targetZone.verificationStatus}`;
  const displayName =
    isReportInspect && selectedReport ? selectedReport.zoneName : targetZone.name;
  const displayStatus: AdminParkingStatus =
    isReportInspect && selectedReport ? targetZone.status : targetZone.status;
  const capacityText =
    targetZone.status === 'AVAILABLE' && targetZone.availableSpaces !== null
      ? `${targetZone.availableSpaces} / ${targetZone.totalCapacity} FREE`
      : targetZone.totalCapacity > 0
        ? `${targetZone.status} · ${targetZone.totalCapacity} CAP`
        : targetZone.status;
  const confidenceText = isReportInspect
    ? 'CITIZEN REPORT (UNVERIFIED)'
    : targetZone.confidencePercent !== null
      ? `${targetZone.confidencePercent}% CONFIDENCE`
      : 'CONFIDENCE N/A';

  return (
    <aside
      aria-label="Selected parking zone inspector"
      className="rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-4"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
          <div className="min-w-0">
            <span className="font-mono text-mono-sm text-primary block truncate">
              {headerTag}
            </span>
            <h2 className="font-headline text-headline-md text-on-surface truncate">
              {displayName}
            </h2>
          </div>
          <AdminStatusBadge status={displayStatus} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3">
            <span className="font-label text-label-sm text-on-surface-variant block">
              Operational State
            </span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {capacityText}
            </span>
          </div>
          <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3">
            <span className="font-label text-label-sm text-on-surface-variant block">
              Confidence (Separate)
            </span>
            <span className="font-mono text-mono-sm text-primary tabular-nums">
              {confidenceText}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 text-body-sm">
          <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Coordinates</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {targetZone.coordinatesLabel}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Legal Status</span>
            <span className="font-mono text-mono-sm text-on-surface">
              {targetZone.verificationStatus}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-outline-variant gap-2">
            <span className="text-on-surface-variant">Last Observed</span>
            <span className="font-mono text-mono-sm text-on-surface">
              {targetZone.lastVerifiedLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        {onOpenInventory ? (
          <button
            type="button"
            onClick={onOpenInventory}
            className="flex-1 min-h-10 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-primary-container dark:hover:text-on-primary-container transition-colors duration-state-change"
          >
            Inspect in Inventory
          </button>
        ) : null}
        {onReviewReports ? (
          <button
            type="button"
            onClick={onReviewReports}
            className="flex-1 min-h-10 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm hover:border-primary transition-colors duration-state-change"
          >
            Review Reports
          </button>
        ) : null}
      </div>
    </aside>
  );
}
