import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  Category,
  Conversation,
  Course,
  Enrollment,
  ExceptionReason,
  Order,
  PaymentMethod,
  PromoCode,
  RefundRequest,
  ToastItem,
  User,
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_COURSES,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PROMO_CODES,
} from '../data/mockDb';
import { apiRequest, getAuthToken, setAuthToken } from '../services/apiClient';
import { extractLatestOrderCodeFromMessages, prependOrderTag } from '../utils/chatMessageTag';

interface AppContextValue {
  // Catalog & Reference Data
  categories: Category[];
  courses: Course[];
  publishedCourses: Course[];
  promoCodes: PromoCode[];
  paymentMethods: PaymentMethod[];

  // Auth & User
  currentUser: User | null;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signInWithOAuth: (provider: 'Google' | 'Facebook') => Promise<void>;
  logout: () => void;
  updateProfile: (updates: {
    full_name: string;
    phone_number: string;
    avatar_url?: string | null;
    preferred_currency?: string;
  }) => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;

  // Cart
  cartCourseIds: number[];
  selectedCartCourseIds: number[];
  appliedPromoCode: PromoCode | null;
  addToCart: (courseId: number) => Promise<boolean>;
  removeFromCart: (courseId: number) => Promise<void>;
  toggleCartSelection: (courseId: number) => void;
  selectAllCart: (selected: boolean) => void;
  applyPromoCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  removePromoCode: () => Promise<void>;

  // Orders & Payment
  userOrders: Order[];
  getOrderByCode: (orderCode: string) => Order | undefined;
  refreshOrderByCode: (orderCode: string) => Promise<Order | null>;
  createOrder: (params: {
    courseIds: number[];
    paymentMethodCode: string;
    tokenSymbol?: 'USDC' | 'USDT';
    networkKey?: 'sepolia' | 'hardhat';
    promoCode?: PromoCode | null;
    regeneratedFromOrderId?: number | null;
  }) => Promise<Order | null>;
  cancelOrder: (orderCode: string) => Promise<{ ok: boolean; error?: string }>;
  regenerateOrder: (expiredOrderCode: string) => Promise<Order | null>;
  recordOnchainDeposit: (
    orderCode: string,
    tx: {
      txHash: string;
      fromAddress: string;
      amountReceived: number;
      blockNumber: number;
      tokenContract: string;
      initialConfirmations?: number;
    }
  ) => Promise<void>;
  advanceConfirmations: (orderCode: string, targetConfirmations: number) => Promise<void>;
  simulatePaymentException: (
    orderCode: string,
    reason: ExceptionReason,
    receivedAmount?: number
  ) => Promise<void>;
  simulateOrderExpiry: (orderCode: string) => Promise<void>;
  confirmVietQRPayment: (orderCode: string) => Promise<void>;

  // Enrollments & Learning
  userEnrollments: Enrollment[];
  isCourseOwned: (courseId: number) => boolean;
  getEnrollmentForCourse: (courseId: number) => Enrollment | undefined;
  toggleLessonComplete: (courseId: number, lessonId: string) => Promise<void>;

  // Refunds
  userRefundRequests: RefundRequest[];
  getRefundsForOrder: (orderId: number) => RefundRequest[];
  submitRefundRequest: (params: {
    orderId: number;
    reason: string;
    destinationAddress: string;
  }) => Promise<{ ok: boolean; error?: string }>;

  // Notifications
  userNotifications: AppNotification[];
  unreadNotificationCount: number;
  toggleNotificationRead: (notificationId: number) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  // Live Chat (Ticket-based — Kiểu A: Closed tickets are strictly read-only)
  chatOpen: boolean;
  conversations: Conversation[];
  activeConversation: Conversation | null;
  selectedChatOrderCode: string | null;
  setChatOrderCode: (orderCode: string | null) => void;
  selectConversation: (conversationId: number) => void;
  startNewConversation: (orderCode?: string | null) => void;
  refreshConversations: () => Promise<void>;
  openChat: (contextOrderCode?: string, contextLabel?: string) => void;
  closeChat: () => void;
  sendChatMessage: (content: string, imageUrl?: string | null) => Promise<void>;

  // Toasts & Utilities
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function mergeCourseWithRichMeta(dbCourse: Partial<Course> & { course_id: number }): Course {
  const rich =
    INITIAL_COURSES.find(
      (c) => c.course_id === dbCourse.course_id || c.course_code === dbCourse.course_code
    ) || INITIAL_COURSES[0];

  return {
    ...rich,
    ...dbCourse,
    price_usd: Number(dbCourse.price_usd ?? rich.price_usd),
    price_stablecoin: Number(dbCourse.price_stablecoin ?? rich.price_stablecoin),
    rating: Number(dbCourse.rating ?? rich.rating),
    syllabus: Array.isArray(dbCourse.syllabus) ? dbCourse.syllabus : rich.syllabus,
  };
}

function enrichNotificationLinks(n: AppNotification): AppNotification {
  if (n.action_link) return n;
  const orderMatch = `${n.title} ${n.content}`.match(/ORD-\d{8}-\d{3}/i);
  if (n.title.toLowerCase().includes('provisional') || n.title.toLowerCase().includes('unlocked')) {
    return { ...n, action_label: 'Go to My Learning', action_link: '/my-learning' };
  }
  if (orderMatch) {
    const code = orderMatch[0].toUpperCase();
    if (n.title.toLowerCase().includes('awaiting') || n.title.toLowerCase().includes('expiring')) {
      return { ...n, action_label: 'Complete Payment', action_link: `/payment/${code}` };
    }
    return { ...n, action_label: 'View Order Details', action_link: `/orders/${code}` };
  }
  return n;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(INITIAL_PAYMENT_METHODS);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [cartCourseIds, setCartCourseIds] = useState<number[]>([]);
  const [selectedCartIds, setSelectedCartIds] = useState<number[]>([]);
  const [appliedPromoCode, setAppliedPromoCode] = useState<PromoCode | null>(null);

  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [userEnrollments, setUserEnrollments] = useState<Enrollment[]>([]);
  const [userRefundRequests, setUserRefundRequests] = useState<RefundRequest[]>([]);
  const [userNotifications, setUserNotifications] = useState<AppNotification[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [chatOpen, setChatOpen] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<number | 'new' | null>(null);
  const [selectedChatOrderCode, setSelectedChatOrderCode] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Load public catalog data from Backend (MySQL XAMPP)
  const loadPublicCatalog = useCallback(async () => {
    try {
      const [catRes, crsRes, pmRes] = await Promise.all([
        apiRequest<{ categories: Category[] }>('/categories', { auth: false }),
        apiRequest<{ courses: (Partial<Course> & { course_id: number })[] }>('/courses', {
          auth: false,
        }),
        apiRequest<{ paymentMethods: PaymentMethod[] }>('/payment-methods', { auth: false }),
      ]);
      if (catRes.categories?.length) setCategories(catRes.categories);
      if (crsRes.courses?.length) setCourses(crsRes.courses.map(mergeCourseWithRichMeta));
      if (pmRes.paymentMethods?.length) setPaymentMethods(pmRes.paymentMethods);
    } catch {
      // Keep bundled fallback catalog if backend isn't started yet
    }
  }, []);

  // Load authenticated user's live SQL data
  const loadUserWorkspace = useCallback(async () => {
    try {
      const [cartRes, ordRes, enrRes, notiRes, chatRes] = await Promise.all([
        apiRequest<{ courseIds: number[]; promoCode: PromoCode | null }>('/cart'),
        apiRequest<{ orders: Order[]; refundRequests: RefundRequest[] }>('/orders'),
        apiRequest<{ enrollments: Enrollment[] }>('/enrollments'),
        apiRequest<{ notifications: AppNotification[] }>('/notifications'),
        apiRequest<{ conversations: Conversation[] }>('/chat/conversations'),
      ]);

      setCartCourseIds(cartRes.courseIds || []);
      setSelectedCartIds(cartRes.courseIds || []);
      setAppliedPromoCode(cartRes.promoCode || null);
      setUserOrders(ordRes.orders || []);
      setUserRefundRequests(ordRes.refundRequests || []);
      setUserEnrollments(enrRes.enrollments || []);
      setUserNotifications((notiRes.notifications || []).map(enrichNotificationLinks));
      setConversations(chatRes.conversations || []);
    } catch {
      // Ignore if token expired
    }
  }, []);

  // Bootstrap on mount
  useEffect(() => {
    loadPublicCatalog();
    const token = getAuthToken();
    if (token) {
      apiRequest<{ user: User }>('/auth/me')
        .then((res) => {
          setCurrentUser(res.user);
          loadUserWorkspace();
        })
        .catch(() => {
          setAuthToken(null);
          setCurrentUser(null);
        });
    }
  }, [loadPublicCatalog, loadUserWorkspace]);

  const publishedCourses = useMemo(
    () => courses.filter((c) => c.visibility_status === 'Published'),
    [courses]
  );

  const isCourseOwned = (courseId: number) =>
    userEnrollments.some((e) => e.course_id === courseId && e.access_status !== 'Revoked');

  const getEnrollmentForCourse = (courseId: number) =>
    userEnrollments.find((e) => e.course_id === courseId);

  const getOrderByCode = (orderCode: string) =>
    userOrders.find((o) => o.order_code.toLowerCase() === orderCode.toLowerCase());

  const unreadNotificationCount = useMemo(
    () => userNotifications.filter((n) => !n.is_read).length,
    [userNotifications]
  );

  const getRefundsForOrder = (orderId: number) =>
    userRefundRequests.filter((r) => r.order_id === orderId);

  // --- AUTH ---
  const signIn: AppContextValue['signIn'] = async (email, password) => {
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        auth: false,
        body: { email, password },
      });
      setAuthToken(res.token);
      setCurrentUser(res.user);
      await loadUserWorkspace();
      showToast(`Welcome back, ${res.user.full_name}!`, 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Sign in failed.' };
    }
  };

  const signUp: AppContextValue['signUp'] = async (fullName, email, password) => {
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/register', {
        method: 'POST',
        auth: false,
        body: { full_name: fullName, email, password },
      });
      setAuthToken(res.token);
      setCurrentUser(res.user);
      await loadUserWorkspace();
      showToast(`Account created! Welcome to Course, ${res.user.full_name}.`, 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Sign up failed.' };
    }
  };

  const signInWithOAuth: AppContextValue['signInWithOAuth'] = async (provider) => {
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/oauth', {
        method: 'POST',
        auth: false,
        body: { provider },
      });
      setAuthToken(res.token);
      setCurrentUser(res.user);
      await loadUserWorkspace();
      showToast(`Signed in via ${provider} as ${res.user.full_name}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'OAuth login failed.', 'error');
    }
  };

  const logout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setCartCourseIds([]);
    setSelectedCartIds([]);
    setAppliedPromoCode(null);
    setUserOrders([]);
    setUserEnrollments([]);
    setUserNotifications([]);
    setUserRefundRequests([]);
    setConversations([]);
    setChatOpen(false);
    showToast('You have been securely logged out.', 'info');
  };

  const updateProfile: AppContextValue['updateProfile'] = async (updates) => {
    try {
      const res = await apiRequest<{ user: User }>('/auth/profile', {
        method: 'PATCH',
        body: updates,
      });
      setCurrentUser({ ...res.user, preferred_currency: updates.preferred_currency });
      showToast('Profile settings saved to MySQL!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    }
  };

  const changePassword: AppContextValue['changePassword'] = async (currentPassword, newPassword) => {
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: { current_password: currentPassword, new_password: newPassword },
      });
      showToast('Password updated successfully.', 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Password change failed.' };
    }
  };

  // --- CART ---
  const addToCart: AppContextValue['addToCart'] = async (courseId) => {
    if (!currentUser) {
      showToast('Please sign in to add courses to your shopping cart.', 'warning');
      return false;
    }
    try {
      const res = await apiRequest<{ courseIds: number[]; promoCode: PromoCode | null }>(
        '/cart/items',
        { method: 'POST', body: { course_id: courseId } }
      );
      setCartCourseIds(res.courseIds);
      setSelectedCartIds((prev) => Array.from(new Set([...prev, courseId])));
      setAppliedPromoCode(res.promoCode);
      const course = courses.find((c) => c.course_id === courseId);
      showToast(`Added "${course?.title ?? 'Course'}" to your cart.`, 'success');
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add to cart.', 'info');
      return false;
    }
  };

  const removeFromCart: AppContextValue['removeFromCart'] = async (courseId) => {
    try {
      const res = await apiRequest<{ courseIds: number[]; promoCode: PromoCode | null }>(
        `/cart/items/${courseId}`,
        { method: 'DELETE' }
      );
      setCartCourseIds(res.courseIds);
      setSelectedCartIds((prev) => prev.filter((id) => id !== courseId));
      setAppliedPromoCode(res.promoCode);
      showToast('Course removed from cart.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove item.', 'error');
    }
  };

  const toggleCartSelection = (courseId: number) => {
    setSelectedCartIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const selectAllCart = (selected: boolean) => {
    setSelectedCartIds(selected ? [...cartCourseIds] : []);
  };

  const applyPromoCode: AppContextValue['applyPromoCode'] = async (code) => {
    try {
      const res = await apiRequest<{ promoCode: PromoCode | null }>('/cart/promo', {
        method: 'POST',
        body: { code },
      });
      setAppliedPromoCode(res.promoCode);
      showToast(`Promo code ${res.promoCode?.code || code} applied!`, 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Invalid promo code.' };
    }
  };

  const removePromoCode: AppContextValue['removePromoCode'] = async () => {
    try {
      await apiRequest('/cart/promo', { method: 'DELETE' });
      setAppliedPromoCode(null);
    } catch {
      // ignore
    }
  };

  // --- ORDERS & PAYMENT ---
  const upsertOrderInState = (updated: Order) => {
    setUserOrders((prev) => {
      const exists = prev.some((o) => o.order_id === updated.order_id);
      if (exists) return prev.map((o) => (o.order_id === updated.order_id ? updated : o));
      return [updated, ...prev];
    });
  };

  const refreshOrderByCode: AppContextValue['refreshOrderByCode'] = async (orderCode) => {
    try {
      const res = await apiRequest<{ order: Order; refundRequests: RefundRequest[] }>(
        `/orders/${encodeURIComponent(orderCode)}`
      );
      upsertOrderInState(res.order);
      if (res.refundRequests) {
        setUserRefundRequests((prev) => {
          const others = prev.filter((r) => r.order_id !== res.order.order_id);
          return [...res.refundRequests, ...others];
        });
      }
      return res.order;
    } catch {
      return null;
    }
  };

  const createOrder: AppContextValue['createOrder'] = async ({
    courseIds,
    paymentMethodCode,
    tokenSymbol = 'USDC',
    networkKey = 'hardhat',
    promoCode = null,
    regeneratedFromOrderId = null,
  }) => {
    try {
      const res = await apiRequest<{ order: Order }>('/orders', {
        method: 'POST',
        body: {
          course_ids: courseIds,
          payment_method_code: paymentMethodCode,
          token_symbol: tokenSymbol,
          network_key: networkKey,
          promo_code: promoCode?.code || null,
          regenerated_from_order_id: regeneratedFromOrderId,
        },
      });
      upsertOrderInState(res.order);
      await loadUserWorkspace();
      showToast(`Order #${res.order.order_code} created with dedicated BIP44 address!`, 'success');
      return res.order;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Order creation failed.', 'error');
      return null;
    }
  };

  const cancelOrder: AppContextValue['cancelOrder'] = async (orderCode) => {
    try {
      await apiRequest(`/orders/${encodeURIComponent(orderCode)}/cancel`, { method: 'POST' });
      await loadUserWorkspace();
      showToast(`Order #${orderCode} cancelled.`, 'info');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to cancel order.';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
  };

  const regenerateOrder: AppContextValue['regenerateOrder'] = async (expiredOrderCode) => {
    try {
      const res = await apiRequest<{ order: Order }>(
        `/orders/${encodeURIComponent(expiredOrderCode)}/regenerate`,
        { method: 'POST' }
      );
      upsertOrderInState(res.order);
      await loadUserWorkspace();
      showToast(`Regenerated new order #${res.order.order_code}!`, 'success');
      return res.order;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not regenerate order.', 'error');
      return null;
    }
  };

  const recordOnchainDeposit: AppContextValue['recordOnchainDeposit'] = async (orderCode, tx) => {
    try {
      const res = await apiRequest<{ order: Order }>(
        `/orders/${encodeURIComponent(orderCode)}/report-tx`,
        {
          method: 'POST',
          body: {
            tx_hash: tx.txHash,
            from_address: tx.fromAddress,
            amount_received: tx.amountReceived,
            block_number: tx.blockNumber,
            token_contract: tx.tokenContract,
            confirmations: tx.initialConfirmations ?? 2,
          },
        }
      );
      upsertOrderInState(res.order);
      await loadUserWorkspace();
      showToast(`On-chain deposit recorded for #${orderCode}!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to record deposit.', 'error');
    }
  };

  const advanceConfirmations: AppContextValue['advanceConfirmations'] = async (
    orderCode,
    targetConfirmations
  ) => {
    try {
      const action = targetConfirmations >= 40 ? 'advance_40' : 'advance_2';
      const res = await apiRequest<{ order: Order }>(
        `/orders/${encodeURIComponent(orderCode)}/simulate`,
        { method: 'POST', body: { action } }
      );
      upsertOrderInState(res.order);
      await loadUserWorkspace();
      showToast(
        targetConfirmations >= 40
          ? '40/40 Blocks Confirmed! Order finalized & Certificate unlocked.'
          : 'Provisional Access Unlocked (2/40 blocks)!',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Simulation failed.', 'error');
    }
  };

  const simulatePaymentException: AppContextValue['simulatePaymentException'] = async (
    orderCode,
    reason
  ) => {
    try {
      const action = reason === 'CHAIN_REORG' ? 'chain_reorg' : 'underpayment';
      const res = await apiRequest<{ order: Order }>(
        `/orders/${encodeURIComponent(orderCode)}/simulate`,
        { method: 'POST', body: { action } }
      );
      upsertOrderInState(res.order);
      await loadUserWorkspace();
      showToast(`Payment Exception flagged: ${reason}`, 'error');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Exception simulation failed.', 'error');
    }
  };

  const simulateOrderExpiry: AppContextValue['simulateOrderExpiry'] = async (orderCode) => {
    try {
      const res = await apiRequest<{ order: Order }>(
        `/orders/${encodeURIComponent(orderCode)}/simulate`,
        { method: 'POST', body: { action: 'expire' } }
      );
      upsertOrderInState(res.order);
      await loadUserWorkspace();
      showToast(`Order #${orderCode} expired (15m window elapsed).`, 'warning');
    } catch {
      // ignore
    }
  };

  const confirmVietQRPayment: AppContextValue['confirmVietQRPayment'] = async (orderCode) => {
    try {
      const res = await apiRequest<{ order: Order }>(
        `/orders/${encodeURIComponent(orderCode)}/vietqr-confirm`,
        { method: 'POST' }
      );
      upsertOrderInState(res.order);
      await loadUserWorkspace();
      showToast('VietQR payment confirmed! Courses unlocked.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to confirm VietQR.', 'error');
    }
  };

  // --- LEARNING ---
  const toggleLessonComplete: AppContextValue['toggleLessonComplete'] = async (
    courseId,
    lessonId
  ) => {
    const course = courses.find((c) => c.course_id === courseId);
    const totalLessons = course
      ? course.modules.reduce((acc, m) => acc + m.lessons.length, 0)
      : 4;
    try {
      const res = await apiRequest<{
        completed_lectures: string[];
        progress_percent: number;
      }>(`/enrollments/${courseId}/progress`, {
        method: 'PATCH',
        body: { lesson_id: lessonId, total_lessons: totalLessons },
      });
      setUserEnrollments((prev) =>
        prev.map((e) =>
          e.course_id === courseId
            ? {
                ...e,
                completed_lectures: res.completed_lectures,
                progress_percent: res.progress_percent,
              }
            : e
        )
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save progress.', 'error');
    }
  };

  // --- REFUNDS ---
  const submitRefundRequest: AppContextValue['submitRefundRequest'] = async ({
    orderId,
    reason,
    destinationAddress,
  }) => {
    const order = userOrders.find((o) => o.order_id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    try {
      const res = await apiRequest<{ refund: RefundRequest }>(
        `/orders/${encodeURIComponent(order.order_code)}/refund`,
        {
          method: 'POST',
          body: { reason, destination_address: destinationAddress },
        }
      );
      setUserRefundRequests((prev) => [res.refund, ...prev]);
      await loadUserWorkspace();
      showToast('Refund request submitted and saved to MySQL.', 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Refund submission failed.' };
    }
  };

  // --- NOTIFICATIONS ---
  const toggleNotificationRead: AppContextValue['toggleNotificationRead'] = async (
    notificationId
  ) => {
    try {
      const res = await apiRequest<{ is_read: boolean }>(
        `/notifications/${notificationId}/read`,
        { method: 'PATCH' }
      );
      setUserNotifications((prev) =>
        prev.map((n) =>
          n.notification_id === notificationId ? { ...n, is_read: res.is_read } : n
        )
      );
    } catch {
      // ignore
    }
  };

  const markAllNotificationsRead: AppContextValue['markAllNotificationsRead'] = async () => {
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
      setUserNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      showToast('All notifications marked as read.', 'info');
    } catch {
      // ignore
    }
  };

  // --- LIVE CHAT (Ticket-based — Kiểu A: Closed tickets are strictly read-only) ---
  const activeConversation = useMemo(() => {
    if (!currentUser) return null;

    const buildDraft = (orderCode: string | null): Conversation => ({
      conversation_id: 0,
      conversation_type: 'Customer_Support',
      customer_id: currentUser.user_id,
      sales_id: 7,
      technician_id: null,
      status: 'Open',
      context_order_code: orderCode ?? undefined,
      context_label: orderCode
        ? `Discussing: Order #${orderCode}`
        : 'New Support Chat • Sales & Web3 Tech Team',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      messages: [],
    });

    if (activeConversationId === 'new') {
      return buildDraft(selectedChatOrderCode);
    }

    const found =
      (typeof activeConversationId === 'number'
        ? conversations.find((c) => c.conversation_id === activeConversationId)
        : null) ?? conversations[0];

    if (found) {
      const msgOrderCode = extractLatestOrderCodeFromMessages(found.messages);
      const isLockedTicket = found.status === 'Closed' || found.messages.length > 0;
      const effectiveOrderCode = isLockedTicket
        ? msgOrderCode
        : selectedChatOrderCode ?? msgOrderCode;
      return {
        ...found,
        context_order_code: effectiveOrderCode ?? undefined,
        context_label: effectiveOrderCode
          ? `Discussing: Order #${effectiveOrderCode}`
          : 'Course Live Support • Connected to Sales & Web3 Tech Team',
      };
    }

    return buildDraft(selectedChatOrderCode);
  }, [conversations, currentUser, activeConversationId, selectedChatOrderCode]);

  const selectConversation = (conversationId: number) => {
    const target = conversations.find((c) => c.conversation_id === conversationId);
    setActiveConversationId(conversationId);
    if (target) {
      const tagged = extractLatestOrderCodeFromMessages(target.messages);
      setSelectedChatOrderCode(tagged);
    }
  };

  const startNewConversation = (orderCode?: string | null) => {
    setActiveConversationId('new');
    if (orderCode !== undefined) {
      setSelectedChatOrderCode(orderCode);
    }
  };

  const setChatOrderCode = (orderCode: string | null) => {
    setSelectedChatOrderCode(orderCode);
  };

  const openChat = (contextOrderCode?: string, _contextLabel?: string) => {
    if (!currentUser) {
      showToast('Please sign in to chat with Course Live Support.', 'warning');
      return;
    }

    if (contextOrderCode) {
      const upper = contextOrderCode.toUpperCase();
      setSelectedChatOrderCode(upper);

      // 1. Reuse an existing Open/Escalated thread already discussing this exact order
      const matchingOpen = conversations.find(
        (c) =>
          c.status !== 'Closed' &&
          extractLatestOrderCodeFromMessages(c.messages) === upper
      );
      if (matchingOpen) {
        setActiveConversationId(matchingOpen.conversation_id);
      } else {
        // 2. If latest thread is Open/Escalated and has no conflicting order tag, use it;
        //    otherwise start a brand-new ticket cleanly bound to this order!
        const latest = conversations[0];
        const latestTag = latest ? extractLatestOrderCodeFromMessages(latest.messages) : null;
        if (latest && latest.status !== 'Closed' && (!latestTag || latestTag === upper)) {
          setActiveConversationId(latest.conversation_id);
        } else {
          setActiveConversationId('new');
        }
      }
    } else if (activeConversationId === null && conversations[0]) {
      const tagged = extractLatestOrderCodeFromMessages(conversations[0].messages);
      if (tagged) setSelectedChatOrderCode(tagged);
    }

    setChatOpen(true);
  };

  const closeChat = () => setChatOpen(false);

  const refreshConversations = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const res = await apiRequest<{ conversations: Conversation[] }>('/chat/conversations');
      if (Array.isArray(res.conversations)) {
        setConversations(res.conversations);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  // Real-time chat polling while Customer Live Support widget is open (receives Sales replies & Closed status immediately)
  useEffect(() => {
    if (!chatOpen || !currentUser || !getAuthToken()) return;
    void refreshConversations();
    const timer = window.setInterval(() => {
      void refreshConversations();
    }, 3000);
    window.addEventListener('focus', refreshConversations);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshConversations);
    };
  }, [chatOpen, currentUser, refreshConversations]);

  const sendChatMessage: AppContextValue['sendChatMessage'] = async (content, imageUrl) => {
    if (!currentUser || (!content.trim() && !imageUrl)) return;
    if (activeConversation?.status === 'Closed') {
      showToast('This support thread is closed. Please start a new support chat.', 'warning');
      return;
    }

    try {
      const isNewTicket =
        activeConversationId === 'new' || !activeConversation || activeConversation.conversation_id === 0;
      const convId = isNewTicket ? undefined : activeConversation.conversation_id;

      // Persist order reference into message when starting/switching order context
      const existingTag = activeConversation
        ? extractLatestOrderCodeFromMessages(activeConversation.messages)
        : null;
      const finalContent =
        selectedChatOrderCode && existingTag !== selectedChatOrderCode
          ? prependOrderTag(selectedChatOrderCode, content)
          : content.trim();

      const res = await apiRequest<{ conversation_id: number }>('/chat/messages', {
        method: 'POST',
        body: {
          conversation_id: convId,
          create_new: isNewTicket,
          content: finalContent,
          image_url: imageUrl ?? null,
        },
      });

      if (res.conversation_id) {
        setActiveConversationId(res.conversation_id);
      }
      await loadUserWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to send message.', 'error');
    }
  };

  const resetDemoData = () => {
    loadPublicCatalog();
    if (currentUser) loadUserWorkspace();
    showToast('Refreshed live data from MySQL XAMPP (g6_stablecoin).', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        categories,
        courses,
        publishedCourses,
        promoCodes: INITIAL_PROMO_CODES,
        paymentMethods,
        currentUser,
        signIn,
        signUp,
        signInWithOAuth,
        logout,
        updateProfile,
        changePassword,
        cartCourseIds,
        selectedCartCourseIds: selectedCartIds,
        appliedPromoCode,
        addToCart,
        removeFromCart,
        toggleCartSelection,
        selectAllCart,
        applyPromoCode,
        removePromoCode,
        userOrders,
        getOrderByCode,
        refreshOrderByCode,
        createOrder,
        cancelOrder,
        regenerateOrder,
        recordOnchainDeposit,
        advanceConfirmations,
        simulatePaymentException,
        simulateOrderExpiry,
        confirmVietQRPayment,
        userEnrollments,
        isCourseOwned,
        getEnrollmentForCourse,
        toggleLessonComplete,
        userRefundRequests,
        getRefundsForOrder,
        submitRefundRequest,
        userNotifications,
        unreadNotificationCount,
        toggleNotificationRead,
        markAllNotificationsRead,
        chatOpen,
        conversations,
        activeConversation,
        selectedChatOrderCode,
        setChatOrderCode,
        selectConversation,
        startNewConversation,
        refreshConversations,
        openChat,
        closeChat,
        sendChatMessage,
        toasts,
        showToast,
        dismissToast,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
