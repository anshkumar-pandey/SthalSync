import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  CircleMarker,
  ImageOverlay,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  useMap,
} from 'react-leaflet';
import satDarkUrl from '@/assets/map_satellite_dark.jpg';
import satLightUrl from '@/assets/map_satellite_light.jpg';
import { useTheme } from '@/context/ThemeContext';
import {
  ARTERIAL_ROAD_LINES,
  BUILDING_FOOTPRINTS,
  COORDINATE_GRID_LINES,
  CUBBON_PARK_POLYGON,
  DESKTOP_MAP_CENTER,
  EAST_CLUSTER_POS,
  MAP_BOUNDS,
  MG_ROAD_RESTRICTED_POS,
  MOBILE_MAP_CENTER,
  SATELLITE_IMAGE_BOUNDS,
  SECONDARY_KEYLINES,
  SECONDARY_STREET_LINES,
  STREET_LABELS,
  USER_GPS_POSITION,
} from '@/data/bengaluruCartography';
import type { ParkingZone } from '@/types/parking';

interface BengaluruMapProps {
  zones: ParkingZone[];
  selectedZone: ParkingZone;
  onSelectZone: (zoneId: string) => void;
  showRestrictedZone: boolean;
  showClusterBadge: boolean;
  onClusterClick: () => void;
  isMobile: boolean;
  onMapReady: (map: L.Map) => void;
}

function readCssRgb(varName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  if (!raw) return fallback;
  return `rgb(${raw})`;
}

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
    return () => window.clearTimeout(timer);
  }, [map, isMobile]);

  return null;
}

function createZoneBeaconIcon(
  zone: ParkingZone,
  selected: boolean,
  isMobile: boolean,
  colors: {
    primary: string;
    onPrimary: string;
    available: string;
    onAvailable: string;
    availableContainer: string;
    occupied: string;
    onOccupied: string;
    unknown: string;
    onUnknown: string;
    surfaceLowest: string;
    monoFont: string;
  }
): L.DivIcon {
  const label = isMobile ? zone.mobileMarkerLabel : zone.desktopMarkerLabel;
  let bg = colors.available;
  let fg = colors.onAvailable;

  if (selected) {
    bg = colors.primary;
    fg = colors.onPrimary;
  } else if (zone.status === 'occupied') {
    bg = colors.occupied;
    fg = colors.onOccupied;
  } else if (zone.status === 'unknown') {
    bg = colors.unknown;
    fg = colors.onUnknown;
  }

  const showDot = selected && zone.status === 'available';
  const showHelpIcon = !selected && zone.status === 'unknown' && !isMobile;
  const borderWidth = selected ? '2px' : '1px';
  const scale = selected ? 'scale(1.1)' : 'scale(1)';
  const displayLabel = selected && zone.status === 'available'
    ? `${zone.availableBays} OPEN`
    : label;

  const html = `
    <div style="transform: translate(-50%, -50%) ${scale}; display: inline-flex; align-items: center; gap: 4px; padding: ${isMobile ? '2px 8px' : '4px 8px'}; border-radius: 4px; background: ${bg}; color: ${fg}; border: ${borderWidth} solid ${colors.surfaceLowest}; font-family: ${colors.monoFont}; font-size: 12px; font-weight: 500; line-height: 14px; letter-spacing: 0.2px; white-space: nowrap; font-variant-numeric: tabular-nums; cursor: pointer; transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);">
      ${showDot ? `<span style="width: 7px; height: 7px; border-radius: 9999px; background: ${colors.availableContainer}; display: inline-block;"></span>` : ''}
      ${showHelpIcon ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>` : ''}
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
  stroke: string | null,
  monoFont: string,
  rotateDeg = 0,
  isPark = false,
  isMobile = false
): L.DivIcon {
  const strokeCss = stroke
    ? `-webkit-text-stroke: 3px ${stroke}; paint-order: stroke fill;`
    : '';
  const size = isMobile ? '10px' : '11px';
  const spacing = isPark ? '1.5px' : '0.2px';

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
}: BengaluruMapProps) {
  const { isDark, isSatellite } = useTheme();

  const colors = useMemo(() => {
    const monoFont = isSatellite
      ? "'Spline Sans Mono', monospace"
      : "'IBM Plex Mono', monospace";

    return {
      monoFont,
      primary: readCssRgb('--ss-primary', isDark ? '#B7C4FF' : '#0037B0'),
      onPrimary: readCssRgb('--ss-on-primary', isDark ? '#002682' : '#FFFFFF'),
      available: readCssRgb('--ss-available', isDark ? '#34D399' : '#047857'),
      onAvailable: readCssRgb('--ss-on-available', isDark ? '#022C22' : '#FFFFFF'),
      availableContainer: readCssRgb(
        '--ss-available-container',
        isDark ? '#064E3B' : '#D1FAE5'
      ),
      onAvailableContainer: readCssRgb(
        '--ss-on-available-container',
        isDark ? '#A7F3D0' : '#064E3B'
      ),
      occupied: readCssRgb('--ss-occupied', isDark ? '#94A3B8' : '#475569'),
      onOccupied: readCssRgb('--ss-on-occupied', isDark ? '#0F172A' : '#FFFFFF'),
      unknown: readCssRgb('--ss-unknown', isDark ? '#FBBF24' : '#B45309'),
      onUnknown: readCssRgb('--ss-on-unknown', isDark ? '#451A03' : '#FFFFFF'),
      restricted: readCssRgb('--ss-restricted', isDark ? '#F87171' : '#B91C1C'),
      restrictedContainer: readCssRgb(
        '--ss-restricted-container',
        isDark ? '#450A0A' : '#FEE2E2'
      ),
      onRestrictedContainer: readCssRgb(
        '--ss-on-restricted-container',
        isDark ? '#FECACA' : '#7F1D1D'
      ),
      surfaceLowest: readCssRgb(
        '--ss-surface-container-lowest',
        isDark ? '#000F21' : '#FFFFFF'
      ),
      inverseSurface: readCssRgb(
        '--ss-inverse-surface',
        isDark ? '#D3E4FE' : '#213145'
      ),
      inverseOnSurface: readCssRgb(
        '--ss-inverse-on-surface',
        isDark ? '#213145' : '#EAF1FF'
      ),
      surfaceHighest: readCssRgb(
        '--ss-surface-container-highest',
        isDark ? '#26364A' : '#D3E4FE'
      ),
      onSurface: readCssRgb('--ss-on-surface', isDark ? '#D3E4FE' : '#0B1C30'),
      outlineVariant: readCssRgb(
        '--ss-outline-variant',
        isDark ? '#434655' : '#C4C5D7'
      ),
    };
  }, [isDark, isSatellite]);

  const vectorMapColors = isDark
    ? {
        grid: '#0B1C30',
        parkFill: '#064E3B',
        parkFillOpacity: 0.35,
        parkStroke: '#0D9488',
        parkStrokeOpacity: 0.4,
        blockFill: '#0B1C30',
        blockStroke: '#1B2B3F',
        street: '#1B2B3F',
        keyline: '#26364A',
        arterial: '#26364A',
        arterialDash: '#434655',
        labelText: '#8E90A0',
        parkText: '#6BD8CB',
      }
    : {
        grid: '#DCE9FF',
        parkFill: '#D1FAE5',
        parkFillOpacity: 0.55,
        parkStroke: '#A7F3D0',
        parkStrokeOpacity: 1,
        blockFill: '#E5EEFF',
        blockStroke: '#C4C5D7',
        street: '#FFFFFF',
        keyline: '#C4C5D7',
        arterial: '#FFFFFF',
        arterialDash: '#94A3B8',
        labelText: '#434655',
        parkText: '#064E3B',
      };

  const streetLabelIcons = useMemo(
    () =>
      STREET_LABELS.filter((lbl) => !(isMobile && lbl.hideOnMobile)).map(
        (lbl) => {
          const pos =
            isMobile && lbl.mobilePosition ? lbl.mobilePosition : lbl.position;
          const isPark = lbl.variant === 'park';
          const fill = isSatellite
            ? isDark
              ? isPark
                ? '#6EE7B7'
                : '#E2F4EF'
              : isPark
                ? '#134E4A'
                : '#151D1B'
            : isPark
              ? vectorMapColors.parkText
              : vectorMapColors.labelText;
          const halo = isSatellite
            ? isDark
              ? '#071210'
              : '#EDF6F2'
            : null;

          return {
            ...lbl,
            pos,
            icon: createStreetLabelIcon(
              lbl.text,
              fill,
              halo,
              colors.monoFont,
              lbl.rotateDeg ?? 0,
              isPark,
              isMobile
            ),
          };
        }
      ),
    [colors.monoFont, isDark, isMobile, isSatellite, vectorMapColors.labelText, vectorMapColors.parkText]
  );

  const userYouIcon = useMemo(
    () =>
      L.divIcon({
        className: 'ss-user-beacon',
        html: `
          <div style="transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; pointer-events: none;">
            <div style="position: relative; width: ${isMobile ? 24 : 28}px; height: ${isMobile ? 24 : 28}px; border-radius: 9999px; background: ${isDark ? 'rgba(183,196,255,0.22)' : 'rgba(0,55,176,0.18)'}; display: flex; align-items: center; justify-content: center;">
              <span class="beacon-ring" style="position: absolute; inset: 0; border-radius: 9999px; border: 1.5px solid ${colors.primary};"></span>
              <div style="width: ${isMobile ? 12 : 14}px; height: ${isMobile ? 12 : 14}px; border-radius: 9999px; background: ${colors.primary}; border: 2px solid ${colors.surfaceLowest};"></div>
            </div>
            ${
              !isMobile
                ? `<span style="margin-top: 4px; padding: 2px 6px; border-radius: 2px; background: ${isDark ? colors.surfaceHighest : colors.inverseSurface}; color: ${isDark ? colors.onSurface : colors.inverseOnSurface}; border: ${isDark ? `1px solid ${colors.outlineVariant}` : 'none'}; font-family: ${colors.monoFont}; font-size: 12px; font-weight: 500; line-height: 14px;">YOU</span>`
                : ''
            }
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [colors.inverseOnSurface, colors.inverseSurface, colors.monoFont, colors.onSurface, colors.outlineVariant, colors.primary, colors.surfaceHighest, colors.surfaceLowest, isDark, isMobile]
  );

  const restrictedIcon = useMemo(
    () =>
      L.divIcon({
        className: 'ss-restricted-badge',
        html: `
          <div style="transform: translate(-50%, -50%); display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 2px; background: ${colors.restrictedContainer}; color: ${colors.onRestrictedContainer}; border: 1px solid ${colors.restricted}; font-family: ${colors.monoFont}; font-size: 12px; font-weight: 500; line-height: 14px; white-space: nowrap; pointer-events: none;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg>
            <span>NO PUB</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [colors.monoFont, colors.onRestrictedContainer, colors.restricted, colors.restrictedContainer]
  );

  const clusterIcon = useMemo(
    () =>
      L.divIcon({
        className: 'ss-cluster-badge',
        html: `
          <div style="transform: translate(-50%, -50%); width: 40px; height: 40px; border-radius: 9999px; background: ${isDark ? colors.surfaceHighest : colors.inverseSurface}; color: ${isDark ? colors.onSurface : colors.inverseOnSurface}; border: 2px solid ${isDark ? colors.primary : colors.surfaceLowest}; font-family: ${colors.monoFont}; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center; cursor: pointer;">
            <span>+12</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [colors.inverseOnSurface, colors.inverseSurface, colors.monoFont, colors.onSurface, colors.primary, colors.surfaceHighest, colors.surfaceLowest, isDark]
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

      {isSatellite ? (
        <ImageOverlay
          url={isDark ? satDarkUrl : satLightUrl}
          bounds={SATELLITE_IMAGE_BOUNDS}
          opacity={isDark ? 0.85 : 0.72}
        />
      ) : (
        <>
          {/* Coordinate Grid */}
          {COORDINATE_GRID_LINES.map((positions, i) => (
            <Polyline
              key={`grid-${i}`}
              positions={positions}
              pathOptions={{
                color: vectorMapColors.grid,
                weight: 1,
                interactive: false,
              }}
            />
          ))}

          {/* Cubbon Park */}
          <Polygon
            positions={CUBBON_PARK_POLYGON}
            pathOptions={{
              color: vectorMapColors.parkStroke,
              opacity: vectorMapColors.parkStrokeOpacity,
              weight: 1.5,
              fillColor: vectorMapColors.parkFill,
              fillOpacity: vectorMapColors.parkFillOpacity,
              interactive: false,
            }}
          />

          {/* Urban Building Footprints */}
          {BUILDING_FOOTPRINTS.map((fp) => (
            <Polygon
              key={fp.id}
              positions={fp.positions}
              pathOptions={{
                color: vectorMapColors.blockStroke,
                weight: 1,
                fillColor: vectorMapColors.blockFill,
                fillOpacity: 1,
                interactive: false,
              }}
            />
          ))}

          {/* Secondary Streets */}
          {SECONDARY_STREET_LINES.map((positions, i) => (
            <Polyline
              key={`street-${i}`}
              positions={positions}
              pathOptions={{
                color: vectorMapColors.street,
                weight: isMobile ? 9 : 10,
                lineCap: 'square',
                interactive: false,
              }}
            />
          ))}

          {!isDark && !isMobile
            ? SECONDARY_KEYLINES.map((positions, i) => (
                <Polyline
                  key={`keyline-${i}`}
                  positions={positions}
                  pathOptions={{
                    color: vectorMapColors.keyline,
                    weight: 1,
                    interactive: false,
                  }}
                />
              ))
            : null}

          {/* Arterial Roads */}
          {!isMobile
            ? ARTERIAL_ROAD_LINES.map((positions, i) => (
                <Polyline
                  key={`arterial-${i}`}
                  positions={positions}
                  pathOptions={{
                    color: vectorMapColors.arterial,
                    weight: 16,
                    interactive: false,
                  }}
                />
              ))
            : null}
          {!isMobile
            ? ARTERIAL_ROAD_LINES.map((positions, i) => (
                <Polyline
                  key={`arterial-dash-${i}`}
                  positions={positions}
                  pathOptions={{
                    color: vectorMapColors.arterialDash,
                    weight: 1.2,
                    dashArray: '6 6',
                    interactive: false,
                  }}
                />
              ))
            : null}
        </>
      )}

      {/* Animated Active Route Polyline */}
      <Polyline
        key={`route-${selectedZone.id}-${isDark}-${isSatellite}`}
        positions={selectedZone.routeFromUser}
        pathOptions={{
          color: colors.primary,
          weight: isMobile ? 3.5 : 4,
          lineCap: 'round',
          lineJoin: 'round',
          className: 'route-flow',
          interactive: false,
        }}
      />

      {/* Street & Park Labels */}
      {streetLabelIcons.map((lbl) => (
        <Marker
          key={`${lbl.id}-${isDark}-${isSatellite}`}
          position={lbl.pos}
          icon={lbl.icon}
          interactive={false}
        />
      ))}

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
        const selected = zone.id === selectedZone.id;
        return (
          <Marker
            key={`${zone.id}-${selected ? 'sel' : 'std'}-${isDark}-${isSatellite}`}
            position={zone.coordinates}
            icon={createZoneBeaconIcon(zone, selected, isMobile, colors)}
            zIndexOffset={selected ? 500 : 100}
            eventHandlers={{
              click: () => onSelectZone(zone.id),
            }}
          />
        );
      })}

      {/* Fallback GPS subtle anchor circle for touch zoom feedback */}
      <CircleMarker
        center={USER_GPS_POSITION}
        radius={1}
        pathOptions={{ stroke: false, fillOpacity: 0, interactive: false }}
      />
    </MapContainer>
  );
}
