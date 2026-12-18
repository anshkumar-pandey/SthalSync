import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import {
  ImageOverlay,
  MapContainer,
  Marker,
  Pane,
  Polygon,
  useMap,
} from 'react-leaflet';
import satDarkJadeUrl from '@/assets/map_satellite_dark_jade.jpg';
import satLightTealUrl from '@/assets/map_satellite_teal.jpg';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useTheme } from '@/context/ThemeContext';
import {
  DESKTOP_MAP_CENTER,
  MAP_BOUNDS,
  MOBILE_MAP_CENTER,
  SATELLITE_IMAGE_BOUNDS,
} from '@/data/bengaluruCartography';
import type { AdminCitizenReport, AdminParkingZone } from '@/types/admin';
import type { LatLngTuple } from '@/types/parking';

interface AdminOperationsMapProps {
  zones: AdminParkingZone[];
  issueReports: AdminCitizenReport[];
  selectedTargetId: string;
  onSelectTarget: (targetId: string) => void;
  isMobile: boolean;
}

const WASH_POLYGON: LatLngTuple[] = [
  [SATELLITE_IMAGE_BOUNDS[0][0], SATELLITE_IMAGE_BOUNDS[0][1]],
  [SATELLITE_IMAGE_BOUNDS[1][0], SATELLITE_IMAGE_BOUNDS[0][1]],
  [SATELLITE_IMAGE_BOUNDS[1][0], SATELLITE_IMAGE_BOUNDS[1][1]],
  [SATELLITE_IMAGE_BOUNDS[0][0], SATELLITE_IMAGE_BOUNDS[1][1]],
];

function MapResizeSync({
  isMobile,
  onMapReady,
}: {
  isMobile: boolean;
  onMapReady: (map: L.Map) => void;
}) {
  const map = useMap();

  useEffect(() => {
    onMapReady(map);
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
      map.setView(
        isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER,
        isMobile ? 15.0 : 15.65,
        { animate: false }
      );
    }, 60);
    return () => window.clearTimeout(timer);
  }, [map, isMobile, onMapReady]);

  return null;
}

function makeAdminZoneIcon(
  zone: AdminParkingZone,
  selected: boolean,
  isDark: boolean,
  isMobile: boolean
): L.DivIcon {
  const dotColor =
    zone.status === 'AVAILABLE'
      ? isDark
        ? '#4ADE80'
        : '#0F5C53'
      : zone.status === 'OCCUPIED' || zone.status === 'NOT_ALLOWED'
        ? isDark
          ? '#F87171'
          : '#B91C1C'
        : zone.status === 'TEMPORARILY_CLAIMED'
          ? isDark
            ? '#5EEAD4'
            : '#00433C'
          : isDark
            ? '#9DBAB2'
            : '#6F7977';

  const label =
    zone.status === 'AVAILABLE'
      ? `${zone.id} · ${zone.availableSpaces ?? 0} FREE`
      : `${zone.id} · ${zone.status}`;

  const bg = selected
    ? isDark
      ? '#5EEAD4'
      : '#00433C'
    : isDark
      ? '#040C0B'
      : '#FFFFFF';
  const fg = selected
    ? isDark
      ? '#042F2E'
      : '#FFFFFF'
    : isDark
      ? '#E2F4EF'
      : '#151D1B';
  const border = selected
    ? isDark
      ? '#E2F4EF'
      : '#FFFFFF'
    : isDark
      ? '#2D4640'
      : '#BEC9C6';
  const activeDot = selected ? (isDark ? '#042F2E' : '#FFFFFF') : dotColor;

  return L.divIcon({
    className: 'ss-admin-pin',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
      <div style="transform: translate(-50%, -50%) ${selected ? 'scale(1.05)' : 'scale(1)'}; display:inline-flex; align-items:center; gap:6px; padding:${isMobile ? '3px 8px' : '4px 10px'}; border-radius:4px; background:${bg}; color:${fg}; border:1px solid ${border}; box-shadow:0 4px 10px rgba(0,0,0,0.22); font-family:'Spline Sans Mono', monospace; font-size:11px; font-weight:500; white-space:nowrap; cursor:pointer;">
        <span style="width:8px; height:8px; border-radius:9999px; background:${activeDot}; display:inline-block; flex-shrink:0;"></span>
        <span>${label}</span>
      </div>
    `,
  });
}

function makeIssueIcon(
  report: AdminCitizenReport,
  selected: boolean,
  isDark: boolean,
  isMobile: boolean
): L.DivIcon {
  const bg = isDark ? '#F87171' : '#B91C1C';
  const fg = isDark ? '#450A0A' : '#FFFFFF';
  const border = selected
    ? isDark
      ? '#5EEAD4'
      : '#00433C'
    : isDark
      ? '#040C0B'
      : '#FFFFFF';

  return L.divIcon({
    className: 'ss-admin-issue-pin',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `
      <div style="transform: translate(-50%, -50%) ${selected ? 'scale(1.07)' : 'scale(1)'}; display:inline-flex; align-items:center; gap:5px; padding:${isMobile ? '3px 8px' : '4px 10px'}; border-radius:4px; background:${bg}; color:${fg}; border:${selected ? '2px' : '1px'} solid ${border}; box-shadow:0 4px 10px rgba(0,0,0,0.24); font-family:'Spline Sans Mono', monospace; font-size:11px; font-weight:600; white-space:nowrap; cursor:pointer;">
        <span class="material-symbols-outlined" style="font-size:14px; line-height:1;">flag</span>
        <span>${isMobile ? report.id : `ISSUE · ${report.id}`}</span>
      </div>
    `,
  });
}

export function AdminOperationsMap({
  zones,
  issueReports,
  selectedTargetId,
  onSelectTarget,
  isMobile,
}: AdminOperationsMapProps) {
  const { isDark } = useTheme();
  const mapRef = useRef<L.Map | null>(null);

  const visibleZones = useMemo(
    () => (isMobile ? zones.slice(0, 2) : zones.slice(0, 4)),
    [zones, isMobile]
  );

  const pinnedIssues = useMemo(
    () => issueReports.filter((r) => Boolean(r.mapPosition)).slice(0, 1),
    [issueReports]
  );

  const handleResetView = () => {
    mapRef.current?.setView(
      isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER,
      isMobile ? 15.0 : 15.65,
      { animate: true }
    );
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-surface-container">
      <MapContainer
        center={isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER}
        zoom={isMobile ? 15.0 : 15.65}
        minZoom={14.5}
        maxZoom={18}
        zoomSnap={0.25}
        maxBounds={MAP_BOUNDS}
        maxBoundsViscosity={0.85}
        zoomControl={false}
        attributionControl={false}
        className="w-full h-full z-0"
      >
        <MapResizeSync
          isMobile={isMobile}
          onMapReady={(m) => {
            mapRef.current = m;
          }}
        />

        <Pane name="admin-sat-base" style={{ zIndex: 210 }}>
          <ImageOverlay
            url={isDark ? satDarkJadeUrl : satLightTealUrl}
            bounds={SATELLITE_IMAGE_BOUNDS}
            opacity={1}
          />
        </Pane>

        <Pane name="admin-sat-wash" style={{ zIndex: 220 }}>
          <Polygon
            positions={WASH_POLYGON}
            pathOptions={{
              stroke: false,
              fillColor: isDark ? '#040C0B' : '#F2FBF7',
              fillOpacity: isDark ? 0.16 : 0.14,
              interactive: false,
            }}
          />
        </Pane>

        {visibleZones.map((zone) => {
          const isSelected = selectedTargetId === zone.id;
          return (
            <Marker
              key={`${zone.id}-${zone.status}-${isSelected}-${isDark}-${isMobile}`}
              position={zone.mapPosition}
              icon={makeAdminZoneIcon(zone, isSelected, isDark, isMobile)}
              zIndexOffset={isSelected ? 500 : 300}
              eventHandlers={{
                click: () => onSelectTarget(zone.id),
              }}
            />
          );
        })}

        {pinnedIssues.map((rpt) => {
          if (!rpt.mapPosition) return null;
          const isSelected = selectedTargetId === rpt.id;
          return (
            <Marker
              key={`${rpt.id}-${isSelected}-${isDark}-${isMobile}`}
              position={rpt.mapPosition}
              icon={makeIssueIcon(rpt, isSelected, isDark, isMobile)}
              zIndexOffset={isSelected ? 600 : 400}
              eventHandlers={{
                click: () => onSelectTarget(rpt.id),
              }}
            />
          );
        })}
      </MapContainer>

      {/* Lightweight Map Controls positioned over open park left corner */}
      <div className="absolute left-3 bottom-3 z-[400] flex flex-col gap-1">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn(0.5)}
          aria-label="Zoom in operations map"
          className="w-8 h-8 rounded border border-outline-variant bg-surface-container-lowest/95 dark:bg-surface-container-low/95 text-on-surface flex items-center justify-center shadow hover:border-primary"
        >
          <MaterialIcon name="add" size={16} />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut(0.5)}
          aria-label="Zoom out operations map"
          className="w-8 h-8 rounded border border-outline-variant bg-surface-container-lowest/95 dark:bg-surface-container-low/95 text-on-surface flex items-center justify-center shadow hover:border-primary"
        >
          <MaterialIcon name="remove" size={16} />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Recenter operations map"
          className="w-8 h-8 rounded border border-outline-variant bg-surface-container-lowest/95 dark:bg-surface-container-low/95 text-on-surface flex items-center justify-center shadow hover:border-primary"
        >
          <MaterialIcon name="my_location" size={16} />
        </button>
      </div>
    </div>
  );
}
