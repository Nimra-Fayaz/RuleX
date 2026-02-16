import { useState, useRef, useEffect, forwardRef } from 'react';

const baseClasses = `
  w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5
  text-sm text-slate-100 placeholder:text-slate-500
  transition-all duration-200
  hover:border-white/[0.12]
  focus:border-emerald-500/60 focus:bg-white/[0.06] focus:outline-none
  focus:ring-2 focus:ring-emerald-500/20
  disabled:opacity-40 disabled:cursor-not-allowed
`;

export const Input = forwardRef(function Input({ label, error, hint, id, className = '', type, onKeyDown, onBlur, onChange, ...props }, ref) {
  const isNumber = type === 'number';

  const handleKeyDown = (e) => {
    if (isNumber && ['e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault();
    }
    onKeyDown?.(e);
  };

  const handleBlur = (e) => {
    if (isNumber && e.target.value !== '') {
      const num = Number(e.target.value);
      const min = props.min !== undefined ? Number(props.min) : -Infinity;
      const max = props.max !== undefined ? Number(props.max) : Infinity;
      const clamped = Math.min(Math.max(num, min), max);
      if (clamped !== num) {
        // Sync DOM value and fire onChange (React controlled input workaround)
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value'
        ).set;
        nativeInputValueSetter.call(e.target, String(clamped));
        e.target.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    onBlur?.(e);
  };

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        type={type}
        className={`${baseClasses} ${error ? 'border-red-500/50 focus:border-red-500/60 focus:ring-red-500/20' : ''} ${className}`}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onChange={onChange}
        {...props}
      />
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, id, className = '', rows = 3, ...props }, ref) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        className={`${baseClasses} resize-none ${error ? 'border-red-500/50' : ''} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
});

export function Select({ label, error, hint, id, value, onChange, children, className = '', ...props }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const options = [];
  const childArray = Array.isArray(children) ? children.flat() : [children];
  for (const child of childArray) {
    if (child?.props) {
      options.push({
        value: child.props.value ?? '',
        label: child.props.children ?? '',
        disabled: child.props.disabled ?? false,
      });
    }
  }

  const selectedOption = options.find((o) => String(o.value) === String(value));
  const displayLabel = selectedOption?.label || options[0]?.label || 'Select...';
  const isPlaceholder = !value && value !== 0;

  useEffect(() => {
    if (!open) return;
    function handleClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open]);

  const handleSelect = (optValue) => {
    onChange?.({ target: { value: optValue } });
    setOpen(false);
  };

  return (
    <div className="space-y-1.5" ref={containerRef}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}

      <button
        type="button"
        id={id}
        onClick={() => !props.disabled && setOpen((o) => !o)}
        className={`
          ${baseClasses}
          flex items-center justify-between text-left cursor-pointer
          ${error ? 'border-red-500/50 focus:border-red-500/60 focus:ring-red-500/20' : ''}
          ${open ? 'border-emerald-500/60 ring-2 ring-emerald-500/20 bg-white/[0.06]' : ''}
          ${className}
        `}
        {...props}
      >
        <span className={isPlaceholder ? 'text-slate-500' : 'text-slate-100'}>
          {displayLabel}
        </span>
        <svg
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="relative z-50">
          <div className="absolute left-0 right-0 top-1 max-h-60 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#161b22] py-1 shadow-xl shadow-black/40">
            {options.map((opt, idx) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => handleSelect(opt.value)}
                  className={`
                    flex w-full items-center px-3.5 py-2 text-left text-sm transition-colors
                    ${opt.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}
                    ${
                      isSelected
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }
                  `}
                >
                  {opt.label}
                  {isSelected && (
                    <svg className="ml-auto h-4 w-4 shrink-0 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
