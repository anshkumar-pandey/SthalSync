import { useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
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
  const { isDark, toggleTheme } = useTheme();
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
          className="absolute right-12 bottom-0 w-64 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high p-gutter-md flex flex-col gap-gutter-md animate-surface-enter z-30"
        >
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">
              GOOGLE MAPS LAYER
            </span>
            <p className="font-body text-body-sm text-on-surface-variant">
              {mapType === 'satellite'
                ? 'Photographic Satellite imagery · Nagpur active'
                : isDark
                  ? 'Dark JSON Cartography · Google Maps active'
                  : 'Daylight JSON Cartography · Google Maps active'}
            </p>
            <div className="grid grid-cols-2 gap-1 pt-1">
              <button
                type="button"
                aria-pressed={mapType === 'roadmap'}
                onClick={() => setMapType('roadmap')}
                className={cn(
                  'px-2 py-1 rounded-sm font-mono text-mono-sm border transition-colors duration-state-change',
                  mapType === 'roadmap'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low dark:bg-surface-container text-on-surface border-outline-variant'
                )}
              >
                Roadmap
              </button>
              <button
                type="button"
                aria-pressed={mapType === 'satellite'}
                onClick={() => setMapType('satellite')}
                className={cn(
                  'px-2 py-1 rounded-sm font-mono text-mono-sm border transition-colors duration-state-change',
                  mapType === 'satellite'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low dark:bg-surface-container text-on-surface border-outline-variant'
                )}
              >
                Satellite
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant">
            <span className="font-body text-body-sm text-on-surface">
              Theme polarity
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-sm border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm hover:border-primary transition-colors duration-state-change"
            >
              <MaterialIcon name={isDark ? 'light_mode' : 'dark_mode'} size={14} />
              <span>{isDark ? 'LIGHT' : 'DARK'}</span>
            </button>
          </div>

          {!isMobile ? (
            <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
              <label className="flex items-center justify-between font-body text-body-sm text-on-surface-variant cursor-pointer">
                <span>Restricted zones (NO PUB)</span>
                <input
                  type="checkbox"
                  checked={showRestrictedZone}
                  onChange={onToggleRestricted}
                  className="rounded-sm border-outline-variant text-primary focus:ring-primary"
                />
              </label>
              <label className="flex items-center justify-between font-body text-body-sm text-on-surface-variant cursor-pointer">
                <span>District cluster badges</span>
                <input
                  type="checkbox"
                  checked={showClusterBadge}
                  onChange={onToggleCluster}
                  className="rounded-sm border-outline-variant text-primary focus:ring-primary"
                />
              </label>
            </div>
          ) : null}
        </div>
      ) : null}

      {!isMobile ? (
        <div className="flex flex-col rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container divide-y divide-outline-variant">
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Zoom in"
            className="w-10 h-10 flex items-center justify-center text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high transition-colors duration-state-change"
          >
            <MaterialIcon name="add" size={20} />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Zoom out"
            className="w-10 h-10 flex items-center justify-center text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high transition-colors duration-state-change"
          >
            <MaterialIcon name="remove" size={20} />
          </button>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onRecenter}
        aria-label="Recenter map"
        className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-primary hover:bg-surface-container-low dark:hover:bg-surface-container-high flex items-center justify-center transition-colors duration-state-change"
      >
        <MaterialIcon name="my_location" size={20} />
      </button>

      <button
        type="button"
        onClick={() => setLayersOpen((prev) => !prev)}
        aria-label={isMobile ? 'Map layers' : 'Map layers and style'}
        aria-expanded={layersOpen}
        className={cn(
          'w-10 h-10 rounded border flex items-center justify-center transition-colors duration-state-change',
          layersOpen
            ? 'border-primary bg-primary text-on-primary'
            : 'border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high'
        )}
      >
        <MaterialIcon name="layers" size={20} />
      </button>
    </div>
  );
}
