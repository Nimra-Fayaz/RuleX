/**
 * Rule Card Component
 * Displays a single rule in the list
 */

export default function RuleCard({ rule }) {
  // TODO: Implement rule card UI
  return (
    <div>
      <h3>{rule?.ruleName || 'Rule'}</h3>
    </div>
  );
}
