import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deriveVerificationChannelStatus,
  isOperatorPrincipal,
  resolvePostAuthDestination,
} from '../../src/utils/authNavigation.ts';
import type { BackendPrincipal } from '../../src/types/auth.ts';

function makePrincipal(overrides: Partial<BackendPrincipal> = {}): BackendPrincipal {
  return {
    user_id: '00000000-0000-0000-0000-000000000001',
    firebase_uid: 'uid-test-1',
    email: 'user@sthalsync.in',
    email_verified: true,
    phone_verified: true,
    verified_phone_number: '+919823000001',
    account_verified: true,
    full_name: 'Test User',
    phone_number: '+919823000001',
    role: 'DRIVER',
    employee_verification_status: 'NOT_APPLICABLE',
    is_active: true,
    ...overrides,
  };
}

test('resolves role-based post-auth destinations accurately for verified ADMIN, GOV_EMPLOYEE, and DRIVER', () => {
  const verifiedDriver = makePrincipal({ role: 'DRIVER' });
  const verifiedAdmin = makePrincipal({ role: 'ADMIN' });
  const verifiedEmployee = makePrincipal({
    role: 'GOV_EMPLOYEE',
    employee_verification_status: 'VERIFIED',
  });
  const pendingEmployee = makePrincipal({
    role: 'GOV_EMPLOYEE',
    employee_verification_status: 'PENDING_APPROVAL',
  });

  assert.equal(resolvePostAuthDestination(verifiedDriver), '/explore');
  assert.equal(resolvePostAuthDestination(verifiedDriver, '/admin/overview'), '/explore');
  assert.equal(resolvePostAuthDestination(verifiedDriver, '/permits'), '/permits');

  assert.equal(resolvePostAuthDestination(verifiedAdmin), '/admin/overview');
  assert.equal(resolvePostAuthDestination(verifiedAdmin, '/admin/reports'), '/admin/reports');
  assert.equal(resolvePostAuthDestination(verifiedAdmin, '/login'), '/admin/overview');

  assert.equal(isOperatorPrincipal(verifiedEmployee), true);
  assert.equal(resolvePostAuthDestination(verifiedEmployee), '/admin/overview');
  assert.equal(isOperatorPrincipal(pendingEmployee), false);
  assert.equal(resolvePostAuthDestination(pendingEmployee), '/explore');
});

test('routes unverified principals to /verify-account regardless of role', () => {
  const unverifiedAdmin = makePrincipal({
    role: 'ADMIN',
    email_verified: true,
    phone_verified: false,
    account_verified: false,
  });
  const unverifiedDriver = makePrincipal({
    role: 'DRIVER',
    email_verified: false,
    phone_verified: true,
    account_verified: false,
  });

  assert.equal(resolvePostAuthDestination(unverifiedAdmin, '/admin/overview'), '/verify-account');
  assert.equal(resolvePostAuthDestination(unverifiedDriver, '/explore'), '/verify-account');
});

test('allows /verify-account recovery evaluation from refreshed Firebase claims when backendUser is null after sync failure', () => {
  const partialFirebase = {
    emailVerified: true,
    phoneNumber: null,
  };

  const stateBeforeOtp = deriveVerificationChannelStatus(partialFirebase, null);
  assert.equal(stateBeforeOtp.emailVerified, true);
  assert.equal(stateBeforeOtp.phoneVerified, false);
  assert.equal(stateBeforeOtp.firebaseClaimsVerified, false);
  assert.equal(stateBeforeOtp.backendSyncedAndVerified, false);
  assert.equal(stateBeforeOtp.needsBackendSync, true);

  const fullFirebase = {
    emailVerified: true,
    phoneNumber: '+919823000111',
  };

  // Even when Firebase verifies both channels, dashboard unlock remains blocked until backend sync succeeds.
  const stateWaitingForBackend = deriveVerificationChannelStatus(fullFirebase, null);
  assert.equal(stateWaitingForBackend.emailVerified, true);
  assert.equal(stateWaitingForBackend.phoneVerified, true);
  assert.equal(stateWaitingForBackend.firebaseClaimsVerified, true);
  assert.equal(stateWaitingForBackend.backendSyncedAndVerified, false);
  assert.equal(stateWaitingForBackend.needsBackendSync, true);

  // Once backend sync succeeds and returns authoritative ADMIN claims, access unlocks.
  const syncedAdmin = makePrincipal({
    role: 'ADMIN',
    email_verified: true,
    phone_verified: true,
  });
  const syncedState = deriveVerificationChannelStatus(fullFirebase, syncedAdmin);
  assert.equal(syncedState.backendSyncedAndVerified, true);
  assert.equal(syncedState.needsBackendSync, false);
  assert.equal(resolvePostAuthDestination(syncedAdmin), '/admin/overview');
});

test('detects when newly confirmed Firebase OTP/email requires re-syncing stale backend claims', () => {
  const staleBackendDriver = makePrincipal({
    role: 'DRIVER',
    email_verified: true,
    phone_verified: false,
    account_verified: false,
  });
  const freshFirebase = {
    emailVerified: true,
    phoneNumber: '+919823000222',
  };

  const pendingSync = deriveVerificationChannelStatus(freshFirebase, staleBackendDriver);
  assert.equal(pendingSync.firebaseClaimsVerified, true);
  assert.equal(pendingSync.backendSyncedAndVerified, false);
  assert.equal(pendingSync.needsBackendSync, true);
});
