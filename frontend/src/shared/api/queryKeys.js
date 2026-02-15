/**
 * TanStack Query Keys
 * Centralized query key management
 */

export const queryKeys = {
  rules: {
    all: ['rules'],
    detail: (id) => ['rules', id],
  },
  services: {
    all: ['services'],
    detail: (id) => ['services', id],
    triggers: ['services', 'triggers'],
    actions: ['services', 'actions'],
    slackChannels: ['services', 'slack', 'channels'],
    discordChannels: ['services', 'discord', 'channels'],
  },
};
