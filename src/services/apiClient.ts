import { getCurrentFirebaseIdToken } from '@/services/firebase';
import type {
  BackendPrincipal,
  BackendUserIdentity,
  DriverRegisterPayload,
  EmployeeRegisterPayload,
  PhoneVerificationPrepareResponse,
  ProfileUpdatePayload,
} from '@/types/auth';

const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000/api/v1';
const DEFAULT_REQUEST_TIMEOUT_MS = 25_000;

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

export interface BackendErrorDetail {
  loc?: Array<string | number>;
  msg?: string;
  type?: string;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly path: string;
  readonly details?: BackendErrorDetail[] | Record<string, unknown>;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    path: string;
    details?: BackendErrorDetail[] | Record<string, unknown>;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.status = params.status;
    this.code = params.code;
    this.path = params.path;
    this.details = params.details;
  }
}

const DEFAULT_STATUS_MESSAGES: Record<number, { code: string; message: string }> = {
  400: { code: 'BAD_REQUEST', message: 'The request could not be processed.' },
  401: { code: 'AUTHENTICATION_REQUIRED', message: 'Authentication is required or your session expired.' },
  403: { code: 'FORBIDDEN', message: 'You do not have permission to perform this action.' },
  404: { code: 'NOT_FOUND', message: 'The requested resource was not found.' },
  409: { code: 'CONFLICT', message: 'This operation conflicts with existing server state.' },
  422: { code: 'VALIDATION_ERROR', message: 'Submitted data failed server validation.' },
  429: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests. Please wait and try again.' },
  500: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected server error occurred.' },
  503: { code: 'SERVICE_UNAVAILABLE', message: 'Backend service or database is currently unavailable.' },
};

async function parseErrorResponse(
  response: Response,
  requestPath: string
): Promise<ApiClientError> {
  const fallback = DEFAULT_STATUS_MESSAGES[response.status] ?? {
    code: `HTTP_${response.status}`,
    message: `Request failed with status ${response.status}.`,
  };

  try {
    const raw = (await response.json()) as {
      error?: {
        code?: string;
        message?: string;
        path?: string;
        details?: BackendErrorDetail[] | Record<string, unknown>;
      };
      detail?: string | BackendErrorDetail[];
    };

    if (raw?.error) {
      return new ApiClientError({
        status: response.status,
        code: raw.error.code || fallback.code,
        message: raw.error.message || fallback.message,
        path: raw.error.path || requestPath,
        details: raw.error.details,
      });
    }

    if (typeof raw?.detail === 'string') {
      return new ApiClientError({
        status: response.status,
        code: fallback.code,
        message: raw.detail,
        path: requestPath,
      });
    }
  } catch {
    // Non-JSON error body; fall through to normalized status fallback.
  }

  return new ApiClientError({
    status: response.status,
    code: fallback.code,
    message: fallback.message,
    path: requestPath,
  });
}

export interface ApiRequestOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
  requireAuth?: boolean;
  explicitToken?: string;
  timeoutMs?: number;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  normalizedPath: string,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = globalThis.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiClientError({
        status: 503,
        code: 'NETWORK_TIMEOUT',
        message: `Backend verification request to ${API_BASE_URL} timed out. If the Render service is waking from idle, wait a moment and retry.`,
        path: normalizedPath,
      });
    }
    if (err instanceof DOMException && err.name === 'AbortError' && externalSignal?.aborted) {
      throw err;
    }
    throw new ApiClientError({
      status: 503,
      code: 'NETWORK_UNAVAILABLE',
      message: `Unable to reach the SthalSync backend API (${API_BASE_URL}). Verify the backend service is running and reachable from this origin.`,
      path: normalizedPath,
    });
  } finally {
    globalThis.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function apiRequest<TResponse>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<TResponse> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;
  const {
    requireAuth = true,
    explicitToken,
    headers = {},
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    ...fetchInit
  } = options;

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  if (fetchInit.body !== undefined && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const token = explicitToken ?? (await getCurrentFirebaseIdToken());
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  } else if (requireAuth) {
    throw new ApiClientError({
      status: 401,
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Authentication token is missing. Please sign in to continue.',
      path: normalizedPath,
    });
  }

  let response = await fetchWithTimeout(
    url,
    {
      ...fetchInit,
      headers: requestHeaders,
    },
    normalizedPath,
    timeoutMs
  );

  // If Firebase token expired right before request, refresh once and retry
  if (response.status === 401 && requireAuth && !explicitToken) {
    const refreshedToken = await getCurrentFirebaseIdToken(true);
    if (refreshedToken) {
      response = await fetchWithTimeout(
        url,
        {
          ...fetchInit,
          headers: {
            ...requestHeaders,
            Authorization: `Bearer ${refreshedToken}`,
          },
        },
        normalizedPath,
        timeoutMs
      );
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response, normalizedPath);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  return (await response.json()) as TResponse;
}

export const authApi = {
  getCurrentPrincipal: (explicitToken?: string) =>
    apiRequest<BackendPrincipal>('/auth/me', {
      method: 'GET',
      requireAuth: true,
      explicitToken,
    }),

  registerDriver: (payload: DriverRegisterPayload, explicitToken?: string) =>
    apiRequest<BackendUserIdentity>('/auth/register/driver', {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
      explicitToken,
    }),

  registerEmployee: (payload: EmployeeRegisterPayload, explicitToken?: string) =>
    apiRequest<BackendUserIdentity>('/auth/register/employee', {
      method: 'POST',
      body: JSON.stringify(payload),
      requireAuth: true,
      explicitToken,
    }),

  updateProfile: (payload: ProfileUpdatePayload) =>
    apiRequest<BackendUserIdentity>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
      requireAuth: true,
    }),

  syncVerificationStatus: (explicitToken?: string) =>
    apiRequest<BackendPrincipal>('/auth/verification/sync', {
      method: 'POST',
      requireAuth: true,
      explicitToken,
    }),

  preparePhoneVerification: (phoneNumber: string, explicitToken?: string) =>
    apiRequest<PhoneVerificationPrepareResponse>('/auth/verification/phone/prepare', {
      method: 'POST',
      body: JSON.stringify({ phone_number: phoneNumber }),
      requireAuth: true,
      explicitToken,
    }),
};
