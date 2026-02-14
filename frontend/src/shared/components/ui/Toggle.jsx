/**
 * Toggle / Switch Component
 * Animated on/off switch
 */

export default function Toggle({
  checked = false,
  onChange,
  disabled = false,
  label,
  size = 'md',
}) {
  const sizes = {
    sm: { track: 'h-5 w-9', thumb: 'h-3.5 w-3.5', translate: 'translate-x-4' },
    md: { track: 'h-6 w-11', thumb: 'h-4 w-4', translate: 'translate-x-5' },
  };

  const s = sizes[size] || sizes.md;

  return (
    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={`
          relative inline-flex shrink-0 ${s.track} items-center rounded-full
          transition-colors duration-200 ease-in-out
          disabled:opacity-50 disabled:cursor-not-allowed
          ${checked ? 'bg-emerald-600' : 'bg-slate-700'}
        `}
      >
        <span
          className={`
            inline-block ${s.thumb} rounded-full bg-white shadow-sm
            transition-transform duration-200 ease-in-out
            ${checked ? s.translate : 'translate-x-1'}
          `}
        />
      </button>
      {label && <span className="text-sm text-slate-300">{label}</span>}
    </label>
  );
}
