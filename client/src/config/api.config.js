//===========================================================================================
//    API CONFIGURATION
//    Central registry of base URL and backend API endpoints used by the CRM frontend.
//===========================================================================================

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    ORGANIZATIONS: '/auth/organizations',
    PROFILE: '/auth/profile',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  CRM: {
    LEADS: '/crm/leads',
    CONTACTS: '/crm/contacts',
    ACCOUNTS: '/crm/accounts',
    DEALS: '/crm/deals',
    QUOTATIONS: '/crm/quotations',
    TEAM: '/crm/team',
    REPORTS: '/crm/reports',
  },
};

export default API_ENDPOINTS;
