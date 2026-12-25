import { useMemo } from 'react';
import {
  GoogleMapsView,
  type GoogleMapBadgeMarker,
  type GoogleMapPolylineItem,
  type GoogleMapSearchPin,
  type SthalSyncMapController,
} from '@/components/map/GoogleMapsView';
import { useTheme } from '@/context/ThemeContext';
import {
  DEFAULT_DESKTOP_ZOOM,
  DEFAULT_MOBILE_ZOOM,
  DESKTOP_MAP_CENTER,
  MOBILE_MAP_CENTER,
} from '@/data/nagpurCartography';
import type { DemoRouteOption, LatLngTuple, ParkingZone } from '@/types/parking';

interface NagpurMapProps {
  zones: ParkingZone[];
  selectedZone: ParkingZone | null;
  onSelectZone: (zoneId: string) => void;
  userLocation?: LatLngTuple | null;
  showRestrictedZone?: boolean;
  isMobile: boolean;
  onMapReady: (map: SthalSyncMapController) => void;
  variantMode?: 'explore' | 'saved' | 'routes';
  routeOptions?: DemoRouteOption[];
  selectedRoute?: DemoRouteOption | null;
  showRoutesOnMap?: boolean;
  routesReversed?: boolean;
  searchPin?: GoogleMapSearchPin | null;
  onClearSearchPin?: () => void;
  mapTypeControlPosition?: 'top-left' | 'top-right' | 'below-top-left';
}

const MAP_PALETTE = {
  light: {
    monoFont: "'Source Code Pro', 'Spline Sans Mono', monospace",
    primary: '#065F46',
    onPrimary: '#FFFFFF',
    pulseDot: '#6EE7B7',
    pulseTint: 'rgba(16, 185, 129, 0.2)',
    available: '#057A55',
    onAvailable: '#FFFFFF',
    occupied: '#475569',
    onOccupied: '#FFFFFF',
    unknown: '#B45309',
    onUnknown: '#FFFFFF',
    restricted: '#B91C1C',
    onRestricted: '#FFFFFF',
    surfaceLowest: '#FBFDFC',
    youPillBg: '#172B21',
    youPillFg: '#F5FAF7',
  },
  dark: {
    monoFont: "'Source Code Pro', 'Spline Sans Mono', monospace",
    primary: '#10D6A0',
    onPrimary: '#002B1E',
    pulseDot: '#064E3B',
    pulseTint: 'rgba(16, 214, 160, 0.24)',
    available: '#10D6A0',
    onAvailable: '#002B1E',
    occupied: '#94A3B8',
    onOccupied: '#0F172A',
    unknown: '#FFBD59',
    onUnknown: '#442A0E',
    restricted: '#F87171',
    onRestricted: '#450A0A',
    surfaceLowest: '#101B27',
    youPillBg: '#142230',
    youPillFg: '#F4F8FC',
  },
} as const;

type MapPalette = (typeof MAP_PALETTE)['light'] | (typeof MAP_PALETTE)['dark'];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createZoneBadgeHtml(
  zone: ParkingZone,
  selected: boolean,
  isMobile: boolean,
  palette: MapPalette,
  variantMode: 'explore' | 'saved' | 'routes'
): string {
  const isSavedMode = variantMode === 'saved';
  const isRoutesMode = variantMode === 'routes';

  const label = isRoutesMode
    ? zone.savedStatusLabel
    : isSavedMode
      ? zone.backendStatus === 'UNKNOWN'
        ? '?'
        : zone.savedStatusLabel
      : isMobile
        ? zone.mobileMarkerLabel
        : zone.desktopMarkerLabel;

  let bg: string = palette.unknown;
  let fg: string = palette.onUnknown;

  if (selected) {
    bg = palette.primary;
    fg = palette.onPrimary;
  } else if (zone.backendStatus === 'AVAILABLE') {
    bg = palette.available;
    fg = palette.onAvailable;
  } else if (zone.backendStatus === 'OCCUPIED') {
    bg = palette.occupied;
    fg = palette.onOccupied;
  } else if (
    zone.backendStatus === 'NOT_ALLOWED' ||
    zone.backendStatus === 'TEMPORARILY_CLAIMED'
  ) {
    bg = palette.restricted;
    fg = palette.onRestricted;
  }

  const showDot = selected && !isRoutesMode && zone.backendStatus === 'AVAILABLE';
  const showParkingIcon = isRoutesMode && selected && !isMobile;
  const showHelpIcon =
    !isSavedMode &&
    !isRoutesMode &&
    !selected &&
    zone.backendStatus === 'UNKNOWN' &&
    !isMobile;
  const showBlockIcon =
    !selected &&
    (zone.backendStatus === 'NOT_ALLOWED' ||
      zone.backendStatus === 'TEMPORARILY_CLAIMED');
  const borderWidth = selected ? '2px' : '1px';
  const scale = selected ? 'scale(1.06)' : 'scale(1)';

  return `
    <div style="transform: translate(-50%, -50%) ${scale}; display: inline-flex; align-items: center; gap: 4px; padding: ${
      isMobile ? '3px 9px' : '4px 10px'
    }; border-radius: 10px; background: ${bg}; color: ${fg}; border: ${borderWidth} solid ${
      palette.surfaceLowest
    }; font-family: ${
      palette.monoFont
    }; font-size: 12px; font-weight: 500; line-height: 14px; letter-spacing: 0.2px; white-space: nowrap; font-variant-numeric: tabular-nums; cursor: pointer; box-shadow: 0 3px 10px rgba(0,0,0,0.22); transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);">
      ${
        showParkingIcon
          ? `<span class="material-symbols-outlined" style="font-size: 14px; line-height: 1;" aria-hidden="true">local_parking</span>`
          : ''
      }
      ${
        showDot
          ? `<span style="width: 8px; height: 8px; border-radius: 9999px; background: ${palette.pulseDot}; display: inline-block; flex-shrink: 0;"></span>`
          : ''
      }
      ${
        showHelpIcon
          ? `<span class="material-symbols-outlined" style="font-size: 13px; line-height: 1;" aria-hidden="true">help</span>`
          : ''
      }
      ${
        showBlockIcon
          ? `<span class="material-symbols-outlined" style="font-size: 13px; line-height: 1;" aria-hidden="true">block</span>`
          : ''
      }
      <span>${escapeHtml(label)}</span>
    </div>
  `;
}

function createZoneInfoHtml(zone: ParkingZone, palette: MapPalette): string {
  const statusTag =
    zone.backendStatus === 'AVAILABLE' && zone.availableBays !== null
      ? `${zone.availableBays} AVAILABLE`
      : zone.backendStatus;
  return `
    <div style="font-family: 'Instrument Sans', 'Raleway', sans-serif; min-width: 190px; max-width: 250px; padding: 2px;">
      <div style="font-family: ${palette.monoFont}; font-size: 10px; color: ${
        palette.primary
      }; margin-bottom: 3px;">${escapeHtml(statusTag)} · ${escapeHtml(
        zone.shortAuthority
      )}</div>
      <div style="font-weight: 700; font-size: 13px; margin-bottom: 2px;">${escapeHtml(
        zone.title
      )}</div>
      <div style="font-size: 11px; opacity: 0.85; margin-bottom: 4px;">${escapeHtml(
        zone.locality
      )}, Nagpur · ${escapeHtml(zone.rateLabel)}</div>
      <div style="font-family: ${
        palette.monoFont
      }; font-size: 10px; opacity: 0.75;">${zone.coordinates[0].toFixed(
        4
      )}° N, ${zone.coordinates[1].toFixed(4)}° E</div>
    </div>
  `;
}

export function NagpurMap({
  zones,
  selectedZone,
  onSelectZone,
  userLocation = null,
  showRestrictedZone = true,
  isMobile,
  onMapReady,
  variantMode = 'explore',
  routeOptions,
  selectedRoute,
  showRoutesOnMap = true,
  routesReversed = false,
  searchPin = null,
  onClearSearchPin,
  mapTypeControlPosition,
}: NagpurMapProps) {
  const { isDark } = useTheme();
  const palette = isDark ? MAP_PALETTE.dark : MAP_PALETTE.light;

  const visibleMarkers = useMemo(() => {
    if (showRestrictedZone) return zones;
    return zones.filter(
      (z) =>
        z.backendStatus !== 'NOT_ALLOWED' &&
        z.backendStatus !== 'TEMPORARILY_CLAIMED'
    );
  }, [showRestrictedZone, zones]);

  const markers = useMemo<GoogleMapBadgeMarker[]>(() => {
    const items: GoogleMapBadgeMarker[] = visibleMarkers.map((zone) => {
      const selected = selectedZone ? zone.id === selectedZone.id : false;
      return {
        id: `${zone.id}-${selected ? 'sel' : 'std'}-${isDark}-${variantMode}`,
        position: zone.coordinates,
        html: createZoneBadgeHtml(zone, selected, isMobile, palette, variantMode),
        zIndex: selected ? 500 : 120,
        infoHtml: createZoneInfoHtml(zone, palette),
        onClick: () => onSelectZone(zone.id),
      };
    });

    if (
      variantMode === 'routes' &&
      !isMobile &&
      showRoutesOnMap &&
      selectedZone &&
      selectedRoute
    ) {
      const pillBg = isDark ? '#101B27' : '#FBFDFC';
      const routeAccent = isDark ? '#35B8FF' : '#1F6FB8';
      const text = `${selectedRoute.eta.toUpperCase()} · ${selectedRoute.distance.toUpperCase()}`;
      items.push({
        id: 'route-distance-pill',
        position: selectedZone.routePillPosition,
        zIndex: 450,
        html: `
          <div style="transform: translate(-50%, -50%); display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 9999px; border: 1px solid ${routeAccent}; background: ${pillBg}; color: ${routeAccent}; font-family: ${palette.monoFont}; font-size: 11px; font-weight: 600; line-height: 14px; white-space: nowrap; font-variant-numeric: tabular-nums; pointer-events: none; box-shadow: 0 2px 8px rgba(0,0,0,0.22);">
            <span class="material-symbols-outlined" style="font-size: 14px; line-height: 1;" aria-hidden="true">schedule</span>
            <span>${escapeHtml(text)}</span>
          </div>
        `,
      });
    }

    return items;
  }, [
    isDark,
    isMobile,
    onSelectZone,
    palette,
    selectedRoute,
    selectedZone,
    showRoutesOnMap,
    variantMode,
    visibleMarkers,
  ]);

  const userLocationBadge = useMemo(() => {
    if (!userLocation) return null;
    const isRoutesDesktop = variantMode === 'routes' && !isMobile;
    return {
      position: userLocation,
      html: `
        <div style="transform: translate(-50%, ${
          isRoutesDesktop ? '-68%' : '-50%'
        }); display: flex; flex-direction: column; align-items: center; pointer-events: none;">
          <div style="position: relative; width: ${isMobile ? 24 : 28}px; height: ${
            isMobile ? 24 : 28
          }px; border-radius: 9999px; background: ${
            palette.pulseTint
          }; display: flex; align-items: center; justify-content: center;">
            <span class="beacon-ring" style="position: absolute; inset: 0; border-radius: 9999px; border: 1.5px solid ${
              palette.primary
            };"></span>
            <div style="width: ${isMobile ? 12 : 14}px; height: ${
              isMobile ? 12 : 14
            }px; border-radius: 9999px; background: ${
              palette.primary
            }; border: 2px solid ${palette.surfaceLowest};"></div>
          </div>
          ${
            !isMobile
              ? `<span style="margin-top: 4px; padding: 2px 6px; border-radius: 2px; background: ${palette.youPillBg}; color: ${palette.youPillFg}; font-family: ${palette.monoFont}; font-size: 11px; font-weight: 500; line-height: 14px;">YOU</span>`
              : ''
          }
        </div>
      `,
    };
  }, [isMobile, palette, userLocation, variantMode]);

  const polylines = useMemo<GoogleMapPolylineItem[]>(() => {
    if (
      variantMode !== 'routes' ||
      !showRoutesOnMap ||
      !routeOptions ||
      !selectedRoute
    ) {
      return [];
    }
    const path = routesReversed
      ? [...selectedRoute.path].reverse()
      : selectedRoute.path;
    return [
      {
        id: `halo-${selectedRoute.id}-${isDark}-${routesReversed}`,
        path,
        color: isDark ? '#080F17' : '#FBFDFC',
        weight: isMobile ? 7 : 8,
        opacity: isDark ? 0.85 : 0.78,
        zIndex: 200,
      },
      {
        id: `flow-${selectedRoute.id}-${isDark}-${routesReversed}`,
        path,
        color: isDark ? '#35B8FF' : '#1F6FB8',
        weight: isMobile ? 3.5 : 4,
        opacity: 0.95,
        dashed: true,
        zIndex: 210,
      },
    ];
  }, [
    isDark,
    isMobile,
    palette.primary,
    routeOptions,
    routesReversed,
    selectedRoute,
    showRoutesOnMap,
    variantMode,
  ]);

  const resolvedControlPosition =
    mapTypeControlPosition ??
    (variantMode === 'explore' && !isMobile ? 'below-top-left' : 'top-left');

  return (
    <GoogleMapsView
      center={isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER}
      zoom={isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM}
      markers={markers}
      polylines={polylines}
      userLocation={userLocationBadge}
      searchPin={searchPin}
      onClearSearchPin={onClearSearchPin}
      onMapReady={onMapReady}
      mapTypeControlPosition={resolvedControlPosition}
      showDemoBadge={!isMobile && variantMode === 'explore'}
    />
  );
}
