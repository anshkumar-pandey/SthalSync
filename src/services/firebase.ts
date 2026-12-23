import { FirebaseError, getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getIdToken,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type Unsubscribe,
  type User,
} from 'firebase/auth';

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
        return 'Too many authentication attempts. Please wait a moment before trying again.';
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
      default:
        return error.message || 'Authentication request failed.';
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected authentication error occurred.';
}
