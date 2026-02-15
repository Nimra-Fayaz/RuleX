/**
 * Loader Component
 * Loading spinner with dark theme support
 */

const sizeClasses = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-3',
};

export default function Loader({ size = 'md', className = '' }) {
  return (
    <div className={`flex items-center justify-center p-4 ${className}`}>
      <div
        className={`${sizeClasses[size]} animate-spin rounded-full border-slate-700 border-t-emerald-500`}
      />
    </div>
  );
}

/**
 * Spinner - inline loading spinner (no padding/wrapper)
 */
export function Spinner({ size = 'md' }) {
  return (
    <div
      className={`${sizeClasses[size]} animate-spin rounded-full border-slate-700 border-t-emerald-500`}
    />
  );
}

/**
 * PageLoader - full-page centered loading state
 */
export function PageLoader({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-700 border-t-emerald-500" />
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}
