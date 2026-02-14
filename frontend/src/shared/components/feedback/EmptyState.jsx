/**
 * Empty State Component
 * Displays when no data is available
 */

export default function EmptyState({ title = 'No data', description, icon, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 px-6 py-14 text-center">
      {icon && <div className="mb-3 text-slate-600">{icon}</div>}
      <h3 className="text-base font-medium text-slate-300">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
