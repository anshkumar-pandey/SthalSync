import { useMemo, useRef } from 'react';
import {
  GoogleMapsView,
  type GoogleMapBadgeMarker,
  type SthalSyncMapController,
} from '@/components/map/GoogleMapsView';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useTheme } from '@/context/ThemeContext';
import {
  DEFAULT_DESKTOP_ZOOM,
  DEFAULT_MOBILE_ZOOM,
  DESKTOP_MAP_CENTER,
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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeAdminZoneHtml(
  zone: AdminParkingZone,
  selected: boolean,
  isDark: boolean,
  isMobile: boolean
): string {
  const dotColor =
    zone.status === 'AVAILABLE'
      ? isDark
        ? '#34D399'
        : '#057A55'
      : zone.status === 'OCCUPIED' || zone.status === 'NOT_ALLOWED'
        ? isDark
          ? '#F87171'
          : '#B91C1C'
        : zone.status === 'TEMPORARILY_CLAIMED'
          ? isDark
            ? '#10B981'
            : '#065F46'
          : isDark
            ? '#FBBF24'
            : '#B45309';

  const shortName =
    zone.name.length > 18 ? `${zone.name.slice(0, 16)}…` : zone.name;
  const label =
    zone.status === 'AVAILABLE' && zone.availableSpaces !== null
      ? `${shortName} · ${zone.availableSpaces} FREE`
      : `${shortName} · ${zone.status}`;

  const bg = selected
    ? isDark
      ? '#10B981'
      : '#065F46'
    : isDark
      ? '#1B2B24'
      : '#FBFDFC';
  const fg = selected
    ? isDark
      ? '#071A13'
      : '#FFFFFF'
    : isDark
      ? '#E8F2EB'
      : '#172B21';
  const border = selected
    ? isDark
      ? '#E8F2EB'
      : '#FBFDFC'
    : isDark
      ? '#354C3E'
      : '#D5E4D9';
  const activeDot = selected ? (isDark ? '#071A13' : '#FFFFFF') : dotColor;

  return `
    <div style="transform: translate(-50%, -50%) ${
      selected ? 'scale(1.05)' : 'scale(1)'
    }; display:inline-flex; align-items:center; gap:6px; padding:${
      isMobile ? '3px 9px' : '4px 11px'
    }; border-radius:10px; background:${bg}; color:${fg}; border:1px solid ${border}; box-shadow:0 4px 12px rgba(0,0,0,0.22); font-family:'Spline Sans Mono', monospace; font-size:11px; font-weight:500; white-space:nowrap; cursor:pointer;">
      <span style="width:8px; height:8px; border-radius:9999px; background:${activeDot}; display:inline-block; flex-shrink:0;"></span>
      <span>${escapeHtml(label)}</span>
    </div>
  `;
}

function makeIssueHtml(
  report: AdminCitizenReport,
  selected: boolean,
  isDark: boolean,
  isMobile: boolean
): string {
  const bg = isDark ? '#F87171' : '#B91C1C';
  const fg = isDark ? '#450A0A' : '#FFFFFF';
  const border = selected
    ? isDark
      ? '#10B981'
      : '#065F46'
    : isDark
      ? '#1B2B24'
      : '#FBFDFC';

  return `
    <div style="transform: translate(-50%, -50%) ${
      selected ? 'scale(1.07)' : 'scale(1)'
    }; display:inline-flex; align-items:center; gap:5px; padding:${
      isMobile ? '3px 9px' : '4px 11px'
    }; border-radius:10px; background:${bg}; color:${fg}; border:${
      selected ? '2px' : '1px'
    } solid ${border}; box-shadow:0 4px 10px rgba(0,0,0,0.24); font-family:'Spline Sans Mono', monospace; font-size:11px; font-weight:600; white-space:nowrap; cursor:pointer;">
      <span class="material-symbols-outlined" style="font-size:14px; line-height:1;">flag</span>
      <span>${isMobile ? 'ISSUE' : `ISSUE · ${escapeHtml(report.zoneShort)}`}</span>
    </div>
  `;
}

export function AdminOperationsMap({
  zones,
  issueReports,
  selectedTargetId,
  onSelectTarget,
  isMobile,
}: AdminOperationsMapProps) {
  const { isDark } = useTheme();
  const mapRef = useRef<SthalSyncMapController | null>(null);

  const handleRecenter = () => {
    mapRef.current?.flyTo(
      isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER,
      isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM
    );
  };

  const markers = useMemo<GoogleMapBadgeMarker[]>(() => {
    const zoneMarkers: GoogleMapBadgeMarker[] = zones.map((zone) => {
      const selected = selectedTargetId === zone.id;
      return {
        id: `${zone.id}-${zone.status}-${zone.availableSpaces ?? 'na'}-${selected}-${isDark}`,
        position: zone.mapPosition,
        html: makeAdminZoneHtml(zone, selected, isDark, isMobile),
        zIndex: selected ? 400 : 120,
        infoHtml: `
          <div style="font-family:'Instrument Sans','Raleway',sans-serif;min-width:190px;max-width:250px;padding:2px;">
            <div style="font-family:'Source Code Pro','Spline Sans Mono',monospace;font-size:10px;color:${
              isDark ? '#10B981' : '#065F46'
            };margin-bottom:2px;">${escapeHtml(zone.status)} · ${escapeHtml(
              zone.verificationStatus
            )}</div>
            <div style="font-weight:700;font-size:13px;margin-bottom:2px;">${escapeHtml(
              zone.name
            )}</div>
            <div style="font-size:11px;opacity:0.85;">${escapeHtml(
              zone.localityShort
            )} · Capacity ${zone.totalCapacity} (${zone.availableSpaces ?? 0} open)</div>
          </div>
        `,
        onClick: () => onSelectTarget(zone.id),
      };
    });

    const reportMarkers: GoogleMapBadgeMarker[] = issueReports
      .filter(
        (rpt) =>
          rpt.mapPosition &&
          (rpt.status === 'PENDING' || rpt.status === 'UNDER_REVIEW')
      )
      .map((rpt) => {
        const selected = selectedTargetId === rpt.id;
        return {
          id: `${rpt.id}-${selected}-${isDark}`,
          position: rpt.mapPosition!,
          html: makeIssueHtml(rpt, selected, isDark, isMobile),
          zIndex: selected ? 450 : 220,
          infoHtml: `
            <div style="font-family:'Instrument Sans','Raleway',sans-serif;min-width:180px;max-width:240px;padding:2px;">
              <div style="font-family:'Source Code Pro','Spline Sans Mono',monospace;font-size:10px;color:#B91C1C;margin-bottom:2px;">CITIZEN REPORT · ${escapeHtml(
                rpt.status
              )}</div>
              <div style="font-weight:700;font-size:13px;margin-bottom:2px;">${escapeHtml(
                rpt.zoneName
              )}</div>
              <div style="font-size:11px;opacity:0.85;">${escapeHtml(
                rpt.category
              )} · ${escapeHtml(rpt.submittedDate)}${
                rpt.claimedCondition
                  ? ` · ${escapeHtml(rpt.claimedCondition)}`
                  : ''
              }</div>
            </div>
          `,
          onClick: () => onSelectTarget(rpt.id),
        };
      });

    return [...zoneMarkers, ...reportMarkers];
  }, [isDark, isMobile, issueReports, onSelectTarget, selectedTargetId, zones]);

  return (
    <div className="relative w-full h-full overflow-hidden rounded-xl border border-card-border bg-surface-container-low dark:bg-surface-container-lowest shadow-sm">
      <GoogleMapsView
        center={isMobile ? MOBILE_MAP_CENTER : DESKTOP_MAP_CENTER}
        zoom={isMobile ? DEFAULT_MOBILE_ZOOM : DEFAULT_DESKTOP_ZOOM}
        markers={markers}
        onMapReady={(controller) => {
          mapRef.current = controller;
        }}
        mapTypeControlPosition="top-left"
        emptyNotice={zones.length === 0 ? 'NAGPUR · 0 REGISTERED LOCATIONS' : null}
        showDemoBadge={!isMobile}
      />

      <div className="absolute right-3 bottom-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          aria-label="Zoom in map"
          className="w-9 h-9 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/90 backdrop-blur-md text-on-surface hover:border-primary flex items-center justify-center transition-colors duration-state-change shadow-sm"
        >
          <MaterialIcon name="add" size={18} />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          aria-label="Zoom out map"
          className="w-9 h-9 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/90 backdrop-blur-md text-on-surface hover:border-primary flex items-center justify-center transition-colors duration-state-change shadow-sm"
        >
          <MaterialIcon name="remove" size={18} />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Recenter map on Nagpur"
          className="w-9 h-9 rounded-xl border border-card-border bg-surface-container-lowest/90 dark:bg-surface-container/90 backdrop-blur-md text-info hover:border-info flex items-center justify-center transition-colors duration-state-change shadow-sm"
        >
          <MaterialIcon name="my_location" size={18} />
        </button>
      </div>
    </div>
  );
}
