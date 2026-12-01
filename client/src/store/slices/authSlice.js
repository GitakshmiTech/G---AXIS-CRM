//===========================================================================================
//    REDUX AUTHENTICATION SLICE
//    Centralized authentication state management for G-CRM.
//    Storage contract:
//      - localStorage: ONLY accessToken (key: 'accessToken')
//      - Redux store:  user object, organization, products, role from API, admin/employee flags
//      - sessionStorage: none (all legacy keys removed)
//===========================================================================================

import { createSlice } from '@reduxjs/toolkit';

//===========================================================================================
//    JWT DECODER & LEGACY STORAGE CLEANUP HELPERS
//===========================================================================================
const LEGACY_LOCAL_KEYS = [
  'gcrm_role',
  'gcrm_user',
  'gcrm_token',
  'gcrm_auth',
  'token',
  'user',
  'organization',
  'products',
];

const LEGACY_SESSION_KEYS = [
  'last_login_type',
  'auth_user',
  'auth_org',
  'auth_products',
  'token',
  'user',
];

function clearLegacyStorage() {
  try {
    LEGACY_LOCAL_KEYS.forEach((key) => localStorage.removeItem(key));
    LEGACY_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Ignore storage access errors
  }
}

function decodeToken(token) {
  try {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function formatNameFromEmail(email) {
  if (!email || typeof email !== 'string') return 'User';
  const prefix = email.split('@')[0];
  return prefix
    .replace(/[._\-+]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function sanitizeOrganization(organization) {
  if (!organization || typeof organization !== 'object') return null;
  const cleanOrg = { ...organization };
  delete cleanOrg.dbName;
  delete cleanOrg.org_db_name;
  return cleanOrg;
}

const UNAUTHENTICATED_STATE = {
  user: null,
  organization: null,
  products: [],
  role: null,
  is_super_admin: false,
  is_org_admin: false,
  is_employee: false,
  onboardingComplete: false,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

function getInitialAuthState() {
  clearLegacyStorage();

  let token;
  try {
    token = localStorage.getItem('accessToken') || null;
  } catch {
    return { ...UNAUTHENTICATED_STATE };
  }

  if (!token) {
    return { ...UNAUTHENTICATED_STATE };
  }

  const decoded = decodeToken(token);
  const isExpired = !decoded || (decoded.exp && decoded.exp * 1000 <= Date.now());
  if (isExpired) {
    try {
      localStorage.removeItem('accessToken');
    } catch {
      // Ignore storage errors
    }
    return { ...UNAUTHENTICATED_STATE };
  }

  const is_super_admin = Boolean(decoded.is_super_admin);
  const is_org_admin = Boolean(decoded.is_org_admin);
  const is_employee = Boolean(decoded.is_employee);
  const role = decoded.role || null;

  const user = {
    id: decoded.userId || decoded.id || null,
    userId: decoded.userId || decoded.id || null,
    employeeId: decoded.empId || null,
    employeeCode: decoded.empCode || null,
    name: decoded.name || formatNameFromEmail(decoded.email),
    email: decoded.email || '',
    role,
    is_super_admin,
    is_org_admin,
    is_employee,
  };

  const organization = decoded.orgId
    ? {
        id: decoded.orgId,
        code: decoded.orgCode || null,
        name: decoded.orgCode || 'Organization',
      }
    : null;

  return {
    user,
    organization,
    products: [],
    role,
    is_super_admin,
    is_org_admin,
    is_employee,
    onboardingComplete: true,
    token,
    isAuthenticated: true,
    isLoading: false,
    error: null,
  };
}

const initialState = getInitialAuthState();

//===========================================================================================
//    AUTH SLICE DEFINITION
//===========================================================================================
export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },

    /**
     * Store authenticated session from backend POST /api/auth/login response.
     * Persists ONLY accessToken in localStorage; user, role, org, and permissions live in Redux.
     */
    loginSuccess: (state, action) => {
      const {
        accessToken,
        token,
        user = null,
        organization = null,
        products = [],
        role = null,
        is_super_admin = false,
        is_org_admin = false,
        is_employee = false,
        onboardingComplete = true,
      } = action.payload || {};

      const resolvedToken = accessToken || token || null;
      if (!resolvedToken) {
        state.isLoading = false;
        state.error = 'Authentication response did not include an access token.';
        return;
      }

      const resolvedRole = role || user?.role || null;
      const resolvedSuperAdmin = Boolean(is_super_admin ?? user?.is_super_admin);
      const resolvedOrgAdmin = Boolean(is_org_admin ?? user?.is_org_admin);
      const resolvedEmployee = Boolean(is_employee ?? user?.is_employee);
      const cleanOrg = sanitizeOrganization(organization);

      state.user = user
        ? {
            ...user,
            role: user.role || resolvedRole,
            is_super_admin: resolvedSuperAdmin,
            is_org_admin: resolvedOrgAdmin,
            is_employee: resolvedEmployee,
          }
        : null;
      state.organization = cleanOrg;
      state.products = Array.isArray(products) ? products : [];
      state.role = resolvedRole;
      state.is_super_admin = resolvedSuperAdmin;
      state.is_org_admin = resolvedOrgAdmin;
      state.is_employee = resolvedEmployee;
      state.onboardingComplete = Boolean(onboardingComplete ?? user?.onboardingComplete ?? true);
      state.token = resolvedToken;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.error = null;

      clearLegacyStorage();
      try {
        localStorage.setItem('accessToken', resolvedToken);
      } catch {
        // Ignore storage write errors
      }
    },

    loginFailure: (state, action) => {
      state.isLoading = false;
      state.error = action.payload ?? null;
    },

    setUserProfile: (state, action) => {
      const profile = action.payload;
      if (!profile || !state.isAuthenticated) return;
      state.user = {
        ...(state.user || {}),
        ...profile,
        role: state.role || profile.roleName || state.user?.role || null,
      };
    },

    profileUpdated: (state, action) => {
      const updates = action.payload;
      if (!updates || !state.user) return;
      state.user = {
        ...state.user,
        ...updates,
      };
    },

    logout: (state) => {
      Object.assign(state, UNAUTHENTICATED_STATE);
      try {
        localStorage.removeItem('accessToken');
      } catch {
        // Ignore storage errors
      }
      clearLegacyStorage();
    },

    setError: (state, action) => {
      state.error = action.payload;
    },

    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  loginStart,
  loginSuccess,
  loginFailure,
  setUserProfile,
  profileUpdated,
  logout,
  setError,
  clearError,
} = authSlice.actions;

export default authSlice.reducer;
