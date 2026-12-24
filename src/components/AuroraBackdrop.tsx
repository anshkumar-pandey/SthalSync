import { cn } from '@/utils/cn';

interface AuroraBackdropProps {
  /** Use 'subtle' for data-dense admin/permits screens, 'balanced' for auth gateways. */
  intensity?: 'subtle' | 'balanced';
  className?: string;
}

/**
 * Restrained multicolour Aurora radial atmosphere (Emerald, Electric Blue, Warm Amber, Soft Violet)
 * maintaining ~70% neutral / ~20% softly tinted / ~10% accent balance across Light and Dark modes.
 */
export function AuroraBackdrop({
  intensity = 'subtle',
  className,
}: AuroraBackdropProps) {
  const isBalanced = intensity === 'balanced';

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none fixed inset-0 overflow-hidden z-0', className)}
    >
      <div
        className={cn(
          'absolute -top-36 -left-28 w-[340px] h-[340px] lg:w-[520px] lg:h-[520px] rounded-full blur-3xl',
          isBalanced
            ? 'bg-brand-emerald/[0.13] dark:bg-brand-emerald/[0.10]'
            : 'bg-brand-emerald/[0.08] dark:bg-brand-emerald/[0.07]'
        )}
      />
      <div
        className={cn(
          'hidden sm:block absolute top-16 -right-32 w-[320px] h-[320px] lg:w-[460px] lg:h-[460px] rounded-full blur-3xl',
          isBalanced
            ? 'bg-brand-blue/[0.13] dark:bg-brand-blue/[0.10]'
            : 'bg-brand-blue/[0.08] dark:bg-brand-blue/[0.07]'
        )}
      />
      <div
        className={cn(
          'absolute top-[48%] -left-24 w-[260px] h-[260px] lg:w-[380px] lg:h-[380px] rounded-full blur-3xl',
          isBalanced
            ? 'bg-brand-amber/[0.10] dark:bg-brand-amber/[0.07]'
            : 'bg-brand-amber/[0.06] dark:bg-brand-amber/[0.05]'
        )}
      />
      <div
        className={cn(
          'hidden lg:block absolute -bottom-24 left-1/3 w-[440px] h-[440px] rounded-full blur-3xl',
          isBalanced
            ? 'bg-brand-violet/[0.10] dark:bg-brand-violet/[0.08]'
            : 'bg-brand-violet/[0.07] dark:bg-brand-violet/[0.05]'
        )}
      />
    </div>
  );
}
