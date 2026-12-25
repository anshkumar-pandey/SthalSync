import { useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { ThemeModeSelector } from '@/components/ThemeModeSelector';
import { useTheme } from '@/context/ThemeContext';
import { useMapTypePreference } from '@/hooks/useMapTypePreference';
import { cn } from '@/utils/cn';

interface MapToolbarProps {
  variant?: 'desktop' | 'mobile';
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
  showRestrictedZone: boolean;
  onToggleRestricted: () => void;
  showClusterBadge: boolean;
  onToggleCluster: () => void;
}

export function MapToolbar({
  variant = 'desktop',
  onZoomIn,
  onZoomOut,
  onRecenter,
  showRestrictedZone,
  onToggleRestricted,
  showClusterBadge,
  onToggleCluster,
}: MapToolbarProps) {
  const [layersOpen, setLayersOpen] = useState(false);
  const { isDark } = useTheme();
  const { mapType, setMapType } = useMapTypePreference();
  const isMobile = variant === 'mobile';

  return (
    <div
      role="toolbar"
      aria-label="Map controls"
      className={cn(
        'absolute z-30 flex flex-col gap-gutter-xs items-end',
        isMobile ? 'right-gutter-md bottom-gutter-md' : 'bottom-gutter-lg right-gutter-lg'
      )}
    >
      {layersOpen ? (
        <div
          role="dialog"
          aria-label="Map layers and theme"
          className="absolute right-12 bottom-0 w-64 rounded-2xl aurora-glass-card shadow-xl p-gutter-md flex flex-col gap-gutter-md animate-surface-enter z-30"
        >
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-aurora-mono text-[10.5px] font-semibold tracking-wider text-aurora-muted">
              GOOGLE MAPS LAYER
            </span>
            <p className="font-aurora-body text-body-sm text-aurora-muted">
              {mapType === 'satellite'
                ? 'Photographic Satellite imagery · Nagpur active'
                : isDark
                  ? 'Dark JSON Cartography · Google Maps active'
                  : 'Daylight JSON Cartography · Google Maps active'}
            </p>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                aria-pressed={mapType === 'roadmap'}
                onClick={() => setMapType('roadmap')}
                className={cn(
                  'px-2.5 py-1.5 rounded-full font-aurora-mono text-[11px] font-semibold border transition-colors duration-state-change',
                  mapType === 'roadmap'
                    ? 'bg-[#1F6FB8] text-white border-transparent dark:bg-brand-blue dark:text-[#00253A]'
                    : 'bg-aurora-card/85 text-aurora-text border-aurora-border hover:border-border-hover'
                )}
              >
                Roadmap
              </button>
              <button
                type="button"
                aria-pressed={mapType === 'satellite'}
                onClick={() => setMapType('satellite')}
                className={cn(
                  'px-2.5 py-1.5 rounded-full font-aurora-mono text-[11px] font-semibold border transition-colors duration-state-change',
                  mapType === 'satellite'
                    ? 'bg-[#1F6FB8] text-white border-transparent dark:bg-brand-blue dark:text-[#00253A]'
                    : 'bg-aurora-card/85 text-aurora-text border-aurora-border hover:border-border-hover'
                )}
              >
                Satellite
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-gutter-xs border-t border-aurora-border">
            <span className="font-aurora-body text-body-sm text-aurora-text">
              Appearance
            </span>
            <ThemeModeSelector variant="pill" />
          </div>

          {!isMobile ? (
            <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-aurora-border">
              <label className="flex items-center justify-between font-aurora-body text-body-sm text-aurora-muted cursor-pointer">
                <span>Restricted zones (NO PUB)</span>
                <input
                  type="checkbox"
                  checked={showRestrictedZone}
                  onChange={onToggleRestricted}
                  className="rounded-sm border-aurora-border text-primary focus:ring-primary"
                />
              </label>
              <label className="flex items-center justify-between font-aurora-body text-body-sm text-aurora-muted cursor-pointer">
                <span>District cluster badges</span>
                <input
                  type="checkbox"
                  checked={showClusterBadge}
                  onChange={onToggleCluster}
                  className="rounded-sm border-aurora-border text-primary focus:ring-primary"
                />
              </label>
            </div>
          ) : null}
        </div>
      ) : null}

      {!isMobile ? (
        <div className="flex flex-col rounded-2xl border border-aurora-border aurora-pill-chrome shadow-lg divide-y divide-aurora-border overflow-hidden">
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Zoom in"
            className="w-10 h-10 flex items-center justify-center text-aurora-text hover:bg-aurora-card/80 transition-colors duration-state-change"
          >
            <MaterialIcon name="add" size={20} />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Zoom out"
            className="w-10 h-10 flex items-center justify-center text-aurora-text hover:bg-aurora-card/80 transition-colors duration-state-change"
          >
            <MaterialIcon name="remove" size={20} />
          </button>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onRecenter}
        aria-label="Recenter map"
        className="w-10 h-10 rounded-full border border-aurora-border aurora-pill-chrome shadow-lg text-[#006C4F] dark:text-brand-emerald hover:bg-aurora-card/90 flex items-center justify-center transition-colors duration-state-change"
      >
        <MaterialIcon name="my_location" size={20} />
      </button>

      <button
        type="button"
        onClick={() => setLayersOpen((prev) => !prev)}
        aria-label={isMobile ? 'Map layers' : 'Map layers and style'}
        aria-expanded={layersOpen}
        className={cn(
          'w-10 h-10 rounded-full border shadow-lg flex items-center justify-center transition-colors duration-state-change',
          layersOpen
            ? 'border-transparent bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A]'
            : 'border-aurora-border aurora-pill-chrome text-aurora-text hover:bg-aurora-card/90'
        )}
      >
        <MaterialIcon name="layers" size={20} />
      </button>
    </div>
  );
}
