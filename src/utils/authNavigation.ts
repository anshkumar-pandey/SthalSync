import type { BackendPrincipal } from '@/types/auth';

const AUTH_GATEWAY_PATHS = ['/login', '/register', '/forgot-password', '/verify-account'];

export function isOperatorPrincipal(principal: BackendPrincipal | null | undefined): boolean {
  if (!principal) return false;
  return (
    principal.role === 'ADMIN' ||
    (principal.role === 'GOV_EMPLOYEE' &&
      principal.employee_verification_status === 'VERIFIED')
  );
}

/**
 * Resolve the authoritative post-authentication destination strictly from
 * backend-verified principal status, role, and verification claims.
 */
export function resolvePostAuthDestination(
  principal: BackendPrincipal,
  fromPath?: string
): string {
  if (!principal.email_verified || !principal.phone_verified) {
    return '/verify-account';
  }
  const canAccessAdmin = isOperatorPrincipal(principal);
  if (
    fromPath &&
    !AUTH_GATEWAY_PATHS.includes(fromPath) &&
    (!fromPath.startsWith('/admin') || canAccessAdmin)
  ) {
    return fromPath;
  }
  return canAccessAdmin ? '/admin/overview' : '/explore';
}

export interface FirebaseClaimSnapshot {
  emailVerified?: boolean | null;
  phoneNumber?: string | null;
}

export interface VerificationChannelStatus {
  emailVerified: boolean;
  phoneVerified: boolean;
  firebaseClaimsVerified: boolean;
  backendSyncedAndVerified: boolean;
  needsBackendSync: boolean;
}

/**
 * Combine live Firebase claims with authoritative backend principal state.
 * Firebase claims let /verify-account remain usable even when prior backend sync failed,
 * while dashboard access requires `backendSyncedAndVerified === true`.
 */
export function deriveVerificationChannelStatus(
  firebaseClaims: FirebaseClaimSnapshot | null | undefined,
  backendUser: BackendPrincipal | null | undefined
): VerificationChannelStatus {
  const firebaseEmailVerified = Boolean(firebaseClaims?.emailVerified);
  const firebasePhoneVerified = Boolean(firebaseClaims?.phoneNumber);

  const emailVerified = backendUser
    ? Boolean(backendUser.email_verified || firebaseEmailVerified)
    : firebaseEmailVerified;
  const phoneVerified = backendUser
    ? Boolean(backendUser.phone_verified || firebasePhoneVerified)
    : firebasePhoneVerified;

  const firebaseClaimsVerified = firebaseEmailVerified && firebasePhoneVerified;
  const backendSyncedAndVerified = Boolean(
    backendUser && backendUser.email_verified && backendUser.phone_verified
  );

  const needsBackendSync =
    !backendUser ||
    (firebaseEmailVerified && !backendUser.email_verified) ||
    (firebasePhoneVerified && !backendUser.phone_verified);

  return {
    emailVerified,
    phoneVerified,
    firebaseClaimsVerified,
    backendSyncedAndVerified,
    needsBackendSync,
  };
}
