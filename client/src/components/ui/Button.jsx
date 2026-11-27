export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  fullWidth = false,
  disabled = false,
  className = '',
  ...props
}) {
  const variants = {
    primary: 'bg-navy-800 text-white hover:bg-navy-900 border border-navy-800 shadow-civic',
    secondary: 'bg-surface text-navy-900 hover:bg-subtle border border-border shadow-civic',
    marigold: 'bg-marigold-600 text-white hover:bg-marigold-700 border border-marigold-600 shadow-civic',
    green: 'bg-civicGreen-700 text-white hover:bg-civicGreen-800 border border-civicGreen-700 shadow-civic',
    teal: 'bg-civicTeal-700 text-white hover:bg-civicTeal-600 border border-civicTeal-700 shadow-civic',
    danger: 'bg-red-700 text-white hover:bg-red-800 border border-red-700 shadow-civic',
    ghost: 'bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink-primary border border-transparent'
  };

  const sizes = {
    sm: 'min-h-[38px] px-3 py-1.5 text-xs',
    md: 'min-h-[44px] px-4 py-2.5 text-sm',
    lg: 'min-h-[48px] px-5 py-3 text-sm sm:text-base'
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-civic font-semibold transition focus:outline-none focus:ring-2 focus:ring-navy-700/30 disabled:cursor-not-allowed disabled:opacity-50 ${
        variants[variant]
      } ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
