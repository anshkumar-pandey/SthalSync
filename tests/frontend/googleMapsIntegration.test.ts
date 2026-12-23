import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyGoogleMapsError,
  getGoogleMapsApiKey,
  isGoogleMapsKeyConfigured,
} from '../../src/services/googleMapsLoader.ts';
import {
  MAP_TYPE_STORAGE_KEY,
  STHALSYNC_DARK_MAP_STYLES,
  STHALSYNC_LIGHT_MAP_STYLES,
  readMapTypePreference,
  writeMapTypePreference,
} from '../../src/services/googleMapsStyles.ts';
import { computeNagpurApproachOptions } from '../../src/services/routingService.ts';
import { buildGoogleMapsDirectionsUrl } from '../../src/utils/parkingFilters.ts';
import type { ParkingZone } from '../../src/types/parking.ts';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

function makeZone(overrides: Partial<ParkingZone> = {}): ParkingZone {
  return {
    id: 'zone-1',
    title: 'Sitabuldi Multi-Level Plaza',
    shortTitle: 'Sitabuldi MLCP',
    locality: 'Sitabuldi',
    address: 'Variety Square, Sitabuldi, Nagpur',
    coordinates: [21.1458, 79.0882],
    routePillPosition: [21.144, 79.086],
    legalAuthority: 'NMC VERIFIED LEGAL',
    shortAuthority: 'NMC VERIFIED',
    legallyVerified: true,
    legalStatus: 'VERIFIED_LEGAL',
    backendStatus: 'AVAILABLE',
    status: 'available',
    statusLabel: 'AVAILABLE',
    savedStatusLabel: 'AVAILABLE',
    desktopMarkerLabel: '12 OPEN',
    mobileMarkerLabel: '12 OPEN',
    savedCapacityDisplay: '12 / 40 OPEN',
    rateLabel: '₹20/HR · CAP 40',
    scheduleLabel: '06:00 - 23:00',
    availableBays: 12,
    totalBays: 40,
    occupancyLabel: '70%',
    confidenceScore: 92,
    savedConfidence: 92,
    isStale: false,
    verifiedAgo: '5m ago',
    savedLastVerified: '5m ago',
    distanceMeters: 350,
    walkMinutes: 4,
    routeDistanceFromUser: '350 m · 4 min',
    supportedVehicles: ['car', 'bike'],
    covered: true,
    category: 'OFF_STREET_LOT',
    spaces: [],
    note: 'Verified municipal plaza',
    routeSteps: [],
    ...overrides,
  };
}

test('persists roadmap and satellite map type selection independently in localStorage', () => {
  const storage = createMemoryStorage();
  assert.equal(readMapTypePreference(storage), 'roadmap');

  writeMapTypePreference('satellite', storage);
  assert.equal(storage.getItem(MAP_TYPE_STORAGE_KEY), 'satellite');
  assert.equal(readMapTypePreference(storage), 'satellite');

  writeMapTypePreference('roadmap', storage);
  assert.equal(readMapTypePreference(storage), 'roadmap');
});

test('provides distinct Light and Dark Google Maps JSON styles for SthalSync themes', () => {
  assert.ok(STHALSYNC_LIGHT_MAP_STYLES.length >= 10);
  assert.ok(STHALSYNC_DARK_MAP_STYLES.length >= 10);

  const lightGeom = STHALSYNC_LIGHT_MAP_STYLES.find(
    (s) => s.elementType === 'geometry' && !s.featureType
  );
  const darkGeom = STHALSYNC_DARK_MAP_STYLES.find(
    (s) => s.elementType === 'geometry' && !s.featureType
  );
  assert.notEqual(
    JSON.stringify(lightGeom?.stylers),
    JSON.stringify(darkGeom?.stylers)
  );
});

test('classifies Demo Key quota exhaustion, auth failure, timeout, and missing key cleanly', () => {
  const quotaErr = classifyGoogleMapsError('OVER_QUERY_LIMIT: daily quota exceeded');
  assert.equal(quotaErr.code, 'QUOTA_EXHAUSTED');

  const authErr = classifyGoogleMapsError('REQUEST_DENIED: invalid key or referer');
  assert.equal(authErr.code, 'AUTH_FAILURE');

  const timeoutErr = classifyGoogleMapsError('Script load TIMEOUT');
  assert.equal(timeoutErr.code, 'TIMEOUT');

  // Outside Vite build, import.meta.env has no VITE_GOOGLE_MAPS_API_KEY
  assert.equal(getGoogleMapsApiKey(), '');
  assert.equal(isGoogleMapsKeyConfigured(), false);
});

test('generates Google Maps driving Directions URLs with Nagpur destination coordinates', () => {
  const zone = makeZone({ coordinates: [21.149812, 79.080645] });

  const withoutOrigin = buildGoogleMapsDirectionsUrl(zone);
  assert.equal(
    withoutOrigin,
    'https://www.google.com/maps/dir/?api=1&destination=21.149812,79.080645&travelmode=driving'
  );

  const withOrigin = buildGoogleMapsDirectionsUrl(zone, [21.1458, 79.0882]);
  assert.equal(
    withOrigin,
    'https://www.google.com/maps/dir/?api=1&origin=21.145800,79.088200&destination=21.149812,79.080645&travelmode=driving'
  );
});

test('computes local Nagpur vector approach options without calling OSRM or paid Routes APIs', () => {
  const zone = makeZone({ coordinates: [21.153, 79.092] });
  const result = computeNagpurApproachOptions([21.1458, 79.0882], zone, false);
  assert.equal(result.source, 'local-vector');
  assert.equal(result.warning, null);
  assert.equal(result.routes.length, 1);
  assert.equal(result.routes[0]?.tag, 'GOOGLE MAPS');
  assert.equal(result.routes[0]?.path.length, 2);
});
