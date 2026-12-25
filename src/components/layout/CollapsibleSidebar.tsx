import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import bgAmbazariKasturchand from '@/assets/landing/bg_ambazari_kasturchand.jpg';
import bgZeroMileSitabuldi from '@/assets/landing/bg_zero_mile_sitabuldi.jpg';
import { SthalSyncBrandMark } from '@/assets/SthalSyncBrandMark';
import { MaterialIcon } from '@/components/MaterialIcon';
import { cn } from '@/utils/cn';

export type SidebarAccentTone = 'emerald' | 'info' | 'violet' | 'amber';

export interface SidebarNavItem {
  id: string;
  label: string;
  to: string;
  icon: string;
  tone?: SidebarAccentTone;
  badgeCount?: number | null;
  onSelect?: () => void;
}

const ACTIVE_TONE_CLASSES: Record<SidebarAccentTone, string> = {
  emerald:
    'bg-primary text-on-primary shadow-sm',
  info:
    'bg-info text-on-info shadow-sm',
  violet:
    'bg-violet-accent text-on-violet shadow-sm',
  amber:
    'bg-amber-accent text-on-amber shadow-sm',
};

const ACTIVE_RAIL_INDICATOR: Record<SidebarAccentTone, string> = {
  emerald: 'bg-primary',
  info: 'bg-info',
  violet: 'bg-violet-accent',
  amber: 'bg-amber-accent',
};

const ACTIVE_BADGE_CLASSES: Record<SidebarAccentTone, string> = {
  emerald: 'bg-on-primary/15 border-on-primary/30 text-on-primary',
  info: 'bg-on-info/15 border-on-info/30 text-on-info',
  violet: 'bg-on-violet/15 border-on-violet/30 text-on-violet',
  amber: 'bg-on-amber/15 border-on-amber/30 text-on-amber',
};

export interface SidebarUtilityAction {
  id: string;
  label: string;
  icon: string;
  onClick: () => void;
  active?: boolean;
  badgeText?: string;
}

export interface SidebarBrandConfig {
  to: string;
  ariaLabel: string;
  title: string;
  subtitle: string;
  iconVariant?: 'desktop' | 'mobile';
  brandSurface?: 'primary' | 'card';
  onClick?: () => void;
}

interface CollapsibleSidebarProps {
  ariaLabel: string;
  expanded: boolean;
  onToggleExpand: () => void;
  brand: SidebarBrandConfig;
  sectionHeading?: string;
  items: SidebarNavItem[];
  activeId: string;
  utilityActions?: SidebarUtilityAction[];
  footerSlot?: (expanded: boolean) => ReactNode;
  containerClassName?: string;
  heritageBackdrop?: 'explore' | 'routes';
}

function SidebarTooltip({ label, badgeCount }: { label: string; badgeCount?: number | null }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2.5 px-2.5 py-1 rounded border border-outline-variant bg-inverse-surface text-inverse-on-surface font-label text-label-sm whitespace-nowrap shadow-md opacity-0 translate-x-[-4px] group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150 motion-reduce:transition-none z-[1100] flex items-center gap-1.5"
    >
      <span>{label}</span>
      {badgeCount !== undefined && badgeCount !== null && badgeCount > 0 ? (
        <span className="font-mono text-mono-sm px-1 rounded-sm bg-primary text-on-primary tabular-nums">
          {badgeCount}
        </span>
      ) : null}
    </span>
  );
}

export function CollapsibleSidebar({
  ariaLabel,
  expanded,
  onToggleExpand,
  brand,
  sectionHeading = 'NAVIGATION',
  items,
  activeId,
  utilityActions = [],
  footerSlot,
  containerClassName,
  heritageBackdrop,
}: CollapsibleSidebarProps) {
  const brandSurfaceClass =
    brand.brandSurface === 'card'
      ? 'bg-aurora-card/90 border border-aurora-border hover:border-primary'
      : 'bg-primary text-on-primary hover:bg-primary-container dark:hover:text-on-primary-container';

  const backdropImage =
    heritageBackdrop === 'routes'
      ? bgAmbazariKasturchand
      : heritageBackdrop === 'explore'
        ? bgZeroMileSitabuldi
        : null;

  return (
    <aside
      aria-label={ariaLabel}
      data-sidebar-state={expanded ? 'expanded' : 'collapsed'}
      className={cn(
        'shrink-0 min-h-screen border-r border-aurora-border bg-aurora-rail/90 backdrop-blur-xl flex flex-col justify-between z-[1050] relative transition-[width] duration-200 ease-state-change motion-reduce:transition-none select-none',
        expanded ? 'w-60' : 'w-16',
        containerClassName
      )}
    >
      {backdropImage ? (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
        >
          <div className="absolute inset-x-0 bottom-0 h-[56%] heritage-sidebar-mask">
            <img
              src={backdropImage}
              alt=""
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-center opacity-[0.44] brightness-[1.02] contrast-[1.12] saturate-[1.12] dark:opacity-[0.34] dark:brightness-[0.90]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#EFF7F1]/75 via-[#EFF7F1]/30 to-[#EFF7F1]/90 dark:from-[#0B141E]/90 dark:via-[#0B141E]/45 dark:to-[#0B141E]/95" />
          </div>
          <svg
            className="absolute inset-x-0 bottom-0 w-full h-[52%] opacity-25 dark:opacity-30"
            viewBox="0 0 240 400"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M-20 350 C 40 310, 80 370, 140 280 C 190 210, 210 240, 260 150"
              stroke={heritageBackdrop === 'routes' ? '#35B8FF' : '#10D6A0'}
              strokeWidth="1.2"
              strokeDasharray="6 6"
            />
            <path
              d="M-10 380 C 60 330, 110 350, 170 250 C 210 190, 230 220, 260 190"
              stroke={heritageBackdrop === 'routes' ? '#10D6A0' : '#35B8FF'}
              strokeWidth="1"
            />
          </svg>
        </div>
      ) : null}

      <div className="flex flex-col min-w-0 relative z-10">
        {/* Brand & Collapse/Expand Header */}
        <div
          className={cn(
            'border-b border-outline-variant flex items-center shrink-0',
            expanded
              ? 'px-4 py-3.5 justify-between gap-2'
              : 'px-2 py-3 flex-col gap-2'
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to={brand.to}
              onClick={brand.onClick}
              aria-label={brand.ariaLabel}
              title={!expanded ? brand.title : undefined}
              className={cn(
                'w-9 h-9 rounded flex items-center justify-center shrink-0 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                brandSurfaceClass
              )}
            >
              <SthalSyncBrandMark
                size={brand.brandSurface === 'card' ? 24 : 20}
                variant={brand.iconVariant ?? 'desktop'}
              />
            </Link>

            {expanded ? (
              <div className="min-w-0">
                <span className="font-headline text-headline-md text-on-surface block leading-none truncate">
                  {brand.title}
                </span>
                <span className="font-mono text-mono-sm text-primary block truncate mt-0.5">
                  {brand.subtitle}
                </span>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            className={cn(
              'group relative rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface hover:border-primary flex items-center justify-center shrink-0 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              expanded ? 'w-8 h-8' : 'w-10 h-8'
            )}
          >
            <MaterialIcon
              name={expanded ? 'keyboard_double_arrow_left' : 'keyboard_double_arrow_right'}
              size={18}
            />
            {!expanded ? <SidebarTooltip label="Expand sidebar" /> : null}
          </button>
        </div>

        {/* Navigation Section Heading */}
        {expanded && sectionHeading ? (
          <div className="px-4 pt-3 pb-1">
            <span className="font-mono text-mono-sm text-on-surface-variant tracking-wider uppercase">
              {sectionHeading}
            </span>
          </div>
        ) : null}

        {/* Primary Navigation Links */}
        <nav
          className={cn(
            'flex flex-col gap-1',
            expanded ? 'px-3 py-2' : 'px-2 py-3 items-center'
          )}
        >
          {items.map((item) => {
            const active = activeId === item.id;
            const hasBadge =
              item.badgeCount !== undefined &&
              item.badgeCount !== null &&
              item.badgeCount > 0;

            return (
              <Link
                key={item.id}
                to={item.to}
                onClick={item.onSelect}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative rounded-xl flex items-center transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  expanded
                    ? 'w-full min-h-10 px-3 justify-between gap-2 font-label text-label-lg'
                    : 'w-11 h-11 justify-center',
                  active
                    ? ACTIVE_TONE_CLASSES[item.tone ?? 'emerald']
                    : 'text-on-surface-variant hover:bg-surface-container/85 hover:text-on-surface'
                )}
              >
                {active && !expanded ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute -left-2 top-2 bottom-2 w-1 rounded-r',
                      ACTIVE_RAIL_INDICATOR[item.tone ?? 'emerald']
                    )}
                  />
                ) : null}

                <span
                  className={cn(
                    'flex items-center min-w-0',
                    expanded ? 'gap-2.5' : 'justify-center'
                  )}
                >
                  <MaterialIcon
                    name={item.icon}
                    size={expanded ? 18 : 20}
                    filled={active}
                    className="shrink-0"
                  />
                  {expanded ? (
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  ) : null}
                </span>

                {expanded && hasBadge ? (
                  <span
                    className={cn(
                      'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm border tabular-nums shrink-0',
                      active
                        ? ACTIVE_BADGE_CLASSES[item.tone ?? 'emerald']
                        : 'bg-surface-container border-outline-variant text-on-surface'
                    )}
                  >
                    {item.badgeCount}
                  </span>
                ) : null}

                {!expanded && hasBadge ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute top-1.5 right-1.5 w-2 h-2 rounded-full',
                      active
                        ? 'bg-surface-container-lowest'
                        : ACTIVE_RAIL_INDICATOR[item.tone ?? 'emerald']
                    )}
                  />
                ) : null}

                {!expanded ? (
                  <SidebarTooltip label={item.label} badgeCount={item.badgeCount} />
                ) : null}
              </Link>
            );
          })}

          {utilityActions.map((action) => (
            <button
              key={action.id}
              type="button"
              onClick={action.onClick}
              aria-label={action.label}
              className={cn(
                'group relative rounded flex items-center transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                expanded
                  ? 'w-full min-h-10 px-3 justify-between gap-2 font-label text-label-lg text-left'
                  : 'w-11 h-11 justify-center',
                action.active
                  ? 'bg-surface-container text-primary'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              )}
            >
              <span
                className={cn(
                  'flex items-center min-w-0',
                  expanded ? 'gap-2.5' : 'justify-center'
                )}
              >
                <MaterialIcon
                  name={action.icon}
                  size={expanded ? 18 : 20}
                  className="shrink-0"
                />
                {expanded ? (
                  <span className="truncate whitespace-nowrap">{action.label}</span>
                ) : null}
              </span>

              {expanded && action.badgeText ? (
                <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm border border-outline-variant bg-surface-container text-on-surface shrink-0">
                  {action.badgeText}
                </span>
              ) : null}

              {!expanded ? <SidebarTooltip label={action.label} /> : null}
            </button>
          ))}
        </nav>
      </div>

      {/* Footer Slot */}
      {footerSlot ? (
        <div
          className={cn(
            'relative z-10 border-t border-aurora-border bg-aurora-rail/80 backdrop-blur-md shrink-0',
            expanded ? 'p-3.5' : 'px-2 py-3 flex flex-col items-center gap-2'
          )}
        >
          {footerSlot(expanded)}
        </div>
      ) : null}
    </aside>
  );
}

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  brand: SidebarBrandConfig;
  sectionHeading?: string;
  items: SidebarNavItem[];
  activeId: string;
  utilityActions?: SidebarUtilityAction[];
  footerSlot?: ReactNode;
}

export function MobileNavDrawer({
  open,
  onClose,
  ariaLabel,
  brand,
  sectionHeading = 'NAVIGATION',
  items,
  activeId,
  utilityActions = [],
  footerSlot,
}: MobileNavDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const brandSurfaceClass =
    brand.brandSurface === 'card'
      ? 'bg-surface-container-lowest dark:bg-surface-container border border-outline-variant'
      : 'bg-primary text-on-primary';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="fixed inset-0 z-[1200] flex"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close navigation menu"
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px] transition-opacity duration-200 motion-reduce:transition-none"
      />

      {/* Slide-in Drawer Panel */}
      <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-sidebar border-r border-outline-variant flex flex-col justify-between shadow-2xl animate-surface-enter">
        <div className="flex flex-col min-h-0 overflow-y-auto">
          <div className="px-4 py-3.5 border-b border-outline-variant flex items-center justify-between gap-2 shrink-0">
            <Link
              to={brand.to}
              onClick={() => {
                brand.onClick?.();
                onClose();
              }}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div
                className={cn(
                  'w-9 h-9 rounded flex items-center justify-center shrink-0',
                  brandSurfaceClass
                )}
              >
                <SthalSyncBrandMark
                  size={brand.brandSurface === 'card' ? 22 : 18}
                  variant={brand.iconVariant ?? 'mobile'}
                />
              </div>
              <div className="min-w-0">
                <span className="font-headline text-headline-md text-on-surface block leading-none truncate">
                  {brand.title}
                </span>
                <span className="font-mono text-mono-sm text-primary block truncate mt-0.5">
                  {brand.subtitle}
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="w-9 h-9 rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface hover:border-primary flex items-center justify-center shrink-0"
            >
              <MaterialIcon name="close" size={18} />
            </button>
          </div>

          {sectionHeading ? (
            <div className="px-4 pt-3.5 pb-1">
              <span className="font-mono text-mono-sm text-on-surface-variant tracking-wider uppercase">
                {sectionHeading}
              </span>
            </div>
          ) : null}

          <nav className="p-3 flex flex-col gap-1">
            {items.map((item) => {
              const active = activeId === item.id;
              const hasBadge =
                item.badgeCount !== undefined &&
                item.badgeCount !== null &&
                item.badgeCount > 0;

              return (
                <Link
                  key={item.id}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    item.onSelect?.();
                    onClose();
                  }}
                  className={cn(
                    'min-h-11 px-3 rounded-xl flex items-center justify-between gap-2 font-label text-label-lg transition-colors duration-state-change',
                    active
                      ? ACTIVE_TONE_CLASSES[item.tone ?? 'emerald']
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <MaterialIcon name={item.icon} size={18} filled={active} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {hasBadge ? (
                    <span
                      className={cn(
                        'font-mono text-mono-sm px-1.5 py-0.5 rounded-sm border tabular-nums',
                        active
                          ? ACTIVE_BADGE_CLASSES[item.tone ?? 'emerald']
                          : 'bg-surface-container border-outline-variant text-on-surface'
                      )}
                    >
                      {item.badgeCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}

            {utilityActions.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => {
                  onClose();
                  action.onClick();
                }}
                className="min-h-11 px-3 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface flex items-center justify-between gap-2 font-label text-label-lg text-left transition-colors duration-state-change"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <MaterialIcon name={action.icon} size={18} />
                  <span className="truncate">{action.label}</span>
                </span>
                {action.badgeText ? (
                  <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm border border-outline-variant bg-surface-container text-on-surface">
                    {action.badgeText}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
        </div>

        {footerSlot ? (
          <div className="p-4 border-t border-outline-variant bg-surface-container dark:bg-surface-container-low shrink-0">
            {footerSlot}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
