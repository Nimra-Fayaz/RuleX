/**
 * Form Input Components
 * Polished dark-themed inputs with glow focus
 */

const baseClasses = `
  w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5
  text-sm text-slate-100 placeholder:text-slate-500
  transition-all duration-200
  hover:border-white/[0.12]
  focus:border-emerald-500/60 focus:bg-white/[0.06] focus:outline-none
  focus:ring-2 focus:ring-emerald-500/20
  disabled:opacity-40 disabled:cursor-not-allowed
`;

export function Input({ label, error, hint, id, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`${baseClasses} ${error ? 'border-red-500/50 focus:border-red-500/60 focus:ring-red-500/20' : ''} ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

export function Textarea({ label, error, id, className = '', rows = 3, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`${baseClasses} resize-none ${error ? 'border-red-500/50' : ''} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

export function Select({ label, error, id, children, className = '', ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`${baseClasses} cursor-pointer pr-9 ${error ? 'border-red-500/50' : ''} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
