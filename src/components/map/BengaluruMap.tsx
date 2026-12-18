import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  CircleMarker,
  ImageOverlay,
  MapContainer,
  Marker,
  Pane,
  Polygon,
  Polyline,
  useMap,
} from 'react-leaflet';
import satDarkJadeUrl from '@/assets/map_satellite_dark_jade.jpg';
import satLightTealUrl from '@/assets/map_satellite_teal.jpg';
import { useTheme } from '@/context/ThemeContext';
import {
  DESKTOP_MAP_CENTER,
  EAST_CLUSTER_POS,
  MAP_BOUNDS,
  MG_ROAD_RESTRICTED_POS,
  MOBILE_MAP_CENTER,
  SATELLITE_IMAGE_BOUNDS,
  STREET_LABELS,
  USER_GPS_POSITION,
} from '@/data/bengaluruCartography';
import type { DemoRouteOption, LatLngTuple, ParkingZone } from '@/types/parking';

interface BengaluruMapProps {
  zones: ParkingZone[];
  selectedZone: ParkingZone | null;
  onSelectZone: (zoneId: string) => void;
  showRestrictedZone: boolean;
  showClusterBadge: boolean;
  onClusterClick: () => void;
  isMobile: boolean;
  onMapReady: (map: L.Map) => void;
  variantMode?: 'explore' | 'saved' | 'routes';
  showStreetLabels?: boolean;
  routeOptions?: DemoRouteOption[];
  selectedRoute?: DemoRouteOption | null;
  showRoutesOnMap?: boolean;
  routesReversed?: boolean;
}

const WASH_POLYGON: LatLngTuple[] = [
  [SATELLITE_IMAGE_BOUNDS[0][0], SATELLITE_IMAGE_BOUNDS[0][1]],
  [SATELLITE_IMAGE_BOUNDS[1][0], SATELLITE_IMAGE_BOUNDS[0][1]],
  [SATELLITE_IMAGE_BOUNDS[1][0], SATELLITE_IMAGE_BOUNDS[1][1]],
  [SATELLITE_IMAGE_BOUNDS[0][0], SATELLITE_IMAGE_BOUNDS[1][1]],
];

const SATELLITE_PALETTE = {
  light: {
    monoFont: "'Spline Sans Mono', monospace",
    washFill: '#EDF6F2',
    washOpacity: 0.45,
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
    restrictedContainer: '#FEE2E2',
    onRestrictedContainer: '#7F1D1D',
    surfaceLowest: '#FFFFFF',
    clusterBg: '#2A3230',
    clusterFg: '#EAF3EF',
    clusterBorder: '#FFFFFF',
    youPillBg: '#2A3230',
    youPillFg: '#EAF3EF',
    youPillBorder: 'transparent',
    labelStreet: '#151D1B',
    labelPark: '#134E4A',
    labelHalo: '#EDF6F2',
  },
  dark: {
    monoFont: "'Spline Sans Mono', monospace",
    washFill: '#040C0B',
    washOpacity: 0.45,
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
    restrictedContainer: '#450A0A',
    onRestrictedContainer: '#FECACA',
    surfaceLowest: '#040C0B',
    clusterBg: '#213933',
    clusterFg: '#E2F4EF',
    clusterBorder: '#5EEAD4',
    youPillBg: '#213933',
    youPillFg: '#E2F4EF',
    youPillBorder: '#2D4640',
    labelStreet: '#E2F4EF',
    labelPark: '#6EE7B7',
    labelHalo: '#071210',
  },
} as const;

type MapPalette = (typeof SATELLITE_PALETTE)['light'] | (typeof SATELLITE_PALETTE)['dark'];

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
        isMobile ? 15.25 : 16,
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
      ? zone.status === 'unknown'
        ? '?'
        : zone.savedStatusLabel
      : isMobile
        ? zone.mobileMarkerLabel
        : zone.desktopMarkerLabel;
  let bg: string = palette.available;
  let fg: string = palette.onAvailable;

  if (selected) {
    bg = palette.primary;
    fg = palette.onPrimary;
  } else if (zone.status === 'occupied') {
    bg = palette.occupied;
    fg = palette.onOccupied;
  } else if (zone.status === 'unknown') {
    bg = palette.unknown;
    fg = palette.onUnknown;
  }

  const showDot = selected && (isSavedMode || (!isRoutesMode && zone.status === 'available'));
  const showParkingIcon = isRoutesMode && selected && !isMobile;
  const showHelpIcon = !isSavedMode && !isRoutesMode && !selected && zone.status === 'unknown' && !isMobile;
  const borderWidth = selected ? '2px' : '1px';
  const scale = selected ? 'scale(1.06)' : 'scale(1)';
  const displayLabel =
    selected && zone.status === 'available'
      ? `${zone.availableBays} OPEN`
      : label;

  const html = `
    <div style="transform: translate(-50%, -50%) ${scale}; display: inline-flex; align-items: center; gap: 4px; padding: ${isMobile ? '2px 8px' : '4px 8px'}; border-radius: 4px; background: ${bg}; color: ${fg}; border: ${borderWidth} solid ${palette.surfaceLowest}; font-family: ${palette.monoFont}; font-size: 12px; font-weight: 500; line-height: 14px; letter-spacing: 0.2px; white-space: nowrap; font-variant-numeric: tabular-nums; cursor: pointer; transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);">
      ${showParkingIcon ? `<span class="material-symbols-outlined" style="font-size: 14px; line-height: 1; font-variation-settings: 'FILL' 0, 'wght' 500;" aria-hidden="true">local_parking</span>` : ''}
      ${showDot ? `<span style="width: 8px; height: 8px; border-radius: 9999px; background: ${palette.pulseDot}; display: inline-block; flex-shrink: 0;"></span>` : ''}
      ${showHelpIcon ? `<span class="material-symbols-outlined" style="font-size: 13px; line-height: 1; font-variation-settings: 'FILL' 0, 'wght' 500;" aria-hidden="true">help</span>` : ''}
      <span>${displayLabel}</span>
    </div>
  `;

  return L.divIcon({
    className: 'ss-zone-beacon',
    html,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function createStreetLabelIcon(
  text: string,
  fill: string,
  halo: string,
  monoFont: string,
  rotateDeg = 0,
  isPark = false,
  isMobile = false
): L.DivIcon {
  const size = isMobile ? '10px' : '11px';
  const spacing = isPark ? '1.5px' : '0.2px';
  const strokeCss = `-webkit-text-stroke: 3px ${halo}; paint-order: stroke fill;`;

  return L.divIcon({
    className: 'ss-map-street-label',
    html: `<div style="transform: translate(-50%, -50%) rotate(${rotateDeg}deg); white-space: nowrap; color: ${fill}; ${strokeCss} font-family: ${monoFont}; font-size: ${size}; font-weight: 600; letter-spacing: ${spacing}; pointer-events: none; user-select: none;">${text}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function BengaluruMap({
  zones,
  selectedZone,
  onSelectZone,
  showRestrictedZone,
  showClusterBadge,
  onClusterClick,
  isMobile,
  onMapReady,
  variantMode = 'explore',
  showStreetLabels = true,
  routeOptions,
  selectedRoute,
  showRoutesOnMap = true,
  routesReversed = false,
}: BengaluruMapProps) {
  const { isDark } = useTheme();
  const palette = isDark ? SATELLITE_PALETTE.dark : SATELLITE_PALETTE.light;

  const streetLabelIcons = useMemo(
    () =>
      STREET_LABELS.filter((lbl) => !(isMobile && lbl.hideOnMobile)).map((lbl) => {
        const pos =
          isMobile && lbl.mobilePosition ? lbl.mobilePosition : lbl.position;
        const isPark = lbl.variant === 'park';
        return {
          ...lbl,
          pos,
          icon: createStreetLabelIcon(
            lbl.text,
            isPark ? palette.labelPark : palette.labelStreet,
            palette.labelHalo,
            palette.monoFont,
            lbl.rotateDeg ?? 0,
            isPark,
            isMobile
          ),
        };
      }),
    [isMobile, palette]
  );

  const userYouIcon = useMemo(() => {
    const isRoutesDesktop = variantMode === 'routes' && !isMobile;
    const originBg = isDark ? '#0D1B18' : '#FFFFFF';
    const originBorder = isDark ? '#2D4640' : '#BEC9C6';
    const originFg = isDark ? '#E2F4EF' : '#151D1B';

    return L.divIcon({
      className: 'ss-user-beacon',
      html: `
        <div style="transform: translate(-50%, ${isRoutesDesktop ? '-68%' : '-50%'}); display: flex; flex-direction: column; align-items: center; pointer-events: none;">
          ${
            isRoutesDesktop
              ? `<span style="margin-bottom: 4px; padding: 2px 6px; border-radius: 2px; background: ${originBg}; color: ${originFg}; border: 1px solid ${originBorder}; font-family: ${palette.monoFont}; font-size: 11px; font-weight: 500; line-height: 14px;">ORIGIN</span>`
              : ''
          }
          <div style="position: relative; width: ${isMobile ? 24 : 28}px; height: ${isMobile ? 24 : 28}px; border-radius: 9999px; background: ${palette.pulseTint}; display: flex; align-items: center; justify-content: center;">
            <span class="beacon-ring" style="position: absolute; inset: 0; border-radius: 9999px; border: 1.5px solid ${palette.primary};"></span>
            <div style="width: ${isMobile ? 12 : 14}px; height: ${isMobile ? 12 : 14}px; border-radius: 9999px; background: ${palette.primary}; border: 2px solid ${palette.surfaceLowest};"></div>
          </div>
          ${
            !isMobile && variantMode === 'explore'
              ? `<span style="margin-top: 4px; padding: 2px 6px; border-radius: 2px; background: ${palette.youPillBg}; color: ${palette.youPillFg}; border: 1px solid ${palette.youPillBorder}; font-family: ${palette.monoFont}; font-size: 12px; font-weight: 500; line-height: 14px;">YOU</span>`
              : ''
          }
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
  }, [isDark, isMobile, palette, variantMode]);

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

  const restrictedIcon = useMemo(
    () =>
      L.divIcon({
        className: 'ss-restricted-badge',
        html: `
          <div style="transform: translate(-50%, -50%); display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 2px; background: ${palette.restrictedContainer}; color: ${palette.onRestrictedContainer}; border: 1px solid ${palette.restricted}; font-family: ${palette.monoFont}; font-size: 12px; font-weight: 500; line-height: 14px; white-space: nowrap; pointer-events: none;">
            <span class="material-symbols-outlined" style="font-size: 13px; line-height: 1; font-variation-settings: 'FILL' 0, 'wght' 500;" aria-hidden="true">block</span>
            <span>NO PUB</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [palette]
  );

  const clusterIcon = useMemo(
    () =>
      L.divIcon({
        className: 'ss-cluster-badge',
        html: `
          <div style="transform: translate(-50%, -50%); width: 40px; height: 40px; border-radius: 9999px; background: ${palette.clusterBg}; color: ${palette.clusterFg}; border: 2px solid ${palette.clusterBorder}; font-family: ${palette.monoFont}; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center; cursor: pointer;">
            <span>+12</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [palette]
  );

  return (
    <MapContainer
      center={isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER}
      zoom={isMobile ? 15.25 : 16}
      minZoom={14.5}
      maxZoom={18}
      zoomSnap={0.25}
      maxBounds={MAP_BOUNDS}
      maxBoundsViscosity={0.85}
      zoomControl={false}
      attributionControl={false}
      className="w-full h-full z-0"
    >
      <MapInstanceBridge onMapReady={onMapReady} isMobile={isMobile} />

      <Pane name="sat-base" style={{ zIndex: 210 }}>
        <ImageOverlay
          url={isDark ? satDarkJadeUrl : satLightTealUrl}
          bounds={SATELLITE_IMAGE_BOUNDS}
          opacity={1}
        />
      </Pane>

      <Pane name="sat-wash" style={{ zIndex: 220 }}>
        <Polygon
          positions={WASH_POLYGON}
          pathOptions={{
            stroke: false,
            fillColor: palette.washFill,
            fillOpacity: palette.washOpacity,
            interactive: false,
          }}
        />
      </Pane>

      {/* Unselected Alternative Route Polylines (Routes mode) */}
      {variantMode === 'routes' && showRoutesOnMap && routeOptions
        ? routeOptions
            .filter((opt) => !selectedRoute || opt.id !== selectedRoute.id)
            .map((opt) => (
              <Polyline
                key={`alt-${selectedZone?.id ?? 'none'}-${opt.id}-${isDark}-${routesReversed}`}
                positions={routesReversed ? [...opt.path].reverse() : opt.path}
                pathOptions={{
                  color: isDark ? '#9DBAB2' : '#3F4947',
                  weight: isMobile ? 2.5 : 3,
                  dashArray: isMobile ? '4 5' : '4 6',
                  lineCap: 'round',
                  opacity: 0.45,
                  interactive: false,
                }}
              />
            ))
        : null}

      {/* Animated Active Route Polyline (+ routeDraw halo & congestion segment in Routes mode) */}
      {variantMode === 'routes' ? (
        showRoutesOnMap && selectedZone && selectedRoute ? (
          <>
            <Polyline
              key={`route-halo-${selectedZone.id}-${selectedRoute.id}-${isDark}-${routesReversed}`}
              positions={
                routesReversed
                  ? [...selectedRoute.path].reverse()
                  : selectedRoute.path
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
              key={`route-flow-${selectedZone.id}-${selectedRoute.id}-${isDark}-${routesReversed}`}
              positions={
                routesReversed
                  ? [...selectedRoute.path].reverse()
                  : selectedRoute.path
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
            {selectedRoute.congestionPath ? (
              <Polyline
                key={`congestion-${selectedZone.id}-${selectedRoute.id}-${isDark}`}
                positions={selectedRoute.congestionPath}
                pathOptions={{
                  color: isDark ? '#FBBF24' : '#B45309',
                  weight: isMobile ? 4 : 4.5,
                  lineCap: 'round',
                  interactive: false,
                }}
              />
            ) : null}
          </>
        ) : null
      ) : selectedZone ? (
        <Polyline
          key={`route-${selectedZone.id}-${isDark}-${variantMode}`}
          positions={selectedZone.routeFromUser}
          pathOptions={{
            color: palette.primary,
            weight: isMobile ? 3.5 : 4,
            lineCap: 'round',
            lineJoin: 'round',
            className: 'route-flow',
            interactive: false,
          }}
        />
      ) : null}

      {/* Floating Route Distance Pill on Desktop Routes */}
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

      {/* Street & Park Labels */}
      {showStreetLabels
        ? streetLabelIcons.map((lbl) => (
            <Marker
              key={`${lbl.id}-${isDark}`}
              position={lbl.pos}
              icon={lbl.icon}
              interactive={false}
            />
          ))
        : null}

      {/* User Current GPS Beacon */}
      <Marker position={USER_GPS_POSITION} icon={userYouIcon} interactive={false} />

      {/* Restricted Zone Marker (MG Road NO PUB) */}
      {!isMobile && showRestrictedZone ? (
        <Marker
          position={MG_ROAD_RESTRICTED_POS}
          icon={restrictedIcon}
          interactive={false}
        />
      ) : null}

      {/* East Cluster Marker (+12) */}
      {!isMobile && showClusterBadge ? (
        <Marker
          position={EAST_CLUSTER_POS}
          icon={clusterIcon}
          eventHandlers={{
            click: onClusterClick,
          }}
        />
      ) : null}

      {/* Interactive Parking Zone Markers */}
      {zones.map((zone) => {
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

      {/* Fallback subtle GPS anchor circle for touch zoom feedback */}
      <CircleMarker
        center={USER_GPS_POSITION}
        radius={1}
        pathOptions={{ stroke: false, fillOpacity: 0, interactive: false }}
      />
    </MapContainer>
  );
}
