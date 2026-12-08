import type { ReactNode } from 'react';
import { Button } from './Button';
import { MaterialIcon } from './Icon';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="py-2xl px-lg flex flex-col items-center justify-center gap-sm text-center"
    >
      <div className="w-8 h-8 rounded-full border-2 border-primary-light border-t-primary animate-spin" />
      <p className="font-label text-label-lg text-slate">{label}</p>
    </div>
  );
}

interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon = 'inbox', title, description, action }: EmptyStateProps) {
  return (
    <div className="py-2xl px-lg flex flex-col items-center justify-center text-center gap-sm">
      <div className="w-12 h-12 rounded-full bg-ice-blue text-primary flex items-center justify-center">
        <MaterialIcon name={icon} size={24} />
      </div>
      <h3 className="font-title text-title-lg text-navy">{title}</h3>
      <p className="font-body text-body-md text-slate max-w-md">{description}</p>
      {action ? <div className="mt-xs">{action}</div> : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Unable to load data', message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="p-lg rounded-md bg-error-surface border border-error text-on-error-surface flex flex-wrap items-center justify-between gap-md"
    >
      <div className="flex items-start gap-sm">
        <MaterialIcon name="error" size={20} className="mt-xs" />
        <div className="flex flex-col gap-xs">
          <p className="font-label text-label-lg font-semibold">{title}</p>
          <p className="font-body text-body-md">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <Button
          variant="secondary"
          onClick={onRetry}
          leftIcon={<MaterialIcon name="refresh" size={18} />}
        >
          Retry
        </Button>
      ) : null}
    </div>
  );
}
