import { useState } from 'react';
import {
  Layers,
  LocateFixed,
  Map,
  Minus,
  Moon,
  Plus,
  Satellite,
  Sun,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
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
  const { isDark, toggleTheme, designStyle, setDesignStyle } = useTheme();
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
          aria-label="Map layers and style"
          className="absolute right-12 bottom-0 w-64 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high p-gutter-md flex flex-col gap-gutter-md animate-surface-enter z-30"
        >
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">
              MAP BASE &amp; TYPOGRAPHY
            </span>
            <div className="grid grid-cols-2 gap-gutter-xs">
              <button
                type="button"
                aria-pressed={designStyle === 'cartographic'}
                onClick={() => setDesignStyle('cartographic')}
                className={cn(
                  'inline-flex items-center justify-center gap-1 py-1.5 px-gutter-sm rounded-sm border font-label text-label-sm transition-colors duration-state-change',
                  designStyle === 'cartographic'
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface'
                )}
              >
                <Map size={14} strokeWidth={2} aria-hidden="true" />
                <span>Vector</span>
              </button>
              <button
                type="button"
                aria-pressed={designStyle === 'satellite'}
                onClick={() => setDesignStyle('satellite')}
                className={cn(
                  'inline-flex items-center justify-center gap-1 py-1.5 px-gutter-sm rounded-sm border font-label text-label-sm transition-colors duration-state-change',
                  designStyle === 'satellite'
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface'
                )}
              >
                <Satellite size={14} strokeWidth={2} aria-hidden="true" />
                <span>Satellite</span>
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
              className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm border border-outline-variant bg-surface-container-low dark:bg-surface-container text-on-surface font-mono text-mono-sm"
            >
              {isDark ? <Sun size={13} /> : <Moon size={13} />}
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
            <Plus size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Zoom out"
            className="w-10 h-10 flex items-center justify-center text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high transition-colors duration-state-change"
          >
            <Minus size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onRecenter}
        aria-label="Recenter map"
        className="w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-primary hover:bg-surface-container-low dark:hover:bg-surface-container-high flex items-center justify-center transition-colors duration-state-change"
      >
        <LocateFixed size={20} strokeWidth={2} aria-hidden="true" />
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
        <Layers size={20} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
