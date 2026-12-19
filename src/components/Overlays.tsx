import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { isWithinNagpurBounds } from '@/data/nagpurCartography';
import type { LatLngTuple, ParkingZone, TelemetryAlert } from '@/types/parking';
import { cn } from '@/utils/cn';

export function ToastBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-16 left-4 right-4 lg:right-auto lg:left-20 z-50 rounded border border-primary bg-inverse-surface dark:bg-surface-container-highest text-inverse-on-surface dark:text-on-surface px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md animate-toast-enter"
    >
      <div className="flex items-center gap-gutter-md min-w-0">
        <MaterialIcon name="check_circle" size={18} className="text-available shrink-0" />
        <span className="font-body text-body-sm truncate">{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-on-surface-variant hover:text-inverse-on-surface dark:hover:text-on-surface p-0.5 shrink-0"
      >
        <MaterialIcon name="close" size={16} />
      </button>
    </div>
  );
}

export function SettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { isDark, setTheme } = useTheme();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-gutter-lg"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl flex flex-col gap-gutter-lg animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-md">
          <div>
            <h2 id="settings-title" className="font-headline text-headline-md text-on-surface">
              Instrument Settings
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Theme polarity and Satellite Editorial Serif display
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant">
            APPEARANCE MODE
          </span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={!isDark}
              className={cn(
                'flex items-center justify-center gap-gutter-xs py-gutter-sm px-gutter-md rounded border font-label text-label-lg transition-colors duration-state-change',
                !isDark
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container'
              )}
            >
              <MaterialIcon name="light_mode" size={16} />
              <span>Light Mode</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={isDark}
              className={cn(
                'flex items-center justify-center gap-gutter-xs py-gutter-sm px-gutter-md rounded border font-label text-label-lg transition-colors duration-state-change',
                isDark
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container'
              )}
            >
              <MaterialIcon name="dark_mode" size={16} />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-label text-label-sm text-on-surface-variant block">
              CARTOGRAPHIC LAYER
            </span>
            <span className="font-body text-body-sm text-on-surface">
              {isDark
                ? 'Night Satellite · Graphite & Jade'
                : 'Satellite · Limestone & Teal'}
            </span>
          </div>
          <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-sm bg-available-container text-on-available-container">
            EDITORIAL SERIF
          </span>
        </div>
      </div>
    </div>
  );
}

export function PermitWalletModal({
  open,
  onClose,
  zones,
}: {
  open: boolean;
  onClose: () => void;
  zones: ParkingZone[];
}) {
  if (!open) return null;
  const legalZones = zones.filter((z) => z.legallyVerified);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="permit-wallet-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-gutter-lg"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl flex flex-col gap-gutter-md animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <MaterialIcon name="verified_user" size={20} className="text-primary" />
            <div>
              <h2 id="permit-wallet-title" className="font-headline text-headline-md text-on-surface">
                Permit Wallet &amp; Authority
              </h2>
              <p className="font-mono text-mono-sm text-on-surface-variant">
                NAGPUR VERIFIED ZONES · SESSION CHECK
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permit wallet"
            className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-mono text-mono-sm text-primary block">
              NAGPUR MUNICIPAL PERMIT STATUS
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Verified municipal zones loaded: {legalZones.length}
            </span>
          </div>
          <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm bg-surface-container text-on-surface">
            VERIFIED
          </span>
        </div>

        <div className="flex flex-col divide-y divide-outline-variant border border-outline-variant rounded">
          {legalZones.map((zone) => (
            <div
              key={zone.id}
              className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
            >
              <div className="min-w-0">
                <span className="font-title text-title-md text-on-surface block truncate">
                  {zone.title}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant block">
                  {zone.legalAuthority}
                </span>
              </div>
              <span className="font-mono text-mono-sm text-available shrink-0">
                {zone.baysDisplay}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NotificationsPopover({
  open,
  onClose,
  alerts,
  onSelectZone,
}: {
  open: boolean;
  onClose: () => void;
  alerts: TelemetryAlert[];
  onSelectZone: (zoneId: string) => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Telemetry notifications"
      className="fixed top-16 right-4 lg:right-6 z-50 w-80 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high divide-y divide-outline-variant animate-surface-enter"
    >
      <div className="px-gutter-md py-gutter-sm flex items-center justify-between">
        <span className="font-label text-label-lg text-on-surface">
          Live Telemetry Feed
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notifications"
          className="text-on-surface-variant hover:text-on-surface p-0.5"
        >
          <MaterialIcon name="close" size={16} />
        </button>
      </div>
      {alerts.map((alert) => (
        <button
          key={alert.id}
          type="button"
          onClick={() => {
            onSelectZone(alert.zoneId);
            onClose();
          }}
          className="w-full text-left px-gutter-md py-gutter-sm hover:bg-surface-container-low dark:hover:bg-surface-container-highest transition-colors duration-state-change flex items-start gap-gutter-sm"
        >
          {alert.severity === 'warning' ? (
            <MaterialIcon name="warning" size={16} className="text-unknown mt-0.5 shrink-0" />
          ) : (
            <MaterialIcon name="check_circle" size={16} className="text-available mt-0.5 shrink-0" />
          )}
          <div className="min-w-0">
            <span className="font-label text-label-lg text-on-surface block">
              {alert.title}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant block">
              {alert.detail}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}

export function ReportIssueModal({
  zone,
  open,
  onClose,
  onSubmitReport,
  userLocation,
}: {
  zone: ParkingZone | null;
  open: boolean;
  onClose: () => void;
  onSubmitReport: (
    zoneTitle: string,
    issueType: string,
    notes?: string,
    reporterCoords?: LatLngTuple | null
  ) => Promise<void>;
  userLocation?: LatLngTuple | null;
}) {
  const { isAuthenticated, isProfileRegistered } = useAuth();
  const [issueType, setIssueType] = useState('Bay count mismatch');
  const [notes, setNotes] = useState('');
  const [attachGps, setAttachGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setSubmitting(false);
      setAttachGps(false);
    }
  }, [open, zone?.id]);

  if (!open || !zone) return null;

  const validNagpurGps =
    userLocation && isWithinNagpurBounds(userLocation[0], userLocation[1])
      ? userLocation
      : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !isProfileRegistered) {
      setError('Sign in with a registered SthalSync account to submit an official report.');
      return;
    }
    const trimmedNotes = notes.trim();
    if (trimmedNotes.length > 0 && trimmedNotes.length < 5) {
      setError('Please enter at least 5 characters or leave notes blank.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmitReport(
        zone.title,
        issueType,
        trimmedNotes || undefined,
        attachGps ? validNagpurGps : null
      );
      setNotes('');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit discrepancy report. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-gutter-lg"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-gutter-xl flex flex-col gap-gutter-md animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <div>
            <h2 id="report-modal-title" className="font-headline text-headline-md text-on-surface">
              Report Zone Issue
            </h2>
            <p className="font-mono text-mono-sm text-on-surface-variant">
              {zone.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        {!isAuthenticated || !isProfileRegistered ? (
          <div className="rounded border border-unknown bg-unknown-container p-gutter-md flex flex-col gap-gutter-xs text-on-unknown-container">
            <span className="font-mono text-mono-sm">AUTHENTICATION REQUIRED</span>
            <p className="font-body text-body-sm">
              {!isAuthenticated
                ? 'Sign in with a SthalSync driver account to queue an official report for municipal review.'
                : 'Complete your driver profile registration before submitting reports.'}
            </p>
            <Link
              to={!isAuthenticated ? '/login' : '/register'}
              state={!isAuthenticated ? undefined : { completeProfile: true }}
              onClick={onClose}
              className="mt-1 inline-flex items-center justify-center px-gutter-md py-1.5 rounded bg-primary text-on-primary font-label text-label-sm w-fit"
            >
              {!isAuthenticated ? 'Go to Sign In' : 'Complete Registration'}
            </Link>
          </div>
        ) : null}

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="issue-type-select"
            className="font-label text-label-sm text-on-surface-variant"
          >
            DISCREPANCY TYPE
          </label>
          <select
            id="issue-type-select"
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="Bay count mismatch">Bay count mismatch</option>
            <option value="Temporary road closure">Temporary road closure</option>
            <option value="Signage / permit conflict">Signage / permit conflict</option>
            <option value="EV charger offline">EV charger offline</option>
          </select>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="issue-notes"
            className="font-label text-label-sm text-on-surface-variant"
          >
            OBSERVATION NOTES (OPTIONAL)
          </label>
          <textarea
            id="issue-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe curb blockage, warden update, or signage change..."
            className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
          />
        </div>

        {validNagpurGps ? (
          <label className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer select-none">
            <input
              type="checkbox"
              checked={attachGps}
              onChange={(e) => setAttachGps(e.target.checked)}
              className="w-4 h-4 rounded-sm border border-outline-variant accent-primary"
            />
            <span>
              Attach my current Nagpur GPS ({validNagpurGps[0].toFixed(4)}° N, {validNagpurGps[1].toFixed(4)}° E)
            </span>
          </label>
        ) : null}

        <p className="font-mono text-mono-sm text-on-surface-variant">
          NOTE: Citizen reports queue for municipal verification and never automatically mark a zone AVAILABLE.
        </p>

        {error ? (
          <span role="alert" className="font-body text-body-sm text-restricted">
            {error}
          </span>
        ) : null}

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-gutter-sm rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface font-label text-label-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !isAuthenticated || !isProfileRegistered}
            className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
