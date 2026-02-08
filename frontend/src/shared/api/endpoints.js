/**
 * API Endpoints Constants
 */

export const ENDPOINTS = {
  rules: {
    base: '/rules',
    byId: (id) => `/rules/${id}`,
    toggle: (id) => `/rules/${id}/toggle`,
  },
  services: {
    base: '/services',
    byId: (id) => `/services/${id}`,
  },
};
