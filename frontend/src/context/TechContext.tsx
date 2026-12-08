import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getStaffToken, salesApiRequest, setStaffToken } from '../services/salesApiClient';
import { useSales } from './SalesContext';

export interface TechWorkerMonitor {
  monitor_id: number;
  service_name: string;
  status: string;
  last_heartbeat: string;
  last_processed_block: number | null;
  error_message: string | null;
}

export interface TechOverview {
  network: string;
  chainId: number;
  rpcUrl: string;
  rpcOnline: boolean;
  rpcLatencyMs: number;
  latestBlock: number;
  gasStation: {
    address: string;
    balanceEth: number;
    lowThresholdEth: number;
    isLow: boolean;
  };
  treasury: {
    address: string;
    balanceUsdc: number;
    totalSweptUsdc: number;
  };
  monitors: TechWorkerMonitor[];
  stats: {
    total_orders: number;
    paid_orders: number;
    confirming_orders: number;
    exception_orders: number;
    settled_volume_usd: number;
    total_wallets: number;
    ready_to_sweep: number;
    swept_wallets: number;
  };
}

export interface TechLogRow {
  wallet_id: number;
  order_id: number;
  order_code: string;
  order_status: string;
  final_amount: number;
  derivation_index: number;
  wallet_address: string;
  network: string;
  token_symbol: string;
  expected_amount: number;
  wallet_status: string;
  wallet_created_at: string;
  tx_id: number | null;
  deposit_tx_hash: string | null;
  from_address: string | null;
  amount_received: number | null;
  block_number: number | null;
  confirmations: number;
  tx_status: string | null;
  exception_reason: string | null;
  detected_at: string | null;
  sweep_id: number | null;
  sweep_type: string | null;
  gas_tx_hash: string | null;
  gas_funded_eth: number | null;
  sweep_tx_hash: string | null;
  amount_swept: number | null;
  destination_address: string | null;
  sweep_status: string | null;
  sweep_error: string | null;
  sweep_completed_at: string | null;
}

export interface TechTreasuryConfig {
  treasury_address: string;
  gas_station_address: string;
  low_gas_threshold_eth: number;
}

export interface TechTreasuryAudit {
  audit_id: number;
  old_address: string;
  new_address: string;
  reason: string;
  changed_at: string;
  changed_by_name: string;
  changed_by_email: string;
}

export interface TechPaymentMethod {
  payment_method_id: number;
  method_code: string;
  method_name: string;
  is_enabled: boolean;
  config_details: Record<string, unknown>;
  updated_by_name: string | null;
  updated_at: string;
}

export interface TechUserRecord {
  user_id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  oauth_provider: string;
  avatar_url: string | null;
  role: 'Customer' | 'Sales' | 'Technician';
  is_active: boolean;
  created_at: string;
}

export interface TechChatMessage {
  id: number;
  sender_name: string;
  sender_role: 'Customer' | 'Sales' | 'Technician';
  content: string;
  attachment: string | null;
  sent_at: string;
}

export interface TechConversation {
  conversation_id: number;
  conversation_type: 'Escalated' | 'Internal';
  title: string;
  subtitle: string;
  assigned_tech_name: string | null;
  status: 'Open' | 'Escalated' | 'Closed';
  unread: boolean;
  linked_order_code: string | null;
  updated_label: string;
  messages: TechChatMessage[];
}

export interface TechNotification {
  notification_id: number;
  title: string;
  content: string;
  type: string;
  is_read: boolean;
  created_label: string;
  action_label: string;
  action_link: string;
}

export interface TechRefundRecord {
  refund_id: number;
  order_id: number;
  order_code: string;
  order_status: string;
  exception_reason: string | null;
  customer_name: string;
  customer_email: string;
  method_code: string;
  method_name: string;
  refund_amount: number;
  destination_address: string;
  onchain_from_address: string | null;
  reason: string;
  refund_status: 'Pending' | 'Under_Review' | 'Approved' | 'Rejected' | 'Refunded';
  refund_tx_hash: string | null;
  admin_note: string | null;
  reviewed_by_name: string | null;
  wallet_id: number | null;
  derivation_index: number | null;
  wallet_address: string | null;
  wallet_status: string | null;
  network: string | null;
  token_symbol: string;
  refund_source:
    | 'HD Deposit Wallet (Gas Station Funded)'
    | 'Enterprise Treasury Vault'
    | 'VietQR Bank Transfer';
  created_at: string;
  resolved_at: string | null;
}

interface TechToast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface TechContextValue {
  techUser: ReturnType<typeof useSales>['staffUser'];
  loading: boolean;
  overview: TechOverview | null;
  logs: TechLogRow[];
  treasuryConfig: TechTreasuryConfig | null;
  treasuryAudits: TechTreasuryAudit[];
  paymentMethods: TechPaymentMethod[];
  users: TechUserRecord[];
  refunds: TechRefundRecord[];
  conversations: TechConversation[];
  notifications: TechNotification[];
  unreadChatCount: number;
  unreadNotiCount: number;

  refreshAll: () => Promise<void>;
  triggerManualSweep: (walletId: number) => Promise<boolean>;
  executeRefund: (
    refundId: number,
    payload: { mode: 'onchain' | 'manual'; refund_tx_hash?: string; admin_note?: string }
  ) => Promise<boolean>;
  updateTreasury: (payload: {
    new_address: string;
    low_gas_threshold_eth?: number;
    reason: string;
  }) => Promise<boolean>;
  togglePaymentMethod: (id: number, isEnabled: boolean) => Promise<void>;
  updatePaymentMethodConfig: (
    id: number,
    configDetails: Record<string, unknown>
  ) => Promise<boolean>;

  createUser: (payload: {
    full_name: string;
    email: string;
    phone_number: string;
    password: string;
    role: 'Customer' | 'Sales' | 'Technician';
  }) => Promise<boolean>;
  updateUser: (
    userId: number,
    payload: {
      full_name: string;
      email: string;
      phone_number: string;
      role: 'Customer' | 'Sales' | 'Technician';
      is_active: boolean;
      password?: string;
    }
  ) => Promise<boolean>;
  toggleUserStatus: (userId: number, isActive: boolean) => Promise<void>;
  deleteUser: (userId: number) => Promise<void>;

  markConversationRead: (convId: number) => void;
  startInternalChat: (salesId?: number) => Promise<number | null>;
  sendTechMessage: (convId: number, content: string, attachment?: string | null) => Promise<void>;
  deleteConversation: (convId: number) => Promise<void>;

  toggleNotificationRead: (id: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  techLogout: () => void;
  toasts: TechToast[];
  showToast: (message: string, type?: TechToast['type']) => void;
  dismissToast: (id: string) => void;
}

const TechContext = createContext<TechContextValue | undefined>(undefined);

export const TechProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { staffUser, staffLogout } = useSales();
  const isTech = staffUser?.role === 'Technician';

  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<TechOverview | null>(null);
  const [logs, setLogs] = useState<TechLogRow[]>([]);
  const [treasuryConfig, setTreasuryConfig] = useState<TechTreasuryConfig | null>(null);
  const [treasuryAudits, setTreasuryAudits] = useState<TechTreasuryAudit[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<TechPaymentMethod[]>([]);
  const [users, setUsers] = useState<TechUserRecord[]>([]);
  const [refunds, setRefunds] = useState<TechRefundRecord[]>([]);
  const [conversations, setConversations] = useState<TechConversation[]>([]);
  const [notifications, setNotifications] = useState<TechNotification[]>([]);
  const [toasts, setToasts] = useState<TechToast[]>([]);

  const readLastMsgRef = useRef<Record<number, number>>({});

  const showToast = useCallback((message: string, type: TechToast['type'] = 'info') => {
    const id = `tt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const applyReadMemory = useCallback((convs: TechConversation[]) => {
    return convs.map((c) => {
      const last = c.messages[c.messages.length - 1];
      const readId = readLastMsgRef.current[c.conversation_id];
      if (last && readId !== undefined && last.id <= readId) {
        return { ...c, unread: false };
      }
      return c;
    });
  }, []);

  const refreshAll = useCallback(async () => {
    if (!getStaffToken() || !isTech) return;
    setLoading(true);
    try {
      const [ov, lg, tr, pm, us, rf, cv, nt] = await Promise.all([
        salesApiRequest<TechOverview>('/tech/overview'),
        salesApiRequest<{ logs: TechLogRow[] }>('/tech/logs'),
        salesApiRequest<{ config: TechTreasuryConfig; auditLogs: TechTreasuryAudit[] }>(
          '/tech/treasury'
        ),
        salesApiRequest<{ methods: TechPaymentMethod[] }>('/tech/payment-methods'),
        salesApiRequest<{ users: TechUserRecord[] }>('/tech/users'),
        salesApiRequest<{ refunds: TechRefundRecord[] }>('/tech/refunds'),
        salesApiRequest<{ conversations: TechConversation[] }>('/tech/conversations'),
        salesApiRequest<{ notifications: TechNotification[] }>('/tech/notifications'),
      ]);

      setOverview(ov);
      setLogs(lg.logs || []);
      setTreasuryConfig(tr.config || null);
      setTreasuryAudits(tr.auditLogs || []);
      setPaymentMethods(pm.methods || []);
      setUsers(us.users || []);
      setRefunds(rf.refunds || []);
      setConversations(applyReadMemory(cv.conversations || []));
      setNotifications(nt.notifications || []);
    } catch {
      // keep previous state if transient failure
    } finally {
      setLoading(false);
    }
  }, [isTech, applyReadMemory]);

  const syncRealtime = useCallback(async () => {
    if (!getStaffToken() || !isTech) return;
    try {
      const [cv, nt, rf] = await Promise.all([
        salesApiRequest<{ conversations: TechConversation[] }>('/tech/conversations'),
        salesApiRequest<{ notifications: TechNotification[] }>('/tech/notifications'),
        salesApiRequest<{ refunds: TechRefundRecord[] }>('/tech/refunds'),
      ]);
      setConversations(applyReadMemory(cv.conversations || []));
      setNotifications(nt.notifications || []);
      setRefunds(rf.refunds || []);
    } catch {
      // ignore
    }
  }, [isTech, applyReadMemory]);

  useEffect(() => {
    if (isTech && getStaffToken()) {
      void refreshAll();
    }
  }, [isTech, refreshAll]);

  useEffect(() => {
    if (!isTech || !getStaffToken()) return;
    const timer = window.setInterval(() => {
      void syncRealtime();
    }, 3000);
    const onFocus = () => {
      void syncRealtime();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [isTech, syncRealtime]);

  const triggerManualSweep = async (walletId: number) => {
    try {
      const res = await salesApiRequest<{ message: string }>(`/tech/sweep/${walletId}`, {
        method: 'POST',
      });
      showToast(res.message || 'Manual sweep completed.', 'success');
      await refreshAll();
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Manual sweep failed.', 'error');
      await refreshAll();
      return false;
    }
  };

  const executeRefund: TechContextValue['executeRefund'] = async (refundId, payload) => {
    try {
      const res = await salesApiRequest<{ message: string; refund_tx_hash: string }>(
        `/tech/refunds/${refundId}/execute`,
        { method: 'POST', body: payload }
      );
      showToast(`${res.message} (${res.refund_tx_hash.slice(0, 14)}...)`, 'success');
      await refreshAll();
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to execute refund.', 'error');
      return false;
    }
  };

  const updateTreasury: TechContextValue['updateTreasury'] = async (payload) => {
    try {
      const res = await salesApiRequest<{ message: string }>('/tech/treasury', {
        method: 'PUT',
        body: payload,
      });
      showToast(res.message || 'Treasury updated.', 'success');
      await refreshAll();
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update Treasury.', 'error');
      return false;
    }
  };

  const togglePaymentMethod = async (id: number, isEnabled: boolean) => {
    try {
      await salesApiRequest(`/tech/payment-methods/${id}/toggle`, {
        method: 'PATCH',
        body: { is_enabled: isEnabled },
      });
      setPaymentMethods((prev) =>
        prev.map((m) => (m.payment_method_id === id ? { ...m, is_enabled: isEnabled } : m))
      );
      showToast(
        `Payment gateway ${isEnabled ? 'enabled' : 'disabled'} (synced with Customer Checkout).`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to toggle gateway.', 'error');
    }
  };

  const updatePaymentMethodConfig = async (
    id: number,
    configDetails: Record<string, unknown>
  ) => {
    try {
      await salesApiRequest(`/tech/payment-methods/${id}/config`, {
        method: 'PUT',
        body: { config_details: configDetails },
      });
      showToast('Gateway configuration saved and synced.', 'success');
      await refreshAll();
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save configuration.', 'error');
      return false;
    }
  };

  const createUser: TechContextValue['createUser'] = async (payload) => {
    try {
      await salesApiRequest('/tech/users', { method: 'POST', body: payload });
      showToast(`Created account for ${payload.full_name} (${payload.role}).`, 'success');
      await refreshAll();
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create user.', 'error');
      return false;
    }
  };

  const updateUser: TechContextValue['updateUser'] = async (userId, payload) => {
    try {
      await salesApiRequest(`/tech/users/${userId}`, { method: 'PUT', body: payload });
      showToast('User account updated.', 'success');
      await refreshAll();
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update user.', 'error');
      return false;
    }
  };

  const toggleUserStatus = async (userId: number, isActive: boolean) => {
    try {
      await salesApiRequest(`/tech/users/${userId}/status`, {
        method: 'PATCH',
        body: { is_active: isActive },
      });
      setUsers((prev) =>
        prev.map((u) => (u.user_id === userId ? { ...u, is_active: isActive } : u))
      );
      showToast(`Account ${isActive ? 'activated' : 'deactivated'}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const deleteUser = async (userId: number) => {
    try {
      await salesApiRequest(`/tech/users/${userId}`, { method: 'DELETE' });
      setUsers((prev) => prev.filter((u) => u.user_id !== userId));
      showToast('User account deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete user.', 'error');
    }
  };

  const markConversationRead = (convId: number) => {
    setConversations((prev) => {
      const target = prev.find((c) => c.conversation_id === convId);
      const last = target?.messages[target.messages.length - 1];
      if (last) readLastMsgRef.current[convId] = last.id;
      return prev.map((c) => (c.conversation_id === convId ? { ...c, unread: false } : c));
    });
  };

  const startInternalChat = async (salesId?: number) => {
    try {
      const res = await salesApiRequest<{ conversation_id: number }>('/tech/conversations', {
        method: 'POST',
        body: { sales_id: salesId },
      });
      await syncRealtime();
      showToast('Started new internal chat with Sales.', 'success');
      return res.conversation_id;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to start internal chat.', 'error');
      return null;
    }
  };

  const sendTechMessage = async (convId: number, content: string, attachment?: string | null) => {
    if (!content.trim() && !attachment) return;
    try {
      await salesApiRequest(`/tech/conversations/${convId}/messages`, {
        method: 'POST',
        body: { content: content.trim(), attachment: attachment ?? null },
      });
      await syncRealtime();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message.', 'error');
    }
  };

  const deleteConversation = async (convId: number) => {
    try {
      await salesApiRequest(`/tech/conversations/${convId}`, { method: 'DELETE' });
      setConversations((prev) => prev.filter((c) => c.conversation_id !== convId));
      showToast('Conversation archived.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete conversation.', 'error');
    }
  };

  const toggleNotificationRead = async (id: number) => {
    setNotifications((prev) =>
      prev.map((n) => (n.notification_id === id ? { ...n, is_read: !n.is_read } : n))
    );
    try {
      await salesApiRequest(`/tech/notifications/${id}/read`, { method: 'PATCH' });
    } catch {
      // ignore
    }
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await salesApiRequest('/tech/notifications/read-all', { method: 'PATCH' });
    } catch {
      // ignore
    }
    showToast('All notifications marked as read.', 'info');
  };

  const techLogout = () => {
    setStaffToken(null);
    staffLogout();
  };

  const unreadChatCount = useMemo(
    () => conversations.filter((c) => c.unread).length,
    [conversations]
  );
  const unreadNotiCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  return (
    <TechContext.Provider
      value={{
        techUser: isTech ? staffUser : null,
        loading,
        overview,
        logs,
        treasuryConfig,
        treasuryAudits,
        paymentMethods,
        users,
        refunds,
        conversations,
        notifications,
        unreadChatCount,
        unreadNotiCount,
        refreshAll,
        triggerManualSweep,
        executeRefund,
        updateTreasury,
        togglePaymentMethod,
        updatePaymentMethodConfig,
        createUser,
        updateUser,
        toggleUserStatus,
        deleteUser,
        markConversationRead,
        startInternalChat,
        sendTechMessage,
        deleteConversation,
        toggleNotificationRead,
        markAllNotificationsRead,
        techLogout,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </TechContext.Provider>
  );
};

export function useTech() {
  const ctx = useContext(TechContext);
  if (!ctx) throw new Error('useTech must be used within TechProvider');
  return ctx;
}
