import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AVAILABLE_TECHNICIANS,
  INITIAL_SALES_CONVERSATIONS,
  INITIAL_SALES_COURSES,
  INITIAL_SALES_NOTIFICATIONS,
  INITIAL_SALES_ORDERS,
  STAFF_ACCOUNTS,
  type SalesConversation,
  type SalesCourse,
  type SalesNotification,
  type SalesOrder,
  type SalesStaffUser,
  type SalesTechnicianOption,
} from '../data/salesMockDb';
import type { CourseVisibility } from '../types';
import {
  downloadSalesCsvFromApi,
  getStaffToken,
  salesApiRequest,
  setStaffToken,
} from '../services/salesApiClient';

const SALES_STORAGE_KEY = 'g6_sales_portal_state_v1';

interface SalesToast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface SalesPersistedState {
  staffUser: SalesStaffUser | null;
  staffPasswords: Record<string, string>;
  courses: SalesCourse[];
  orders: SalesOrder[];
  conversations: SalesConversation[];
  technicians: SalesTechnicianOption[];
  notifications: SalesNotification[];
}

function loadSalesState(): SalesPersistedState {
  try {
    const raw = localStorage.getItem(SALES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SalesPersistedState>;
      if (parsed && Array.isArray(parsed.courses) && Array.isArray(parsed.orders)) {
        return {
          staffUser: parsed.staffUser ?? null,
          staffPasswords: parsed.staffPasswords ?? {},
          courses: parsed.courses,
          orders: parsed.orders,
          conversations: parsed.conversations ?? INITIAL_SALES_CONVERSATIONS,
          technicians: parsed.technicians ?? AVAILABLE_TECHNICIANS,
          notifications: parsed.notifications ?? INITIAL_SALES_NOTIFICATIONS,
        };
      }
    }
  } catch {
    // fallback
  }

  const passwords: Record<string, string> = {};
  Object.entries(STAFF_ACCOUNTS).forEach(([email, entry]) => {
    passwords[email] = entry.password;
  });

  return {
    staffUser: STAFF_ACCOUNTS['maianh.sales@g6.edu'].user,
    staffPasswords: passwords,
    courses: INITIAL_SALES_COURSES,
    orders: INITIAL_SALES_ORDERS,
    conversations: INITIAL_SALES_CONVERSATIONS,
    technicians: AVAILABLE_TECHNICIANS,
    notifications: INITIAL_SALES_NOTIFICATIONS,
  };
}

function mapApiStaffUser(u: {
  user_id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  role: 'Sales' | 'Technician';
  avatar_url: string | null;
  created_at: string;
}): SalesStaffUser {
  return {
    user_id: u.user_id,
    full_name: u.full_name,
    email: u.email,
    phone_number: u.phone_number || '+84 356 789 124',
    role: u.role,
    avatar_url: u.avatar_url,
    department:
      u.role === 'Technician'
        ? 'Blockchain Infrastructure & Security'
        : 'Sales & Revenue Operations',
    created_at: u.created_at,
  };
}

interface SalesContextValue {
  staffUser: SalesStaffUser | null;
  isLiveBackend: boolean;
  refreshSalesData: () => Promise<void>;
  staffLogin: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; role?: 'Sales' | 'Technician'; error?: string }>;
  staffLogout: () => void;
  updateStaffProfile: (updates: {
    full_name: string;
    phone_number: string;
    avatar_url?: string | null;
  }) => Promise<void>;
  changeStaffPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;

  courses: SalesCourse[];
  getCourseByCode: (code: string) => SalesCourse | undefined;
  createCourse: (
    course: Omit<
      SalesCourse,
      'course_id' | 'rating' | 'enrollments_count' | 'avg_completion' | 'updated_at' | 'published_at'
    >
  ) => Promise<SalesCourse | null>;
  updateCourse: (courseCode: string, updates: Partial<SalesCourse>) => Promise<void>;
  setCourseVisibility: (courseCode: string, status: CourseVisibility) => Promise<void>;

  orders: SalesOrder[];
  getOrderByCode: (orderCode: string) => SalesOrder | undefined;
  regenerateOrder: (orderCode: string) => Promise<SalesOrder | null>;
  reviewRefund: (
    refundId: number,
    status: 'Under_Review' | 'Approved' | 'Rejected',
    staffNote: string
  ) => Promise<boolean>;
  initiateExceptionRefund: (
    orderCode: string,
    payload: {
      refund_amount: number;
      destination_address: string;
      reason: string;
      staff_note: string;
    }
  ) => Promise<boolean>;
  exportOrdersCsv: (
    ordersToExport?: SalesOrder[],
    filters?: { q?: string; status?: string; method?: string }
  ) => Promise<void>;

  technicians: SalesTechnicianOption[];
  conversations: SalesConversation[];
  unreadChatCount: number;
  markConversationRead: (conversationId: number) => void;
  sendSalesMessage: (
    conversationId: number,
    content: string,
    attachment?: string | null
  ) => Promise<void>;
  escalateConversationToTech: (
    conversationId: number,
    techLabel?: string,
    note?: string
  ) => Promise<void>;
  escalateOrderToTech: (orderCode: string) => Promise<number>;
  openConversationForCustomer: (
    customerName: string,
    customerEmail: string,
    orderCode?: string
  ) => Promise<number>;
  closeConversation: (conversationId: number) => Promise<void>;
  reopenConversation: (conversationId: number) => Promise<void>;

  notifications: SalesNotification[];
  unreadNotiCount: number;
  toggleNotificationRead: (id: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  toasts: SalesToast[];
  showToast: (message: string, type?: SalesToast['type']) => void;
  dismissToast: (id: string) => void;
}

const SalesContext = createContext<SalesContextValue | undefined>(undefined);

export const SalesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SalesPersistedState>(loadSalesState);
  const [isLiveBackend, setIsLiveBackend] = useState<boolean>(false);
  const [toasts, setToasts] = useState<SalesToast[]>([]);
  // Track last read message id per conversation so 3s polling doesn't re-flag already read threads
  const readLastMsgIdRef = useRef<Record<number, number>>({});

  const applyReadMemory = useCallback((convs: SalesConversation[]) => {
    return convs.map((c) => {
      const lastMsg = c.messages[c.messages.length - 1];
      const lastReadId = readLastMsgIdRef.current[c.conversation_id];
      if (lastMsg && lastReadId !== undefined && lastMsg.id <= lastReadId) {
        return { ...c, unread: false };
      }
      return c;
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const showToast = useCallback((message: string, type: SalesToast['type'] = 'info') => {
    const id = `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  // Hydrate all Sales Portal data directly from live Express + MySQL backend
  const refreshSalesData = useCallback(async () => {
    const token = getStaffToken();
    if (!token) return;
    try {
      const meRes = await salesApiRequest<{
        user: {
          user_id: number;
          full_name: string;
          email: string;
          phone_number: string | null;
          role: 'Customer' | 'Sales' | 'Technician';
          avatar_url: string | null;
          created_at: string;
        };
      }>('/auth/me');

      if (meRes.user.role === 'Customer') {
        setStaffToken(null);
        return;
      }

      const staffUser = mapApiStaffUser({ ...meRes.user, role: meRes.user.role });
      if (meRes.user.role !== 'Sales') {
        setState((prev) => ({ ...prev, staffUser }));
        setIsLiveBackend(true);
        return;
      }

      const [coursesRes, ordersRes, convsRes, techsRes, notisRes] = await Promise.all([
        salesApiRequest<{ courses: SalesCourse[] }>('/sales/courses'),
        salesApiRequest<{ orders: SalesOrder[] }>('/sales/orders'),
        salesApiRequest<{ conversations: SalesConversation[] }>('/sales/conversations'),
        salesApiRequest<{ technicians: SalesTechnicianOption[] }>('/sales/technicians'),
        salesApiRequest<{ notifications: SalesNotification[] }>('/sales/notifications'),
      ]);

      setState((prev) => ({
        ...prev,
        staffUser,
        courses: coursesRes.courses,
        orders: ordersRes.orders,
        conversations: convsRes.conversations,
        technicians:
          techsRes.technicians.length > 0 ? techsRes.technicians : AVAILABLE_TECHNICIANS,
        notifications: notisRes.notifications,
      }));
      setIsLiveBackend(true);
    } catch {
      // Backend offline or expired token — keep cached/seed data usable
      setIsLiveBackend(false);
    }
  }, []);

  // Lightweight real-time sync for Orders, Chat & Notifications (every 3s + on tab focus)
  const syncSalesRealtime = useCallback(async () => {
    const token = getStaffToken();
    if (!token) return;
    try {
      const [ordersRes, convsRes, notisRes] = await Promise.all([
        salesApiRequest<{ orders: SalesOrder[] }>('/sales/orders'),
        salesApiRequest<{ conversations: SalesConversation[] }>('/sales/conversations'),
        salesApiRequest<{ notifications: SalesNotification[] }>('/sales/notifications'),
      ]);
      setState((prev) => ({
        ...prev,
        orders: ordersRes.orders,
        conversations: applyReadMemory(convsRes.conversations),
        notifications: notisRes.notifications,
      }));
    } catch {
      // ignore transient network glitches
    }
  }, [applyReadMemory]);

  useEffect(() => {
    if (getStaffToken()) {
      void refreshSalesData();
    }
  }, [refreshSalesData]);

  useEffect(() => {
    if (!isLiveBackend || state.staffUser?.role !== 'Sales') return;
    const intervalId = window.setInterval(() => {
      void syncSalesRealtime();
    }, 3000);
    const onFocus = () => {
      void syncSalesRealtime();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [isLiveBackend, state.staffUser?.role, syncSalesRealtime]);

  // Shared Staff Login (Sales & Technician) — live Backend first, mock fallback if offline
  const staffLogin: SalesContextValue['staffLogin'] = async (email, password) => {
    const normalized = email.trim().toLowerCase();
    try {
      const res = await salesApiRequest<{
        token: string;
        user: {
          user_id: number;
          full_name: string;
          email: string;
          phone_number: string | null;
          role: 'Customer' | 'Sales' | 'Technician';
          avatar_url: string | null;
          created_at: string;
        };
      }>('/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: normalized, password },
      });

      if (res.user.role === 'Customer') {
        return {
          ok: false,
          error: 'Customer accounts cannot access Staff Portal. Please use Customer Sign In.',
        };
      }

      setStaffToken(res.token);
      const staffUser = mapApiStaffUser({ ...res.user, role: res.user.role });
      setState((prev) => ({ ...prev, staffUser }));
      setIsLiveBackend(true);
      if (staffUser.role === 'Sales') {
        await refreshSalesData();
      }
      showToast(`Signed in to Staff Portal as ${staffUser.full_name} (${staffUser.role}).`, 'success');
      return { ok: true, role: staffUser.role };
    } catch (apiErr) {
      const isNetworkErr =
        apiErr instanceof TypeError ||
        (apiErr instanceof Error && apiErr.message.includes('Failed to fetch'));

      if (isNetworkErr) {
        const localEntry = STAFF_ACCOUNTS[normalized];
        const expectedPwd = state.staffPasswords[normalized] ?? localEntry?.password;
        if (localEntry && password === expectedPwd) {
          setStaffToken(null);
          setState((prev) => ({ ...prev, staffUser: localEntry.user }));
          setIsLiveBackend(false);
          showToast(
            `Signed in (offline preview) as ${localEntry.user.full_name} (${localEntry.user.role}).`,
            'info'
          );
          return { ok: true, role: localEntry.user.role };
        }
      }

      const msg =
        apiErr instanceof Error && !isNetworkErr
          ? apiErr.message
          : 'Invalid staff email or password.';
      return { ok: false, error: msg };
    }
  };

  const staffLogout = () => {
    setStaffToken(null);
    setIsLiveBackend(false);
    setState((prev) => ({ ...prev, staffUser: null }));
    showToast('Signed out of Staff Portal.', 'info');
  };

  const updateStaffProfile: SalesContextValue['updateStaffProfile'] = async (updates) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{
          user: {
            user_id: number;
            full_name: string;
            email: string;
            phone_number: string | null;
            role: 'Sales' | 'Technician';
            avatar_url: string | null;
            created_at: string;
          };
        }>('/auth/profile', {
          method: 'PATCH',
          body: updates,
        });
        setState((prev) => ({ ...prev, staffUser: mapApiStaffUser(res.user) }));
        showToast('Sales profile updated successfully.', 'success');
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
        return;
      }
    }

    setState((prev) => {
      if (!prev.staffUser) return prev;
      return {
        ...prev,
        staffUser: {
          ...prev.staffUser,
          full_name: updates.full_name.trim() || prev.staffUser.full_name,
          phone_number: updates.phone_number.trim() || prev.staffUser.phone_number,
          avatar_url: updates.avatar_url !== undefined ? updates.avatar_url : prev.staffUser.avatar_url,
        },
      };
    });
    showToast('Sales profile updated successfully.', 'success');
  };

  const changeStaffPassword: SalesContextValue['changeStaffPassword'] = async (
    currentPassword,
    newPassword
  ) => {
    if (!state.staffUser) return { ok: false, error: 'Not authenticated.' };

    if (getStaffToken()) {
      try {
        await salesApiRequest('/auth/change-password', {
          method: 'POST',
          body: { current_password: currentPassword, new_password: newPassword },
        });
        showToast('Password updated successfully.', 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to change password.' };
      }
    }

    const email = state.staffUser.email.toLowerCase();
    const stored = state.staffPasswords[email];
    if (stored && stored !== currentPassword) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      return { ok: false, error: 'New password must be at least 8 characters with letters and digits.' };
    }
    setState((prev) => ({
      ...prev,
      staffPasswords: { ...prev.staffPasswords, [email]: newPassword },
    }));
    showToast('Password updated successfully.', 'success');
    return { ok: true };
  };

  // --- COURSES CRUD ---
  const getCourseByCode = (code: string) =>
    state.courses.find((c) => c.course_code.toLowerCase() === code.toLowerCase());

  const createCourse: SalesContextValue['createCourse'] = async (payload) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ course: SalesCourse }>('/sales/courses', {
          method: 'POST',
          body: payload,
        });
        setState((prev) => ({ ...prev, courses: [res.course, ...prev.courses] }));
        showToast(`Course ${res.course.course_code} created successfully!`, 'success');
        return res.course;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to create course.', 'error');
        return null;
      }
    }

    const nextId = Math.max(...state.courses.map((c) => c.course_id), 10) + 1;
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const created: SalesCourse = {
      ...payload,
      course_id: nextId,
      rating: 0,
      enrollments_count: 0,
      avg_completion: 0,
      published_at: payload.visibility_status === 'Published' ? today : null,
      updated_at: today,
    };
    setState((prev) => ({ ...prev, courses: [created, ...prev.courses] }));
    showToast(`Course ${created.course_code} created successfully!`, 'success');
    return created;
  };

  const updateCourse: SalesContextValue['updateCourse'] = async (courseCode, updates) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ course: SalesCourse }>(
          `/sales/courses/${encodeURIComponent(courseCode)}`,
          {
            method: 'PUT',
            body: updates,
          }
        );
        setState((prev) => ({
          ...prev,
          courses: prev.courses.map((c) =>
            c.course_code.toLowerCase() === courseCode.toLowerCase() ? res.course : c
          ),
        }));
        showToast(`Saved changes to ${courseCode}.`, 'success');
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to update course.', 'error');
        return;
      }
    }

    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.course_code.toLowerCase() === courseCode.toLowerCase()
          ? {
              ...c,
              ...updates,
              updated_at: today,
              published_at:
                updates.visibility_status === 'Published' && !c.published_at
                  ? today
                  : c.published_at,
            }
          : c
      ),
    }));
    showToast(`Saved changes to ${courseCode}.`, 'success');
  };

  const setCourseVisibility: SalesContextValue['setCourseVisibility'] = async (
    courseCode,
    status
  ) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ course: SalesCourse }>(
          `/sales/courses/${encodeURIComponent(courseCode)}/visibility`,
          {
            method: 'PATCH',
            body: { visibility_status: status },
          }
        );
        setState((prev) => ({
          ...prev,
          courses: prev.courses.map((c) =>
            c.course_code.toLowerCase() === courseCode.toLowerCase() ? res.course : c
          ),
        }));
        showToast(`${courseCode} visibility set to ${status}.`, 'success');
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to change visibility.', 'error');
        return;
      }
    }

    await updateCourse(courseCode, { visibility_status: status });
  };

  // --- ORDERS ---
  const getOrderByCode = (orderCode: string) =>
    state.orders.find((o) => o.order_code.toLowerCase() === orderCode.toLowerCase());

  const regenerateOrder: SalesContextValue['regenerateOrder'] = async (orderCode) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ order: SalesOrder }>(
          `/sales/orders/${encodeURIComponent(orderCode)}/regenerate`,
          { method: 'POST' }
        );
        await refreshSalesData();
        showToast(
          `Regenerated new order #${res.order.order_code} with fresh BIP44 address.`,
          'success'
        );
        return res.order;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to regenerate order.', 'error');
        return null;
      }
    }

    const oldOrder = getOrderByCode(orderCode);
    if (!oldOrder) return null;

    const nextId = Math.max(...state.orders.map((o) => o.order_id), 10) + 1;
    const newCode = `ORD-20261209-${String(nextId).padStart(3, '0')}`;
    const newOrder: SalesOrder = {
      ...oldOrder,
      order_id: nextId,
      order_code: newCode,
      order_status: 'Pending Payment',
      enrollment_status: 'Not Granted',
      confirmations: 0,
      exception_reason: null,
      received_amount: undefined,
      regenerated_from_order_code: oldOrder.order_code,
      regenerated_into_order_code: null,
      created_at: 'Dec 9, 2026 • Just now',
      expires_at: 'In 15 minutes',
      paid_at: null,
      refund_request: null,
    };

    setState((prev) => ({
      ...prev,
      orders: [
        newOrder,
        ...prev.orders.map((o) =>
          o.order_code === oldOrder.order_code
            ? { ...o, regenerated_into_order_code: newCode }
            : o
        ),
      ],
      notifications: [
        {
          notification_id: Math.max(...prev.notifications.map((n) => n.notification_id), 10) + 1,
          title: `Order Regenerated — #${newCode}`,
          content: `Generated replacement order #${newCode} for ${oldOrder.customer_name} (linked to #${oldOrder.order_code}).`,
          kind: 'order',
          is_read: false,
          created_label: 'Just now',
          action_label: 'View Order Details',
          action_link: `/sales/orders/${newCode}`,
        },
        ...prev.notifications,
      ],
    }));

    showToast(`Regenerated new order #${newCode} for ${oldOrder.customer_name}.`, 'success');
    return newOrder;
  };

  const reviewRefund: SalesContextValue['reviewRefund'] = async (
    refundId,
    status,
    staffNote
  ) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ order: SalesOrder; message: string }>(
          `/sales/orders/refunds/${refundId}/review`,
          {
            method: 'PATCH',
            body: { status, staff_note: staffNote },
          }
        );
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.order_code === res.order.order_code ? res.order : o
          ),
        }));
        showToast(
          status === 'Approved'
            ? 'Refund approved & queued for Technician payout!'
            : `Refund marked as ${status}.`,
          'success'
        );
        return true;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to review refund.', 'error');
        return false;
      }
    }

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.refund_request?.refund_id === refundId
          ? {
              ...o,
              refund_request: {
                ...o.refund_request,
                status,
                staff_note: staffNote || `Marked ${status} by Sales.`,
              },
            }
          : o
      ),
    }));
    showToast(`Refund marked as ${status}.`, 'success');
    return true;
  };

  const initiateExceptionRefund: SalesContextValue['initiateExceptionRefund'] = async (
    orderCode,
    payload
  ) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ order: SalesOrder }>(
          `/sales/orders/${encodeURIComponent(orderCode)}/refund`,
          {
            method: 'POST',
            body: payload,
          }
        );
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.order_code === res.order.order_code ? res.order : o
          ),
        }));
        showToast('Exception refund approved & queued for Technician payout!', 'success');
        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to initiate exception refund.',
          'error'
        );
        return false;
      }
    }
    showToast('Please sign in with live backend to initiate exception refunds.', 'error');
    return false;
  };

  // FR_S_014: Export CSV (uses real backend stream when signed in, client CSV fallback offline)
  const exportOrdersCsv: SalesContextValue['exportOrdersCsv'] = async (
    ordersToExport,
    filters
  ) => {
    if (getStaffToken()) {
      try {
        const ok = await downloadSalesCsvFromApi(filters);
        if (ok) {
          showToast('Exported filtered orders CSV from server.', 'success');
          return;
        }
      } catch {
        // fall through to local CSV export
      }
    }

    const rows = ordersToExport ?? state.orders;
    const headers = [
      'Order ID',
      'Customer',
      'Email',
      'Course Code',
      'Course Title',
      'Original USD',
      'Discount USD',
      'Final Payable USD',
      'Payment Channel',
      'Status',
      'Exception Reason',
      'Created Date',
    ];
    const escapeCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      headers.map(escapeCell).join(','),
      ...rows.map((o) =>
        [
          o.order_code,
          o.customer_name,
          o.customer_email,
          o.course_code,
          o.course_title,
          o.original_amount.toFixed(2),
          o.discount_amount.toFixed(2),
          o.final_amount.toFixed(2),
          o.payment_method,
          o.order_status,
          o.exception_reason ?? '',
          o.created_at,
        ]
          .map(escapeCell)
          .join(',')
      ),
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `course-sales-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${rows.length} orders to CSV.`, 'success');
  };

  // --- CHAT ---
  const unreadChatCount = useMemo(
    () => state.conversations.filter((c) => c.unread).length,
    [state.conversations]
  );

  const markConversationRead = (conversationId: number) => {
    setState((prev) => {
      const target = prev.conversations.find((c) => c.conversation_id === conversationId);
      const lastMsg = target?.messages[target.messages.length - 1];
      if (lastMsg) {
        readLastMsgIdRef.current[conversationId] = lastMsg.id;
      }
      return {
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.conversation_id === conversationId ? { ...c, unread: false } : c
        ),
      };
    });
  };

  const sendSalesMessage: SalesContextValue['sendSalesMessage'] = async (
    conversationId,
    content,
    attachment
  ) => {
    if (!content.trim() && !attachment) return;

    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ conversation: SalesConversation }>(
          `/sales/conversations/${conversationId}/messages`,
          {
            method: 'POST',
            body: { content: content.trim(), attachment: attachment ?? null },
          }
        );
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.conversation_id === conversationId ? { ...res.conversation, unread: false } : c
          ),
        }));
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to send message.', 'error');
        return;
      }
    }

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const senderLabel = `${state.staffUser?.full_name ?? 'Nguyen Mai Anh'} (Sales)`;
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.conversation_id === conversationId
          ? {
              ...c,
              unread: false,
              updated_label: nowTime,
              messages: [
                ...c.messages,
                {
                  id: Date.now(),
                  sender_name: senderLabel,
                  sender_role: 'Sales',
                  content: content.trim(),
                  attachment: attachment ?? null,
                  sent_at: nowTime,
                },
              ],
            }
          : c
      ),
    }));
  };

  const escalateConversationToTech: SalesContextValue['escalateConversationToTech'] = async (
    conversationId,
    techLabel = 'Truong Quyen (Tech)',
    note
  ) => {
    if (getStaffToken()) {
      try {
        const techObj = state.technicians.find((t) => t.label === techLabel);
        const res = await salesApiRequest<{
          conversation: SalesConversation;
          reassigned: boolean;
        }>(`/sales/conversations/${conversationId}/escalate`, {
          method: 'PATCH',
          body: {
            technician_id: techObj?.user_id,
            technician_label: techLabel,
            note: note || '',
          },
        });
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.conversation_id === conversationId ? { ...res.conversation, unread: false } : c
          ),
        }));
        showToast(
          res.reassigned
            ? `Reassigned conversation to ${techLabel}.`
            : `Escalated conversation to ${techLabel}.`,
          'success'
        );
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to escalate conversation.', 'error');
        return;
      }
    }

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const senderLabel = `${state.staffUser?.full_name ?? 'Nguyen Mai Anh'} (Sales)`;
    let wasReassign = false;

    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) => {
        if (c.conversation_id !== conversationId) return c;
        wasReassign = Boolean(c.technician_assigned && c.technician_assigned !== techLabel);

        return {
          ...c,
          status: 'Escalated',
          technician_assigned: techLabel,
          assigned_technicians: [techLabel],
          updated_label: nowTime,
          messages: [
            ...c.messages,
            {
              id: Date.now(),
              sender_name: senderLabel,
              sender_role: 'Sales',
              content:
                note?.trim() ||
                (wasReassign
                  ? `Reassigned this thread to ${techLabel} to continue on-chain inspection.`
                  : `Escalated this thread and assigned ${techLabel} to inspect the on-chain settlement.`),
              sent_at: nowTime,
            },
          ],
        };
      }),
    }));
    showToast(
      wasReassign
        ? `Reassigned conversation to ${techLabel}.`
        : `Escalated conversation to ${techLabel}.`,
      'success'
    );
  };

  const openConversationForCustomer: SalesContextValue['openConversationForCustomer'] = async (
    customerName,
    customerEmail,
    orderCode
  ) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ conversation: SalesConversation }>(
          '/sales/conversations/open',
          {
            method: 'POST',
            body: { customer_email: customerEmail },
          }
        );
        setState((prev) => {
          const exists = prev.conversations.some(
            (c) => c.conversation_id === res.conversation.conversation_id
          );
          return {
            ...prev,
            conversations: exists
              ? prev.conversations.map((c) =>
                  c.conversation_id === res.conversation.conversation_id
                    ? { ...res.conversation, unread: false }
                    : c
                )
              : [{ ...res.conversation, unread: false }, ...prev.conversations],
          };
        });
        return res.conversation.conversation_id;
      } catch {
        // fallback below
      }
    }

    const existing = state.conversations.find(
      (c) => c.participant_email.toLowerCase() === customerEmail.toLowerCase()
    );
    if (existing) {
      markConversationRead(existing.conversation_id);
      return existing.conversation_id;
    }
    const newId = Math.max(...state.conversations.map((c) => c.conversation_id), 10) + 1;
    const newConv: SalesConversation = {
      conversation_id: newId,
      conversation_type: 'Customer',
      participant_name: customerName,
      participant_email: customerEmail,
      participant_role: 'Customer',
      status: 'Open',
      unread: false,
      technician_assigned: null,
      assigned_technicians: [],
      linked_order_code: orderCode ?? null,
      linked_order_summary: orderCode ? `Support inquiry for ${orderCode}` : null,
      updated_label: 'Just now',
      messages: [],
    };
    setState((prev) => ({ ...prev, conversations: [newConv, ...prev.conversations] }));
    return newId;
  };

  const escalateOrderToTech: SalesContextValue['escalateOrderToTech'] = async (orderCode) => {
    const order = getOrderByCode(orderCode);
    if (!order) return 1;
    const convId = await openConversationForCustomer(
      order.customer_name,
      order.customer_email,
      order.order_code
    );
    const defaultTech = state.technicians[0]?.label || 'Truong Quyen (Tech)';
    await escalateConversationToTech(
      convId,
      defaultTech,
      `Escalated Order #${order.order_code} (${order.exception_reason || order.order_status}) to ${defaultTech} for on-chain reconciliation.`
    );
    return convId;
  };

  const closeConversation: SalesContextValue['closeConversation'] = async (conversationId) => {
    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ conversation: SalesConversation }>(
          `/sales/conversations/${conversationId}/status`,
          { method: 'PATCH', body: { status: 'Closed' } }
        );
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.conversation_id === conversationId ? { ...res.conversation, unread: false } : c
          ),
        }));
        showToast('Conversation marked as Closed.', 'info');
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to close conversation.', 'error');
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.conversation_id === conversationId ? { ...c, status: 'Closed', unread: false } : c
      ),
    }));
    showToast('Conversation marked as Closed.', 'info');
  };

  const reopenConversation: SalesContextValue['reopenConversation'] = async (conversationId) => {
    const conv = state.conversations.find((c) => c.conversation_id === conversationId);
    const nextStatus = conv?.technician_assigned ? 'Escalated' : 'Open';

    if (getStaffToken()) {
      try {
        const res = await salesApiRequest<{ conversation: SalesConversation }>(
          `/sales/conversations/${conversationId}/status`,
          { method: 'PATCH', body: { status: nextStatus } }
        );
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.conversation_id === conversationId ? { ...res.conversation, unread: false } : c
          ),
        }));
        showToast('Conversation reopened.', 'info');
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to reopen conversation.', 'error');
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.conversation_id === conversationId ? { ...c, status: nextStatus } : c
      ),
    }));
    showToast('Conversation reopened.', 'info');
  };

  // --- NOTIFICATIONS ---
  const unreadNotiCount = useMemo(
    () => state.notifications.filter((n) => !n.is_read).length,
    [state.notifications]
  );

  const toggleNotificationRead: SalesContextValue['toggleNotificationRead'] = async (id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.notification_id === id ? { ...n, is_read: !n.is_read } : n
      ),
    }));
    if (getStaffToken()) {
      try {
        await salesApiRequest(`/sales/notifications/${id}/read`, { method: 'PATCH' });
      } catch {
        // already toggled optimistically
      }
    }
  };

  const markAllNotificationsRead: SalesContextValue['markAllNotificationsRead'] = async () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
    }));
    if (getStaffToken()) {
      try {
        await salesApiRequest('/sales/notifications/read-all', { method: 'PATCH' });
      } catch {
        // ignore
      }
    }
    showToast('All Sales notifications marked as read.', 'info');
  };

  return (
    <SalesContext.Provider
      value={{
        staffUser: state.staffUser,
        isLiveBackend,
        refreshSalesData,
        staffLogin,
        staffLogout,
        updateStaffProfile,
        changeStaffPassword,
        courses: state.courses,
        getCourseByCode,
        createCourse,
        updateCourse,
        setCourseVisibility,
        orders: state.orders,
        getOrderByCode,
        regenerateOrder,
        reviewRefund,
        initiateExceptionRefund,
        exportOrdersCsv,
        technicians: state.technicians,
        conversations: state.conversations,
        unreadChatCount,
        markConversationRead,
        sendSalesMessage,
        escalateConversationToTech,
        escalateOrderToTech,
        openConversationForCustomer,
        closeConversation,
        reopenConversation,
        notifications: state.notifications,
        unreadNotiCount,
        toggleNotificationRead,
        markAllNotificationsRead,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </SalesContext.Provider>
  );
};

export function useSales() {
  const ctx = useContext(SalesContext);
  if (!ctx) throw new Error('useSales must be used within SalesProvider');
  return ctx;
}
