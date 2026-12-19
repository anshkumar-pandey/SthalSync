import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  useMap,
} from 'react-leaflet';
import { useTheme } from '@/context/ThemeContext';
import {
  DEFAULT_DESKTOP_ZOOM,
  DEFAULT_MOBILE_ZOOM,
  DESKTOP_MAP_CENTER,
  MAP_BOUNDS,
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
  onMapReady: (map: L.Map) => void;
  variantMode?: 'explore' | 'saved' | 'routes';
  routeOptions?: DemoRouteOption[];
  selectedRoute?: DemoRouteOption | null;
  showRoutesOnMap?: boolean;
  routesReversed?: boolean;
}

const MAP_PALETTE = {
  light: {
    monoFont: "'Spline Sans Mono', monospace",
    primary: '#00433C',
    onPrimary: '#FFFFFF',
    pulseDot: '#99F6E4',
    pulseTint: 'rgba(0, 67, 60, 0.2)',
    available: '#0F5C53',
    onAvailable: '#FFFFFF',
    occupied: '#475569',
    onOccupied: '#FFFFFF',
    unknown: '#B45309',
    onUnknown: '#FFFFFF',
    restricted: '#B91C1C',
    onRestricted: '#FFFFFF',
    surfaceLowest: '#FFFFFF',
    youPillBg: '#2A3230',
    youPillFg: '#EAF3EF',
  },
  dark: {
    monoFont: "'Spline Sans Mono', monospace",
    primary: '#5EEAD4',
    onPrimary: '#042F2E',
    pulseDot: '#064E3B',
    pulseTint: 'rgba(94, 234, 212, 0.25)',
    available: '#4ADE80',
    onAvailable: '#052E16',
    occupied: '#94A3B8',
    onOccupied: '#0F172A',
    unknown: '#FBBF24',
    onUnknown: '#451A03',
    restricted: '#F87171',
    onRestricted: '#450A0A',
    surfaceLowest: '#040C0B',
    youPillBg: '#213933',
    youPillFg: '#E2F4EF',
  },
} as const;

type MapPalette = (typeof MAP_PALETTE)['light'] | (typeof MAP_PALETTE)['dark'];

function MapInstanceBridge({
  onMapReady,
  isMobile,
}: {
  onMapReady: (map: L.Map) => void;
  isMobile: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    onMapReady(map);
  }, [map, onMapReady]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
      map.setView(
        isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER,
        isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM,
        { animate: false }
      );
    }, 60);

    const container = map.getContainer();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    observer?.observe(container);

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [map, isMobile]);

  return null;
}

function createZoneBeaconIcon(
  zone: ParkingZone,
  selected: boolean,
  isMobile: boolean,
  palette: MapPalette,
  variantMode: 'explore' | 'saved' | 'routes'
): L.DivIcon {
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
  const showHelpIcon = !isSavedMode && !isRoutesMode && !selected && zone.backendStatus === 'UNKNOWN' && !isMobile;
  const showBlockIcon =
    !selected &&
    (zone.backendStatus === 'NOT_ALLOWED' ||
      zone.backendStatus === 'TEMPORARILY_CLAIMED');
  const borderWidth = selected ? '2px' : '1px';
  const scale = selected ? 'scale(1.06)' : 'scale(1)';

  const html = `
    <div style="transform: translate(-50%, -50%) ${scale}; display: inline-flex; align-items: center; gap: 4px; padding: ${isMobile ? '2px 8px' : '4px 8px'}; border-radius: 4px; background: ${bg}; color: ${fg}; border: ${borderWidth} solid ${palette.surfaceLowest}; font-family: ${palette.monoFont}; font-size: 12px; font-weight: 500; line-height: 14px; letter-spacing: 0.2px; white-space: nowrap; font-variant-numeric: tabular-nums; cursor: pointer; transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);">
      ${showParkingIcon ? `<span class="material-symbols-outlined" style="font-size: 14px; line-height: 1; font-variation-settings: 'FILL' 0, 'wght' 500;" aria-hidden="true">local_parking</span>` : ''}
      ${showDot ? `<span style="width: 8px; height: 8px; border-radius: 9999px; background: ${palette.pulseDot}; display: inline-block; flex-shrink: 0;"></span>` : ''}
      ${showHelpIcon ? `<span class="material-symbols-outlined" style="font-size: 13px; line-height: 1; font-variation-settings: 'FILL' 0, 'wght' 500;" aria-hidden="true">help</span>` : ''}
      ${showBlockIcon ? `<span class="material-symbols-outlined" style="font-size: 13px; line-height: 1; font-variation-settings: 'FILL' 0, 'wght' 500;" aria-hidden="true">block</span>` : ''}
      <span>${label}</span>
    </div>
  `;

  return L.divIcon({
    className: 'ss-zone-beacon',
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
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

  const userYouIcon = useMemo(() => {
    const isRoutesDesktop = variantMode === 'routes' && !isMobile;
    return L.divIcon({
      className: 'ss-user-beacon',
      html: `
        <div style="transform: translate(-50%, ${isRoutesDesktop ? '-68%' : '-50%'}); display: flex; flex-direction: column; align-items: center; pointer-events: none;">
          <div style="position: relative; width: ${isMobile ? 24 : 28}px; height: ${isMobile ? 24 : 28}px; border-radius: 9999px; background: ${palette.pulseTint}; display: flex; align-items: center; justify-content: center;">
            <span class="beacon-ring" style="position: absolute; inset: 0; border-radius: 9999px; border: 1.5px solid ${palette.primary};"></span>
            <div style="width: ${isMobile ? 12 : 14}px; height: ${isMobile ? 12 : 14}px; border-radius: 9999px; background: ${palette.primary}; border: 2px solid ${palette.surfaceLowest};"></div>
          </div>
          ${
            !isMobile
              ? `<span style="margin-top: 4px; padding: 2px 6px; border-radius: 2px; background: ${palette.youPillBg}; color: ${palette.youPillFg}; font-family: ${palette.monoFont}; font-size: 11px; font-weight: 500; line-height: 14px;">YOU</span>`
              : ''
          }
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }, [isMobile, palette, variantMode]);

  const routeDistancePillIcon = useMemo(() => {
    if (!selectedRoute) return null;
    const pillBg = isDark ? '#0D1B18' : '#FFFFFF';
    const text = `${selectedRoute.eta.toUpperCase()} · ${selectedRoute.distance.toUpperCase()}`;
    return L.divIcon({
      className: 'ss-route-pill',
      html: `
        <div style="transform: translate(-50%, -50%); display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 4px; border: 1px solid ${palette.primary}; background: ${pillBg}; color: ${palette.primary}; font-family: ${palette.monoFont}; font-size: 11px; font-weight: 500; line-height: 14px; white-space: nowrap; font-variant-numeric: tabular-nums; pointer-events: none;">
          <span class="material-symbols-outlined" style="font-size: 14px; line-height: 1;" aria-hidden="true">schedule</span>
          <span>${text}</span>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }, [isDark, palette.monoFont, palette.primary, selectedRoute]);

  return (
    <MapContainer
      center={isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER}
      zoom={isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM}
      minZoom={11}
      maxZoom={19}
      zoomSnap={0.25}
      maxBounds={MAP_BOUNDS}
      maxBoundsViscosity={0.85}
      zoomControl={false}
      attributionControl
      className={`w-full h-full z-0 ${isDark ? 'ss-osm-dark' : ''}`}
    >
      <MapInstanceBridge onMapReady={onMapReady} isMobile={isMobile} />

      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />

      {variantMode === 'routes' && showRoutesOnMap && routeOptions && selectedRoute ? (
        <>
          <Polyline
            key={`route-halo-${selectedZone?.id ?? 'none'}-${selectedRoute.id}-${isDark}-${routesReversed}`}
            positions={
              routesReversed ? [...selectedRoute.path].reverse() : selectedRoute.path
            }
            pathOptions={{
              color: isDark ? '#040C0B' : '#FFFFFF',
              weight: isMobile ? 6 : 7,
              lineCap: 'round',
              lineJoin: 'round',
              opacity: isDark ? 0.8 : 0.7,
              className: 'route-draw',
              interactive: false,
            }}
          />
          <Polyline
            key={`route-flow-${selectedZone?.id ?? 'none'}-${selectedRoute.id}-${isDark}-${routesReversed}`}
            positions={
              routesReversed ? [...selectedRoute.path].reverse() : selectedRoute.path
            }
            pathOptions={{
              color: palette.primary,
              weight: isMobile ? 3.5 : 4,
              lineCap: 'round',
              lineJoin: 'round',
              className: 'route-flow',
              interactive: false,
            }}
          />
        </>
      ) : null}

      {variantMode === 'routes' &&
      !isMobile &&
      showRoutesOnMap &&
      selectedZone &&
      routeDistancePillIcon ? (
        <Marker
          position={selectedZone.routePillPosition}
          icon={routeDistancePillIcon}
          interactive={false}
          zIndexOffset={450}
        />
      ) : null}

      {userLocation ? (
        <>
          <Marker position={userLocation} icon={userYouIcon} interactive={false} />
          <CircleMarker
            center={userLocation}
            radius={1}
            pathOptions={{ stroke: false, fillOpacity: 0, interactive: false }}
          />
        </>
      ) : null}

      {visibleMarkers.map((zone) => {
        const selected = selectedZone ? zone.id === selectedZone.id : false;
        return (
          <Marker
            key={`${zone.id}-${selected ? 'sel' : 'std'}-${isDark}-${variantMode}`}
            position={zone.coordinates}
            icon={createZoneBeaconIcon(zone, selected, isMobile, palette, variantMode)}
            zIndexOffset={selected ? 500 : 100}
            eventHandlers={{
              click: () => onSelectZone(zone.id),
            }}
          />
        );
      })}
    </MapContainer>
  );
}
