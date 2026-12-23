import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const TOKENS_CSS = fs.readFileSync(
  path.join(ROOT_DIR, 'src', 'styles', 'tokens.css'),
  'utf8'
);
const INDEX_CSS = fs.readFileSync(
  path.join(ROOT_DIR, 'src', 'styles', 'index.css'),
  'utf8'
);
const TAILWIND_CFG = fs.readFileSync(
  path.join(ROOT_DIR, 'tailwind.config.js'),
  'utf8'
);

const rootBlock = TOKENS_CSS.split('html.dark')[0] ?? '';
const darkBlock = TOKENS_CSS.split('html.dark')[1] ?? '';

test('light theme (:root) preserves mint-green surface, border, emerald, and text tokens', () => {
  const expectedLightTokens: Array<[string, string]> = [
    ['--ss-background', '245 250 247'], // #F5FAF7
    ['--ss-surface', '245 250 247'], // #F5FAF7
    ['--ss-surface-container-lowest', '251 253 252'], // #FBFDFC
    ['--ss-surface-container-low', '239 247 241'], // #EFF7F1
    ['--ss-sidebar', '239 247 241'], // #EFF7F1
    ['--ss-input', '245 249 246'], // #F5F9F6
    ['--ss-outline-variant', '220 233 223'], // #DCE9DF
    ['--ss-card-border', '213 228 217'], // #D5E4D9
    ['--ss-border-hover', '184 213 192'], // #B8D5C0
    ['--ss-focus', '16 185 129'], // #10B981
    ['--ss-emerald', '16 185 129'], // #10B981
    ['--ss-divider', '230 238 232'], // #E6EEE8
    ['--ss-on-surface', '23 43 33'], // #172B21
    ['--ss-on-surface-variant', '100 117 106'], // #64756A
  ];

  for (const [token, rgb] of expectedLightTokens) {
    assert.match(
      rootBlock,
      new RegExp(`${token}:\\s*${rgb};`),
      `Expected ${token} in :root to be ${rgb}`
    );
  }
});

test('dark theme (html.dark) uses refined lighter slate-forest and emerald tokens', () => {
  const expectedDarkTokens: Array<[string, string]> = [
    ['--ss-primary', '16 185 129'], // #10B981
    ['--ss-emerald', '16 185 129'], // #10B981
    ['--ss-background', '17 28 25'], // #111C19
    ['--ss-surface', '17 28 25'], // #111C19
    ['--ss-surface-container-lowest', '27 43 36'], // #1B2B24
    ['--ss-surface-container', '34 54 44'], // #22362C
    ['--ss-sidebar', '23 37 31'], // #17251F
    ['--ss-input', '28 45 37'], // #1C2D25
    ['--ss-outline-variant', '53 76 62'], // #354C3E
    ['--ss-border-hover', '82 116 93'], // #52745D
    ['--ss-focus', '16 185 129'], // #10B981
    ['--ss-on-surface', '232 242 235'], // #E8F2EB
    ['--ss-on-surface-variant', '160 179 166'], // #A0B3A6
  ];

  for (const [token, rgb] of expectedDarkTokens) {
    assert.match(
      darkBlock,
      new RegExp(`${token}:\\s*${rgb};`),
      `Expected ${token} in html.dark to be ${rgb}`
    );
  }
});

test('index.css includes @supports glassmorphism with solid fallbacks, table row hover, and emerald focus', () => {
  assert.ok(INDEX_CSS.includes('@supports (backdrop-filter: blur(1px))'));
  assert.ok(INDEX_CSS.includes('table tbody tr:hover'));
  assert.ok(INDEX_CSS.includes('var(--ss-focus)'));
  assert.ok(INDEX_CSS.includes('.ss-gmap-light .gm-style .gm-style-iw-c'));
  assert.ok(INDEX_CSS.includes('.ss-gmap-dark .gm-style .gm-style-iw-c'));
  assert.ok(TAILWIND_CFG.includes("DEFAULT: '10px'"));
  assert.ok(TAILWIND_CFG.includes("xl: '16px'"));
});
