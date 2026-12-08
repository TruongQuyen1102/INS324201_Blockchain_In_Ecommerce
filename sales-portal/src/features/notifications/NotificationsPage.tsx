import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  Card,
  Drawer,
  EmptyState,
  ErrorState,
  LoadingState,
  MaterialIcon,
  useToast,
} from '../../components';
import type { NotificationFilter, NotificationRecord } from '../../domain/communication.types';
import { ApiError } from '../../services/apiClient';
import { notificationRepository } from '../../services/repositories';
import { formatOrderDateTime } from '../orders/orderFormatters';

const FILTER_TABS: { value: NotificationFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
];

function getNotificationIconMeta(notification: NotificationRecord): {
  icon: string;
  wrapperClass: string;
  badgeClass: string;
} {
  if (notification.type === 'Payment') {
    return {
      icon: 'report',
      wrapperClass: 'bg-error-surface text-error',
      badgeClass: 'bg-error-surface text-on-error-surface',
    };
  }
  return {
    icon: 'receipt_long',
    wrapperClass: 'bg-info-surface text-primary',
    badgeClass: 'bg-info-surface text-on-info-surface',
  };
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const notificationsQuery = useQuery({
    queryKey: ['notifications', 'all'],
    queryFn: () => notificationRepository.listNotifications('all'),
  });

  const detailQuery = useQuery({
    queryKey: ['notifications', 'detail', selectedId],
    queryFn: () => notificationRepository.getNotificationById(selectedId!),
    enabled: selectedId !== null,
  });

  const toggleReadMutation = useMutation({
    mutationFn: ({ notificationId, isRead }: { notificationId: number; isRead: boolean }) =>
      notificationRepository.setReadStatus(notificationId, isRead),
    onMutate: ({ notificationId }) => {
      setUpdatingId(notificationId);
      setFeedback(null);
    },
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.setQueryData(['notifications', 'detail', updated.notificationId], updated);
      const msg = updated.isRead
        ? `"${updated.title}" marked as Read.`
        : `"${updated.title}" marked as Unread.`;
      setFeedback({ type: 'success', message: msg });
      showToast(msg, 'success');
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to update notification read status.';
      setFeedback({ type: 'error', message: msg });
      showToast(msg, 'error');
    },
    onSettled: () => {
      setUpdatingId(null);
    },
  });

  const allNotifications = useMemo(() => notificationsQuery.data ?? [], [notificationsQuery.data]);

  const unreadCount = useMemo(
    () => allNotifications.filter((n) => !n.isRead).length,
    [allNotifications],
  );

  const readCount = allNotifications.length - unreadCount;

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'unread') return allNotifications.filter((n) => !n.isRead);
    if (activeFilter === 'read') return allNotifications.filter((n) => n.isRead);
    return allNotifications;
  }, [allNotifications, activeFilter]);

  const selectedNotification = useMemo(() => {
    if (selectedId === null) return null;
    return (
      detailQuery.data ?? allNotifications.find((n) => n.notificationId === selectedId) ?? null
    );
  }, [detailQuery.data, allNotifications, selectedId]);

  const countsByFilter: Record<NotificationFilter, number> = {
    all: allNotifications.length,
    unread: unreadCount,
    read: readCount,
  };

  return (
    <div className="flex flex-col gap-lg min-w-0">
      <section className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center gap-sm">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
              Notifications
            </h1>
            <span
              aria-live="polite"
              className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-info-surface text-on-info-surface"
            >
              <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
              <span className="font-label text-label-sm font-semibold tabular-nums">
                {unreadCount} Unread
              </span>
            </span>
          </div>
          <p className="font-body text-body-md text-slate">
            Stay updated on customer orders, payment issues, and important Sales alerts.
          </p>
        </div>
      </section>

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-md p-md rounded-md border ${
            feedback.type === 'error'
              ? 'bg-error-surface border-error text-on-error-surface'
              : 'bg-success-surface border-success text-on-success-surface'
          }`}
        >
          <div className="flex items-center gap-sm">
            <MaterialIcon name={feedback.type === 'error' ? 'error' : 'check_circle'} size={20} />
            <span className="font-label text-label-lg">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification feedback"
            className="p-xs rounded hover:bg-surface"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>
      ) : null}

      <Card className="overflow-hidden min-w-0">
        <div
          role="tablist"
          aria-label="Notification filter"
          className="px-lg pt-md border-b border-border-gray flex items-center gap-lg overflow-x-auto"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(tab.value)}
                className={`pb-sm border-b-2 flex items-center gap-xs transition-colors duration-state-change whitespace-nowrap ${
                  active
                    ? 'border-primary text-primary font-semibold'
                    : 'border-transparent text-slate hover:text-navy'
                }`}
              >
                <span className="font-label text-label-lg">{tab.label}</span>
                <span
                  className={`font-label text-label-sm px-xs rounded-full tabular-nums ${
                    active ? 'bg-primary-light text-navy' : 'bg-surface-secondary text-slate'
                  }`}
                >
                  {countsByFilter[tab.value]}
                </span>
              </button>
            );
          })}
        </div>

        {notificationsQuery.isLoading ? (
          <div className="p-lg">
            <LoadingState label="Loading notifications..." />
          </div>
        ) : notificationsQuery.isError ? (
          <div className="p-lg">
            <ErrorState
              title="Failed to load notifications"
              message={
                notificationsQuery.error instanceof ApiError
                  ? notificationsQuery.error.message
                  : 'Unable to retrieve Sales notifications. Please try again.'
              }
              onRetry={() => void notificationsQuery.refetch()}
            />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-lg">
            <EmptyState
              icon="notifications_off"
              title={
                activeFilter === 'unread'
                  ? 'No unread notifications'
                  : activeFilter === 'read'
                    ? 'No read notifications'
                    : 'No notifications'
              }
              description={
                activeFilter === 'all'
                  ? 'You are all caught up. New order updates and alerts will appear here.'
                  : 'No notifications match this filter view.'
              }
              action={
                activeFilter !== 'all' ? (
                  <Button variant="secondary" onClick={() => setActiveFilter('all')}>
                    Show All Notifications
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-border-gray" aria-label="Notification inbox list">
            {filteredNotifications.map((notification) => {
              const iconMeta = getNotificationIconMeta(notification);
              const isBusy = updatingId === notification.notificationId;
              return (
                <li
                  key={notification.notificationId}
                  className={`p-lg flex flex-col sm:flex-row sm:items-start justify-between gap-md transition-colors duration-state-change ${
                    notification.isRead
                      ? 'bg-surface hover:bg-ice-blue'
                      : 'bg-primary-light hover:bg-ice-blue'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(notification.notificationId)}
                    className="flex items-start gap-md text-left flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                  >
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${iconMeta.wrapperClass}`}
                    >
                      <MaterialIcon name={iconMeta.icon} size={20} />
                    </span>

                    <div className="flex flex-col gap-xs min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-xs">
                        {!notification.isRead ? (
                          <span
                            className="w-2 h-2 rounded-full bg-primary shrink-0"
                            aria-label="Unread indicator"
                          />
                        ) : null}
                        <span
                          className={`font-label text-label-lg ${
                            notification.isRead ? 'text-dark-gray' : 'text-navy font-semibold'
                          }`}
                        >
                          {notification.title}
                        </span>
                        <span
                          className={`px-sm py-0.5 rounded-full font-label text-label-sm font-semibold ${iconMeta.badgeClass}`}
                        >
                          {notification.type}
                        </span>
                        {notification.relatedOrderCode ? (
                          <span className="px-xs py-0.5 rounded bg-surface border border-border-gray font-label text-label-sm text-navy tabular-nums">
                            {notification.relatedOrderCode}
                          </span>
                        ) : null}
                      </div>

                      <p
                        className={`font-body text-body-md ${
                          notification.isRead ? 'text-slate' : 'text-dark-gray'
                        }`}
                      >
                        {notification.content}
                      </p>

                      <div className="flex flex-wrap items-center gap-sm font-label text-label-sm text-medium-gray tabular-nums">
                        <span>{formatOrderDateTime(notification.createdAt)}</span>
                        <span>·</span>
                        <span>{notification.isRead ? 'Read' : 'Unread'}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-xs shrink-0 sm:pt-xs">
                    <Button
                      variant="secondary"
                      isLoading={isBusy}
                      loadingLabel="Updating..."
                      onClick={() =>
                        toggleReadMutation.mutate({
                          notificationId: notification.notificationId,
                          isRead: !notification.isRead,
                        })
                      }
                      leftIcon={
                        <MaterialIcon
                          name={notification.isRead ? 'mark_email_unread' : 'mark_email_read'}
                          size={16}
                        />
                      }
                    >
                      {notification.isRead ? 'Mark as Unread' : 'Mark as Read'}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => setSelectedId(notification.notificationId)}
                    >
                      View Details
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Drawer
        isOpen={selectedId !== null}
        onClose={() => setSelectedId(null)}
        title="Notification Details"
        footer={
          selectedNotification ? (
            <div className="w-full flex flex-wrap items-center justify-between gap-sm">
              <Button
                variant="secondary"
                isLoading={updatingId === selectedNotification.notificationId}
                loadingLabel="Updating..."
                onClick={() =>
                  toggleReadMutation.mutate({
                    notificationId: selectedNotification.notificationId,
                    isRead: !selectedNotification.isRead,
                  })
                }
                leftIcon={
                  <MaterialIcon
                    name={selectedNotification.isRead ? 'mark_email_unread' : 'mark_email_read'}
                    size={18}
                  />
                }
              >
                {selectedNotification.isRead ? 'Mark as Unread' : 'Mark as Read'}
              </Button>
              <Button variant="secondary" onClick={() => setSelectedId(null)}>
                Close
              </Button>
            </div>
          ) : undefined
        }
      >
        {detailQuery.isLoading && !selectedNotification ? (
          <LoadingState label="Loading notification details..." />
        ) : detailQuery.isError ? (
          <ErrorState
            title="Unable to open notification"
            message={
              detailQuery.error instanceof ApiError
                ? detailQuery.error.message
                : 'This notification could not be loaded.'
            }
            onRetry={() => void detailQuery.refetch()}
          />
        ) : selectedNotification ? (
          <div className="flex flex-col gap-lg">
            <div className="flex items-center justify-between gap-sm">
              <span
                className={`inline-flex items-center gap-xs px-sm py-xs rounded-full font-label text-label-sm font-semibold ${
                  getNotificationIconMeta(selectedNotification).badgeClass
                }`}
              >
                <MaterialIcon name={getNotificationIconMeta(selectedNotification).icon} size={16} />
                <span>{selectedNotification.type} Notification</span>
              </span>

              <span
                className={`inline-flex items-center gap-xs px-sm py-xs rounded-full font-label text-label-sm font-semibold ${
                  selectedNotification.isRead
                    ? 'bg-surface-secondary text-slate border border-border-gray'
                    : 'bg-info-surface text-on-info-surface'
                }`}
              >
                {!selectedNotification.isRead ? (
                  <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                ) : null}
                <span>{selectedNotification.isRead ? 'Read' : 'Unread'}</span>
              </span>
            </div>

            <div className="flex flex-col gap-xs">
              <h3 className="font-headline text-headline-sm text-navy">
                {selectedNotification.title}
              </h3>
              <span className="font-label text-label-sm text-medium-gray tabular-nums">
                {formatOrderDateTime(selectedNotification.createdAt)}
              </span>
            </div>

            <div className="p-md rounded-md bg-ice-blue border border-border-gray">
              <p className="font-body text-body-md text-dark-gray">
                {selectedNotification.content}
              </p>
            </div>

            {selectedNotification.relatedOrderId ? (
              <div className="flex flex-col gap-sm pt-sm border-t border-border-gray">
                <span className="font-label text-label-sm font-semibold text-slate">
                  Related Customer Order
                </span>
                <div className="p-md rounded border border-border-gray bg-surface flex items-center justify-between gap-sm">
                  <span className="font-label text-label-lg text-navy tabular-nums">
                    {selectedNotification.relatedOrderCode ??
                      `Order #${selectedNotification.relatedOrderId}`}
                  </span>
                  <span className="font-label text-label-sm text-slate">
                    Order #{selectedNotification.relatedOrderId}
                  </span>
                </div>
                <Link
                  to={`/orders/${selectedNotification.relatedOrderId}`}
                  onClick={() => setSelectedId(null)}
                  className="inline-flex items-center justify-center gap-xs px-md py-sm rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg"
                >
                  <MaterialIcon name="receipt_long" size={18} />
                  <span>View Related Order</span>
                </Link>
              </div>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
