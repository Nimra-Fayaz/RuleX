/**
 * RuleCard Component
 * Displays a single rule with status, triggers, actions, and quick actions
 */

import { Link } from 'react-router-dom';
import { ROUTES } from '@/shared/lib/constants';
import { formatDate } from '@/shared/lib/utils';
import Badge from '@/shared/components/ui/Badge';
import Toggle from '@/shared/components/ui/Toggle';

export default function RuleCard({ rule, onToggle, onDelete, isToggling, isDeleting }) {
  const triggerCount = rule.triggers?.length ?? 0;
  const actionCount = rule.actions?.length ?? 0;

  return (
    <div className="group relative rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 transition-all duration-200 hover:border-white/[0.1] hover:bg-white/[0.04]">
      {/* Top row: name + toggle */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <Link
            to={ROUTES.EDIT_RULE(rule.id)}
            className="text-base font-semibold text-white transition-colors hover:text-emerald-400"
          >
            {rule.ruleName}
          </Link>

          {rule.description && (
            <p className="mt-1 line-clamp-2 text-sm text-slate-500">{rule.description}</p>
          )}
        </div>

        <Toggle
          checked={rule.isActive}
          onChange={() => onToggle?.(rule.id)}
          disabled={isToggling}
          size="sm"
        />
      </div>

      {/* Metadata badges */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <Badge variant={rule.isActive ? 'success' : 'neutral'}>
          {rule.isActive ? 'Active' : 'Inactive'}
        </Badge>

        {rule.priority > 0 && (
          <Badge
            variant={rule.priority >= 70 ? 'danger' : rule.priority >= 40 ? 'warning' : 'info'}
          >
            Priority {rule.priority}
          </Badge>
        )}

        <Badge variant="neutral">
          <span className="flex items-center gap-1">
            <svg
              className="h-3 w-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
              />
            </svg>
            {triggerCount} trigger{triggerCount !== 1 ? 's' : ''}
          </span>
        </Badge>

        <Badge variant="neutral">
          <span className="flex items-center gap-1">
            <svg
              className="h-3 w-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.986V5.653z"
              />
            </svg>
            {actionCount} action{actionCount !== 1 ? 's' : ''}
          </span>
        </Badge>
      </div>

      {/* Footer: meta + actions */}
      <div className="mt-4 flex items-center justify-between border-t border-white/[0.04] pt-3.5">
        <div className="flex items-center gap-3 text-xs text-slate-600">
          {rule.createdBy && <span>by {rule.createdBy}</span>}
          {rule.createdAt && <span>{formatDate(rule.createdAt)}</span>}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <Link
            to={ROUTES.EDIT_RULE(rule.id)}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-white"
            title="Edit rule"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
              />
            </svg>
          </Link>

          <button
            onClick={() => onDelete?.(rule)}
            disabled={isDeleting}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
            title="Delete rule"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
