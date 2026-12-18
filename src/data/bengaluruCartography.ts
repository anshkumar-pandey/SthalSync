import type { LatLngTuple } from '@/types/parking';

const GRID_WIDTH = 980;
const GRID_HEIGHT = 820;
const ORIGIN_LAT = 12.9788;
const ORIGIN_LNG = 77.5912;
const LAT_SPAN = 0.0144;
const LNG_SPAN = 0.0188;

/**
 * Maps Stitch's 980x820 Bengaluru Central cartographic grid onto real lat/lng coordinates
 * so Leaflet renders the exact Cubbon Park, MG Road, Church St, and Lavelle Rd proportions.
 */
export function gridToLatLng(x: number, y: number): LatLngTuple {
  const lat = ORIGIN_LAT - (y / GRID_HEIGHT) * LAT_SPAN;
  const lng = ORIGIN_LNG + (x / GRID_WIDTH) * LNG_SPAN;
  return [lat, lng];
}

function rectToPolygon(x: number, y: number, w: number, h: number): LatLngTuple[] {
  return [
    gridToLatLng(x, y),
    gridToLatLng(x + w, y),
    gridToLatLng(x + w, y + h),
    gridToLatLng(x, y + h),
  ];
}

export const MAP_BOUNDS: [LatLngTuple, LatLngTuple] = [
  gridToLatLng(-90, GRID_HEIGHT + 90),
  gridToLatLng(GRID_WIDTH + 90, -90),
];

export const SATELLITE_IMAGE_BOUNDS: [LatLngTuple, LatLngTuple] = [
  gridToLatLng(-110, GRID_HEIGHT + 70),
  gridToLatLng(GRID_WIDTH + 110, -70),
];

export const DESKTOP_MAP_CENTER: LatLngTuple = gridToLatLng(490, 410);
export const MOBILE_MAP_CENTER: LatLngTuple = gridToLatLng(470, 395);

export const USER_GPS_POSITION: LatLngTuple = gridToLatLng(250, 525);
export const MG_ROAD_RESTRICTED_POS: LatLngTuple = gridToLatLng(735, 90);
export const EAST_CLUSTER_POS: LatLngTuple = gridToLatLng(823, 361);

export const COORDINATE_GRID_LINES: LatLngTuple[][] = [
  [gridToLatLng(140, 0), gridToLatLng(140, 820)],
  [gridToLatLng(340, 0), gridToLatLng(340, 820)],
  [gridToLatLng(540, 0), gridToLatLng(540, 820)],
  [gridToLatLng(740, 0), gridToLatLng(740, 820)],
  [gridToLatLng(0, 160), gridToLatLng(980, 160)],
  [gridToLatLng(0, 360), gridToLatLng(980, 360)],
  [gridToLatLng(0, 560), gridToLatLng(980, 560)],
  [gridToLatLng(0, 760), gridToLatLng(980, 760)],
];

export const CUBBON_PARK_POLYGON: LatLngTuple[] = [
  gridToLatLng(0, 240),
  gridToLatLng(210, 240),
  gridToLatLng(240, 330),
  gridToLatLng(220, 520),
  gridToLatLng(0, 540),
];

export const BUILDING_FOOTPRINTS: Array<{ id: string; positions: LatLngTuple[] }> = [
  { id: 'bf-1', positions: rectToPolygon(290, 110, 120, 75) },
  { id: 'bf-2', positions: rectToPolygon(440, 110, 150, 75) },
  { id: 'bf-3', positions: rectToPolygon(630, 110, 140, 75) },
  { id: 'bf-4', positions: rectToPolygon(290, 240, 110, 90) },
  { id: 'bf-5', positions: rectToPolygon(440, 240, 160, 90) },
  { id: 'bf-6', positions: rectToPolygon(640, 240, 120, 90) },
  { id: 'bf-7', positions: rectToPolygon(280, 390, 130, 110) },
  { id: 'bf-8', positions: rectToPolygon(450, 390, 150, 110) },
  { id: 'bf-9', positions: rectToPolygon(640, 390, 130, 110) },
  { id: 'bf-10', positions: rectToPolygon(280, 550, 140, 95) },
  { id: 'bf-11', positions: rectToPolygon(460, 550, 140, 95) },
];

export const SECONDARY_STREET_LINES: LatLngTuple[][] = [
  [gridToLatLng(250, 0), gridToLatLng(250, 820)],
  [gridToLatLng(420, 0), gridToLatLng(420, 820)],
  [gridToLatLng(615, 0), gridToLatLng(615, 820)],
  [gridToLatLng(800, 0), gridToLatLng(800, 820)],
  [gridToLatLng(0, 210), gridToLatLng(980, 210)],
  [gridToLatLng(0, 360), gridToLatLng(980, 360)],
  [gridToLatLng(0, 525), gridToLatLng(980, 525)],
];

export const SECONDARY_KEYLINES: LatLngTuple[][] = [
  [gridToLatLng(255, 0), gridToLatLng(255, 820)],
  [gridToLatLng(425, 0), gridToLatLng(425, 820)],
  [gridToLatLng(620, 0), gridToLatLng(620, 820)],
  [gridToLatLng(0, 215), gridToLatLng(980, 215)],
  [gridToLatLng(0, 365), gridToLatLng(980, 365)],
];

export const ARTERIAL_ROAD_LINES: LatLngTuple[][] = [
  [gridToLatLng(0, 90), gridToLatLng(980, 90)],
  [gridToLatLng(0, 680), gridToLatLng(980, 680)],
];

export interface StreetLabelSpec {
  id: string;
  text: string;
  position: LatLngTuple;
  rotateDeg?: number;
  variant: 'park' | 'street';
  hideOnMobile?: boolean;
  mobilePosition?: LatLngTuple;
}

export const STREET_LABELS: StreetLabelSpec[] = [
  {
    id: 'lbl-cubbon',
    text: 'CUBBON PARK',
    position: gridToLatLng(118, 392),
    variant: 'park',
    hideOnMobile: true,
  },
  {
    id: 'lbl-mg',
    text: 'MG ROAD · ARTERIAL',
    position: gridToLatLng(535, 76),
    variant: 'street',
    hideOnMobile: true,
  },
  {
    id: 'lbl-church',
    text: 'CHURCH STREET',
    position: gridToLatLng(335, 186),
    mobilePosition: gridToLatLng(355, 180),
    variant: 'street',
  },
  {
    id: 'lbl-rest-house',
    text: 'REST HOUSE CRESCENT',
    position: gridToLatLng(365, 346),
    variant: 'street',
    hideOnMobile: true,
  },
  {
    id: 'lbl-lavelle',
    text: 'LAVELLE ROAD',
    position: gridToLatLng(515, 511),
    mobilePosition: gridToLatLng(520, 511),
    variant: 'street',
  },
  {
    id: 'lbl-vittal',
    text: 'VITTAL MALLYA RD',
    position: gridToLatLng(525, 666),
    variant: 'street',
    hideOnMobile: true,
  },
  {
    id: 'lbl-kasturba',
    text: 'KASTURBA RD',
    position: gridToLatLng(266, 445),
    rotateDeg: -90,
    variant: 'street',
    hideOnMobile: true,
  },
  {
    id: 'lbl-st-marks',
    text: "ST. MARK'S RD",
    position: gridToLatLng(632, 595),
    rotateDeg: -90,
    variant: 'street',
    hideOnMobile: true,
  },
];
