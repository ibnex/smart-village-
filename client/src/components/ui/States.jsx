import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-wider text-marigold-700">{eyebrow}</p>
        )}
        <h1 className="mt-0.5 font-display text-xl font-bold tracking-tight text-navy-900 sm:text-2xl">
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-ink-secondary">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-civic border border-dashed border-border bg-surface px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-navy-700">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-3 font-display text-base font-semibold text-navy-900">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-ink-secondary">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Unable to load information', message, onRetry }) {
  return (
    <div className="rounded-civic border border-red-200 bg-red-50 p-5">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
        <div className="flex-1">
          <h3 className="font-display text-sm font-bold text-red-900">{title}</h3>
          {message && <p className="mt-1 text-sm text-red-800">{message}</p>}
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry} className="mt-3">
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="animate-pulse rounded-civic border border-border bg-surface p-5">
      <div className="h-4 w-1/3 rounded bg-subtle" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <div key={idx} className="h-3 w-full rounded bg-subtle" />
        ))}
      </div>
    </div>
  );
}
