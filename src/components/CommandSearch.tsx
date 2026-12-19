import { useEffect, useRef, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import type { ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';

interface CommandSearchProps {
  value: string;
  onChange: (next: string) => void;
  suggestions: ParkingZone[];
  onSelectZone: (zoneId: string) => void;
  onRecenter: () => void;
  variant?: 'desktop' | 'mobile';
}

export function CommandSearch({
  value,
  onChange,
  suggestions,
  onSelectZone,
  onRecenter,
  variant = 'desktop',
}: CommandSearchProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isMobile = variant === 'mobile';
  const listboxId = isMobile ? 'mobile-search-results' : 'desktop-search-results';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={containerRef} className={cn('relative w-full', !isMobile && 'max-w-md')}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (suggestions[0]) {
            onSelectZone(suggestions[0].id);
            setOpen(false);
          }
        }}
        className="relative w-full"
      >
        <div className="flex items-center rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container px-gutter-md py-gutter-xs focus-within:border-primary focus-within:bg-surface-container-lowest transition-colors duration-state-change ease-state-change">
          <MaterialIcon
            name="search"
            size={18}
            className="text-on-surface-variant mr-gutter-sm shrink-0"
          />
          <input
            type="search"
            value={value}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onChange(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
            }}
            aria-label="Search Nagpur locality, road, landmark, or parking zone"
            placeholder={
              isMobile
                ? 'Search Sitabuldi, Dharampeth...'
                : 'Search Sitabuldi, Sadar, Dharampeth, or zone...'
            }
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls={listboxId}
            className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
          />
          {value.length > 0 ? (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear search"
              className="inline-flex items-center justify-center text-on-surface-variant hover:text-on-surface ml-gutter-xs p-1 rounded"
            >
              <MaterialIcon name="close" size={16} />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onRecenter}
            aria-label={isMobile ? 'Current location' : 'Use current GPS location'}
            className="inline-flex items-center justify-center text-primary hover:text-primary-container ml-gutter-xs p-1 rounded hover:bg-surface-container dark:hover:bg-surface-container-high transition-colors duration-state-change"
          >
            <MaterialIcon name="my_location" size={18} />
          </button>
        </div>

        {open ? (
          <ul
            id={listboxId}
            role="listbox"
            aria-label="Search suggestions"
            className="absolute left-0 right-0 top-full mt-1 border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high rounded divide-y divide-outline-variant z-50 animate-surface-enter max-h-64 overflow-y-auto"
          >
            {suggestions.length === 0 ? (
              <li className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant">
                No matching Nagpur parking locations found.
              </li>
            ) : (
              suggestions.map((zone) => {
                const statusText =
                  zone.backendStatus === 'AVAILABLE'
                    ? zone.availableBays !== null
                      ? `${zone.availableBays} OPEN`
                      : 'AVAILABLE'
                    : zone.backendStatus === 'OCCUPIED'
                      ? 'OCCUPIED'
                      : zone.backendStatus === 'NOT_ALLOWED'
                        ? 'NOT ALLOWED'
                        : zone.backendStatus === 'TEMPORARILY_CLAIMED'
                          ? 'CLAIMED'
                          : 'UNKNOWN';
                const statusColor =
                  zone.backendStatus === 'AVAILABLE'
                    ? 'text-available'
                    : zone.backendStatus === 'UNKNOWN'
                      ? 'text-unknown'
                      : zone.backendStatus === 'OCCUPIED'
                        ? 'text-occupied'
                        : 'text-restricted';

                return (
                  <li
                    key={zone.id}
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      onSelectZone(zone.id);
                      setOpen(false);
                    }}
                    className="flex items-center justify-between px-gutter-md py-gutter-sm hover:bg-surface-container-low dark:hover:bg-surface-container-highest cursor-pointer transition-colors duration-state-change"
                  >
                    <div className="min-w-0 pr-gutter-sm">
                      <span className="font-body text-body-md text-on-surface block truncate">
                        {zone.title}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant block truncate">
                        {zone.shortAuthority} · {zone.distanceMeters} m
                      </span>
                    </div>
                    <span
                      className={cn(
                        'font-mono text-mono-sm tabular-nums shrink-0',
                        statusColor
                      )}
                    >
                      {statusText}
                    </span>
                  </li>
                );
              })
            )}
          </ul>
        ) : null}
      </form>
    </div>
  );
}
