//===========================================================================================
//    AUTH SERVICE
//    Wraps backend auth API endpoints:
//      POST /api/auth/login         - Unified login (super admin, org admin, employee)
//      GET  /api/auth/organizations - Active organization list for login dropdowns
//      GET  /api/auth/profile       - Authenticated tenant user profile
//===========================================================================================

import apiClient from './api';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api.config';

/**
 * Fetch active organizations for the organization selector dropdown.
 * @returns {Promise<Array>} Array of { id, code, name, displayName, logo }
 */
export const fetchOrganizations = async () => {
  const response = await apiClient.get(API_ENDPOINTS.AUTH.ORGANIZATIONS);
  return Array.isArray(response?.data) ? response.data : [];
};

/**
 * Perform unified multi-tenant login against backend POST /api/auth/login.
 *
 * Backend request body:
 *   { email, password, loginType: 'admin' | 'employee', organizationId?: number | string, rememberMe?: boolean }
 *
 * Backend success response:
 *   { success: true, data: { accessToken, is_super_admin, is_org_admin, is_employee, role, onboardingComplete, user, organization, products } }
 *
 * Intermediate org selection response:
 *   { success: false, requiresOrgSelection: true, message: string, data: { requiresOrgSelection: true, organizations: [...] } }
 *
 * @param {object} params
 * @param {string} params.email
 * @param {string} params.password
 * @param {'admin'|'employee'} params.loginType
 * @param {number|string|null} [params.organizationId]
 * @param {boolean} [params.rememberMe]
 * @returns {Promise<object>} Full backend response body
 */
export const loginUser = async ({
  email,
  password,
  loginType = 'admin',
  organizationId = null,
  rememberMe = false,
}) => {
  const body = {
    email: email.trim().toLowerCase(),
    password,
    loginType,
    rememberMe: Boolean(rememberMe),
  };

  if (organizationId) {
    body.organizationId = organizationId;
  }

  // Use raw fetch so intermediate requiresOrgSelection (success: false, HTTP 200)
  // and 401/403/404 validation messages are returned cleanly to the LoginForm.
  const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH.LOGIN}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok && !data?.message) {
    return {
      success: false,
      message: `Login failed with status ${response.status}`,
    };
  }
  return data;
};

/**
 * Fetch authenticated tenant user's profile (for Organization Admin & Employee).
 * @returns {Promise<object|null>}
 */
export const fetchProfile = async () => {
  const response = await apiClient.get(API_ENDPOINTS.AUTH.PROFILE);
  return response?.data || null;
};

export default {
  fetchOrganizations,
  loginUser,
  fetchProfile,
};
