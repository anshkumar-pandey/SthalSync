import { useEffect, useState, type FormEvent } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import type {
  AdminFormDraft,
  AdminParkingCategory,
  AdminParkingStatus,
  AdminParkingZone,
  AdminVerificationStatus,
} from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminZoneEditorProps {
  mode: 'add' | 'edit';
  zone: AdminParkingZone | null;
  variant: 'desktop' | 'mobile';
  openOnMobile?: boolean;
  onCloseMobile?: () => void;
  onModeChange: (mode: 'add' | 'edit') => void;
  onSave: (
    mode: 'add' | 'edit',
    targetId: string | null,
    draft: AdminFormDraft
  ) => void;
}

const CATEGORIES: AdminParkingCategory[] = [
  'Multi-Bay',
  'Curbside',
  'Surface Lot',
  'EV Hub',
];

const STATUSES: AdminParkingStatus[] = [
  'AVAILABLE',
  'OCCUPIED',
  'UNKNOWN',
  'NOT_ALLOWED',
  'TEMPORARILY_CLAIMED',
];

function zoneToDraft(zone: AdminParkingZone): AdminFormDraft {
  return {
    name: zone.name,
    location: zone.location,
    coordinatesLabel: zone.coordinatesLabel,
    category: zone.category,
    totalCapacity: String(zone.totalCapacity),
    permittedVehicles: zone.permittedVehicles,
    operatingSchedule: zone.operatingSchedule,
    verificationStatus: zone.verificationStatus,
    status: zone.status,
  };
}

const BLANK_DRAFT: AdminFormDraft = {
  name: '',
  location: '',
  coordinatesLabel: '12.9740° N, 77.6012° E',
  category: 'Multi-Bay',
  totalCapacity: '40',
  permittedVehicles: '2W, 4W, EV',
  operatingSchedule: '06:00 - 23:00 Daily',
  verificationStatus: 'DEMO / UNVERIFIED',
  status: 'UNKNOWN',
};

export function AdminZoneEditor({
  mode,
  zone,
  variant,
  openOnMobile = false,
  onCloseMobile,
  onModeChange,
  onSave,
}: AdminZoneEditorProps) {
  const [draft, setDraft] = useState<AdminFormDraft>(() =>
    mode === 'edit' && zone ? zoneToDraft(zone) : BLANK_DRAFT
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [capError, setCapError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setNameError(null);
    setLocError(null);
    setCapError(null);
    if (mode === 'edit' && zone) {
      setDraft(zoneToDraft(zone));
    } else if (mode === 'add') {
      setDraft(BLANK_DRAFT);
    }
  }, [mode, zone?.id]);

  useEffect(() => {
    setSavedBanner(false);
  }, [mode]);

  if (variant === 'mobile' && !openOnMobile) {
    return null;
  }

  const isStaleEdit = mode === 'edit' && Boolean(zone?.isStale);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const capNum = Number.parseInt(draft.totalCapacity, 10);
    const nErr = !draft.name.trim() ? 'Zone name is required.' : null;
    const lErr = !draft.location.trim() ? 'Location is required.' : null;
    const cErr =
      Number.isNaN(capNum) || capNum <= 0
        ? 'Capacity must be greater than 0.'
        : null;

    setNameError(nErr);
    setLocError(lErr);
    setCapError(cErr);
    if (nErr || lErr || cErr) return;

    onSave(mode, mode === 'edit' && zone ? zone.id : null, draft);
    setSavedBanner(true);
  };

  const formContent = (
    <section
      id="zone-form-panel"
      aria-label="Add or edit parking zone"
      className={cn(
        'rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low flex flex-col gap-4',
        variant === 'mobile' ? 'p-4' : 'p-5'
      )}
    >
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant flex-wrap">
        <div>
          <span className="font-mono text-mono-sm text-primary block">
            ZONE EDITOR · PROTOTYPE ONLY
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">
            {mode === 'add'
              ? 'Add New Parking Zone (Demo)'
              : `Edit Parking Zone · ${zone?.id ?? ''} (Demo)`}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onModeChange('add')}
            className={cn(
              'px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change',
              mode === 'add'
                ? 'bg-primary text-on-primary'
                : 'border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface-variant'
            )}
          >
            Add Zone
          </button>
          <button
            type="button"
            onClick={() => onModeChange('edit')}
            disabled={!zone}
            className={cn(
              'px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change disabled:opacity-50',
              mode === 'edit'
                ? 'bg-primary text-on-primary'
                : 'border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface-variant'
            )}
          >
            Edit Selected
          </button>
          {variant === 'mobile' && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close zone editor"
              className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant"
            >
              <MaterialIcon name="close" size={16} />
            </button>
          ) : null}
        </div>
      </div>

      {savedBanner ? (
        <div
          role="status"
          className="p-3.5 rounded border border-available/40 bg-surface-container-low dark:bg-surface-container flex items-center justify-between gap-3 animate-surface-enter"
        >
          <div className="flex items-center gap-3">
            <MaterialIcon
              name="check_circle"
              size={22}
              className="text-available shrink-0"
            />
            <div>
              <span className="font-label text-label-lg text-on-surface block">
                Prototype Save Simulated
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Demo record updated in UI preview only. Not saved to any municipal database.
              </span>
            </div>
          </div>
          <span className="font-mono text-mono-sm text-primary shrink-0">
            DEMO ONLY
          </span>
        </div>
      ) : null}

      {isStaleEdit ? (
        <div className="rounded border border-unknown/40 bg-unknown-container/70 text-on-unknown-container px-3 py-2 flex items-center gap-2">
          <MaterialIcon name="schedule" size={16} className="shrink-0" />
          <span className="font-body text-body-sm">
            This zone has stale telemetry ({zone?.lastVerifiedLabel}). Stale zones default to UNKNOWN and cannot be marked AVAILABLE.
          </span>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        noValidate
        className={cn(
          'grid gap-3.5',
          variant === 'desktop' ? 'grid-cols-4' : 'grid-cols-1'
        )}
      >
        <div className="flex flex-col gap-1">
          <label
            htmlFor="zf-name"
            className="font-label text-label-sm text-on-surface"
          >
            Zone Name
          </label>
          <input
            id="zf-name"
            type="text"
            placeholder="e.g. Lavelle Terrace Bay"
            value={draft.name}
            onChange={(e) => {
              setDraft((prev) => ({ ...prev, name: e.target.value }));
              if (nameError) setNameError(null);
            }}
            className={cn(
              'min-h-10 px-3 rounded border bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:ring-1',
              nameError
                ? 'border-restricted focus:ring-restricted'
                : 'border-outline-variant focus:border-primary focus:ring-primary'
            )}
          />
          {nameError ? (
            <span className="font-body text-body-sm text-restricted">
              {nameError}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="zf-addr"
            className="font-label text-label-sm text-on-surface"
          >
            Address / Location
          </label>
          <input
            id="zf-addr"
            type="text"
            placeholder="Street / Ward, Bengaluru"
            value={draft.location}
            onChange={(e) => {
              setDraft((prev) => ({ ...prev, location: e.target.value }));
              if (locError) setLocError(null);
            }}
            className={cn(
              'min-h-10 px-3 rounded border bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:ring-1',
              locError
                ? 'border-restricted focus:ring-restricted'
                : 'border-outline-variant focus:border-primary focus:ring-primary'
            )}
          />
          {locError ? (
            <span className="font-body text-body-sm text-restricted">
              {locError}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="zf-coords"
            className="font-label text-label-sm text-on-surface"
          >
            Geographic Coordinates
          </label>
          <input
            id="zf-coords"
            type="text"
            value={draft.coordinatesLabel}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                coordinatesLabel: e.target.value,
              }))
            }
            className="min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="zf-cat"
            className="font-label text-label-sm text-on-surface"
          >
            Parking Category
          </label>
          <select
            id="zf-cat"
            value={draft.category}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                category: e.target.value as AdminParkingCategory,
              }))
            }
            className="min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="zf-cap"
            className="font-label text-label-sm text-on-surface"
          >
            Total Capacity
          </label>
          <input
            id="zf-cap"
            type="number"
            value={draft.totalCapacity}
            onChange={(e) => {
              setDraft((prev) => ({ ...prev, totalCapacity: e.target.value }));
              if (capError) setCapError(null);
            }}
            className={cn(
              'min-h-10 px-3 rounded border bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm focus:outline-none focus:ring-1',
              capError
                ? 'border-restricted focus:ring-restricted'
                : 'border-outline-variant focus:border-primary focus:ring-primary'
            )}
          />
          {capError ? (
            <span className="font-body text-body-sm text-restricted">
              {capError}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="zf-veh"
            className="font-label text-label-sm text-on-surface"
          >
            Permitted Vehicles
          </label>
          <input
            id="zf-veh"
            type="text"
            value={draft.permittedVehicles}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                permittedVehicles: e.target.value,
              }))
            }
            className="min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="zf-sched"
            className="font-label text-label-sm text-on-surface"
          >
            Operating Schedule
          </label>
          <input
            id="zf-sched"
            type="text"
            value={draft.operatingSchedule}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                operatingSchedule: e.target.value,
              }))
            }
            className="min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="zf-ver"
            className="font-label text-label-sm text-on-surface"
          >
            Verification &amp; Status
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              id="zf-status"
              aria-label="Availability status"
              value={draft.status}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  status: e.target.value as AdminParkingStatus,
                }))
              }
              className="min-h-10 px-2 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm focus:outline-none focus:border-primary"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <select
              id="zf-ver"
              aria-label="Verification status"
              value={draft.verificationStatus}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  verificationStatus: e.target
                    .value as AdminVerificationStatus,
                }))
              }
              className="min-h-10 px-2 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm focus:outline-none focus:border-primary"
            >
              <option value="DEMO / UNVERIFIED">UNVERIFIED (DEMO)</option>
              <option value="DEMO / ADMIN REVIEWED">REVIEWED (DEMO)</option>
            </select>
          </div>
        </div>

        <div
          className={cn(
            'flex items-center justify-end gap-2 pt-2',
            variant === 'desktop' ? 'col-span-4' : 'col-span-1'
          )}
        >
          {variant === 'mobile' && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="min-h-10 px-4 rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-label-sm"
            >
              Cancel
            </button>
          ) : null}
          <button
            type="submit"
            className="min-h-10 px-5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container dark:hover:text-on-primary-container transition-colors duration-state-change"
          >
            {mode === 'add' ? 'Save New Demo Zone' : 'Save Demo Changes'}
          </button>
        </div>
      </form>
    </section>
  );

  if (variant === 'mobile') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mobile zone editor"
        className="fixed inset-0 z-50 flex items-end bg-black/45 p-3"
        onClick={onCloseMobile}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-h-[90dvh] overflow-y-auto rounded animate-surface-enter"
        >
          {formContent}
        </div>
      </div>
    );
  }

  return formContent;
}
