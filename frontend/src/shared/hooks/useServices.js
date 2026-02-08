/**
 * useServices Hook
 * TanStack Query hook for fetching services metadata
 */

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import { servicesApi } from '@/shared/api/services.api';

export function useServices() {
  return useQuery({
    queryKey: queryKeys.services.all,
    queryFn: servicesApi.getAll,
    staleTime: 1000 * 60 * 10, // Services metadata rarely changes
  });
}

export function useService(id) {
  return useQuery({
    queryKey: queryKeys.services.detail(id),
    queryFn: () => servicesApi.getById(id),
    enabled: !!id,
  });
}
