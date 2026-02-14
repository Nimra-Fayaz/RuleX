/**
 * Badge Component
 * Small status pills for tags, statuses, types
 */

const variants = {
  success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  danger: 'bg-red-500/15 text-red-400 border-red-500/20',
  warning: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  info: 'bg-sky-500/15 text-sky-400 border-sky-500/20',
  neutral: 'bg-slate-500/15 text-slate-400 border-slate-500/20',
};

export default function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span
      className={`
        inline-flex items-center rounded-md border px-2 py-0.5
        text-xs font-medium
        ${variants[variant]} ${className}
      `}
    >
      {children}
    </span>
  );
}
