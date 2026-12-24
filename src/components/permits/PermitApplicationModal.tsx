import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useAuth } from '@/context/AuthContext';
import type { BackendVehicleType } from '@/types/parking';
import type {
  PermitApplicationCreatePayload,
  PermitCategoryItem,
} from '@/types/permit';

interface PermitApplicationModalProps {
  open: boolean;
  categories: PermitCategoryItem[];
  initialCategoryId: string | null;
  onSubmit: (payload: PermitApplicationCreatePayload) => Promise<void>;
  onCancel: () => void;
}

export function PermitApplicationModal({
  open,
  categories,
  initialCategoryId,
  onSubmit,
  onCancel,
}: PermitApplicationModalProps) {
  const { isAuthenticated, isProfileRegistered } = useAuth();
  const [categoryId, setCategoryId] = useState(initialCategoryId ?? '');
  const [vehicleReg, setVehicleReg] = useState('');
  const [vehicleType, setVehicleType] =
    useState<BackendVehicleType>('FOUR_WHEELER');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCategoryId(initialCategoryId || categories[0]?.id || '');
      setVehicleReg('');
      setNotes('');
      setError(null);
      setSubmitting(false);
    }
  }, [open, initialCategoryId, categories]);

  if (!open) return null;

  const selectedCategory =
    categories.find((c) => c.id === categoryId) ?? categories[0] ?? null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !isProfileRegistered) {
      setError('Sign in with a registered driver profile before submitting.');
      return;
    }
    if (!categoryId) {
      setError('Select an active Nagpur permit category.');
      return;
    }
    const cleanReg = vehicleReg.trim().toUpperCase();
    if (cleanReg.length < 4 || cleanReg.length > 32) {
      setError('Vehicle registration must be between 4 and 32 characters.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        category_id: categoryId,
        vehicle_registration: cleanReg,
        vehicle_type: vehicleType,
        supporting_notes: notes.trim() || undefined,
      });
      onCancel();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit permit application.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="permit-application-title"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-gutter-lg"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-card-border bg-surface-container-lowest/95 dark:bg-surface-container-low/95 backdrop-blur-xl shadow-xl p-gutter-xl flex flex-col gap-gutter-md animate-surface-enter"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <div>
            <span className="font-mono text-mono-sm text-primary block">
              NAGPUR MUNICIPAL REVIEW
            </span>
            <h2
              id="permit-application-title"
              className="font-headline text-headline-md text-on-surface"
            >
              Submit Permit Application
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close application dialog"
            className="w-9 h-9 rounded-xl border border-card-border flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:border-border-hover transition-colors"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>

        {!isAuthenticated || !isProfileRegistered ? (
          <div className="rounded border border-unknown bg-unknown-container p-gutter-md text-on-unknown-container flex flex-col gap-1">
            <span className="font-mono text-mono-sm">REGISTRATION REQUIRED</span>
            <p className="font-body text-body-sm">
              {!isAuthenticated
                ? 'Sign in with a SthalSync account to submit an official permit application.'
                : 'Complete your driver profile registration to apply for permits.'}
            </p>
            <Link
              to={!isAuthenticated ? '/login' : '/register'}
              state={!isAuthenticated ? undefined : { completeProfile: true }}
              onClick={onCancel}
              className="mt-1 inline-flex items-center px-gutter-md py-1.5 rounded bg-primary text-on-primary font-label text-label-sm w-fit"
            >
              {!isAuthenticated ? 'Sign In' : 'Complete Registration'}
            </Link>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded border border-restricted bg-restricted-container/60 text-on-restricted-container p-gutter-sm font-body text-body-sm"
          >
            {error}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="permit-app-category"
            className="font-mono text-mono-sm text-on-surface-variant block mb-1"
          >
            PERMIT CATEGORY *
          </label>
          <select
            id="permit-app-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-primary"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({cat.code})
              </option>
            ))}
          </select>
          {selectedCategory?.eligibility_notes ? (
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              {selectedCategory.eligibility_notes}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <div>
            <label
              htmlFor="permit-app-reg"
              className="font-mono text-mono-sm text-on-surface-variant block mb-1"
            >
              VEHICLE NUMBER *
            </label>
            <input
              id="permit-app-reg"
              type="text"
              required
              value={vehicleReg}
              onChange={(e) => setVehicleReg(e.target.value)}
              placeholder="MH-31-AB-1234"
              className="w-full min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm uppercase focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="permit-app-vtype"
              className="font-mono text-mono-sm text-on-surface-variant block mb-1"
            >
              VEHICLE CLASS *
            </label>
            <select
              id="permit-app-vtype"
              value={vehicleType}
              onChange={(e) =>
                setVehicleType(e.target.value as BackendVehicleType)
              }
              className="w-full min-h-10 px-3 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-label text-label-sm focus:outline-none focus:border-primary"
            >
              <option value="FOUR_WHEELER">4-Wheeler</option>
              <option value="TWO_WHEELER">2-Wheeler</option>
              <option value="EV">Electric Vehicle</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="permit-app-notes"
            className="font-mono text-mono-sm text-on-surface-variant block mb-1"
          >
            SUPPORTING WARD / RESIDENCE NOTES (OPTIONAL)
          </label>
          <textarea
            id="permit-app-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Ward details or justification for Nagpur municipal review..."
            className="w-full px-3 py-2 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-body text-body-sm focus:outline-none focus:border-primary"
          />
        </div>

        <p className="font-mono text-mono-sm text-on-surface-variant">
          Submissions enter PENDING review. Online fee calculation, payment processing, and instant approval are not enabled.
        </p>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
          <button
            type="button"
            onClick={onCancel}
            className="px-gutter-md py-gutter-sm rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface font-label text-label-lg hover:border-border-hover transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              submitting ||
              !isAuthenticated ||
              !isProfileRegistered ||
              categories.length === 0
            }
            className="px-gutter-lg py-gutter-sm rounded-xl bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container font-label text-label-lg transition-colors duration-state-change disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </form>
    </div>
  );
}
