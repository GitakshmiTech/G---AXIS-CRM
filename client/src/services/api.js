//===========================================================================================
//    CENTRALIZED API CLIENT SERVICE
//    - Resolves base URL from API_BASE_URL (VITE_API_BASE_URL / http://localhost:5000/api)
//    - Automatically injects Bearer accessToken from localStorage on every request
//    - Supports query params, FormData uploads, AbortSignal, blob downloads, and 401 cleanup
//===========================================================================================

import { API_BASE_URL } from '../config/api.config';

export const getAuthToken = () => {
  try {
    return localStorage.getItem('accessToken') || '';
  } catch {
    return '';
  }
};

const buildQueryString = (params = {}) => {
  if (!params || typeof params !== 'object') return '';
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && val !== ''
  );
  if (entries.length === 0) return '';
  const searchParams = new URLSearchParams();
  entries.forEach(([key, val]) => searchParams.append(key, String(val)));
  return `?${searchParams.toString()}`;
};

const clearAuthStorageOnUnauthorized = () => {
  try {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('gcrm_role');
    localStorage.removeItem('gcrm_user');
    localStorage.removeItem('gcrm_token');
    localStorage.removeItem('gcrm_auth');
    sessionStorage.removeItem('last_login_type');
  } catch {
    // Ignore storage cleanup errors
  }
};

export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    body,
    params,
    signal,
    responseType = 'json',
    headers: customHeaders = {},
  } = options;

  const cleanPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const query = buildQueryString(params);
  const url = `${API_BASE_URL}${cleanPath}${query}`;

  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers = {
    Accept: responseType === 'blob' ? '*/*' : 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(!isFormData && body !== undefined && body !== null ? { 'Content-Type': 'application/json' } : {}),
    ...customHeaders,
  };

  const response = await fetch(url, {
    method,
    headers,
    signal,
    body:
      body === undefined || body === null
        ? undefined
        : isFormData || typeof body === 'string'
        ? body
        : JSON.stringify(body),
  });

  // Handle 401 – token expired or invalid
  if (response.status === 401) {
    clearAuthStorageOnUnauthorized();
    if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
      window.location.href = '/login';
    }
    const authError = new Error('Session expired. Please sign in again.');
    authError.status = 401;
    throw authError;
  }

  if (responseType === 'blob' && response.ok) {
    return response.blob();
  }

  let payload;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => ({}));
  } else {
    const text = await response.text().catch(() => '');
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = { message: text || response.statusText };
    }
  }

  if (!response.ok || (payload && payload.success === false)) {
    const normalizedErrors = Array.isArray(payload?.errors)
      ? payload.errors
      : Array.isArray(payload?.error)
      ? payload.error
      : [];

    const errorDetail =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error.trim()
        : '';

    const message =
      errorDetail && (!payload?.message || payload.message.startsWith('Failed to'))
        ? errorDetail
        : payload?.message || errorDetail || `Request failed with status ${response.status}`;

    const error = new Error(message);
    error.status = response.status;
    error.data =
      payload && typeof payload === 'object'
        ? { ...payload, errors: normalizedErrors }
        : { errors: normalizedErrors };
    throw error;
  }

  return payload;
}

// Backward-compatible callable wrapper + method helpers
export const apiClient = Object.assign(
  (endpoint, options = {}) => apiRequest(endpoint, options),
  {
    get: (endpoint, params, options = {}) =>
      apiRequest(endpoint, { ...options, method: 'GET', params }),
    post: (endpoint, body, options = {}) =>
      apiRequest(endpoint, { ...options, method: 'POST', body }),
    put: (endpoint, body, options = {}) =>
      apiRequest(endpoint, { ...options, method: 'PUT', body }),
    patch: (endpoint, body, options = {}) =>
      apiRequest(endpoint, { ...options, method: 'PATCH', body }),
    delete: (endpoint, options = {}) =>
      apiRequest(endpoint, { ...options, method: 'DELETE' }),
  }
);

export default apiClient;
