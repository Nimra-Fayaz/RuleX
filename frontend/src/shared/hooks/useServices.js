/**
 * useServices Hook
 * TanStack Query hooks for fetching services, triggers, and actions
 */

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import { servicesApi } from '@/shared/api/services.api';

export function useServices() {
  return useQuery({
    queryKey: queryKeys.services.all,
    queryFn: servicesApi.getAll,
    staleTime: 1000 * 60 * 10,
  });
}

export function useService(id) {
  return useQuery({
    queryKey: queryKeys.services.detail(id),
    queryFn: () => servicesApi.getById(id),
    enabled: !!id,
  });
}

/** Fetch all triggers across all services */
export function useTriggers() {
  return useQuery({
    queryKey: queryKeys.services.triggers,
    queryFn: servicesApi.getAllTriggers,
    staleTime: 1000 * 60 * 10,
  });
}

/** Fetch all actions across all services */
export function useActions() {
  return useQuery({
    queryKey: queryKeys.services.actions,
    queryFn: servicesApi.getAllActions,
    staleTime: 1000 * 60 * 10,
  });
}

/** Fetch Slack workspace channels */
export function useSlackChannels(enabled = true) {
  return useQuery({
    queryKey: queryKeys.services.slackChannels,
    queryFn: servicesApi.getSlackChannels,
    staleTime: 1000 * 60 * 5,
    enabled,
  });
}

/** Fetch Discord server channels */
export function useDiscordChannels(enabled = true) {
  return useQuery({
    queryKey: queryKeys.services.discordChannels,
    queryFn: servicesApi.getDiscordChannels,
    staleTime: 1000 * 60 * 5,
    enabled,
  });
}
