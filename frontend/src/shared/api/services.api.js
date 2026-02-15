/**
 * Services API Functions
 */

import client from './client';
import { ENDPOINTS } from './endpoints';
import { serviceSchema, servicesArraySchema } from '@/shared/schemas/service.schema';

export const servicesApi = {
  getAll: async () => {
    const { data } = await client.get(ENDPOINTS.services.base);
    return servicesArraySchema.parse(data.data);
  },

  getById: async (id) => {
    const { data } = await client.get(ENDPOINTS.services.byId(id));
    return serviceSchema.parse(data.data);
  },

  /** Get all triggers across all services */
  getAllTriggers: async () => {
    const { data } = await client.get(ENDPOINTS.services.triggers);
    return data.data;
  },

  /** Get all actions across all services */
  getAllActions: async () => {
    const { data } = await client.get(ENDPOINTS.services.actions);
    return data.data;
  },

  /** Get Slack workspace channels */
  getSlackChannels: async () => {
    const { data } = await client.get(ENDPOINTS.services.slackChannels);
    return data.data ?? [];
  },

  /** Get Discord server channels */
  getDiscordChannels: async () => {
    const { data } = await client.get(ENDPOINTS.services.discordChannels);
    return data.data ?? [];
  },
};
