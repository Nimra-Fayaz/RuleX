/**
 * Rules List Page
 * Filterable, searchable, paginated rules list with delete & toggle
 */

import { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/shared/lib/constants';
import { debounce } from '@/shared/lib/utils';
import { useRules } from '@/features/rules/hooks/useRules';
import { useDeleteRule, useToggleRule } from '@/features/rules/hooks/useRuleMutations';
import RuleList from '@/features/rules/components/RuleList';
import Button from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Input';
import { PageLoader } from '@/shared/components/feedback/Loader';
import EmptyState from '@/shared/components/feedback/EmptyState';
import ErrorMessage from '@/shared/components/feedback/ErrorMessage';
import ConfirmDialog from '@/shared/components/ui/ConfirmDialog';

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Date created' },
  { value: 'updatedAt', label: 'Last updated' },
  { value: 'ruleName', label: 'Name' },
  { value: 'priority', label: 'Priority' },
];

export default function RulesPage() {
  // ── Filters & pagination state ──────────────────────
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const limit = 12;

  // Debounce search input
  const debouncedSetSearch = useMemo(
    () =>
      debounce((val) => {
        setDebouncedSearch(val);
        setPage(1);
      }, 400),
    []
  );

  const handleSearchChange = useCallback(
    (e) => {
      setSearch(e.target.value);
      debouncedSetSearch(e.target.value);
    },
    [debouncedSetSearch]
  );

  // Build query params
  const queryParams = useMemo(() => {
    const params = { page, limit, sortBy, sortOrder };
    if (debouncedSearch) params.search = debouncedSearch;
    if (statusFilter) params.isActive = statusFilter;
    return params;
  }, [page, limit, sortBy, sortOrder, debouncedSearch, statusFilter]);

  // ── Data fetching ───────────────────────────────────
  const { data, isLoading, isError, error, refetch } = useRules(queryParams);
  const rules = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;
  const total = data?.total ?? 0;

  // ── Mutations ───────────────────────────────────────
  const deleteMutation = useDeleteRule();
  const toggleMutation = useToggleRule();

  // ── Delete confirmation state ───────────────────────
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  }, [deleteTarget, deleteMutation]);

  const handleToggle = useCallback((id) => toggleMutation.mutate(id), [toggleMutation]);

  // ── Filter reset ────────────────────────────────────
  const hasFilters = debouncedSearch || statusFilter;
  const resetFilters = useCallback(() => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('');
    setPage(1);
  }, []);

  // ── Render ──────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Rules</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {total} rule{total !== 1 ? 's' : ''} total
          </p>
        </div>

        <Link to={ROUTES.CREATE_RULE}>
          <Button>
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Rule
          </Button>
        </Link>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {/* Search */}
        <div className="flex-1 sm:max-w-xs">
          <Input placeholder="Search rules..." value={search} onChange={handleSearchChange} />
        </div>

        {/* Status filter */}
        <div className="w-40">
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </div>

        {/* Sort */}
        <div className="w-44">
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        {/* Sort direction */}
        <button
          onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
          className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
        >
          <svg
            className={`h-4 w-4 transition-transform duration-200 ${sortOrder === 'asc' ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3"
            />
          </svg>
        </button>

        {/* Clear filters */}
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Clear
          </Button>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <PageLoader message="Loading rules..." />
      ) : isError ? (
        <ErrorMessage message={error?.message || 'Failed to load rules'} onRetry={refetch} />
      ) : rules.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No matching rules' : 'No rules yet'}
          description={
            hasFilters
              ? 'Try adjusting your search or filters.'
              : 'Create your first automation rule to get started.'
          }
          icon={
            <svg
              className="h-10 w-10"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"
              />
            </svg>
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Link to={ROUTES.CREATE_RULE}>
                <Button size="sm">Create Rule</Button>
              </Link>
            )
          }
        />
      ) : (
        <>
          <RuleList
            rules={rules}
            onToggle={handleToggle}
            onDelete={setDeleteTarget}
            togglingId={toggleMutation.isPending ? toggleMutation.variables : null}
            deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-slate-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete rule"
        description={`Are you sure you want to delete "${deleteTarget?.ruleName}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
