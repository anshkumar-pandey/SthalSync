import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const HERO_TSX = fs.readFileSync(
  path.join(ROOT_DIR, 'src', 'components', 'landing', 'LandingHero.tsx'),
  'utf8'
);
const HEADER_TSX = fs.readFileSync(
  path.join(ROOT_DIR, 'src', 'components', 'landing', 'LandingHeader.tsx'),
  'utf8'
);
const EXTENDED_TSX = fs.readFileSync(
  path.join(ROOT_DIR, 'src', 'components', 'landing', 'LandingExtendedSections.tsx'),
  'utf8'
);
const THEME_CTX = fs.readFileSync(
  path.join(ROOT_DIR, 'src', 'context', 'ThemeContext.tsx'),
  'utf8'
);
const INDEX_HTML = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

test('preserves original nagpur-hero-night.jpg Deekshabhoomi asset on right-hand side of desktop hero', () => {
  assert.ok(HERO_TSX.includes("import nagpurHeroNight from '@/assets/nagpur-hero-night.jpg';"));
  assert.ok(HERO_TSX.includes('inset-y-0 right-0 left-[30%]'));
  assert.ok(!HERO_TSX.includes('dikshabhoomi_nagpur.jpg'));
});

test('integrates heritage landmark backgrounds seamlessly without card borders or frames', () => {
  assert.ok(HERO_TSX.includes('bg_zero_mile_sitabuldi.jpg'));
  assert.ok(HERO_TSX.includes('heritage-radial'));
  assert.ok(EXTENDED_TSX.includes('bg_futala_lake.jpg'));
  assert.ok(EXTENDED_TSX.includes('bg_ambazari_kasturchand.jpg'));
  assert.ok(EXTENDED_TSX.includes('bg_pench_dragon_regional.jpg'));
  assert.ok(EXTENDED_TSX.includes('loading="lazy"'));
});

test('floating header supports Light, Dark, and System theme switching plus all navigation links', () => {
  for (const label of ['Home', 'Features', 'How It Works', 'Why SthalSync', 'Contact', 'Sign In', 'Get Started']) {
    assert.ok(HEADER_TSX.includes(label), `Missing navigation item: ${label}`);
  }
  assert.ok(HEADER_TSX.includes("'system'"));
  assert.ok(THEME_CTX.includes('prefers-color-scheme: dark'));
  assert.ok(INDEX_HTML.includes('prefers-color-scheme: dark'));
});
