import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import { ApiClientError, authApi } from '@/services/apiClient';
import {
  getCurrentFirebaseIdToken,
  getCurrentFirebaseUser,
  isFirebaseClientConfigured,
  loginWithEmailPassword,
  loginWithGooglePopup,
  logoutFromFirebase,
  mapFirebaseAuthError,
  observeFirebaseAuthState,
  registerWithEmailPassword,
  reloadFirebaseUser,
  sendFirebaseEmailVerification,
  sendFirebasePasswordReset,
} from '@/services/firebase';
import type {
  AuthProfileStatus,
  BackendPrincipal,
  BackendUserIdentity,
  EmployeeRegisterPayload,
  ProfileUpdatePayload,
  SessionNoticeType,
} from '@/types/auth';

const SESSION_NOTICE_KEY = 'sthalsync-session-notice';
const SESSION_TERMINATED_KEY = 'sthalsync-session-terminated';

function readStoredSessionNotice(): SessionNoticeType {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_NOTICE_KEY);
    return raw === 'logged_out' || raw === 'expired' ? raw : null;
  } catch {
    return null;
  }
}

function writeStoredSessionNotice(notice: SessionNoticeType): void {
  if (typeof window === 'undefined') return;
  try {
    if (notice) {
      window.sessionStorage.setItem(SESSION_NOTICE_KEY, notice);
    } else {
      window.sessionStorage.removeItem(SESSION_NOTICE_KEY);
    }
  } catch {
    // Ignore restricted storage environments.
  }
}

function readStoredSessionTerminated(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(SESSION_TERMINATED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeStoredSessionTerminated(terminated: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (terminated) {
      window.sessionStorage.setItem(SESSION_TERMINATED_KEY, '1');
    } else {
      window.sessionStorage.removeItem(SESSION_TERMINATED_KEY);
    }
  } catch {
    // Ignore restricted storage environments.
  }
}

function clearAuthBrowserStorage(): void {
  if (typeof window === 'undefined') return;
  const shouldClearKey = (key: string) =>
    key !== 'sthalsync-theme' &&
    key !== SESSION_NOTICE_KEY &&
    key !== SESSION_TERMINATED_KEY &&
    (key.startsWith('firebase:') ||
      key.startsWith('sthalsync-auth') ||
      key.startsWith('sthalsync-admin') ||
      key.startsWith('sthalsync-driver'));

  for (const storage of [window.sessionStorage, window.localStorage]) {
    try {
      const keysToRemove: string[] = [];
      for (let idx = 0; idx < storage.length; idx += 1) {
        const key = storage.key(idx);
        if (key && shouldClearKey(key)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        storage.removeItem(key);
      }
    } catch {
      // Ignore storage access errors.
    }
  }
}

export interface AuthRegisterParams {
  fullName: string;
  email: string;
  mobile?: string;
  password: string;
}

export interface AuthContextValue {
  firebaseUser: User | null;
  backendUser: BackendPrincipal | null;
  profileStatus: AuthProfileStatus;
  loading: boolean;
  isAuthenticated: boolean;
  isProfileRegistered: boolean;
  isAccountVerified: boolean;
  isFirebaseConfigured: boolean;
  authError: string | null;
  retryingBackend: boolean;
  sessionNotice: SessionNoticeType;
  sessionTerminated: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<BackendPrincipal | null>;
  register: (
    params: AuthRegisterParams
  ) => Promise<{ firebaseUser: User; backendUser: BackendPrincipal | null }>;
  loginWithGoogle: (
    rememberMe?: boolean
  ) => Promise<{
    hasProfile: boolean;
    backendUser: BackendPrincipal | null;
    profileStatus: AuthProfileStatus;
  }>;
  completeDriverProfile: (params: {
    fullName: string;
    phoneNumber?: string;
  }) => Promise<BackendPrincipal | null>;
  registerEmployee: (
    params: AuthRegisterParams & Omit<EmployeeRegisterPayload, 'full_name' | 'phone_number'>
  ) => Promise<BackendUserIdentity>;
  completeEmployeeOnboarding: (
    payload: EmployeeRegisterPayload
  ) => Promise<BackendUserIdentity>;
  logout: (options?: { reason?: 'logged_out' | 'expired' }) => Promise<void>;
  revalidateSession: () => Promise<boolean>;
  markSessionExpired: () => void;
  clearSessionNotice: () => void;
  consumeLogoutTransition: () => void;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<BackendPrincipal | null>;
  sendVerificationEmail: () => Promise<void>;
  reloadFirebaseClaims: () => Promise<User | null>;
  reloadAuthSession: () => Promise<BackendPrincipal | null>;
  syncVerification: () => Promise<BackendPrincipal | null>;
  retryBackendVerification: () => Promise<BackendPrincipal | null>;
  preparePhoneOtp: (phoneNumberE164: string) => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  refreshProfile: () => Promise<BackendPrincipal | null>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [backendUser, setBackendUser] = useState<BackendPrincipal | null>(null);
  const [profileStatus, setProfileStatus] = useState<AuthProfileStatus>('idle');
  const [loading, setLoading] = useState<boolean>(isFirebaseClientConfigured);
  const [retryingBackend, setRetryingBackend] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<SessionNoticeType>(() =>
    readStoredSessionNotice()
  );
  const [sessionTerminated, setSessionTerminated] = useState<boolean>(() =>
    readStoredSessionTerminated()
  );

  const syncSeqRef = useRef(0);
  const retryPromiseRef = useRef<Promise<BackendPrincipal | null> | null>(null);
  const justLoggedOutRef = useRef(false);
  const wasAuthenticatedRef = useRef(false);

  const clearSessionMarkers = useCallback(() => {
    justLoggedOutRef.current = false;
    setSessionNotice(null);
    setSessionTerminated(false);
    writeStoredSessionNotice(null);
    writeStoredSessionTerminated(false);
  }, []);

  const markSessionExpired = useCallback(() => {
    if (justLoggedOutRef.current) return;
    setSessionNotice('expired');
    setSessionTerminated(true);
    writeStoredSessionNotice('expired');
    writeStoredSessionTerminated(true);
  }, []);

  const clearSessionNotice = useCallback(() => {
    justLoggedOutRef.current = false;
    setSessionNotice(null);
    writeStoredSessionNotice(null);
  }, []);

  const consumeLogoutTransition = useCallback(() => {
    justLoggedOutRef.current = false;
  }, []);

  const resolveBackendProfile = useCallback(
    async (
      user: User | null,
      options?: {
        forceRefreshToken?: boolean;
        preserveUiOnRetry?: boolean;
      }
    ): Promise<{ principal: BackendPrincipal | null; status: AuthProfileStatus }> => {
      const seq = ++syncSeqRef.current;

      if (!user) {
        setBackendUser(null);
        setProfileStatus('idle');
        setAuthError(null);
        return { principal: null, status: 'idle' };
      }

      if (!options?.preserveUiOnRetry) {
        setProfileStatus('loading');
      }
      try {
        if (options?.forceRefreshToken) {
          await user.reload().catch(() => undefined);
        }
        const token = await user.getIdToken(Boolean(options?.forceRefreshToken));
        const principal = options?.forceRefreshToken
          ? await authApi.syncVerificationStatus(token)
          : await authApi.getCurrentPrincipal(token);
        if (syncSeqRef.current !== seq) return { principal, status: 'ready' };
        setFirebaseUser(getCurrentFirebaseUser() ?? user);
        setBackendUser(principal);
        setProfileStatus('ready');
        setAuthError(null);
        return { principal, status: 'ready' };
      } catch (err) {
        if (syncSeqRef.current !== seq) return { principal: null, status: 'error' };

        setBackendUser(null);
        if (err instanceof ApiClientError) {
          if (err.status === 403 && err.code === 'PROFILE_NOT_REGISTERED') {
            // Firebase session exists without a SthalSync DB profile; never auto-provision.
            setProfileStatus('missing_profile');
            setAuthError(null);
            return { principal: null, status: 'missing_profile' };
          }
          if (err.status === 403 && err.code === 'ACCOUNT_DISABLED') {
            setProfileStatus('disabled');
            setAuthError(err.message);
            return { principal: null, status: 'disabled' };
          }
          setProfileStatus('error');
          setAuthError(err.message);
          return { principal: null, status: 'error' };
        }

        setProfileStatus('error');
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to synchronize SthalSync user profile.'
        );
        return { principal: null, status: 'error' };
      }
    },
    []
  );

  const syncBackendProfile = useCallback(
    async (user: User | null): Promise<BackendPrincipal | null> => {
      const { principal } = await resolveBackendProfile(user);
      return principal;
    },
    [resolveBackendProfile]
  );

  useEffect(() => {
    let active = true;

    const unsubscribe = observeFirebaseAuthState(async (nextUser) => {
      if (!active) return;
      if (nextUser) {
        wasAuthenticatedRef.current = true;
        clearSessionMarkers();
      } else if (wasAuthenticatedRef.current && !justLoggedOutRef.current) {
        markSessionExpired();
        wasAuthenticatedRef.current = false;
      } else {
        wasAuthenticatedRef.current = false;
      }
      setFirebaseUser(nextUser);
      await syncBackendProfile(nextUser);
      if (active) {
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [clearSessionMarkers, markSessionExpired, syncBackendProfile]);

  const login = useCallback(
    async (
      email: string,
      password: string,
      rememberMe = false
    ): Promise<BackendPrincipal | null> => {
      setAuthError(null);
      clearSessionMarkers();
      try {
        const user = await loginWithEmailPassword(email, password, rememberMe);
        wasAuthenticatedRef.current = true;
        setFirebaseUser(user);
        return await syncBackendProfile(user);
      } catch (err) {
        const message = mapFirebaseAuthError(err);
        setAuthError(message);
        throw new Error(message);
      }
    },
    [clearSessionMarkers, syncBackendProfile]
  );

  const register = useCallback(
    async ({
      fullName,
      email,
      mobile,
      password,
    }: AuthRegisterParams): Promise<{
      firebaseUser: User;
      backendUser: BackendPrincipal | null;
    }> => {
      setAuthError(null);
      clearSessionMarkers();
      let createdUser: User;
      try {
        createdUser = await registerWithEmailPassword(email, password, fullName);
        wasAuthenticatedRef.current = true;
        setFirebaseUser(createdUser);
      } catch (err) {
        const message = mapFirebaseAuthError(err);
        setAuthError(message);
        throw new Error(message);
      }

      try {
        const token = await createdUser.getIdToken();
        await authApi.registerDriver(
          {
            full_name: fullName.trim(),
            phone_number: mobile?.trim() || undefined,
          },
          token
        );
        try {
          await sendFirebaseEmailVerification();
        } catch {
          // Verification screen allows immediate Resend if initial send hits transient throttling.
        }
        const principal = await syncBackendProfile(createdUser);
        return { firebaseUser: createdUser, backendUser: principal };
      } catch (err) {
        await syncBackendProfile(createdUser);
        const message =
          err instanceof Error
            ? `Firebase account created, but SthalSync database profile registration failed: ${err.message}`
            : 'Firebase account created, but backend profile registration failed.';
        setAuthError(message);
        throw new Error(message);
      }
    },
    [syncBackendProfile]
  );

  const loginWithGoogle = useCallback(
    async (
      rememberMe = true
    ): Promise<{
      hasProfile: boolean;
      backendUser: BackendPrincipal | null;
      profileStatus: AuthProfileStatus;
    }> => {
      setAuthError(null);
      clearSessionMarkers();
      try {
        const user = await loginWithGooglePopup(rememberMe);
        wasAuthenticatedRef.current = true;
        setFirebaseUser(user);
        const { principal, status } = await resolveBackendProfile(user);
        return { hasProfile: Boolean(principal), backendUser: principal, profileStatus: status };
      } catch (err) {
        const message = mapFirebaseAuthError(err);
        setAuthError(message);
        throw new Error(message);
      }
    },
    [clearSessionMarkers, resolveBackendProfile]
  );

  const completeDriverProfile = useCallback(
    async ({
      fullName,
      phoneNumber,
    }: {
      fullName: string;
      phoneNumber?: string;
    }): Promise<BackendPrincipal | null> => {
      if (!firebaseUser) {
        throw new Error('Sign in with Firebase before completing SthalSync profile registration.');
      }
      setAuthError(null);
      const token = await firebaseUser.getIdToken();
      await authApi.registerDriver(
        {
          full_name: fullName.trim(),
          phone_number: phoneNumber?.trim() || undefined,
        },
        token
      );
      return await syncBackendProfile(firebaseUser);
    },
    [firebaseUser, syncBackendProfile]
  );

  const completeEmployeeOnboarding = useCallback(
    async (payload: EmployeeRegisterPayload): Promise<BackendUserIdentity> => {
      if (!firebaseUser) {
        throw new Error('Sign in with Firebase before submitting employee onboarding.');
      }
      setAuthError(null);
      const token = await firebaseUser.getIdToken();
      const created = await authApi.registerEmployee(payload, token);
      await syncBackendProfile(firebaseUser);
      return created;
    },
    [firebaseUser, syncBackendProfile]
  );

  const registerEmployee = useCallback(
    async (
      params: AuthRegisterParams & Omit<EmployeeRegisterPayload, 'full_name' | 'phone_number'>
    ): Promise<BackendUserIdentity> => {
      setAuthError(null);
      clearSessionMarkers();
      let createdUser: User;
      try {
        createdUser = await registerWithEmailPassword(
          params.email,
          params.password,
          params.fullName
        );
        wasAuthenticatedRef.current = true;
        setFirebaseUser(createdUser);
      } catch (err) {
        const message = mapFirebaseAuthError(err);
        setAuthError(message);
        throw new Error(message);
      }

      try {
        const token = await createdUser.getIdToken();
        const created = await authApi.registerEmployee(
          {
            full_name: params.fullName.trim(),
            phone_number: params.mobile?.trim() || undefined,
            invite_code: params.invite_code,
            employee_code: params.employee_code,
            department_name: params.department_name,
            designation: params.designation,
            consent_acknowledged: params.consent_acknowledged,
          },
          token
        );
        try {
          await sendFirebaseEmailVerification();
        } catch {
          // Verification screen allows immediate Resend if initial send hits transient throttling.
        }
        await syncBackendProfile(createdUser);
        return created;
      } catch (err) {
        await syncBackendProfile(createdUser);
        const message =
          err instanceof Error
            ? `Firebase account created, but employee onboarding failed: ${err.message}`
            : 'Firebase account created, but employee onboarding failed.';
        setAuthError(message);
        throw new Error(message);
      }
    },
    [clearSessionMarkers, syncBackendProfile]
  );

  const logout = useCallback(
    async (options?: { reason?: 'logged_out' | 'expired' }) => {
      const reason = options?.reason ?? 'logged_out';
      syncSeqRef.current += 1;
      retryPromiseRef.current = null;
      justLoggedOutRef.current = reason === 'logged_out';
      wasAuthenticatedRef.current = false;

      setRetryingBackend(false);
      setAuthError(null);
      setFirebaseUser(null);
      setBackendUser(null);
      setProfileStatus('idle');
      setSessionNotice(reason);
      setSessionTerminated(true);
      writeStoredSessionNotice(reason);
      writeStoredSessionTerminated(true);

      try {
        await logoutFromFirebase();
      } finally {
        clearAuthBrowserStorage();
      }
    },
    []
  );

  const revalidateSession = useCallback(async (): Promise<boolean> => {
    const currentUser = getCurrentFirebaseUser();
    if (!currentUser || readStoredSessionTerminated()) {
      syncSeqRef.current += 1;
      wasAuthenticatedRef.current = false;
      setFirebaseUser(null);
      setBackendUser(null);
      setProfileStatus('idle');
      if (!justLoggedOutRef.current && (readStoredSessionTerminated() || currentUser === null)) {
        markSessionExpired();
      }
      return false;
    }

    try {
      const freshToken = await getCurrentFirebaseIdToken(true);
      if (!freshToken) {
        await logout({ reason: 'expired' });
        return false;
      }
    } catch {
      await logout({ reason: 'expired' });
      return false;
    }

    setFirebaseUser(currentUser);
    await syncBackendProfile(currentUser);
    return true;
  }, [logout, markSessionExpired, syncBackendProfile]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorageChange = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      if (event.key?.startsWith('firebase:authUser:') && event.newValue === null) {
        void revalidateSession();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [revalidateSession]);

  const resetPassword = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendFirebasePasswordReset(email);
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const updateProfile = useCallback(
    async (payload: ProfileUpdatePayload): Promise<BackendPrincipal | null> => {
      if (!firebaseUser) {
        throw new Error('Sign in before updating your profile.');
      }
      setAuthError(null);
      await authApi.updateProfile(payload);
      return await syncBackendProfile(firebaseUser);
    },
    [firebaseUser, syncBackendProfile]
  );

  const sendVerificationEmail = useCallback(async () => {
    setAuthError(null);
    try {
      await sendFirebaseEmailVerification();
    } catch (err) {
      const message = mapFirebaseAuthError(err);
      throw new Error(message);
    }
  }, []);

  const reloadFirebaseClaims = useCallback(async (): Promise<User | null> => {
    try {
      const refreshed = await reloadFirebaseUser();
      if (refreshed) {
        setFirebaseUser(refreshed);
        return refreshed;
      }
    } catch {
      // Preserve existing authenticated Firebase user when reload hits transient connectivity issues.
    }
    const fallback = getCurrentFirebaseUser();
    setFirebaseUser(fallback);
    return fallback;
  }, []);

  const syncVerification = useCallback(async (): Promise<BackendPrincipal | null> => {
    const activeUser = getCurrentFirebaseUser();
    if (!activeUser) return null;
    const seq = ++syncSeqRef.current;
    try {
      await activeUser.reload().catch(() => undefined);
      const freshToken = await activeUser.getIdToken(true);
      const principal = await authApi.syncVerificationStatus(freshToken);
      if (syncSeqRef.current === seq) {
        setFirebaseUser(getCurrentFirebaseUser() ?? activeUser);
        setBackendUser(principal);
        setProfileStatus('ready');
        setAuthError(null);
      }
      return principal;
    } catch (err) {
      if (syncSeqRef.current === seq) {
        if (err instanceof ApiClientError) {
          if (err.status === 403 && err.code === 'PROFILE_NOT_REGISTERED') {
            setBackendUser(null);
            setProfileStatus('missing_profile');
            setAuthError(null);
            throw err;
          }
          if (err.status === 403 && err.code === 'ACCOUNT_DISABLED') {
            setBackendUser(null);
            setProfileStatus('disabled');
            setAuthError(err.message);
            throw err;
          }
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to synchronize verification claims with backend.';
        setAuthError(message);
      }
      if (err instanceof Error) {
        throw err;
      }
      throw new Error('Unable to synchronize verification claims with backend.');
    }
  }, []);

  const retryBackendVerification = useCallback(async (): Promise<BackendPrincipal | null> => {
    if (retryPromiseRef.current) {
      return retryPromiseRef.current;
    }
    const activeUser = getCurrentFirebaseUser() ?? firebaseUser;
    if (!activeUser) {
      setBackendUser(null);
      setProfileStatus('idle');
      return null;
    }

    const promise = (async () => {
      setRetryingBackend(true);
      try {
        const { principal } = await resolveBackendProfile(activeUser, {
          forceRefreshToken: true,
          preserveUiOnRetry: true,
        });
        return principal;
      } finally {
        retryPromiseRef.current = null;
        setRetryingBackend(false);
      }
    })();

    retryPromiseRef.current = promise;
    return promise;
  }, [firebaseUser, resolveBackendProfile]);

  const preparePhoneOtp = useCallback(async (phoneNumberE164: string): Promise<void> => {
    const activeUser = getCurrentFirebaseUser();
    if (!activeUser) {
      throw new Error('Sign in before initiating mobile OTP verification.');
    }
    const token = await activeUser.getIdToken();
    await authApi.preparePhoneVerification(phoneNumberE164, token);
  }, []);

  const reloadAuthSession = useCallback(async (): Promise<BackendPrincipal | null> => {
    const refreshed = await reloadFirebaseUser();
    if (!refreshed) return null;
    setFirebaseUser(refreshed);
    const seq = ++syncSeqRef.current;
    try {
      const freshToken = await refreshed.getIdToken(true);
      const principal = await authApi.syncVerificationStatus(freshToken);
      if (syncSeqRef.current === seq) {
        setBackendUser(principal);
        setProfileStatus('ready');
        setAuthError(null);
      }
      return principal;
    } catch (err) {
      if (syncSeqRef.current === seq) {
        if (err instanceof ApiClientError && err.status === 403 && err.code === 'PROFILE_NOT_REGISTERED') {
          setBackendUser(null);
          setProfileStatus('missing_profile');
          setAuthError(null);
        } else if (err instanceof ApiClientError && err.status === 403 && err.code === 'ACCOUNT_DISABLED') {
          setBackendUser(null);
          setProfileStatus('disabled');
          setAuthError(err.message);
        } else {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Unable to synchronize verification claims with backend.'
          );
        }
      }
      if (err instanceof Error) {
        throw err;
      }
      throw new Error('Unable to synchronize verification claims with backend.');
    }
  }, []);

  const getIdToken = useCallback(async (forceRefresh = false) => {
    return getCurrentFirebaseIdToken(forceRefresh);
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeUser = getCurrentFirebaseUser() ?? firebaseUser;
    return syncBackendProfile(activeUser);
  }, [firebaseUser, syncBackendProfile]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      backendUser,
      profileStatus,
      loading,
      isAuthenticated: Boolean(firebaseUser),
      isProfileRegistered: Boolean(firebaseUser && backendUser),
      isAccountVerified: Boolean(
        firebaseUser && backendUser?.email_verified && backendUser?.phone_verified
      ),
      isFirebaseConfigured: isFirebaseClientConfigured,
      authError,
      retryingBackend,
      sessionNotice,
      sessionTerminated,
      login,
      register,
      loginWithGoogle,
      completeDriverProfile,
      registerEmployee,
      completeEmployeeOnboarding,
      logout,
      revalidateSession,
      markSessionExpired,
      clearSessionNotice,
      consumeLogoutTransition,
      resetPassword,
      updateProfile,
      sendVerificationEmail,
      reloadFirebaseClaims,
      reloadAuthSession,
      syncVerification,
      retryBackendVerification,
      preparePhoneOtp,
      getIdToken,
      refreshProfile,
      clearAuthError,
    }),
    [
      firebaseUser,
      backendUser,
      profileStatus,
      loading,
      authError,
      retryingBackend,
      sessionNotice,
      sessionTerminated,
      login,
      register,
      loginWithGoogle,
      completeDriverProfile,
      registerEmployee,
      completeEmployeeOnboarding,
      logout,
      revalidateSession,
      markSessionExpired,
      clearSessionNotice,
      consumeLogoutTransition,
      resetPassword,
      updateProfile,
      sendVerificationEmail,
      reloadFirebaseClaims,
      reloadAuthSession,
      syncVerification,
      retryBackendVerification,
      preparePhoneOtp,
      getIdToken,
      refreshProfile,
      clearAuthError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
