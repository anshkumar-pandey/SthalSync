import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('defines balanced multicolour Aurora Glass tokens for both light and dark modes', () => {
  const tokens = readProjectFile('src/styles/tokens.css');
  const tailwindConfig = readProjectFile('tailwind.config.js');

  for (const token of [
    '--ss-info:',
    '--ss-on-info:',
    '--ss-info-container:',
    '--ss-violet:',
    '--ss-on-violet:',
    '--ss-violet-container:',
    '--ss-amber:',
    '--ss-on-amber:',
    '--ss-amber-container:',
  ]) {
    assert.ok(tokens.includes(token), `Missing CSS token ${token}`);
  }

  for (const alias of [
    "'violet-accent'",
    "'violet-container'",
    "'amber-accent'",
    "'amber-container'",
    "info: 'rgb(var(--ss-info) / <alpha-value>)'",
  ]) {
    assert.ok(tailwindConfig.includes(alias), `Missing Tailwind token ${alias}`);
  }
});

test('supports 3-mode (Light / Dark / System) ThemeModeSelector across driver, auth, and admin shells', () => {
  const selector = readProjectFile('src/components/ThemeModeSelector.tsx');
  assert.ok(selector.includes("'light'"), 'ThemeModeSelector missing light mode');
  assert.ok(selector.includes("'dark'"), 'ThemeModeSelector missing dark mode');
  assert.ok(selector.includes("'system'"), 'ThemeModeSelector missing system mode');

  const unifiedShells = [
    'src/components/auth/AuthLayout.tsx',
    'src/components/layout/TopTelemetryHeader.tsx',
    'src/components/layout/MobileHeaderDock.tsx',
    'src/components/map/MapToolbar.tsx',
    'src/components/Overlays.tsx',
    'src/pages/SavedPage.tsx',
    'src/pages/RoutesPage.tsx',
    'src/pages/PermitsPage.tsx',
    'src/layouts/AdminLayout.tsx',
  ];

  for (const file of unifiedShells) {
    const content = readProjectFile(file);
    assert.ok(
      content.includes('ThemeModeSelector'),
      `${file} should render shared ThemeModeSelector for Light/Dark/System support`
    );
  }
});

test('wires AuroraBackdrop and multicolour tonal accents into navigation rails', () => {
  const leftNav = readProjectFile('src/components/layout/LeftNavRail.tsx');
  const mobileNav = readProjectFile('src/components/layout/MobileBottomNav.tsx');
  const adminSidebar = readProjectFile('src/components/admin/AdminSidebar.tsx');
  const adminMobileNav = readProjectFile('src/components/admin/AdminMobileNav.tsx');
  const authLayout = readProjectFile('src/components/auth/AuthLayout.tsx');
  const permitsPage = readProjectFile('src/pages/PermitsPage.tsx');
  const adminLayout = readProjectFile('src/layouts/AdminLayout.tsx');

  for (const tone of ["tone: 'emerald'", "tone: 'info'", "tone: 'violet'", "tone: 'amber'"]) {
    assert.ok(leftNav.includes(tone), `LeftNavRail missing tonal accent ${tone}`);
    assert.ok(adminSidebar.includes(tone), `AdminSidebar missing tonal accent ${tone}`);
  }
  for (const pill of [
    'bg-available-container/70',
    'bg-violet-container/80',
    'bg-info-container/80',
    'bg-amber-container/80',
  ]) {
    assert.ok(mobileNav.includes(pill), `MobileBottomNav missing tonal pill ${pill}`);
  }
  assert.ok(adminMobileNav.includes('ACTIVE_PILL'), 'AdminMobileNav should map tonal pills');

  for (const fileContent of [authLayout, permitsPage, adminLayout]) {
    assert.ok(fileContent.includes('AuroraBackdrop'), 'Expected AuroraBackdrop integration');
  }
});
