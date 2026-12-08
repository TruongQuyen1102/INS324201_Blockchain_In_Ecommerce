import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import { useTech } from '../../context/TechContext';

export const TechNotificationsPage: React.FC = () => {
  const {
    notifications,
    unreadNotiCount,
    toggleNotificationRead,
    markAllNotificationsRead,
  } = useTech();

  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const visible =
    tab === 'unread' ? notifications.filter((n) => !n.is_read) : notifications;

  return (
    <div className="max-w-[1000px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DAE1ED]">
        <div>
          <h1 className="text-[28px] font-bold text-[#002761] leading-tight">
            System Notifications
          </h1>
          <p className="text-sm text-[#48546E] mt-1">
            Real-time infrastructure alerts for Gas Station ETH, worker heartbeats, and escalated
            support threads
          </p>
        </div>

        {unreadNotiCount > 0 && (
          <button
            type="button"
            onClick={() => void markAllNotificationsRead()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0056D2] hover:text-[#0048B0] cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Mark all as read
          </button>
        )}
      </div>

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
          All Alerts ({notifications.length})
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
          Unread ({unreadNotiCount})
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-12 text-center">
          <Bell className="w-10 h-10 text-[#94A3B8] mx-auto mb-3" />
          <p className="text-base font-semibold text-[#002761]">All systems nominal!</p>
          <p className="text-sm text-[#757575] mt-1">No alerts to show in this filter.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((noti) => {
            const isSystem = noti.type === 'System_Alert';
            const isChat = noti.type === 'Chat';
            const Icon = isSystem ? ShieldAlert : isChat ? MessageSquare : AlertTriangle;
            const iconCls = isSystem
              ? 'bg-[#FDECEC] text-[#D32F2F]'
              : isChat
              ? 'bg-[#E3EEFF] text-[#0056D2]'
              : 'bg-[#FFF4E5] text-[#D97706]';

            return (
              <div
                key={noti.notification_id}
                className={`rounded-xl border p-4 transition-all flex items-start gap-3.5 ${
                  noti.is_read
                    ? 'bg-white border-[#DAE1ED]'
                    : 'bg-[#F3F8FF] border-[#C6DCFF] shadow-xs'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-full ${iconCls} flex items-center justify-center shrink-0 mt-0.5`}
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
                      onClick={() => void toggleNotificationRead(noti.notification_id)}
                      className="text-xs font-semibold text-[#757575] hover:text-[#0056D2] shrink-0 cursor-pointer"
                    >
                      {!noti.is_read ? (
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#0056D2]" />
                      ) : (
                        <span className="text-[11px]">Mark unread</span>
                      )}
                    </button>
                  </div>

                  <p className="text-sm text-[#48546E] mt-1 leading-relaxed">{noti.content}</p>

                  <div className="flex flex-wrap items-center gap-4 mt-3 text-xs">
                    <span className="text-[#757575]">{noti.created_label}</span>
                    <Link
                      to={noti.action_link}
                      onClick={() => {
                        if (!noti.is_read) void toggleNotificationRead(noti.notification_id);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#0056D2] hover:underline"
                    >
                      {noti.action_label}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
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
