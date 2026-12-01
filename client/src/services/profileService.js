//===========================================================================================
//    AUTHENTICATED PROFILE AND PASSWORD API
//    Wraps /api/auth/profile and /api/auth/change-password endpoints
// ===========================================================================================
import { apiClient } from './api';

const unwrap = (response) => response?.data ?? response;
const getPayload = (response) => {
  const value = unwrap(response);
  return value?.data ?? value;
};

/** Load the authenticated employee profile and read-only role/manager details. */
export const fetchProfile = async () => getPayload(await apiClient('/auth/profile'));

/** Save only profile fields permitted by the self-service API. */
export const saveProfile = async (values) =>
  getPayload(
    await apiClient('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name: values.name, phone: values.phone }),
    })
  );

/** Verify the current password and request a secure password change. */
export const updatePassword = async (values) =>
  apiClient('/auth/change-password', {
    method: 'PATCH',
    body: JSON.stringify(values),
  });
