/**
 * useRules Hook
 * TanStack Query hook for fetching rules with filtering & pagination
 */

import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import { rulesApi } from '@/shared/api/rules.api';

/**
 * Fetch paginated rules list
 * @param {Object} params - Filters, search, pagination, sort
 */
export function useRules(params = {}) {
  return useQuery({
    queryKey: [...queryKeys.rules.all, params],
    queryFn: () => rulesApi.getAll(params),
    placeholderData: keepPreviousData,
  });
}

export function useRule(id) {
  return useQuery({
    queryKey: queryKeys.rules.detail(id),
    queryFn: () => rulesApi.getById(id),
    enabled: !!id,
  });
}

export function useRulesStats() {
  return useQuery({
    queryKey: ['rules', 'stats'],
    queryFn: rulesApi.getStats,
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}
