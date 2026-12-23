import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useTheme } from '@/context/ThemeContext';
import {
  DEFAULT_DESKTOP_ZOOM,
  DEFAULT_MOBILE_ZOOM,
  DESKTOP_MAP_CENTER,
  MAP_BOUNDS,
  MOBILE_MAP_CENTER,
} from '@/data/nagpurCartography';
import type { AdminCitizenReport, AdminParkingZone } from '@/types/admin';

interface AdminOperationsMapProps {
  zones: AdminParkingZone[];
  issueReports: AdminCitizenReport[];
  selectedTargetId: string;
  onSelectTarget: (targetId: string) => void;
  isMobile: boolean;
}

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
            ? '#FBBF24'
            : '#B45309';

  const shortName = zone.name.length > 18 ? `${zone.name.slice(0, 16)}…` : zone.name;
  const label =
    zone.status === 'AVAILABLE' && zone.availableSpaces !== null
      ? `${shortName} · ${zone.availableSpaces} FREE`
      : `${shortName} · ${zone.status}`;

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
        <span>${isMobile ? 'ISSUE' : `ISSUE · ${report.zoneShort}`}</span>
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

  const handleRecenter = () => {
    mapRef.current?.flyTo(
      isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER,
      isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM,
      { duration: 0.24 }
    );
  };

  return (
    <div className="relative w-full h-full overflow-hidden rounded border border-outline-variant bg-surface-container-low dark:bg-surface-container-lowest">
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
        <MapResizeSync
          isMobile={isMobile}
          onMapReady={(m) => {
            mapRef.current = m;
          }}
        />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        {zones.map((zone) => (
          <Marker
            key={`${zone.id}-${zone.status}-${zone.availableSpaces ?? 'na'}-${selectedTargetId === zone.id}-${isDark}`}
            position={zone.mapPosition}
            icon={makeAdminZoneIcon(
              zone,
              selectedTargetId === zone.id,
              isDark,
              isMobile
            )}
            zIndexOffset={selectedTargetId === zone.id ? 400 : 120}
            eventHandlers={{
              click: () => onSelectTarget(zone.id),
            }}
          />
        ))}

        {issueReports
          .filter(
            (rpt) =>
              rpt.mapPosition &&
              (rpt.status === 'PENDING' || rpt.status === 'UNDER_REVIEW')
          )
          .map((rpt) => (
            <Marker
              key={`${rpt.id}-${selectedTargetId === rpt.id}-${isDark}`}
              position={rpt.mapPosition!}
              icon={makeIssueIcon(
                rpt,
                selectedTargetId === rpt.id,
                isDark,
                isMobile
              )}
              zIndexOffset={selectedTargetId === rpt.id ? 450 : 220}
              eventHandlers={{
                click: () => onSelectTarget(rpt.id),
              }}
            />
          ))}
      </MapContainer>

      {zones.length === 0 ? (
        <div className="absolute top-3 left-3 z-20 rounded border border-outline-variant bg-surface-container-lowest/95 dark:bg-surface-container/95 px-3 py-2 pointer-events-none">
          <span className="font-mono text-mono-sm text-on-surface-variant">
            NAGPUR · 0 REGISTERED LOCATIONS
          </span>
        </div>
      ) : null}

      <div className="absolute right-3 bottom-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoom in map"
          className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:border-primary flex items-center justify-center transition-colors duration-state-change"
        >
          <MaterialIcon name="add" size={18} />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Zoom out map"
          className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:border-primary flex items-center justify-center transition-colors duration-state-change"
        >
          <MaterialIcon name="remove" size={18} />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Recenter operations map on Nagpur"
          className="w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-primary hover:border-primary flex items-center justify-center transition-colors duration-state-change"
        >
          <MaterialIcon name="my_location" size={18} />
        </button>
      </div>
    </div>
  );
}
