/**
 * Execution History Hooks
 * React Query hooks for fetching rule execution logs
 * Real-time updates via WebSocket (polling removed)
 */

import { useQuery } from '@tanstack/react-query';
import { rulesApi } from '@/shared/api/rules.api';

/**
 * Fetch all recent executions
 * Real-time updates are handled by WebSocket hook invalidating queries
 * @param {Object} options - Query options (limit, status)
 */
export function useExecutions(options = {}) {
  const { limit = 100, status } = options;

  return useQuery({
    queryKey: ['executions', { limit, status }],
    queryFn: () => rulesApi.getExecutions({ limit, status }),
    refetchOnWindowFocus: true,
    staleTime: 5000,
  });
}

/**
 * Fetch recent failed executions
 * @param {number} limit - Max number of failures to return
 */
export function useRecentFailures(limit = 20) {
  return useQuery({
    queryKey: ['executions', 'failures', { limit }],
    queryFn: () => rulesApi.getRecentFailures(limit),
    refetchOnWindowFocus: true,
    staleTime: 10000,
  });
}

/**
 * Fetch executions for a specific rule
 * @param {string} ruleId - Rule UUID
 * @param {number} limit - Max number of executions to return
 */
export function useRuleExecutions(ruleId, limit = 50) {
  return useQuery({
    queryKey: ['executions', 'rule', ruleId, { limit }],
    queryFn: () => rulesApi.getRuleExecutions(ruleId, limit),
    enabled: Boolean(ruleId),
    refetchOnWindowFocus: true,
    staleTime: 5000,
  });
}

/**
 * Fetch execution statistics for a rule
 * @param {string} ruleId - Rule UUID
 * @param {number} days - Number of days to look back
 */
export function useRuleExecutionStats(ruleId, days = 7) {
  return useQuery({
    queryKey: ['executions', 'stats', ruleId, { days }],
    queryFn: () => rulesApi.getRuleExecutionStats(ruleId, days),
    enabled: Boolean(ruleId),
    refetchOnWindowFocus: true,
    staleTime: 30000,
  });
}

