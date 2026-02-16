/**
 * History Page
 * Displays rule execution logs: when rules ran, what happened, success/failure
 */

import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useExecutions } from '@/shared/hooks/useExecutions';
import { useQueryClient } from '@tanstack/react-query';
import Card, { CardHeader, CardBody } from '@/shared/components/ui/Card';
import Badge from '@/shared/components/ui/Badge';
import Button from '@/shared/components/ui/Button';
import { Spinner } from '@/shared/components/ui/Loader';

const SOCKET_URL = 'http://localhost:3000';

// Status badge variant mapping
const STATUS_CONFIG = {
  SUCCESS: { variant: 'success', label: 'Success', icon: CheckIcon },
  FAILED: { variant: 'error', label: 'Failed', icon: XIcon },
  PENDING: { variant: 'warning', label: 'Pending', icon: ClockIcon },
};

function CheckIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function XIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function ClockIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function HistoryIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(ms) {
  if (!ms) return '-';
  const rounded = Math.round(ms);
  if (rounded < 1000) return `${rounded}ms`;
  return `${(rounded / 1000).toFixed(2)}s`;
}

function ExecutionRow({ execution, isExpanded, onToggle }) {
  const config = STATUS_CONFIG[execution.status] || STATUS_CONFIG.PENDING;
  const StatusIcon = config.icon;

  return (
    <div className="group border-b border-white/[0.04] last:border-b-0 hover:bg-white/[0.02] transition-colors">
      <div
        className="flex items-center gap-4 px-5 py-4 cursor-pointer"
        onClick={onToggle}
      >
        {/* Status Icon */}
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            execution.status === 'SUCCESS'
              ? 'bg-emerald-500/10 text-emerald-400'
              : execution.status === 'FAILED'
              ? 'bg-red-500/10 text-red-400'
              : 'bg-amber-500/10 text-amber-400'
          }`}
        >
          <StatusIcon className="h-5 w-5" />
        </div>

        {/* Rule Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Link
              to={`/rules/${execution.rule?.id}/edit`}
              onClick={(e) => e.stopPropagation()}
              className="font-medium text-slate-200 hover:text-emerald-400 transition-colors truncate"
            >
              {execution.rule?.ruleName || 'Unknown Rule'}
            </Link>
            {!execution.rule?.isActive && (
              <Badge variant="secondary" size="sm">Inactive</Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Rule ID: {execution.ruleId?.slice(0, 8)}...
          </p>
        </div>

        {/* Execution Time */}
        <div className="hidden sm:block text-right">
          <p className="text-sm font-medium text-slate-300">{formatDuration(execution.executionTimeMs)}</p>
          <p className="text-xs text-slate-500">Duration</p>
        </div>

        {/* Timestamp */}
        <div className="text-right min-w-[100px]">
          <p className="text-sm text-slate-300">{formatDate(execution.executedAt)}</p>
          <p className="text-xs text-slate-500">
            {new Date(execution.executedAt).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </p>
        </div>

        {/* Status Badge */}
        <Badge variant={config.variant} size="sm" className="min-w-[80px] justify-center">
          {config.label}
        </Badge>

        {/* Expand Icon */}
        <svg
          className={`h-5 w-5 text-slate-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="px-5 pb-4 space-y-3">
          {/* Error Message */}
          {execution.errorMessage && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3">
              <p className="text-xs font-medium text-red-400 mb-1">Error Message</p>
              <p className="text-sm text-red-300 font-mono">{execution.errorMessage}</p>
            </div>
          )}

          {/* Trigger Data */}
          {execution.triggerData && Object.keys(execution.triggerData).length > 0 && (
            <div className="rounded-lg bg-white/[0.02] border border-white/[0.06] p-3">
              <p className="text-xs font-medium text-slate-400 mb-2">Trigger Data (Ingredients)</p>
              <pre className="text-xs text-slate-300 font-mono overflow-x-auto max-h-40 overflow-y-auto">
                {JSON.stringify(execution.triggerData, null, 2)}
              </pre>
            </div>
          )}

          {/* Action Results */}
          {execution.actionResults && execution.actionResults.length > 0 && (
            <div className="rounded-lg bg-white/[0.02] border border-white/[0.06] p-3">
              <p className="text-xs font-medium text-slate-400 mb-2">Action Results</p>
              <div className="space-y-2">
                {execution.actionResults.map((result, idx) => (
                  <div
                    key={idx}
                    className={`rounded-md p-2 ${
                      result.success ? 'bg-emerald-500/10' : 'bg-red-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-slate-300">
                        {result.actionName || `Action ${idx + 1}`}
                      </span>
                      <Badge variant={result.success ? 'success' : 'error'} size="sm">
                        {result.success ? 'OK' : 'Failed'}
                      </Badge>
                    </div>
                    {result.error && (
                      <p className="text-xs text-red-400 font-mono">{result.error}</p>
                    )}
                    {result.result && (
                      <pre className="text-xs text-slate-400 font-mono mt-1 overflow-x-auto">
                        {typeof result.result === 'string'
                          ? result.result
                          : JSON.stringify(result.result, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatsCard({ icon: Icon, label, value, subValue, color = 'emerald' }) {
  const colorClasses = {
    emerald: 'bg-emerald-500/10 text-emerald-400',
    red: 'bg-red-500/10 text-red-400',
    amber: 'bg-amber-500/10 text-amber-400',
    blue: 'bg-blue-500/10 text-blue-400',
  };

  return (
    <div className="flex items-center gap-4 rounded-xl bg-white/[0.02] border border-white/[0.06] p-4">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colorClasses[color]}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-sm text-slate-400">{label}</p>
        {subValue && <p className="text-xs text-slate-500">{subValue}</p>}
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [limit, setLimit] = useState(50);
  const [expandedId, setExpandedId] = useState(null);
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch, isFetching } = useExecutions({ limit, status: statusFilter || undefined });

  const executions = data?.data || [];

  // WebSocket connection for real-time updates
  useEffect(() => {
    console.log('[HistoryPage] Setting up WebSocket connection...');
    
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('[HistoryPage] WebSocket connected:', socket.id);
    });

    socket.on('execution:new', (event) => {
      console.log('[HistoryPage] New execution received:', event);
      // Invalidate and refetch all executions queries
      queryClient.invalidateQueries({ queryKey: ['executions'] });
    });

    socket.on('connect_error', (error) => {
      console.error('[HistoryPage] WebSocket connection error:', error.message);
    });

    socket.on('disconnect', (reason) => {
      console.log('[HistoryPage] WebSocket disconnected:', reason);
    });

    return () => {
      console.log('[HistoryPage] Cleaning up WebSocket connection');
      socket.disconnect();
    };
  }, [queryClient]);

  // Toggle expanded row (accordion behavior - only one open at a time)
  const handleToggleExpand = (executionId) => {
    setExpandedId((prev) => (prev === executionId ? null : executionId));
  };

  // Calculate stats
  const stats = useMemo(() => {
    const total = executions.length;
    const success = executions.filter((e) => e.status === 'SUCCESS').length;
    const failed = executions.filter((e) => e.status === 'FAILED').length;
    const pending = executions.filter((e) => e.status === 'PENDING').length;
    const avgTime =
      executions.filter((e) => e.executionTimeMs).reduce((sum, e) => sum + e.executionTimeMs, 0) /
        (executions.filter((e) => e.executionTimeMs).length || 1) || 0;

    return { total, success, failed, pending, avgTime, successRate: total > 0 ? ((success / total) * 100).toFixed(1) : 0 };
  }, [executions]);

  if (error) {
    return (
      <div className="p-6">
        <Card className="bg-red-500/10 border-red-500/20">
          <CardBody>
            <div className="flex items-center gap-3 text-red-400">
              <XIcon className="h-6 w-6" />
              <div>
                <p className="font-medium">Failed to load execution history</p>
                <p className="text-sm text-red-400/80">{error.message}</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => refetch()} className="mt-4">
              Try Again
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <HistoryIcon className="h-7 w-7 text-emerald-400" />
            Execution History
          </h1>
          <p className="text-slate-400 mt-1">
            Monitor rule executions, view logs, and track success/failure rates
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="shrink-0"
        >
          {isFetching ? (
            <>
              <Spinner size="sm" className="mr-2" />
              Refreshing...
            </>
          ) : (
            <>
              <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </>
          )}
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          icon={HistoryIcon}
          label="Total Executions"
          value={stats.total}
          color="blue"
        />
        <StatsCard
          icon={CheckIcon}
          label="Successful"
          value={stats.success}
          subValue={`${stats.successRate}% success rate`}
          color="emerald"
        />
        <StatsCard
          icon={XIcon}
          label="Failed"
          value={stats.failed}
          color="red"
        />
        <StatsCard
          icon={ClockIcon}
          label="Avg. Duration"
          value={formatDuration(stats.avgTime)}
          color="amber"
        />
      </div>

      {/* Filters */}
      <Card className="bg-white/[0.02]">
        <CardBody className="py-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm text-slate-400">Status:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg bg-[#1a1f2e] border border-white/[0.1] px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 [&>option]:bg-[#1a1f2e] [&>option]:text-slate-200"
              >
                <option value="">All</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILED">Failed</option>
                <option value="PENDING">Pending</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-slate-400">Show:</label>
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="rounded-lg bg-[#1a1f2e] border border-white/[0.1] px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 [&>option]:bg-[#1a1f2e] [&>option]:text-slate-200"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
              </select>
            </div>

            <div className="ml-auto text-sm text-slate-500">
              Showing {executions.length} execution{executions.length !== 1 ? 's' : ''}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Execution List */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-white">Recent Executions</h2>
        </CardHeader>
        <CardBody className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Spinner size="lg" />
              <span className="ml-3 text-slate-400">Loading execution history...</span>
            </div>
          ) : executions.length === 0 ? (
            <div className="text-center py-16">
              <HistoryIcon className="h-12 w-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-300 mb-2">No executions yet</h3>
              <p className="text-slate-500 mb-6">
                {statusFilter
                  ? `No ${statusFilter.toLowerCase()} executions found`
                  : 'Rules will appear here once they start executing'}
              </p>
              <Link to="/rules/create">
                <Button variant="primary" size="sm">
                  Create a Rule
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {executions.map((execution) => (
                <ExecutionRow
                  key={execution.id}
                  execution={execution}
                  isExpanded={expandedId === execution.id}
                  onToggle={() => handleToggleExpand(execution.id)}
                />
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

