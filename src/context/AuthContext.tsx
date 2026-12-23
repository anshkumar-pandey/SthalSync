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
} from '@/types/auth';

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
  isFirebaseConfigured: boolean;
  authError: string | null;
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
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<BackendPrincipal | null>;
  sendVerificationEmail: () => Promise<void>;
  reloadAuthSession: () => Promise<BackendPrincipal | null>;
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
  const [authError, setAuthError] = useState<string | null>(null);

  const syncSeqRef = useRef(0);

  const resolveBackendProfile = useCallback(
    async (
      user: User | null
    ): Promise<{ principal: BackendPrincipal | null; status: AuthProfileStatus }> => {
      const seq = ++syncSeqRef.current;

      if (!user) {
        setBackendUser(null);
        setProfileStatus('idle');
        setAuthError(null);
        return { principal: null, status: 'idle' };
      }

      setProfileStatus('loading');
      try {
        const token = await user.getIdToken();
        const principal = await authApi.getCurrentPrincipal(token);
        if (syncSeqRef.current !== seq) return { principal, status: 'ready' };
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
  }, [syncBackendProfile]);

  const login = useCallback(
    async (
      email: string,
      password: string,
      rememberMe = false
    ): Promise<BackendPrincipal | null> => {
      setAuthError(null);
      try {
        const user = await loginWithEmailPassword(email, password, rememberMe);
        setFirebaseUser(user);
        return await syncBackendProfile(user);
      } catch (err) {
        const message = mapFirebaseAuthError(err);
        setAuthError(message);
        throw new Error(message);
      }
    },
    [syncBackendProfile]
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
      let createdUser: User;
      try {
        createdUser = await registerWithEmailPassword(email, password, fullName);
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
      try {
        const user = await loginWithGooglePopup(rememberMe);
        setFirebaseUser(user);
        const { principal, status } = await resolveBackendProfile(user);
        return { hasProfile: Boolean(principal), backendUser: principal, profileStatus: status };
      } catch (err) {
        const message = mapFirebaseAuthError(err);
        setAuthError(message);
        throw new Error(message);
      }
    },
    [resolveBackendProfile]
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
      let createdUser: User;
      try {
        createdUser = await registerWithEmailPassword(
          params.email,
          params.password,
          params.fullName
        );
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
    [syncBackendProfile]
  );

  const logout = useCallback(async () => {
    setAuthError(null);
    await logoutFromFirebase();
    syncSeqRef.current += 1;
    setFirebaseUser(null);
    setBackendUser(null);
    setProfileStatus('idle');
  }, []);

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

  const reloadAuthSession = useCallback(async (): Promise<BackendPrincipal | null> => {
    const refreshed = await reloadFirebaseUser();
    if (!refreshed) return null;
    setFirebaseUser(refreshed);
    return await syncBackendProfile(refreshed);
  }, [syncBackendProfile]);

  const getIdToken = useCallback(async (forceRefresh = false) => {
    return getCurrentFirebaseIdToken(forceRefresh);
  }, []);

  const refreshProfile = useCallback(async () => {
    return syncBackendProfile(firebaseUser);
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
      isFirebaseConfigured: isFirebaseClientConfigured,
      authError,
      login,
      register,
      loginWithGoogle,
      completeDriverProfile,
      registerEmployee,
      completeEmployeeOnboarding,
      logout,
      resetPassword,
      updateProfile,
      sendVerificationEmail,
      reloadAuthSession,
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
      login,
      register,
      loginWithGoogle,
      completeDriverProfile,
      registerEmployee,
      completeEmployeeOnboarding,
      logout,
      resetPassword,
      updateProfile,
      sendVerificationEmail,
      reloadAuthSession,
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
