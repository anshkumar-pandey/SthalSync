import { useEffect, useRef, useState } from 'react';
import { MaterialIcon } from '@/components/MaterialIcon';
import { useTheme } from '@/context/ThemeContext';
import {
  NAGPUR_MAX_LAT,
  NAGPUR_MAX_LNG,
  NAGPUR_MIN_LAT,
  NAGPUR_MIN_LNG,
} from '@/data/nagpurCartography';
import { useMapTypePreference } from '@/hooks/useMapTypePreference';
import {
  classifyGoogleMapsError,
  getGlobalGoogleMapsIssue,
  isGoogleMapsKeyConfigured,
  loadGoogleMapsApi,
  resetGoogleMapsLoaderForRetry,
  subscribeGoogleMapsIssues,
  type GoogleMapsLoadError,
} from '@/services/googleMapsLoader';
import {
  STHALSYNC_DARK_MAP_STYLES,
  STHALSYNC_LIGHT_MAP_STYLES,
  type SthalSyncMapType,
} from '@/services/googleMapsStyles';
import type { LatLngTuple } from '@/types/parking';
import { cn } from '@/utils/cn';

export interface SthalSyncMapController {
  zoomIn: () => void;
  zoomOut: () => void;
  panTo: (coords: LatLngTuple) => void;
  flyTo: (coords: LatLngTuple, zoom?: number) => void;
}

export interface GoogleMapBadgeMarker {
  id: string;
  position: LatLngTuple;
  html: string;
  zIndex: number;
  infoHtml?: string;
  onClick?: () => void;
}

export interface GoogleMapPolylineItem {
  id: string;
  path: LatLngTuple[];
  color: string;
  weight: number;
  opacity: number;
  dashed?: boolean;
  zIndex: number;
}

export interface GoogleMapSearchPin {
  coordinates: LatLngTuple;
  title: string;
  address: string;
}

interface GoogleMapsViewProps {
  center: LatLngTuple;
  zoom: number;
  markers: GoogleMapBadgeMarker[];
  polylines?: GoogleMapPolylineItem[];
  userLocation?: { position: LatLngTuple; html: string } | null;
  searchPin?: GoogleMapSearchPin | null;
  onClearSearchPin?: () => void;
  onMapReady?: (controller: SthalSyncMapController) => void;
  mapTypeControlPosition?: 'top-left' | 'top-right' | 'below-top-left';
  emptyNotice?: string | null;
  showDemoBadge?: boolean;
  className?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface HtmlOverlayInstance {
  setMap: (map: google.maps.Map | null) => void;
  updateContent: (html: string, zIndex: number, onClick?: () => void) => void;
}

function createHtmlOverlay(
  mapsApi: typeof google.maps,
  map: google.maps.Map,
  position: LatLngTuple,
  html: string,
  zIndex: number,
  clickable: boolean,
  onClick?: () => void
): HtmlOverlayInstance {
  class HtmlBadgeOverlay extends mapsApi.OverlayView {
    private container: HTMLDivElement | null = null;
    private currentHtml = html;
    private currentZIndex = zIndex;
    private clickHandler = onClick;
    private latLng = new mapsApi.LatLng(position[0], position[1]);

    onAdd(): void {
      const div = document.createElement('div');
      div.style.position = 'absolute';
      div.style.cursor = clickable ? 'pointer' : 'default';
      div.style.pointerEvents = clickable ? 'auto' : 'none';
      div.style.zIndex = String(this.currentZIndex);
      div.innerHTML = this.currentHtml;

      if (clickable) {
        mapsApi.OverlayView.preventMapHitsFrom(div);
        div.addEventListener('click', (event) => {
          event.stopPropagation();
          this.clickHandler?.();
        });
      }

      this.container = div;
      const panes = this.getPanes();
      (clickable ? panes?.overlayMouseTarget : panes?.overlayLayer)?.appendChild(div);
    }

    draw(): void {
      if (!this.container) return;
      const projection = this.getProjection();
      if (!projection) return;
      const point = projection.fromLatLngToDivPixel(this.latLng);
      if (!point) return;
      this.container.style.left = `${point.x}px`;
      this.container.style.top = `${point.y}px`;
      this.container.style.zIndex = String(this.currentZIndex);
    }

    onRemove(): void {
      if (this.container && this.container.parentNode) {
        this.container.parentNode.removeChild(this.container);
      }
      this.container = null;
    }

    updateContent(nextHtml: string, nextZIndex: number, nextClick?: () => void): void {
      this.currentHtml = nextHtml;
      this.currentZIndex = nextZIndex;
      this.clickHandler = nextClick;
      if (this.container) {
        this.container.innerHTML = nextHtml;
        this.container.style.zIndex = String(nextZIndex);
      }
    }
  }

  const overlay = new HtmlBadgeOverlay();
  overlay.setMap(map);
  return overlay;
}

export function GoogleMapsView({
  center,
  zoom,
  markers,
  polylines = [],
  userLocation = null,
  searchPin = null,
  onClearSearchPin,
  onMapReady,
  mapTypeControlPosition = 'top-left',
  emptyNotice = null,
  showDemoBadge = false,
  className,
}: GoogleMapsViewProps) {
  const { isDark } = useTheme();
  const { mapType, setMapType } = useMapTypePreference();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const mapsApiRef = useRef<typeof google.maps | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const overlaysRef = useRef<HtmlOverlayInstance[]>([]);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const searchMarkerRef = useRef<google.maps.Marker | null>(null);
  const userOverlayRef = useRef<HtmlOverlayInstance | null>(null);

  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(() =>
    isGoogleMapsKeyConfigured() ? 'loading' : 'error'
  );
  const [mapError, setMapError] = useState<GoogleMapsLoadError | null>(() =>
    getGlobalGoogleMapsIssue()
  );
  const [retryEpoch, setRetryEpoch] = useState(0);

  // Subscribe to async global gm_authFailure / quota events.
  useEffect(() => {
    const unsubscribe = subscribeGoogleMapsIssues((issue) => {
      if (issue) {
        setMapError(issue);
        setLoadState('error');
      }
    });
    return unsubscribe;
  }, []);

  // Load Google Maps JavaScript API and instantiate the Map.
  useEffect(() => {
    let cancelled = false;
    const containerEl = containerRef.current;
    if (!containerEl) return;

    setLoadState('loading');
    void loadGoogleMapsApi()
      .then((mapsApi) => {
        if (cancelled || !containerRef.current) return;
        mapsApiRef.current = mapsApi;

        const initialMapTypeId =
          mapType === 'satellite'
            ? mapsApi.MapTypeId.SATELLITE
            : mapsApi.MapTypeId.ROADMAP;

        const map = new mapsApi.Map(containerRef.current, {
          center: { lat: center[0], lng: center[1] },
          zoom,
          minZoom: 11,
          maxZoom: 20,
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: 'greedy',
          mapTypeId: initialMapTypeId,
          styles:
            mapType === 'roadmap'
              ? isDark
                ? STHALSYNC_DARK_MAP_STYLES
                : STHALSYNC_LIGHT_MAP_STYLES
              : undefined,
          restriction: {
            latLngBounds: {
              south: NAGPUR_MIN_LAT,
              west: NAGPUR_MIN_LNG,
              north: NAGPUR_MAX_LAT,
              east: NAGPUR_MAX_LNG,
            },
            strictBounds: false,
          },
        });

        mapRef.current = map;
        infoWindowRef.current = new mapsApi.InfoWindow();

        map.addListener('click', () => {
          infoWindowRef.current?.close();
        });

        onMapReady?.({
          zoomIn: () => {
            const current = map.getZoom() ?? zoom;
            map.setZoom(Math.min(20, current + 1));
          },
          zoomOut: () => {
            const current = map.getZoom() ?? zoom;
            map.setZoom(Math.max(11, current - 1));
          },
          panTo: (coords) => {
            map.panTo({ lat: coords[0], lng: coords[1] });
          },
          flyTo: (coords, targetZoom) => {
            map.panTo({ lat: coords[0], lng: coords[1] });
            if (typeof targetZoom === 'number') {
              map.setZoom(targetZoom);
            }
          },
        });

        setLoadState('ready');
        setMapError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setMapError(classifyGoogleMapsError(err));
        setLoadState('error');
      });

    return () => {
      cancelled = true;
      overlaysRef.current.forEach((o) => o.setMap(null));
      overlaysRef.current = [];
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      searchMarkerRef.current?.setMap(null);
      searchMarkerRef.current = null;
      userOverlayRef.current?.setMap(null);
      userOverlayRef.current = null;
      infoWindowRef.current?.close();
      infoWindowRef.current = null;
      mapRef.current = null;
    };
    // Initialize once per container mount or explicit retry; center/zoom/theme/mapType sync in dedicated effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryEpoch]);

  // ResizeObserver so sidebar expand/collapse resizes Google Maps smoothly.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (mapRef.current && mapsApiRef.current) {
        mapsApiRef.current.event.trigger(mapRef.current, 'resize');
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadState]);

  // Apply theme & Roadmap/Satellite switch immediately without page refresh.
  useEffect(() => {
    const map = mapRef.current;
    const mapsApi = mapsApiRef.current;
    if (!map || !mapsApi || loadState !== 'ready') return;

    map.setMapTypeId(
      mapType === 'satellite'
        ? mapsApi.MapTypeId.SATELLITE
        : mapsApi.MapTypeId.ROADMAP
    );
    map.setOptions({
      styles:
        mapType === 'roadmap'
          ? isDark
            ? STHALSYNC_DARK_MAP_STYLES
            : STHALSYNC_LIGHT_MAP_STYLES
          : null,
    });
  }, [isDark, loadState, mapType]);

  // Sync parking & issue pill markers + InfoWindow click interactions.
  useEffect(() => {
    const map = mapRef.current;
    const mapsApi = mapsApiRef.current;
    if (!map || !mapsApi || loadState !== 'ready') return;

    overlaysRef.current.forEach((overlay) => overlay.setMap(null));
    overlaysRef.current = markers.map((marker) =>
      createHtmlOverlay(
        mapsApi,
        map,
        marker.position,
        marker.html,
        marker.zIndex,
        true,
        () => {
          marker.onClick?.();
          if (marker.infoHtml && infoWindowRef.current) {
            infoWindowRef.current.setContent(marker.infoHtml);
            infoWindowRef.current.setPosition({
              lat: marker.position[0],
              lng: marker.position[1],
            });
            infoWindowRef.current.setOptions({
              pixelOffset: new mapsApi.Size(0, -18),
            });
            infoWindowRef.current.open({ map });
          }
        }
      )
    );
  }, [loadState, markers]);

  // Sync user GPS beacon overlay.
  useEffect(() => {
    const map = mapRef.current;
    const mapsApi = mapsApiRef.current;
    if (!map || !mapsApi || loadState !== 'ready') return;

    userOverlayRef.current?.setMap(null);
    userOverlayRef.current = null;

    if (userLocation) {
      userOverlayRef.current = createHtmlOverlay(
        mapsApi,
        map,
        userLocation.position,
        userLocation.html,
        350,
        false
      );
    }
  }, [loadState, userLocation]);

  // Sync route preview polylines cleanly.
  useEffect(() => {
    const map = mapRef.current;
    const mapsApi = mapsApiRef.current;
    if (!map || !mapsApi || loadState !== 'ready') return;

    polylinesRef.current.forEach((poly) => poly.setMap(null));
    polylinesRef.current = polylines.map((line) => {
      const icons: google.maps.IconSequence[] | undefined = line.dashed
        ? [
            {
              icon: {
                path: 'M 0,-1 0,1',
                strokeOpacity: 1,
                scale: 3,
              },
              offset: '0',
              repeat: '14px',
            },
          ]
        : undefined;

      return new mapsApi.Polyline({
        map,
        path: line.path.map(([lat, lng]) => ({ lat, lng })),
        strokeColor: line.color,
        strokeWeight: line.weight,
        strokeOpacity: line.dashed ? 0 : line.opacity,
        icons,
        zIndex: line.zIndex,
        clickable: false,
      });
    });
  }, [loadState, polylines]);

  // Sync Places search result marker & center map.
  useEffect(() => {
    const map = mapRef.current;
    const mapsApi = mapsApiRef.current;
    if (!map || !mapsApi || loadState !== 'ready') return;

    searchMarkerRef.current?.setMap(null);
    searchMarkerRef.current = null;

    if (!searchPin) return;

    const pos = {
      lat: searchPin.coordinates[0],
      lng: searchPin.coordinates[1],
    };
    const pinMarker = new mapsApi.Marker({
      map,
      position: pos,
      title: searchPin.title,
      zIndex: 650,
    });

    const openSearchInfo = () => {
      if (!infoWindowRef.current) return;
      infoWindowRef.current.setContent(
        `<div style="font-family: 'Raleway', sans-serif; min-width: 170px; max-width: 240px; padding: 2px;">
          <div style="font-family: 'Spline Sans Mono', monospace; font-size: 10px; color: ${
            isDark ? '#10B981' : '#065F46'
          }; margin-bottom: 2px;">SEARCHED LOCATION</div>
          <div style="font-weight: 700; font-size: 13px; margin-bottom: 2px;">${escapeHtml(
            searchPin.title
          )}</div>
          <div style="font-size: 11px; opacity: 0.85;">${escapeHtml(
            searchPin.address
          )}</div>
        </div>`
      );
      infoWindowRef.current.setOptions({
        pixelOffset: new mapsApi.Size(0, -4),
      });
      infoWindowRef.current.open({ map, anchor: pinMarker });
    };

    pinMarker.addListener('click', openSearchInfo);
    if (infoWindowRef.current) {
      mapsApi.event.clearListeners(infoWindowRef.current, 'closeclick');
      infoWindowRef.current.addListener('closeclick', () => {
        onClearSearchPin?.();
      });
    }

    map.panTo(pos);
    map.setZoom(15.5);
    openSearchInfo();
    searchMarkerRef.current = pinMarker;
  }, [isDark, loadState, onClearSearchPin, searchPin]);

  const handleRetryMap = () => {
    resetGoogleMapsLoaderForRetry();
    setMapError(null);
    setLoadState('loading');
    setRetryEpoch((prev) => prev + 1);
  };

  return (
    <div
      className={cn(
        'relative w-full h-full overflow-hidden bg-surface-container-low dark:bg-surface-container-lowest',
        isDark ? 'ss-gmap-dark' : 'ss-gmap-light',
        className
      )}
    >
      {/* Interactive Google Map Canvas */}
      <div
        ref={containerRef}
        aria-label="Google Maps Nagpur interface"
        className="w-full h-full"
      />

      {/* Roadmap / Satellite Switcher */}
      {loadState === 'ready' ? (
        <div
          role="group"
          aria-label="Google Maps layer mode"
          className={cn(
            'absolute z-20 inline-flex items-center rounded-full border border-aurora-border aurora-pill-chrome p-0.5 shadow-md backdrop-blur-xl',
            mapTypeControlPosition === 'top-right'
              ? 'top-3 right-3'
              : mapTypeControlPosition === 'below-top-left'
                ? 'top-[88px] lg:top-16 left-4'
                : 'top-3 left-3'
          )}
        >
          {(['roadmap', 'satellite'] as SthalSyncMapType[]).map((mode) => {
            const active = mapType === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => setMapType(mode)}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-aurora-mono text-[11px] font-semibold transition-colors duration-state-change',
                  active
                    ? 'bg-[#1F6FB8] text-white dark:bg-brand-blue dark:text-[#00253A] shadow-sm'
                    : 'text-aurora-muted hover:text-aurora-text'
                )}
              >
                <MaterialIcon
                  name={mode === 'satellite' ? 'satellite_alt' : 'map'}
                  size={14}
                />
                <span>{mode === 'satellite' ? 'Satellite' : 'Roadmap'}</span>
              </button>
            );
          })}
          {showDemoBadge ? (
            <span className="hidden sm:inline-flex font-aurora-mono text-[10px] px-2 py-0.5 ml-1 mr-0.5 rounded-full bg-aurora-card/90 border border-aurora-border text-aurora-muted">
              DEMO KEY
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Optional Empty State Pill */}
      {loadState === 'ready' && emptyNotice ? (
        <div className="absolute top-14 left-3 z-20 rounded-full border border-amber-accent/35 bg-amber-container/90 dark:bg-brand-amber/15 px-3 py-1.5 backdrop-blur-md shadow-sm pointer-events-none">
          <span className="font-aurora-mono text-[11px] font-medium text-on-amber-container dark:text-brand-amber">
            {emptyNotice}
          </span>
        </div>
      ) : null}

      {/* Loading Overlay */}
      {loadState === 'loading' ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-aurora-bg/85 backdrop-blur-sm">
          <div className="rounded-2xl aurora-glass-card px-5 py-3.5 flex items-center gap-2.5 shadow-lg">
            <MaterialIcon
              name="progress_activity"
              size={18}
              className="spin-icon text-[#006C4F] dark:text-brand-emerald"
            />
            <span className="font-aurora-mono text-[11.5px] font-medium text-aurora-text">
              LOADING GOOGLE MAPS · NAGPUR...
            </span>
          </div>
        </div>
      ) : null}

      {/* Missing Key / Demo Key Quota / Auth Fallback */}
      {loadState === 'error' ? (
        <div
          role="alert"
          className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-aurora-bg/90 backdrop-blur-sm"
        >
          <div className="max-w-md w-full rounded-2xl aurora-glass-card p-5 flex flex-col gap-3 shadow-xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-unknown-container text-on-unknown-container flex items-center justify-center shrink-0">
                <MaterialIcon name="map" size={20} />
              </div>
              <div>
                <span className="font-aurora-mono text-[11px] font-semibold text-unknown block">
                  GOOGLE MAPS · {mapError?.code ?? 'UNAVAILABLE'}
                </span>
                <h2 className="font-aurora-display font-bold text-headline-md text-aurora-text">
                  Map View Unavailable
                </h2>
              </div>
            </div>

            <p className="font-aurora-body text-body-sm text-aurora-muted">
              {mapError?.message ||
                'VITE_GOOGLE_MAPS_API_KEY is missing or the Google Maps Demo Key quota has been reached.'}
            </p>

            <p className="font-aurora-mono text-[11px] text-aurora-muted">
              Parking zone lists, legal status, filters, and external Get Directions links continue working normally.
            </p>

            {mapError?.code !== 'MISSING_API_KEY' ? (
              <button
                type="button"
                onClick={handleRetryMap}
                className="w-fit px-4 py-2 rounded-full bg-[#006C4F] text-white dark:bg-brand-emerald dark:text-[#002B1E] font-aurora-body font-semibold text-[12.5px] hover:bg-[#05815F] dark:hover:bg-[#24E3B0] transition-colors duration-state-change"
              >
                Retry Map Load
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
