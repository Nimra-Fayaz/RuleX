/**
 * useRuleMutations Hook
 * TanStack Query mutations for rule CRUD with toast feedback
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { queryKeys } from '@/shared/api/queryKeys';
import { rulesApi } from '@/shared/api/rules.api';
import { getErrorMessage } from '@/shared/lib/errorHandler';

export function useCreateRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: rulesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rules.all });
      toast.success('Rule created successfully');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => rulesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rules.all });
      toast.success('Rule updated successfully');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: rulesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rules.all });
      toast.success('Rule deleted');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useToggleRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: rulesApi.toggle,
    onSuccess: (rule) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rules.all });
      toast.success(`Rule ${rule.isActive ? 'enabled' : 'disabled'}`);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
