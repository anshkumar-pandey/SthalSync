import { FirebaseError, getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getIdToken,
  GoogleAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  PhoneAuthProvider,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePhoneNumber,
  updateProfile,
  type Auth,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  PhoneRecaptchaManager,
  RecaptchaLifecycleAbortedError,
  type PhoneRecaptchaEvents,
} from './phoneRecaptchaManager';

export { RecaptchaLifecycleAbortedError };

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() ?? '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || undefined,
};

export const isFirebaseClientConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

function ensureFirebaseAuth(): Auth {
  if (!isFirebaseClientConfigured) {
    throw new Error(
      'Firebase client environment variables (VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID) are missing.'
    );
  }
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
  }
  return cachedAuth;
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function configureAuthPersistence(rememberMe: boolean): Promise<void> {
  const auth = ensureFirebaseAuth();
  await setPersistence(
    auth,
    rememberMe ? browserLocalPersistence : browserSessionPersistence
  );
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const auth = ensureFirebaseAuth();
  await setPersistence(auth, browserSessionPersistence);
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName?.trim()) {
    await updateProfile(credential.user, { displayName: displayName.trim() });
  }
  return credential.user;
}

export async function loginWithEmailPassword(
  email: string,
  password: string,
  rememberMe = false
): Promise<User> {
  const auth = ensureFirebaseAuth();
  await configureAuthPersistence(rememberMe);
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function loginWithGooglePopup(rememberMe = true): Promise<User> {
  const auth = ensureFirebaseAuth();
  await configureAuthPersistence(rememberMe);
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const auth = ensureFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutFromFirebase(): Promise<void> {
  clearAllPhoneRecaptchaVerifiers();
  if (!isFirebaseClientConfigured) return;
  const auth = ensureFirebaseAuth();
  await signOut(auth);
}

export function observeFirebaseAuthState(
  callback: (user: User | null) => void
): Unsubscribe {
  if (!isFirebaseClientConfigured) {
    callback(null);
    return () => {};
  }
  const auth = ensureFirebaseAuth();
  return onAuthStateChanged(auth, callback);
}

export function getCurrentFirebaseUser(): User | null {
  if (!isFirebaseClientConfigured) return null;
  const auth = ensureFirebaseAuth();
  return auth.currentUser;
}

export async function getCurrentFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (!isFirebaseClientConfigured) return null;
  const auth = ensureFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return null;
  return getIdToken(user, forceRefresh);
}

export async function sendFirebaseEmailVerification(): Promise<void> {
  const auth = ensureFirebaseAuth();
  if (!auth.currentUser) {
    throw new Error('Sign in before requesting an email verification link.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadFirebaseUser(): Promise<User | null> {
  if (!isFirebaseClientConfigured) return null;
  const auth = ensureFirebaseAuth();
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  await getIdToken(auth.currentUser, true);
  return auth.currentUser;
}

const phoneRecaptchaManager = new PhoneRecaptchaManager((slotElement, options) => {
  const auth = ensureFirebaseAuth();
  return new RecaptchaVerifier(auth, slotElement, {
    size: options.size,
    'expired-callback': () => options.onExpired(),
    'error-callback': (err?: unknown) => options.onError(err),
  });
});

export async function ensurePhoneRecaptchaVerifier(
  hostElement: HTMLElement,
  events?: PhoneRecaptchaEvents
): Promise<RecaptchaVerifier> {
  const verifier = await phoneRecaptchaManager.ensureVerifier(hostElement, events);
  return verifier as RecaptchaVerifier;
}

export function clearPhoneRecaptchaVerifierForHost(
  hostElement: HTMLElement | null
): void {
  phoneRecaptchaManager.disposeForHost(hostElement);
}

export function invalidatePhoneRecaptchaVerifierForHost(
  hostElement: HTMLElement | null
): void {
  phoneRecaptchaManager.invalidateForHost(hostElement);
}

export function clearAllPhoneRecaptchaVerifiers(): void {
  phoneRecaptchaManager.disposeAll();
}

export function isRecaptchaRecoverableError(error: unknown): boolean {
  if (error instanceof FirebaseError) {
    return (
      error.code === 'auth/captcha-check-failed' ||
      error.code === 'auth/missing-app-credential' ||
      error.code === 'auth/invalid-app-credential' ||
      error.code === 'auth/app-not-authorized' ||
      error.code === 'auth/unauthorized-domain' ||
      error.code === 'auth/timeout' ||
      error.code === 'auth/internal-error'
    );
  }
  if (error instanceof Error) {
    return /reCAPTCHA has already been rendered|reCAPTCHA.*expired|grecaptcha/i.test(
      error.message
    );
  }
  return false;
}

export async function startFirebasePhoneOtp(
  phoneNumberE164: string,
  verifier: RecaptchaVerifier
): Promise<string> {
  const auth = ensureFirebaseAuth();
  if (!auth.currentUser) {
    throw new Error('Sign in before initiating mobile OTP verification.');
  }
  const provider = new PhoneAuthProvider(auth);
  return provider.verifyPhoneNumber(phoneNumberE164, verifier);
}

export async function confirmFirebasePhoneOtp(
  verificationId: string,
  otpCode: string
): Promise<User> {
  const auth = ensureFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in before confirming mobile OTP verification.');
  }
  const credential = PhoneAuthProvider.credential(verificationId, otpCode.trim());
  const hasLinkedPhone = user.providerData.some(
    (info) => info.providerId === PhoneAuthProvider.PROVIDER_ID
  );
  if (hasLinkedPhone) {
    await updatePhoneNumber(user, credential);
  } else {
    await linkWithCredential(user, credential);
  }
  await user.reload();
  await getIdToken(user, true);
  return user;
}

export function mapFirebaseAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email address or password. Please check your credentials and try again.';
      case 'auth/email-already-in-use':
        return 'An account with this email address already exists. Sign in or reset your password.';
      case 'auth/invalid-email':
        return 'The email address format is invalid.';
      case 'auth/weak-password':
        return 'Password is too weak. Choose a stronger password (at least 8 characters with letters and numbers).';
      case 'auth/too-many-requests':
        return 'Too many authentication or OTP attempts. Please wait before trying again.';
      case 'auth/popup-closed-by-user':
        return 'Google sign-in window was closed before completing authentication.';
      case 'auth/popup-blocked':
        return 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
      case 'auth/account-exists-with-different-credential':
        return 'An account already exists with this email using a different sign-in method.';
      case 'auth/network-request-failed':
        return 'Network error communicating with Firebase Authentication. Check your connection.';
      case 'auth/user-disabled':
        return 'This Firebase account has been disabled.';
      case 'auth/invalid-verification-code':
      case 'auth/missing-verification-code':
        return 'Incorrect verification code. Enter the exact 6-digit OTP sent to your mobile number or configured Firebase test number.';
      case 'auth/code-expired':
      case 'auth/session-expired':
        return 'This OTP code has expired. Click Resend OTP to request a new verification code.';
      case 'auth/credential-already-in-use':
        return 'This mobile number is already verified with another SthalSync account.';
      case 'auth/invalid-phone-number':
      case 'auth/missing-phone-number':
        return 'Invalid mobile number format. Include your country code in E.164 format (for example, +91 98230 00000).';
      case 'auth/missing-app-credential':
      case 'auth/captcha-check-failed':
      case 'auth/invalid-app-credential':
        return 'Firebase reCAPTCHA verification failed. Check that this domain is authorized in Firebase Console and try sending the OTP again.';
      case 'auth/app-not-authorized':
      case 'auth/unauthorized-domain':
        return 'This domain is not authorized for Firebase Phone Authentication. Verify Authorized domains in Firebase Console and retry.';
      case 'auth/timeout':
        return 'reCAPTCHA verification expired before completing. Click Send Verification OTP to start a fresh check.';
      case 'auth/internal-error':
        return 'Unable to initialize Firebase reCAPTCHA security check. Check your connection or browser content blockers and try again.';
      case 'auth/operation-not-allowed':
        return 'Phone authentication is disabled in Firebase Console. Enable the Phone sign-in provider to send OTPs.';
      case 'auth/billing-not-enabled':
        return 'Firebase SMS delivery requires billing for live numbers, or an exact E.164 match under Firebase Console Test Phone Numbers (for example, +918208875189).';
      case 'auth/quota-exceeded':
        return 'Firebase SMS quota exceeded for this project. Try again later or use an exact Firebase Console Test Phone Number.';
      case 'auth/requires-recent-login':
        return 'For your security, sign out and sign back in before changing your verified mobile number.';
      default:
        return error.message || 'Authentication request failed.';
    }
  }
  if (error instanceof Error) {
    if (/reCAPTCHA has already been rendered/i.test(error.message)) {
      return 'Verification security widget was reset cleanly. Click Send Verification OTP to try again.';
    }
    if (/reCAPTCHA.*expired/i.test(error.message)) {
      return 'reCAPTCHA verification expired. Click Send Verification OTP to try again.';
    }
    if (/failed to fetch|networkerror/i.test(error.message)) {
      return 'Network error while contacting verification services. Check your connection and try again.';
    }
    return error.message;
  }
  return 'An unexpected authentication error occurred.';
}
