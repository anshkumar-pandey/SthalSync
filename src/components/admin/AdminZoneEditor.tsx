import { useEffect, useState, type FormEvent } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import {
  NAGPUR_CENTER_LAT,
  NAGPUR_CENTER_LNG,
  NAGPUR_MAX_LAT,
  NAGPUR_MAX_LNG,
  NAGPUR_MIN_LAT,
  NAGPUR_MIN_LNG,
  isWithinNagpurBounds,
} from '@/data/nagpurCartography';
import type {
  AdminParkingCategory,
  AdminParkingZone,
  AdminZoneFormDraft,
} from '@/types/admin';
import { cn } from '@/utils/cn';

interface AdminZoneEditorProps {
  mode: 'add' | 'edit';
  zone: AdminParkingZone | null;
  variant: 'desktop' | 'mobile';
  openOnMobile?: boolean;
  onCloseMobile?: () => void;
  onModeChange: (mode: 'add' | 'edit') => void;
  onCreateZone: (draft: AdminZoneFormDraft) => Promise<void>;
  onUpdateZoneMetadata: (
    zoneId: string,
    draft: AdminZoneFormDraft
  ) => Promise<void>;
}

const CATEGORIES: Array<{ id: AdminParkingCategory; label: string }> = [
  { id: 'ON_STREET_CURB', label: 'On-Street Curb' },
  { id: 'OFF_STREET_LOT', label: 'Off-Street Lot' },
  { id: 'MULTI_LEVEL', label: 'Multi-Level' },
  { id: 'METRO_PARK_AND_RIDE', label: 'Metro Park & Ride' },
  { id: 'EV_HUB', label: 'EV Hub' },
];

function zoneToDraft(zone: AdminParkingZone): AdminZoneFormDraft {
  return {
    slug: zone.slug,
    name: zone.name,
    wardOrLocality: zone.localityShort,
    address: zone.address,
    postalCode: zone.postalCode,
    category: zone.category,
    latitude: String(zone.latitude),
    longitude: String(zone.longitude),
    isCovered: zone.isCovered,
    operatingSchedule: zone.operatingSchedule === 'Not specified' ? '' : zone.operatingSchedule,
    restrictionsSummary: zone.restrictionsSummary,
    authorityName: zone.authorityName,
  };
}

const BLANK_DRAFT: AdminZoneFormDraft = {
  slug: '',
  name: '',
  wardOrLocality: '',
  address: '',
  postalCode: '440012',
  category: 'OFF_STREET_LOT',
  latitude: String(NAGPUR_CENTER_LAT),
  longitude: String(NAGPUR_CENTER_LNG),
  isCovered: false,
  operatingSchedule: '',
  restrictionsSummary: '',
  authorityName: '',
};

export function AdminZoneEditor({
  mode,
  zone,
  variant,
  openOnMobile = false,
  onCloseMobile,
  onModeChange,
  onCreateZone,
  onUpdateZoneMetadata,
}: AdminZoneEditorProps) {
  const [draft, setDraft] = useState<AdminZoneFormDraft>(() =>
    mode === 'edit' && zone ? zoneToDraft(zone) : BLANK_DRAFT
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setFormError(null);
    if (mode === 'edit' && zone) {
      setDraft(zoneToDraft(zone));
    } else if (mode === 'add') {
      setDraft(BLANK_DRAFT);
    }
  }, [mode, zone?.id]);

  if (variant === 'mobile' && !openOnMobile) {
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (mode === 'add' && !/^[a-z0-9-]{3,80}$/.test(draft.slug.trim())) {
      setFormError('Slug must be 3–80 lowercase letters, numbers, or hyphens.');
      return;
    }
    if (draft.name.trim().length < 3) {
      setFormError('Zone name must be at least 3 characters.');
      return;
    }
    if (draft.wardOrLocality.trim().length < 2) {
      setFormError('Nagpur ward or locality is required.');
      return;
    }
    if (draft.address.trim().length < 5) {
      setFormError('Street address must be at least 5 characters.');
      return;
    }
    if (!/^440\d{3}$/.test(draft.postalCode.trim())) {
      setFormError('Nagpur postal code must match 440xxx.');
      return;
    }

    if (mode === 'add') {
      const lat = Number.parseFloat(draft.latitude);
      const lng = Number.parseFloat(draft.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng) || !isWithinNagpurBounds(lat, lng)) {
        setFormError(
          `Coordinates must fall within Nagpur municipal bounds (${NAGPUR_MIN_LAT}..${NAGPUR_MAX_LAT} N, ${NAGPUR_MIN_LNG}..${NAGPUR_MAX_LNG} E).`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'add') {
        await onCreateZone(draft);
        setDraft(BLANK_DRAFT);
      } else if (zone) {
        await onUpdateZoneMetadata(zone.id, draft);
      }
      if (variant === 'mobile' && onCloseMobile) {
        onCloseMobile();
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Backend rejected the zone operation.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formContent = (
    <section
      id="zone-form-panel"
      aria-label="Add or edit Nagpur parking location"
      className={cn(
        'rounded-2xl border border-aurora-border aurora-glass-card flex flex-col gap-4 shadow-sm',
        variant === 'mobile' ? 'p-4' : 'p-5'
      )}
    >
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-aurora-border flex-wrap">
        <div>
          <span className="font-aurora-mono text-[10.5px] text-[#006C4F] dark:text-brand-emerald block">
            NAGPUR LOCATION FORM
          </span>
          <h2 className="font-aurora-display font-bold text-[18px] text-aurora-text">
            {mode === 'add'
              ? 'Register Nagpur Parking Location'
              : `Edit Metadata · ${zone?.slug ?? ''}`}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onModeChange('add')}
            className={cn(
              'px-3 py-1.5 rounded-full font-aurora-mono text-[11px] font-semibold transition-colors duration-state-change',
              mode === 'add'
                ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                : 'border border-aurora-border bg-aurora-panel/90 text-aurora-muted hover:text-aurora-text hover:border-border-hover'
            )}
          >
            Add Location
          </button>
          <button
            type="button"
            disabled={!zone}
            onClick={() => onModeChange('edit')}
            className={cn(
              'px-3 py-1.5 rounded-full font-aurora-mono text-[11px] font-semibold transition-colors duration-state-change disabled:opacity-50',
              mode === 'edit'
                ? 'bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] shadow-sm'
                : 'border border-aurora-border bg-aurora-panel/90 text-aurora-muted hover:text-aurora-text hover:border-border-hover'
            )}
          >
            Edit Selected
          </button>
          {variant === 'mobile' && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close location form"
              className="w-8 h-8 rounded-full border border-aurora-border bg-aurora-panel/90 flex items-center justify-center text-aurora-muted hover:text-aurora-text"
            >
              <MaterialIcon name="close" size={18} />
            </button>
          ) : null}
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          className="rounded-xl border border-restricted/50 bg-restricted-container/70 text-on-restricted-container px-3.5 py-2.5 font-aurora-body text-[13px]"
        >
          {formError}
        </div>
      ) : null}

      <div className="rounded-xl border border-aurora-border bg-aurora-card/75 px-3.5 py-2.5 flex items-center gap-2">
        <MaterialIcon name="policy" size={16} className="text-[#006C4F] dark:text-brand-emerald shrink-0" />
        <span className="font-aurora-body text-[13px] text-aurora-muted">
          New Nagpur locations initialize strictly as UNVERIFIED / UNKNOWN. Legal approval requires separate ADMIN verification.
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      >
        <div>
          <label
            htmlFor={`zone-slug-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Slug Identifier *
          </label>
          <input
            id={`zone-slug-${variant}`}
            type="text"
            disabled={mode === 'edit'}
            value={draft.slug}
            onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
            placeholder="sitabuldi-south-lot"
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-mono text-[12px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor={`zone-name-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Location Name *
          </label>
          <input
            id={`zone-name-${variant}`}
            type="text"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder="Official site or road bay name"
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor={`zone-ward-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Nagpur Ward / Locality *
          </label>
          <input
            id={`zone-ward-${variant}`}
            type="text"
            value={draft.wardOrLocality}
            onChange={(e) =>
              setDraft({ ...draft, wardOrLocality: e.target.value })
            }
            placeholder="e.g. Sitabuldi, Dharampeth, Sadar"
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor={`zone-address-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Street Address (Nagpur) *
          </label>
          <input
            id={`zone-address-${variant}`}
            type="text"
            value={draft.address}
            onChange={(e) => setDraft({ ...draft, address: e.target.value })}
            placeholder="Street / Landmark, Nagpur"
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor={`zone-pin-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Nagpur PIN Code (440xxx) *
          </label>
          <input
            id={`zone-pin-${variant}`}
            type="text"
            value={draft.postalCode}
            onChange={(e) => setDraft({ ...draft, postalCode: e.target.value })}
            placeholder="440012"
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-mono text-[12px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor={`zone-cat-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Category
          </label>
          <select
            id={`zone-cat-${variant}`}
            value={draft.category}
            onChange={(e) =>
              setDraft({
                ...draft,
                category: e.target.value as AdminParkingCategory,
              })
            }
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`zone-lat-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Latitude (20.95–21.30) *
          </label>
          <input
            id={`zone-lat-${variant}`}
            type="text"
            disabled={mode === 'edit'}
            value={draft.latitude}
            onChange={(e) => setDraft({ ...draft, latitude: e.target.value })}
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-mono text-[12px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor={`zone-lng-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Longitude (78.90–79.25) *
          </label>
          <input
            id={`zone-lng-${variant}`}
            type="text"
            disabled={mode === 'edit'}
            value={draft.longitude}
            onChange={(e) => setDraft({ ...draft, longitude: e.target.value })}
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-mono text-[12px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor={`zone-auth-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Authority Name (Optional)
          </label>
          <input
            id={`zone-auth-${variant}`}
            type="text"
            value={draft.authorityName}
            onChange={(e) =>
              setDraft({ ...draft, authorityName: e.target.value })
            }
            placeholder="e.g. NMC Traffic Cell"
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-body text-[13px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor={`zone-sched-${variant}`}
            className="font-label text-label-sm text-on-surface block mb-1"
          >
            Operating Schedule
          </label>
          <input
            id={`zone-sched-${variant}`}
            type="text"
            value={draft.operatingSchedule}
            onChange={(e) =>
              setDraft({ ...draft, operatingSchedule: e.target.value })
            }
            placeholder="e.g. 07:00 - 22:00"
            className="w-full min-h-10 px-3 rounded-xl border border-aurora-border bg-aurora-input/95 text-aurora-text font-aurora-mono text-[12px] hover:border-border-hover focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="lg:col-span-2 flex items-center gap-4 pt-5">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.isCovered}
              onChange={(e) =>
                setDraft({ ...draft, isCovered: e.target.checked })
              }
              className="w-4 h-4 accent-primary"
            />
            <span className="font-aurora-body text-[13px] text-aurora-text">
              Covered / Multi-level structure
            </span>
          </label>
        </div>

        <div className="lg:col-span-3 flex items-center justify-end gap-2.5 pt-3 border-t border-aurora-border">
          {variant === 'mobile' && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="min-h-10 px-4 rounded-full border border-aurora-border bg-aurora-panel/90 text-aurora-text font-aurora-body font-semibold text-[13px] hover:border-border-hover transition-colors duration-state-change"
            >
              Cancel
            </button>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="min-h-10 px-5 rounded-full bg-[#006C4F] hover:bg-[#05815F] text-white dark:bg-brand-emerald dark:hover:bg-[#24E3B0] dark:text-[#002B1E] font-aurora-body font-semibold text-[13px] shadow-sm transition-colors duration-state-change disabled:opacity-60"
          >
            {submitting
              ? 'Saving...'
              : mode === 'add'
                ? 'Create Nagpur Location'
                : 'Save Metadata Changes'}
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
        aria-label="Nagpur Location Editor"
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end justify-center"
      >
        <div className="w-full max-h-[88dvh] overflow-y-auto rounded-t-2xl border-t border-aurora-border bg-aurora-bg">
          {formContent}
        </div>
      </div>
    );
  }

  return formContent;
}
