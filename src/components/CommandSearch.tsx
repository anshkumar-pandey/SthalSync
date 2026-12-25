import { useEffect, useRef, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  resolveGooglePlaceSelection,
  searchNagpurPlacesAutocomplete,
  type GooglePlaceSuggestion,
  type GoogleSelectedPlace,
} from '@/services/googlePlaces';
import type { ParkingZone } from '@/types/parking';
import { cn } from '@/utils/cn';

interface CommandSearchProps {
  value: string;
  onChange: (next: string) => void;
  suggestions: ParkingZone[];
  onSelectZone: (zoneId: string) => void;
  onSelectPlace?: (place: GoogleSelectedPlace) => void;
  onRecenter: () => void;
  variant?: 'desktop' | 'mobile';
}

export function CommandSearch({
  value,
  onChange,
  suggestions,
  onSelectZone,
  onSelectPlace,
  onRecenter,
  variant = 'desktop',
}: CommandSearchProps) {
  const [open, setOpen] = useState(false);
  const [placeResults, setPlaceResults] = useState<GooglePlaceSuggestion[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesWarning, setPlacesWarning] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const reqSeqRef = useRef(0);
  const lastFetchedQueryRef = useRef('');
  const isFullDesktop = useMediaQuery('(min-width: 1280px)');
  const isTablet = useMediaQuery('(min-width: 1024px)');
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

  // Debounced Google Places autocomplete (skips < 3 chars & avoids duplicate requests).
  useEffect(() => {
    if (!onSelectPlace) return;
    const trimmed = value.trim();
    if (trimmed.length < 3) {
      setPlaceResults([]);
      setPlacesWarning(null);
      setPlacesLoading(false);
      lastFetchedQueryRef.current = '';
      return;
    }

    if (trimmed === lastFetchedQueryRef.current) {
      return;
    }

    const seq = ++reqSeqRef.current;
    const timer = window.setTimeout(() => {
      setPlacesLoading(true);
      void searchNagpurPlacesAutocomplete(trimmed).then(
        ({ suggestions: nextPlaces, warning }) => {
          if (reqSeqRef.current !== seq) return;
          lastFetchedQueryRef.current = trimmed;
          setPlaceResults(nextPlaces);
          setPlacesWarning(warning);
          setPlacesLoading(false);
        }
      );
    }, 380);

    return () => {
      window.clearTimeout(timer);
    };
  }, [onSelectPlace, value]);

  const handleChoosePlace = async (item: GooglePlaceSuggestion) => {
    if (!onSelectPlace) return;
    setPlacesLoading(true);
    setPlacesWarning(null);
    try {
      const selected = await resolveGooglePlaceSelection(item);
      lastFetchedQueryRef.current = selected.title;
      onChange(selected.title);
      onSelectPlace(selected);
      setOpen(false);
    } catch (err) {
      setPlacesWarning(
        err instanceof Error
          ? err.message
          : 'Unable to retrieve coordinates for that Google Places result.'
      );
    } finally {
      setPlacesLoading(false);
    }
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', !isMobile && 'max-w-md')}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (suggestions[0]) {
            onSelectZone(suggestions[0].id);
            setOpen(false);
            return;
          }
          if (placeResults[0]) {
            void handleChoosePlace(placeResults[0]);
          }
        }}
        className="relative w-full"
      >
        <div className="flex items-center rounded-full border border-aurora-border bg-aurora-input/95 px-gutter-md py-1.5 focus-within:border-focus-border focus-within:bg-aurora-panel transition-colors duration-state-change ease-state-change">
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
                : isFullDesktop
                  ? 'Search Sitabuldi, Sadar, Dharampeth, or landmark...'
                  : isTablet
                    ? 'Search Nagpur zones...'
                    : 'Search Nagpur...'
            }
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls={listboxId}
            className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
          />
          {placesLoading ? (
            <MaterialIcon
              name="progress_activity"
              size={16}
              className="spin-icon text-primary ml-1 shrink-0"
            />
          ) : null}
          {value.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setPlaceResults([]);
                setPlacesWarning(null);
              }}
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
            className="absolute left-0 right-0 top-full mt-1 border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high rounded divide-y divide-outline-variant z-50 animate-surface-enter max-h-72 overflow-y-auto shadow-lg"
          >
            {suggestions.length === 0 && placeResults.length === 0 && !placesWarning ? (
              <li className="px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface-variant">
                {placesLoading
                  ? 'Searching Nagpur roads and parking zones...'
                  : 'No matching Nagpur parking zones or locations found.'}
              </li>
            ) : null}

            {suggestions.length > 0 ? (
              <li
                role="presentation"
                className="px-gutter-md py-1 bg-surface-container-low dark:bg-surface-container font-mono text-[10px] tracking-wider text-on-surface-variant"
              >
                NAGPUR PARKING ZONES
              </li>
            ) : null}

            {suggestions.map((zone) => {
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
            })}

            {placeResults.length > 0 ? (
              <li
                role="presentation"
                className="px-gutter-md py-1 bg-surface-container-low dark:bg-surface-container font-mono text-[10px] tracking-wider text-primary"
              >
                NAGPUR PLACES &amp; ROADS (GOOGLE PLACES)
              </li>
            ) : null}

            {placeResults.map((place) => (
              <li
                key={place.placeId}
                role="option"
                aria-selected={false}
                onClick={() => {
                  void handleChoosePlace(place);
                }}
                className="flex items-center justify-between gap-2 px-gutter-md py-gutter-sm hover:bg-surface-container-low dark:hover:bg-surface-container-highest cursor-pointer transition-colors duration-state-change"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MaterialIcon
                    name="location_on"
                    size={16}
                    className="text-primary shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="font-body text-body-md text-on-surface block truncate">
                      {place.primaryText}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant block truncate">
                      {place.secondaryText}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-[10px] text-primary shrink-0">
                  CENTER MAP
                </span>
              </li>
            ))}

            {placesWarning ? (
              <li
                role="presentation"
                className="px-gutter-md py-gutter-xs bg-unknown-container/50 text-on-unknown-container font-body text-body-sm"
              >
                {placesWarning}
              </li>
            ) : null}
          </ul>
        ) : null}
      </form>
    </div>
  );
}
