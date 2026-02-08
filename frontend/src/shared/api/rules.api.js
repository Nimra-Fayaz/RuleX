/**
 * Rules API Functions
 */

import client from './client';
import { ENDPOINTS } from './endpoints';
import { ruleSchema, rulesArraySchema } from '@/shared/schemas/rule.schema';

export const rulesApi = {
  getAll: async () => {
    const { data } = await client.get(ENDPOINTS.rules.base);
    return rulesArraySchema.parse(data.data);
  },

  getById: async (id) => {
    const { data } = await client.get(ENDPOINTS.rules.byId(id));
    return ruleSchema.parse(data.data);
  },

  create: async (ruleData) => {
    const { data } = await client.post(ENDPOINTS.rules.base, ruleData);
    return ruleSchema.parse(data.data);
  },

  update: async (id, ruleData) => {
    const { data } = await client.put(ENDPOINTS.rules.byId(id), ruleData);
    return ruleSchema.parse(data.data);
  },

  delete: async (id) => {
    await client.delete(ENDPOINTS.rules.byId(id));
  },

  toggle: async (id) => {
    const { data } = await client.patch(ENDPOINTS.rules.toggle(id));
    return ruleSchema.parse(data.data);
  },
};
