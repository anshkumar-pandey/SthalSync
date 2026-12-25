import { MaterialIcon } from '@/components/MaterialIcon';
import { SUPPORTED_COUNTRY_CODES } from '@/utils/authValidation';
import { cn } from '@/utils/cn';

interface MobileNumberInputProps {
  id: string;
  label: string;
  countryCode: string;
  onCountryCodeChange: (nextCode: string) => void;
  nationalNumber: string;
  onNationalNumberChange: (nextNumber: string) => void;
  error?: string | null;
  disabled?: boolean;
  surfaceTone?: 'cinematic' | 'gateway';
  labelSize?: 'sm' | 'lg';
  compactDesktop?: boolean;
}

export function MobileNumberInput({
  id,
  label,
  countryCode,
  onCountryCodeChange,
  nationalNumber,
  onNationalNumberChange,
  error,
  disabled = false,
  surfaceTone = 'gateway',
  labelSize = 'lg',
  compactDesktop = false,
}: MobileNumberInputProps) {
  const isError = Boolean(error);
  const selectedCountry =
    SUPPORTED_COUNTRY_CODES.find((c) => c.code === countryCode) ??
    SUPPORTED_COUNTRY_CODES[0];

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className={cn(
          'font-label text-on-surface',
          labelSize === 'sm' ? 'text-label-sm' : 'text-label-lg'
        )}
      >
        {label}
      </label>

      <div
        className={cn(
          'flex items-center rounded-xl border transition-colors duration-state-change overflow-hidden',
          compactDesktop ? 'min-h-[42px]' : 'min-h-11',
          surfaceTone === 'cinematic'
            ? 'bg-aurora-input/90 backdrop-blur-sm'
            : 'bg-aurora-input/95',
          disabled ? 'opacity-70' : '',
          isError
            ? 'border-restricted focus-within:border-restricted focus-within:ring-2 focus-within:ring-restricted/25'
            : 'border-aurora-border hover:border-border-hover focus-within:border-focus-border focus-within:bg-aurora-panel focus-within:ring-2 focus-within:ring-focus-border/20'
        )}
      >
        <div className="flex items-center border-r border-aurora-border bg-aurora-card/85 px-2 self-stretch shrink-0">
          <MaterialIcon
            name="call"
            size={15}
            className="text-aurora-muted mr-1 shrink-0"
          />
          <select
            aria-label="Country dial code"
            value={countryCode}
            disabled={disabled}
            onChange={(e) => onCountryCodeChange(e.target.value)}
            className="bg-transparent font-aurora-mono text-[11.5px] text-aurora-text focus:outline-none cursor-pointer pr-0.5"
          >
            {SUPPORTED_COUNTRY_CODES.map((opt) => (
              <option
                key={opt.code}
                value={opt.code}
                className="bg-surface-container-lowest text-on-surface"
              >
                {opt.iso} {opt.code}
              </option>
            ))}
          </select>
        </div>

        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          disabled={disabled}
          value={nationalNumber}
          placeholder={selectedCountry.placeholder}
          aria-invalid={isError}
          aria-describedby={isError ? `${id}-error` : undefined}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^\d\s-]/g, '');
            onNationalNumberChange(cleaned);
          }}
          className="w-full px-3 py-1 bg-transparent border-none text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none focus:ring-0 font-mono text-mono-sm"
        />
      </div>

      {isError ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="font-body text-body-sm text-restricted flex items-center gap-1"
        >
          <MaterialIcon name="error" size={15} className="shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
