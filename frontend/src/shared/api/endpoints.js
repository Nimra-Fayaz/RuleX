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
    triggers: '/services/triggers',
    actions: '/services/actions',
    slackChannels: '/services/slack/channels',
    discordChannels: '/services/discord/channels',
  },
};
