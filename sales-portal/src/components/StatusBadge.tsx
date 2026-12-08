import type { CourseVisibilityStatus } from '../domain/course.types';
import type { OrderStatus } from '../domain/order.types';
import type { ConversationStatus } from '../domain/communication.types';

export type BadgeStatus = OrderStatus | CourseVisibilityStatus | ConversationStatus;

interface StatusStyle {
  container: string;
  dot: string;
}

const STATUS_STYLES: Record<BadgeStatus, StatusStyle> = {
  Paid: {
    container: 'bg-success-surface text-on-success-surface',
    dot: 'bg-success',
  },
  Published: {
    container: 'bg-success-surface text-on-success-surface',
    dot: 'bg-success',
  },
  Confirming: {
    container: 'bg-info-surface text-on-info-surface',
    dot: 'bg-info',
  },
  Open: {
    container: 'bg-info-surface text-on-info-surface',
    dot: 'bg-info',
  },
  'Pending Payment': {
    container: 'bg-warning-surface text-on-warning-surface',
    dot: 'bg-warning',
  },
  Draft: {
    container: 'bg-warning-surface text-on-warning-surface',
    dot: 'bg-warning',
  },
  Escalated: {
    container: 'bg-warning-surface text-on-warning-surface',
    dot: 'bg-warning',
  },
  'Payment Exception': {
    container: 'bg-error-surface text-on-error-surface',
    dot: 'bg-error',
  },
  Expired: {
    container: 'bg-surface-secondary text-slate border border-border-gray',
    dot: 'bg-medium-gray',
  },
  Cancelled: {
    container: 'bg-surface-secondary text-slate border border-border-gray',
    dot: 'bg-medium-gray',
  },
  Hidden: {
    container: 'bg-surface-secondary text-slate border border-border-gray',
    dot: 'bg-medium-gray',
  },
  Closed: {
    container: 'bg-surface-secondary text-slate border border-border-gray',
    dot: 'bg-medium-gray',
  },
};

interface StatusBadgeProps {
  status: BadgeStatus;
  className?: string;
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.Expired;

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-xs px-sm py-xs rounded-full font-label text-label-sm font-semibold whitespace-nowrap ${style.container} ${className}`.trim()}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
