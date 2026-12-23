import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SIDEBAR_STORAGE_KEYS,
  readSidebarExpandedPreference,
  writeSidebarExpandedPreference,
} from '../../src/utils/sidebarPreference.ts';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
  };
}

test('defaults admin sidebar to expanded and driver sidebar to collapsed', () => {
  const storage = createMemoryStorage();
  assert.equal(readSidebarExpandedPreference('admin', storage), true);
  assert.equal(readSidebarExpandedPreference('driver', storage), false);
});

test('persists admin and driver sidebar preferences independently in localStorage', () => {
  const storage = createMemoryStorage();

  // Collapse admin, expand driver
  writeSidebarExpandedPreference('admin', false, storage);
  writeSidebarExpandedPreference('driver', true, storage);

  assert.equal(storage.getItem(SIDEBAR_STORAGE_KEYS.admin), 'false');
  assert.equal(storage.getItem(SIDEBAR_STORAGE_KEYS.driver), 'true');
  assert.equal(readSidebarExpandedPreference('admin', storage), false);
  assert.equal(readSidebarExpandedPreference('driver', storage), true);

  // Toggling driver back to collapsed leaves admin untouched
  writeSidebarExpandedPreference('driver', false, storage);
  assert.equal(readSidebarExpandedPreference('admin', storage), false);
  assert.equal(readSidebarExpandedPreference('driver', storage), false);
});

test('handles invalid or unavailable storage safely without throwing', () => {
  const corruptedStorage = {
    getItem: () => 'invalid-value',
    setItem: () => {},
  };
  assert.equal(readSidebarExpandedPreference('admin', corruptedStorage), true);
  assert.equal(readSidebarExpandedPreference('driver', corruptedStorage), false);

  const throwingStorage = {
    getItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
  assert.doesNotThrow(() => writeSidebarExpandedPreference('admin', false, throwingStorage));
  assert.equal(readSidebarExpandedPreference('admin', throwingStorage), true);
  assert.equal(readSidebarExpandedPreference('driver', throwingStorage), false);
});
