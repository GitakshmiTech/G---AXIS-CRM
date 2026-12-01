//===========================================================================================
//    AUTHENTICATION & ROLE CONSTANTS
//    Defines CRM panel keys and maps dynamic backend API roles to CRM workspace panels
//===========================================================================================

export const USER_ROLES = {
  ADMIN: 'admin',
  SALES: 'sales',
  BDE: 'bde',
};

//===========================================================================================
//    BACKEND ROLE TO CRM PANEL RESOLVER
//    Maps the dynamic role & flags returned by /api/auth/login to the corresponding UI layout
//===========================================================================================
export const resolveCrmPanelRole = (auth = {}) => {
  if (!auth) return null;

  if (
    auth.is_super_admin ||
    auth.is_org_admin ||
    auth.user?.is_super_admin ||
    auth.user?.is_org_admin
  ) {
    return USER_ROLES.ADMIN;
  }

  const rawRole = String(auth.role || auth.user?.role || '')
    .trim()
    .toLowerCase();

  if (!rawRole) {
    return auth.is_employee || auth.user?.is_employee ? USER_ROLES.BDE : null;
  }

  if (
    rawRole === 'super administrator' ||
    rawRole === 'super admin' ||
    rawRole === 'super_admin' ||
    rawRole === 'client admin' ||
    rawRole === 'org admin' ||
    rawRole === 'admin' ||
    rawRole === 'administrator'
  ) {
    return USER_ROLES.ADMIN;
  }

  if (
    rawRole === 'sales' ||
    rawRole === 'sales manager' ||
    rawRole.includes('sales manager') ||
    rawRole === 'manager' ||
    rawRole === 'vp' ||
    rawRole === 'vp sales' ||
    rawRole === 'director'
  ) {
    return USER_ROLES.SALES;
  }

  return USER_ROLES.BDE;
};

export default {
  USER_ROLES,
  resolveCrmPanelRole,
};
