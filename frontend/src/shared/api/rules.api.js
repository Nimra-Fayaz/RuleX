/**
 * Rules API Functions
 * Backend already validates data; we trust the response shape here.
 */

import client from './client';
import { ENDPOINTS } from './endpoints';

export const rulesApi = {
  /**
   * Get all rules with optional filtering, pagination, sorting
   */
  getAll: async (params = {}) => {
    // Strip empty values
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );

    const { data } = await client.get(ENDPOINTS.rules.base, { params: cleanParams });

    return {
      data: data.data ?? [],
      total: data.total ?? 0,
      page: data.page ?? 1,
      limit: data.limit ?? 20,
      totalPages: data.totalPages ?? 1,
    };
  },

  getById: async (id) => {
    const { data } = await client.get(ENDPOINTS.rules.byId(id));
    return data.data;
  },

  create: async (ruleData) => {
    const { data } = await client.post(ENDPOINTS.rules.base, ruleData);
    return data.data;
  },

  update: async (id, ruleData) => {
    const { data } = await client.put(ENDPOINTS.rules.byId(id), ruleData);
    return data.data;
  },

  delete: async (id) => {
    await client.delete(ENDPOINTS.rules.byId(id));
  },

  toggle: async (id) => {
    const { data } = await client.patch(ENDPOINTS.rules.toggle(id));
    return data.data;
  },

  getStats: async () => {
    const { data } = await client.get(`${ENDPOINTS.rules.base}/stats`);
    return data.data;
  },

  /**
   * Get all recent rule executions
   * @param {Object} params - Query params (limit, status)
   */
  getExecutions: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await client.get(ENDPOINTS.rules.executions, { params: cleanParams });
    return {
      data: data.data ?? [],
      count: data.count ?? 0,
    };
  },

  /**
   * Get recent failed executions
   * @param {number} limit - Max number of failures to return
   */
  getRecentFailures: async (limit = 20) => {
    const { data } = await client.get(ENDPOINTS.rules.executionFailures, { params: { limit } });
    return {
      data: data.data ?? [],
      count: data.count ?? 0,
    };
  },

  /**
   * Get executions for a specific rule
   * @param {string} ruleId - Rule UUID
   * @param {number} limit - Max number of executions to return
   */
  getRuleExecutions: async (ruleId, limit = 50) => {
    const { data } = await client.get(ENDPOINTS.rules.ruleExecutions(ruleId), { params: { limit } });
    return {
      data: data.data ?? [],
      count: data.count ?? 0,
    };
  },

  /**
   * Get execution statistics for a rule
   * @param {string} ruleId - Rule UUID
   * @param {number} days - Number of days to look back
   */
  getRuleExecutionStats: async (ruleId, days = 7) => {
    const { data } = await client.get(ENDPOINTS.rules.ruleExecutionStats(ruleId), { params: { days } });
    return data.data;
  },
};
