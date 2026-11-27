import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const baseInputClass =
  'w-full min-h-[44px] rounded-civic border bg-surface px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted transition focus:outline-none focus:ring-2 focus:ring-navy-700/20 disabled:bg-subtle disabled:text-ink-muted';

export const Input = forwardRef(function Input({ label, error, helper, id, type, className = '', ...props }, ref) {
  const inputId = id || props.name;
  const isPassword = type === 'password';
  const [showPassword, setShowPassword] = useState(false);
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink-primary">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          className={`${baseInputClass} ${isPassword ? 'pr-11' : ''} ${error ? 'border-red-500 focus:border-red-600' : 'border-border focus:border-navy-700'} ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={props.disabled}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-civic text-ink-secondary transition hover:text-navy-900 focus:outline-none focus:text-navy-900 disabled:pointer-events-none disabled:opacity-40"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs font-medium text-red-700">{error}</p>}
      {!error && helper && <p className="text-xs text-ink-secondary">{helper}</p>}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, helper, id, rows = 4, className = '', ...props }, ref) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink-primary">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={`${baseInputClass} min-h-[104px] py-2.5 ${
          error ? 'border-red-500 focus:border-red-600' : 'border-border focus:border-navy-700'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-medium text-red-700">{error}</p>}
      {!error && helper && <p className="text-xs text-ink-secondary">{helper}</p>}
    </div>
  );
});

export const Select = forwardRef(function Select({ label, error, helper, id, children, className = '', ...props }, ref) {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink-primary">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={inputId}
        className={`${baseInputClass} ${error ? 'border-red-500 focus:border-red-600' : 'border-border focus:border-navy-700'} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs font-medium text-red-700">{error}</p>}
      {!error && helper && <p className="text-xs text-ink-secondary">{helper}</p>}
    </div>
  );
});
