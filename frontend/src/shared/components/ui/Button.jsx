/**
 * Button Component
 * Polished variants with subtle gradients
 */

const variants = {
  primary: `
    bg-gradient-to-b from-emerald-500 to-emerald-600 text-white
    hover:from-emerald-400 hover:to-emerald-500
    active:from-emerald-600 active:to-emerald-700
    shadow-md shadow-emerald-900/40
  `,
  secondary: `
    bg-white/[0.06] text-slate-200 border border-white/[0.08]
    hover:bg-white/[0.1] hover:border-white/[0.12] hover:text-white
    active:bg-white/[0.05]
  `,
  danger: `
    bg-gradient-to-b from-red-500 to-red-600 text-white
    hover:from-red-400 hover:to-red-500
    shadow-md shadow-red-900/30
  `,
  ghost: `
    text-slate-400 hover:bg-white/[0.06] hover:text-white
  `,
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-6 py-2.5 text-base gap-2',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className = '',
  ...props
}) {
  return (
    <button
      className={`
        inline-flex items-center justify-center rounded-lg font-medium
        transition-all duration-200 cursor-pointer
        disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none
        ${variants[variant]} ${sizes[size]} ${className}
      `}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}
