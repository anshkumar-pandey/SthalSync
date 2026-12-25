import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('defines all 12 page-specific Nagpur heritage ambient presets without framed cards', () => {
  const heritage = read('src/components/HeritageAmbientBackground.tsx');
  const presets = [
    "'auth-login'",
    "'auth-register'",
    "'auth-verify'",
    "'driver-explore'",
    "'driver-saved'",
    "'driver-routes'",
    "'driver-permits'",
    "'admin-overview'",
    "'admin-inventory'",
    "'admin-reports'",
    "'admin-analytics'",
    "'admin-governance'",
  ];

  for (const preset of presets) {
    assert.ok(heritage.includes(preset), `Missing heritage preset ${preset}`);
  }
  assert.ok(
    heritage.includes('pointer-events-none select-none overflow-hidden'),
    'HeritageAmbientBackground must remain non-interactive ambient layer'
  );
});

test('defines Light and Dark Aurora Glass CSS variables and Tailwind color mappings', () => {
  const tokens = read('src/styles/tokens.css');
  const tailwindCfg = read('tailwind.config.js');
  const indexCss = read('src/styles/index.css');

  for (const token of [
    '--ss-aurora-bg: 245 250 247;',
    '--ss-aurora-panel: 251 253 252;',
    '--ss-aurora-bg: 8 15 23;',
    '--ss-aurora-panel: 16 27 39;',
  ]) {
    assert.ok(tokens.includes(token), `Missing Aurora token: ${token}`);
  }

  for (const alias of ["'aurora-bg'", "'aurora-panel'", "'aurora-border'"]) {
    assert.ok(tailwindCfg.includes(alias), `Missing Tailwind alias: ${alias}`);
  }

  for (const cls of ['.aurora-panel', '.aurora-glass-card', '.aurora-pill-chrome']) {
    assert.ok(indexCss.includes(cls), `Missing CSS surface helper: ${cls}`);
  }
});

test('integrates HeritageAmbientBackground across Auth, Driver, Routes, Permits, and Admin shells', () => {
  const integratedFiles = [
    'src/components/auth/AuthLayout.tsx',
    'src/components/ZoneInspectorPanel.tsx',
    'src/pages/SavedPage.tsx',
    'src/components/routes/RoutesPlanningPanel.tsx',
    'src/pages/PermitsPage.tsx',
    'src/layouts/AdminLayout.tsx',
  ];

  for (const relPath of integratedFiles) {
    const content = read(relPath);
    assert.ok(
      content.includes('HeritageAmbientBackground'),
      `${relPath} should render HeritageAmbientBackground`
    );
  }
});

test('preserves protected routes and role guards in AppRoutes.tsx', () => {
  const routes = read('src/routes/AppRoutes.tsx');
  assert.ok(routes.includes('allowedRoles={[\'ADMIN\', \'GOV_EMPLOYEE\']}'));
  assert.ok(routes.includes('allowedRoles={[\'ADMIN\']}'));
  assert.ok(routes.includes('requireRegisteredProfile'));
  assert.ok(routes.includes('requireVerifiedEmployee'));
});
