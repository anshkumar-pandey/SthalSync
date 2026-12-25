import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { ThemeModeSelector } from '@/components/ThemeModeSelector';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { isWithinNagpurBounds } from '@/data/nagpurCartography';
import type { LatLngTuple, ParkingZone, TelemetryAlert } from '@/types/parking';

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
      className="fixed bottom-20 lg:bottom-16 left-4 right-4 lg:right-auto lg:left-20 z-50 rounded-xl border border-primary/50 bg-inverse-surface/95 dark:bg-surface-container-highest/95 backdrop-blur-xl text-inverse-on-surface dark:text-on-surface px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md shadow-xl animate-toast-enter"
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
  const { theme, isDark } = useTheme();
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
        className="w-full max-w-md rounded-2xl border border-aurora-border aurora-glass-card p-gutter-xl shadow-2xl flex flex-col gap-gutter-lg animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-aurora-border pb-gutter-md">
          <div>
            <h2 id="settings-title" className="font-aurora-display font-bold text-[20px] text-aurora-text">
              Appearance &amp; Display
            </h2>
            <p className="font-aurora-body text-[13px] text-aurora-muted">
              Aurora Glass theme polarity &amp; Nagpur cartography
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-full border border-aurora-border bg-aurora-panel/90 flex items-center justify-center text-aurora-muted hover:text-aurora-text hover:border-border-hover transition-colors duration-state-change"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-aurora-muted">
              APPEARANCE MODE
            </span>
            <span className="font-aurora-mono text-[11px] text-[#006C4F] dark:text-brand-emerald uppercase">
              {theme === 'system' ? `SYSTEM (${isDark ? 'DARK' : 'LIGHT'})` : theme}
            </span>
          </div>
          <ThemeModeSelector variant="cards" />
        </div>

        <div className="rounded-xl border border-aurora-border bg-aurora-card/75 p-gutter-md flex items-center justify-between gap-2">
          <div>
            <span className="font-label text-label-sm text-aurora-muted block">
              CARTOGRAPHIC LAYER
            </span>
            <span className="font-aurora-body text-[13px] text-aurora-text">
              {isDark
                ? 'Night Forest-Slate · Google Maps'
                : 'Daylight Mint · Google Maps'}
            </span>
          </div>
          <span className="font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container shrink-0">
            AURORA GLASS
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
        className="w-full max-w-md rounded-2xl border border-aurora-border aurora-glass-card shadow-2xl p-gutter-xl flex flex-col gap-gutter-md animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-aurora-border pb-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <MaterialIcon name="verified_user" size={20} className="text-[#006C4F] dark:text-brand-emerald" />
            <div>
              <h2 id="permit-wallet-title" className="font-aurora-display font-bold text-[19px] text-aurora-text">
                Permit Wallet &amp; Authority
              </h2>
              <p className="font-aurora-mono text-[10.5px] text-aurora-muted">
                NAGPUR VERIFIED ZONES · SESSION CHECK
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permit wallet"
            className="w-9 h-9 rounded-full border border-aurora-border bg-aurora-panel/90 flex items-center justify-center text-aurora-muted hover:text-aurora-text hover:border-border-hover transition-colors duration-state-change"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        <div className="rounded-xl border border-aurora-border bg-aurora-card/75 p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald block">
              NAGPUR MUNICIPAL PERMIT STATUS
            </span>
            <span className="font-aurora-body text-[13px] text-aurora-muted">
              Verified municipal zones loaded: {legalZones.length}
            </span>
          </div>
          <span className="font-aurora-mono text-[10.5px] px-2.5 py-0.5 rounded-full border border-available/40 bg-available-container/50 text-available shrink-0">
            VERIFIED
          </span>
        </div>

        <div className="flex flex-col divide-y divide-aurora-border/70 border border-aurora-border bg-aurora-card/60 rounded-xl overflow-hidden">
          {legalZones.map((zone) => (
            <div
              key={zone.id}
              className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
            >
              <div className="min-w-0">
                <span className="font-aurora-body font-semibold text-[13.5px] text-aurora-text block truncate">
                  {zone.title}
                </span>
                <span className="font-aurora-mono text-[11px] text-aurora-muted block">
                  {zone.legalAuthority}
                </span>
              </div>
              <span className="font-aurora-mono text-[11px] text-available shrink-0">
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
      className="fixed top-16 right-4 lg:right-6 z-50 w-80 rounded-2xl border border-aurora-border aurora-glass-card shadow-2xl divide-y divide-aurora-border/70 animate-surface-enter overflow-hidden"
    >
      <div className="px-gutter-md py-gutter-sm bg-aurora-card/80 flex items-center justify-between">
        <span className="font-aurora-body font-semibold text-[13.5px] text-aurora-text">
          Live Telemetry Feed
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notifications"
          className="text-aurora-muted hover:text-aurora-text p-0.5"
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
          className="w-full text-left px-gutter-md py-gutter-sm hover:bg-aurora-card/65 transition-colors duration-state-change flex items-start gap-gutter-sm"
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
        className="w-full max-w-md rounded-2xl border border-aurora-border aurora-glass-card shadow-2xl p-gutter-xl flex flex-col gap-gutter-md animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-aurora-border pb-gutter-sm">
          <div>
            <h2 id="report-modal-title" className="font-aurora-display font-bold text-[19px] text-aurora-text">
              Report Zone Issue
            </h2>
            <p className="font-aurora-mono text-[11px] text-aurora-muted">
              {zone.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="w-9 h-9 rounded-full border border-aurora-border bg-aurora-panel/90 flex items-center justify-center text-aurora-muted hover:text-aurora-text hover:border-border-hover transition-colors duration-state-change"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        {!isAuthenticated || !isProfileRegistered ? (
          <div className="rounded-xl border border-unknown/50 bg-unknown-container/80 p-gutter-md flex flex-col gap-gutter-xs text-on-unknown-container">
            <span className="font-aurora-mono text-[10.5px]">AUTHENTICATION REQUIRED</span>
            <p className="font-aurora-body text-[13px]">
              {!isAuthenticated
                ? 'Sign in with a SthalSync driver account to queue an official report for municipal review.'
                : 'Complete your driver profile registration before submitting reports.'}
            </p>
            <Link
              to={!isAuthenticated ? '/login' : '/register'}
              state={!isAuthenticated ? undefined : { completeProfile: true }}
              onClick={onClose}
              className="mt-1 inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] font-aurora-body font-semibold text-[12px] w-fit shadow-sm"
            >
              {!isAuthenticated ? 'Go to Sign In' : 'Complete Registration'}
            </Link>
          </div>
        ) : null}

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="issue-type-select"
            className="font-label text-label-sm text-aurora-muted"
          >
            DISCREPANCY TYPE
          </label>
          <select
            id="issue-type-select"
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="rounded-xl border border-aurora-border bg-aurora-input/95 px-gutter-md py-gutter-sm font-aurora-body text-[14px] text-aurora-text hover:border-border-hover focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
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
            className="font-label text-label-sm text-aurora-muted"
          >
            OBSERVATION NOTES (OPTIONAL)
          </label>
          <textarea
            id="issue-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe curb blockage, warden update, or signage change..."
            className="rounded-xl border border-aurora-border bg-aurora-input/95 px-gutter-md py-gutter-sm font-aurora-body text-[14px] text-aurora-text placeholder:text-aurora-muted hover:border-border-hover focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        {validNagpurGps ? (
          <label className="flex items-center gap-2 font-aurora-body text-[13px] text-aurora-text cursor-pointer select-none">
            <input
              type="checkbox"
              checked={attachGps}
              onChange={(e) => setAttachGps(e.target.checked)}
              className="w-4 h-4 rounded-sm border border-aurora-border accent-primary"
            />
            <span>
              Attach my current Nagpur GPS ({validNagpurGps[0].toFixed(4)}° N, {validNagpurGps[1].toFixed(4)}° E)
            </span>
          </label>
        ) : null}

        <p className="font-aurora-mono text-[10.5px] text-aurora-muted">
          NOTE: Citizen reports queue for municipal verification and never automatically mark a zone AVAILABLE.
        </p>

        {error ? (
          <span role="alert" className="font-aurora-body text-[13px] text-restricted">
            {error}
          </span>
        ) : null}

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-aurora-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-10 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[13px] hover:border-border-hover transition-colors duration-state-change"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !isAuthenticated || !isProfileRegistered}
            className="px-5 min-h-10 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13px] shadow-sm transition-colors duration-state-change disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
