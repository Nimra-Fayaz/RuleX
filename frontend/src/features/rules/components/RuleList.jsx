/**
 * RuleList Component
 * Renders a grid of RuleCard components
 */

import RuleCard from './RuleCard';

export default function RuleList({ rules, onToggle, onDelete, togglingId, deletingId }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {rules.map((rule) => (
        <RuleCard
          key={rule.id}
          rule={rule}
          onToggle={onToggle}
          onDelete={onDelete}
          isToggling={togglingId === rule.id}
          isDeleting={deletingId === rule.id}
        />
      ))}
    </div>
  );
}
