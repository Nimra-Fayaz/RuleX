/**
 * useRules Hook
 * TanStack Query hook for fetching rules
 */

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import { rulesApi } from '@/shared/api/rules.api';

export function useRules() {
  return useQuery({
    queryKey: queryKeys.rules.all,
    queryFn: rulesApi.getAll,
  });
}

export function useRule(id) {
  return useQuery({
    queryKey: queryKeys.rules.detail(id),
    queryFn: () => rulesApi.getById(id),
    enabled: !!id,
  });
}
