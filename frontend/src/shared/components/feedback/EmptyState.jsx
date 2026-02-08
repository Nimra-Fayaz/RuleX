/**
 * Empty State Component
 * Displays when no data is available
 */

export default function EmptyState({ title = 'No data', description, action }) {
  return (
    <div className="text-center p-8">
      <h3 className="text-lg font-medium text-gray-900">{title}</h3>
      {description && <p className="mt-1 text-gray-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
