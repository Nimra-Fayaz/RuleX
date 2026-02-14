/**
 * Rules API Functions
 */

import client from './client';
import { ENDPOINTS } from './endpoints';
import { ruleSchema, rulesArraySchema } from '@/shared/schemas/rule.schema';

export const rulesApi = {
  /**
   * Get all rules with optional filtering, pagination, sorting
   * @param {Object} params - Query parameters
   * @param {string} [params.search] - Search term for ruleName/description
   * @param {string} [params.isActive] - "true" | "false"
   * @param {number} [params.priority] - Exact priority match
   * @param {string} [params.triggerType] - SCHEDULED | EVENT | CONDITION
   * @param {number} [params.page] - Page number (default 1)
   * @param {number} [params.limit] - Items per page (default 20)
   * @param {string} [params.sortBy] - createdAt | updatedAt | ruleName | priority
   * @param {string} [params.sortOrder] - asc | desc
   */
  getAll: async (params = {}) => {
    // Strip empty values
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );

    const { data } = await client.get(ENDPOINTS.rules.base, { params: cleanParams });

    return {
      data: rulesArraySchema.parse(data.data),
      total: data.total ?? 0,
      page: data.page ?? 1,
      limit: data.limit ?? 20,
      totalPages: data.totalPages ?? 1,
    };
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
