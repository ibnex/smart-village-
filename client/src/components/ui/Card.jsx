export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div className={`rounded-civic border border-border bg-surface shadow-civic ${padding} ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
      <div>
        <h2 className="font-display text-base font-bold text-navy-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-ink-secondary">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
