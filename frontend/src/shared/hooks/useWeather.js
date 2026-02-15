/**
 * useWeather Hook
 * TanStack Query hook for fetching weather data
 */

import { useQuery } from '@tanstack/react-query';
import { weatherApi } from '@/shared/api/weather.api';

export const weatherKeys = {
  all: ['weather'],
  current: (location) => ['weather', 'current', location ?? 'default'],
  triggers: () => ['weather', 'triggers'],
  cacheStats: () => ['weather', 'cache-stats'],
};

/**
 * Hook to fetch current weather data
 * @param {string} location - Optional location (uses default if not provided)
 * @param {Object} options - React Query options
 */
export function useCurrentWeather(location, options = {}) {
  return useQuery({
    queryKey: weatherKeys.current(location),
    queryFn: () => weatherApi.getCurrent(location),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes (formerly cacheTime)
    retry: 2,
    refetchOnWindowFocus: false,
    ...options,
  });
}

/**
 * Hook to fetch weather triggers
 */
export function useWeatherTriggers(options = {}) {
  return useQuery({
    queryKey: weatherKeys.triggers(),
    queryFn: weatherApi.getTriggers,
    staleTime: 10 * 60 * 1000, // 10 minutes
    ...options,
  });
}

