import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Map,
  Moon,
  Satellite,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import type { ParkingZone, TelemetryAlert } from '@/types/parking';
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
        <CheckCircle2
          size={18}
          strokeWidth={2}
          className="text-available shrink-0"
          aria-hidden="true"
        />
        <span className="font-body text-body-sm truncate">{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-on-surface-variant hover:text-inverse-on-surface dark:hover:text-on-surface p-0.5 shrink-0"
      >
        <X size={16} strokeWidth={2} aria-hidden="true" />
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
  const { isDark, setTheme, designStyle, setDesignStyle } = useTheme();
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
              Theme polarity and cartographic rendering style
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <X size={18} strokeWidth={2} />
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
              <Sun size={16} strokeWidth={2} />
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
              <Moon size={16} strokeWidth={2} />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant">
            MAP &amp; TYPOGRAPHY PRESET
          </span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDesignStyle('cartographic')}
              aria-pressed={designStyle === 'cartographic'}
              className={cn(
                'flex flex-col items-start gap-gutter-xs p-gutter-md rounded border text-left transition-colors duration-state-change',
                designStyle === 'cartographic'
                  ? 'border-primary bg-surface-container-low text-on-surface'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
              )}
            >
              <div className="flex items-center gap-gutter-xs text-primary font-label text-label-lg">
                <Map size={16} strokeWidth={2} />
                <span>Cartographic</span>
              </div>
              <span className="font-body text-body-sm">
                Chamfered Instrument · Syne &amp; Cobalt
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDesignStyle('satellite')}
              aria-pressed={designStyle === 'satellite'}
              className={cn(
                'flex flex-col items-start gap-gutter-xs p-gutter-md rounded border text-left transition-colors duration-state-change',
                designStyle === 'satellite'
                  ? 'border-primary bg-surface-container-low text-on-surface'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
              )}
            >
              <div className="flex items-center gap-gutter-xs text-primary font-label text-label-lg">
                <Satellite size={16} strokeWidth={2} />
                <span>Satellite</span>
              </div>
              <span className="font-body text-body-sm">
                Orthophoto · Editorial Serif
              </span>
            </button>
          </div>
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
            <ShieldCheck size={20} strokeWidth={2} className="text-primary" />
            <div>
              <h2 id="permit-wallet-title" className="font-headline text-headline-md text-on-surface">
                Permit Wallet &amp; Authority
              </h2>
              <p className="font-mono text-mono-sm text-on-surface-variant">
                DRIVER AK · KA-03-MN-4821
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close permit wallet"
            className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className="rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-mono text-mono-sm text-primary block">
              FASTAG + BBMP PASS ACTIVE
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Auto-cleared for verified municipal &amp; annex lots
            </span>
          </div>
          <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm bg-available-container text-on-available-container">
            ACTIVE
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
          <X size={16} strokeWidth={2} />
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
            <AlertTriangle size={16} strokeWidth={2} className="text-unknown mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 size={16} strokeWidth={2} className="text-available mt-0.5 shrink-0" />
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
}: {
  zone: ParkingZone | null;
  open: boolean;
  onClose: () => void;
  onSubmitReport: (zoneTitle: string, issueType: string) => void;
}) {
  const [issueType, setIssueType] = useState('Bay count mismatch');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  if (!open || !zone) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (notes.trim().length > 0 && notes.trim().length < 5) {
      setError('Please enter at least 5 characters or leave notes blank.');
      return;
    }
    setError('');
    onSubmitReport(zone.title, issueType);
    setNotes('');
    onClose();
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
            <X size={18} strokeWidth={2} />
          </button>
        </div>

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
          {error ? (
            <span className="font-body text-body-sm text-error">{error}</span>
          ) : null}
        </div>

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
            className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change"
          >
            Submit Report
          </button>
        </div>
      </form>
    </div>
  );
}
