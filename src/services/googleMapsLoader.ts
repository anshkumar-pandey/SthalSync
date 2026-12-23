export type GoogleMapsErrorCode =
  | 'MISSING_API_KEY'
  | 'QUOTA_EXHAUSTED'
  | 'AUTH_FAILURE'
  | 'LOAD_FAILED'
  | 'TIMEOUT';

export class GoogleMapsLoadError extends Error {
  readonly code: GoogleMapsErrorCode;

  constructor(code: GoogleMapsErrorCode, message: string) {
    super(message);
    this.name = 'GoogleMapsLoadError';
    this.code = code;
  }
}

export function getGoogleMapsApiKey(): string {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)
      : '';
  return (raw ?? '').trim();
}

export function isGoogleMapsKeyConfigured(): boolean {
  const key = getGoogleMapsApiKey();
  if (!key) return false;
  return !key.includes('<YOUR_');
}

export function classifyGoogleMapsError(raw: unknown): GoogleMapsLoadError {
  if (raw instanceof GoogleMapsLoadError) {
    return raw;
  }
  const message =
    raw instanceof Error
      ? raw.message
      : typeof raw === 'string'
        ? raw
        : String(raw ?? '');
  const upper = message.toUpperCase();

  if (
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('QUOTA') ||
    upper.includes('429')
  ) {
    return new GoogleMapsLoadError(
      'QUOTA_EXHAUSTED',
      'Google Maps Demo Key daily quota has been reached. Parking lists and Get Directions links remain active.'
    );
  }

  if (
    upper.includes('REQUEST_DENIED') ||
    upper.includes('INVALIDKEY') ||
    upper.includes('REFERER') ||
    upper.includes('BILLING') ||
    upper.includes('AUTH')
  ) {
    return new GoogleMapsLoadError(
      'AUTH_FAILURE',
      'Google Maps authorization failed for VITE_GOOGLE_MAPS_API_KEY (or Demo Key daily quota limit reached). Parking records and Get Directions remain usable.'
    );
  }

  if (upper.includes('TIMEOUT')) {
    return new GoogleMapsLoadError(
      'TIMEOUT',
      'Timed out loading Google Maps JavaScript API. Check network connectivity and retry.'
    );
  }

  return new GoogleMapsLoadError(
    'LOAD_FAILED',
    message || 'Unable to load Google Maps JavaScript API right now.'
  );
}

const SCRIPT_ID = 'sthalsync-google-maps-sdk';
const CALLBACK_NAME = '__sthalsyncGoogleMapsInit';
const LOAD_TIMEOUT_MS = 18_000;

let loaderPromise: Promise<typeof google.maps> | null = null;
let globalMapsIssue: GoogleMapsLoadError | null = null;
const issueListeners = new Set<(issue: GoogleMapsLoadError | null) => void>();

export function getGlobalGoogleMapsIssue(): GoogleMapsLoadError | null {
  return globalMapsIssue;
}

export function reportGoogleMapsIssue(issue: GoogleMapsLoadError): void {
  globalMapsIssue = issue;
  for (const listener of issueListeners) {
    listener(issue);
  }
}

export function subscribeGoogleMapsIssues(
  listener: (issue: GoogleMapsLoadError | null) => void
): () => void {
  issueListeners.add(listener);
  return () => {
    issueListeners.delete(listener);
  };
}

export function resetGoogleMapsLoaderForRetry(): void {
  loaderPromise = null;
  globalMapsIssue = null;
  for (const listener of issueListeners) {
    listener(null);
  }
  if (typeof document !== 'undefined') {
    document.getElementById(SCRIPT_ID)?.remove();
  }
}

export async function loadGoogleMapsApi(): Promise<typeof google.maps> {
  if (!isGoogleMapsKeyConfigured()) {
    const err = new GoogleMapsLoadError(
      'MISSING_API_KEY',
      'VITE_GOOGLE_MAPS_API_KEY is not configured. Configure the Google Maps Demo Key in Vercel or .env.local to render interactive maps.'
    );
    reportGoogleMapsIssue(err);
    throw err;
  }

  if (globalMapsIssue?.code === 'AUTH_FAILURE' || globalMapsIssue?.code === 'QUOTA_EXHAUSTED') {
    throw globalMapsIssue;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new GoogleMapsLoadError(
      'LOAD_FAILED',
      'Google Maps requires a browser environment.'
    );
  }

  if (window.google?.maps?.Map) {
    return window.google.maps;
  }

  if (loaderPromise) {
    return loaderPromise;
  }

  const win = window as Window & {
    gm_authFailure?: () => void;
    [CALLBACK_NAME]?: () => void;
  };

  win.gm_authFailure = () => {
    const authErr = new GoogleMapsLoadError(
      'AUTH_FAILURE',
      'Google Maps rejected VITE_GOOGLE_MAPS_API_KEY (domain restriction, invalid key, or Maps Demo Key daily quota exhausted).'
    );
    reportGoogleMapsIssue(authErr);
  };

  loaderPromise = new Promise<typeof google.maps>((resolve, reject) => {
    const existingScript = document.getElementById(SCRIPT_ID);
    const timeoutId = window.setTimeout(() => {
      loaderPromise = null;
      const err = new GoogleMapsLoadError(
        'TIMEOUT',
        'Timed out waiting for Google Maps JavaScript API to initialize.'
      );
      reportGoogleMapsIssue(err);
      reject(err);
    }, LOAD_TIMEOUT_MS);

    const finalize = async () => {
      window.clearTimeout(timeoutId);
      try {
        if (window.google?.maps?.importLibrary) {
          await window.google.maps.importLibrary('maps');
          await window.google.maps.importLibrary('places').catch(() => undefined);
        }
        if (!window.google?.maps?.Map) {
          throw new GoogleMapsLoadError(
            'LOAD_FAILED',
            'Google Maps library loaded without Map constructor.'
          );
        }
        if (globalMapsIssue) {
          reject(globalMapsIssue);
          return;
        }
        resolve(window.google.maps);
      } catch (err) {
        loaderPromise = null;
        const classified = classifyGoogleMapsError(err);
        reportGoogleMapsIssue(classified);
        reject(classified);
      }
    };

    if (existingScript) {
      if (window.google?.maps?.Map) {
        void finalize();
        return;
      }
    }

    win[CALLBACK_NAME] = () => {
      delete win[CALLBACK_NAME];
      void finalize();
    };

    const apiKey = getGoogleMapsApiKey();
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&loading=async&libraries=places&callback=${CALLBACK_NAME}`;
    script.onerror = () => {
      window.clearTimeout(timeoutId);
      delete win[CALLBACK_NAME];
      loaderPromise = null;
      const err = new GoogleMapsLoadError(
        'LOAD_FAILED',
        'Failed to load Google Maps script. Check your network connection or content blocker.'
      );
      reportGoogleMapsIssue(err);
      reject(err);
    };

    document.head.appendChild(script);
  });

  return loaderPromise;
}
