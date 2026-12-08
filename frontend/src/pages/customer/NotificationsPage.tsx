import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  Clock,
  Gift,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppNotification } from '../../types';

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} mins ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hours ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) return `${diffDays} days ago`;
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getNotificationIcon(n: AppNotification) {
  if (n.type === 'System_Alert' || n.title.toLowerCase().includes('exception')) {
    return {
      bg: 'bg-[#FDECEC]',
      color: 'text-[#D32F2F]',
      Icon: AlertTriangle,
    };
  }
  if (n.title.toLowerCase().includes('finality') || n.title.toLowerCase().includes('confirmed')) {
    return {
      bg: 'bg-[#E6F6EF]',
      color: 'text-[#1B8057]',
      Icon: ShieldCheck,
    };
  }
  if (n.title.toLowerCase().includes('expiring') || n.type === 'Order') {
    return {
      bg: 'bg-[#FFF4E5]',
      color: 'text-[#F28100]',
      Icon: Clock,
    };
  }
  if (n.type === 'Promo') {
    return {
      bg: 'bg-[#E3EEFF]',
      color: 'text-[#0056D2]',
      Icon: Gift,
    };
  }
  return {
    bg: 'bg-[#E3EEFF]',
    color: 'text-[#0056D2]',
    Icon: Zap,
  };
}

export const NotificationsPage: React.FC = () => {
  const {
    currentUser,
    userNotifications,
    unreadNotificationCount,
    toggleNotificationRead,
    markAllNotificationsRead,
  } = useApp();

  const [tab, setTab] = useState<'all' | 'unread'>('all');

  if (!currentUser) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-20 text-center">
        <Bell className="w-12 h-12 text-[#0056D2] mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Sign in to view notifications</h1>
        <p className="text-sm text-[#757575] mb-6">
          Receive real-time alerts for on-chain confirmations, provisional unlocks, and order updates.
        </p>
        <Link
          to="/signin"
          className="inline-flex items-center px-6 py-2.5 rounded-lg bg-[#0056D2] text-white font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const visible =
    tab === 'unread' ? userNotifications.filter((n) => !n.is_read) : userNotifications;

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DAE1ED]">
        <div>
          <h1 className="text-3xl font-bold text-[#002761]">Notifications</h1>
          <p className="text-sm text-[#48546E] mt-1">
            Real-time alerts for on-chain block confirmations, provisional unlocks, and order status
            updates
          </p>
        </div>

        {unreadNotificationCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0056D2] hover:text-[#0048B0] cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Mark all as read
          </button>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2.5 mt-6 mb-6">
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold cursor-pointer ${
            tab === 'all'
              ? 'bg-[#002761] text-white'
              : 'bg-white text-[#48546E] border border-[#DAE1ED] hover:border-[#0056D2]'
          }`}
        >
          All Notifications ({userNotifications.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('unread')}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold cursor-pointer ${
            tab === 'unread'
              ? 'bg-[#002761] text-white'
              : 'bg-white text-[#48546E] border border-[#DAE1ED] hover:border-[#0056D2]'
          }`}
        >
          Unread ({unreadNotificationCount})
        </button>
      </div>

      {/* Notification Cards */}
      {visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-12 text-center">
          <Bell className="w-10 h-10 text-[#94A3B8] mx-auto mb-3" />
          <p className="text-base font-semibold text-[#002761]">You&apos;re all caught up!</p>
          <p className="text-sm text-[#757575] mt-1">No notifications to show in this filter.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((noti) => {
            const { bg, color, Icon } = getNotificationIcon(noti);
            return (
              <div
                key={noti.notification_id}
                className={`rounded-xl border p-4 transition-all flex items-start gap-3.5 ${
                  noti.is_read
                    ? 'bg-white border-[#DAE1ED]'
                    : 'bg-[#F3F8FF] border-[#C6DCFF] shadow-card'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-full ${bg} ${color} flex items-center justify-center shrink-0 mt-0.5`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-bold text-[#002761] leading-snug">
                      {noti.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => toggleNotificationRead(noti.notification_id)}
                      title={noti.is_read ? 'Mark as unread' : 'Mark as read'}
                      className="flex items-center gap-1.5 text-xs font-semibold text-[#757575] hover:text-[#0056D2] shrink-0 cursor-pointer"
                    >
                      {!noti.is_read ? (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0056D2]" />
                      ) : (
                        <span className="text-[11px]">Mark unread</span>
                      )}
                    </button>
                  </div>

                  <p className="text-sm text-[#48546E] mt-1 leading-relaxed">{noti.content}</p>

                  <div className="flex flex-wrap items-center gap-4 mt-3 text-xs">
                    <span className="text-[#757575]">{formatRelativeDate(noti.created_at)}</span>
                    {noti.action_link && noti.action_label && (
                      <Link
                        to={noti.action_link}
                        onClick={() => {
                          if (!noti.is_read) toggleNotificationRead(noti.notification_id);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-[#0056D2] hover:underline"
                      >
                        {noti.action_label}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
