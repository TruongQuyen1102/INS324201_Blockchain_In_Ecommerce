import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppNotification,
  Category,
  ChatMessage,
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
  DEMO_PASSWORDS,
  INITIAL_CARTS,
  INITIAL_CATEGORIES,
  INITIAL_CONVERSATIONS,
  INITIAL_COURSES,
  INITIAL_ENROLLMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_PROMO_CODES,
  INITIAL_REFUND_REQUESTS,
  INITIAL_USERS,
} from '../data/mockDb';
import { BLOCKCHAIN_NETWORKS, CONFIRMATION_THRESHOLDS } from '../services/apiConfig';

const STORAGE_KEY = 'g6_course_customer_state_v1';

interface PersistedState {
  currentUserId: number | null;
  users: User[];
  passwords: Record<string, string>;
  carts: Record<number, { courseIds: number[]; promoCode: string | null }>;
  orders: Order[];
  enrollments: Enrollment[];
  notifications: AppNotification[];
  conversations: Conversation[];
  refundRequests: RefundRequest[];
  nextDerivationIndex: number;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.orders)) {
        return parsed;
      }
    }
  } catch {
    // fallback to seed state
  }
  return {
    currentUserId: 1, // Default signed in as Nguyen Minh Anh (matches UI-Customer mockups)
    users: INITIAL_USERS,
    passwords: { ...DEMO_PASSWORDS },
    carts: INITIAL_CARTS,
    orders: INITIAL_ORDERS,
    enrollments: INITIAL_ENROLLMENTS,
    notifications: INITIAL_NOTIFICATIONS,
    conversations: INITIAL_CONVERSATIONS,
    refundRequests: INITIAL_REFUND_REQUESTS,
    nextDerivationIndex: 13,
  };
}

function generateBip44MockAddress(index: number): string {
  const hexIdx = index.toString(16).padStart(4, '0');
  return `0x71C7656EC7ab88b098defB751B7401B5f6d8${hexIdx}`;
}

function generateMockTxHash(orderId: number): string {
  const suffix = (orderId * 1337 + Date.now() % 9999).toString(16).padStart(8, '0');
  return `0xaaaa1111111111111111111111111111111111111111111111111111${suffix}`;
}

interface AppContextValue {
  // Catalog & Reference Data
  categories: Category[];
  courses: Course[];
  publishedCourses: Course[];
  promoCodes: PromoCode[];
  paymentMethods: PaymentMethod[];

  // Auth & User
  currentUser: User | null;
  signIn: (email: string, password: string) => { ok: boolean; error?: string };
  signUp: (fullName: string, email: string, password: string) => { ok: boolean; error?: string };
  signInWithOAuth: (provider: 'Google' | 'Facebook') => void;
  logout: () => void;
  updateProfile: (updates: { full_name: string; phone_number: string; avatar_url?: string | null; preferred_currency?: string }) => void;
  changePassword: (currentPassword: string, newPassword: string) => { ok: boolean; error?: string };

  // Cart
  cartCourseIds: number[];
  selectedCartCourseIds: number[];
  appliedPromoCode: PromoCode | null;
  addToCart: (courseId: number) => boolean;
  removeFromCart: (courseId: number) => void;
  toggleCartSelection: (courseId: number) => void;
  selectAllCart: (selected: boolean) => void;
  applyPromoCode: (code: string) => { ok: boolean; error?: string };
  removePromoCode: () => void;

  // Orders & Payment
  userOrders: Order[];
  getOrderByCode: (orderCode: string) => Order | undefined;
  createOrder: (params: {
    courseIds: number[];
    paymentMethodCode: string;
    tokenSymbol?: 'USDC' | 'USDT';
    networkKey?: 'sepolia' | 'hardhat';
    promoCode?: PromoCode | null;
    regeneratedFromOrderId?: number | null;
  }) => Order | null;
  cancelOrder: (orderCode: string) => { ok: boolean; error?: string };
  regenerateOrder: (expiredOrderCode: string) => Order | null;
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
  ) => void;
  advanceConfirmations: (orderCode: string, targetConfirmations: number) => void;
  simulatePaymentException: (orderCode: string, reason: ExceptionReason, receivedAmount?: number) => void;
  simulateOrderExpiry: (orderCode: string) => void;
  confirmVietQRPayment: (orderCode: string) => void;

  // Enrollments & Learning
  userEnrollments: Enrollment[];
  isCourseOwned: (courseId: number) => boolean;
  getEnrollmentForCourse: (courseId: number) => Enrollment | undefined;
  toggleLessonComplete: (courseId: number, lessonId: string) => void;

  // Refunds
  userRefundRequests: RefundRequest[];
  getRefundsForOrder: (orderId: number) => RefundRequest[];
  submitRefundRequest: (params: {
    orderId: number;
    reason: string;
    destinationAddress: string;
  }) => { ok: boolean; error?: string };

  // Notifications
  userNotifications: AppNotification[];
  unreadNotificationCount: number;
  toggleNotificationRead: (notificationId: number) => void;
  markAllNotificationsRead: () => void;

  // Live Chat
  chatOpen: boolean;
  activeConversation: Conversation | null;
  openChat: (contextOrderCode?: string, contextLabel?: string) => void;
  closeChat: () => void;
  sendChatMessage: (content: string, imageUrl?: string | null) => void;

  // Toasts & Utilities
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [selectedCartIds, setSelectedCartIds] = useState<number[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatContext, setChatContext] = useState<{ orderCode?: string; label?: string }>({});
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.user_id === state.currentUserId) ?? null,
    [state.users, state.currentUserId]
  );

  const currentCartEntry = useMemo(() => {
    if (!currentUser) return { courseIds: [], promoCode: null };
    return state.carts[currentUser.user_id] ?? { courseIds: [], promoCode: null };
  }, [state.carts, currentUser]);

  // Keep selectedCartIds synced whenever cart changes
  useEffect(() => {
    setSelectedCartIds((prev) => {
      const valid = prev.filter((id) => currentCartEntry.courseIds.includes(id));
      // Auto-select newly added items
      const newlyAdded = currentCartEntry.courseIds.filter((id) => !prev.includes(id));
      if (valid.length === 0 && currentCartEntry.courseIds.length > 0) {
        return [...currentCartEntry.courseIds];
      }
      return [...valid, ...newlyAdded];
    });
  }, [currentCartEntry.courseIds]);

  const showToast = (message: string, type: ToastItem['type'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const publishedCourses = useMemo(
    () => INITIAL_COURSES.filter((c) => c.visibility_status === 'Published'),
    []
  );

  const userEnrollments = useMemo(() => {
    if (!currentUser) return [];
    return state.enrollments.filter((e) => e.user_id === currentUser.user_id);
  }, [state.enrollments, currentUser]);

  const isCourseOwned = (courseId: number) =>
    userEnrollments.some((e) => e.course_id === courseId && e.access_status !== 'Revoked');

  const getEnrollmentForCourse = (courseId: number) =>
    userEnrollments.find((e) => e.course_id === courseId);

  const userOrders = useMemo(() => {
    if (!currentUser) return [];
    return state.orders
      .filter((o) => o.user_id === currentUser.user_id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [state.orders, currentUser]);

  const getOrderByCode = (orderCode: string) =>
    state.orders.find((o) => o.order_code.toLowerCase() === orderCode.toLowerCase());

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return state.notifications
      .filter((n) => n.user_id === currentUser.user_id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [state.notifications, currentUser]);

  const unreadNotificationCount = useMemo(
    () => userNotifications.filter((n) => !n.is_read).length,
    [userNotifications]
  );

  const userRefundRequests = useMemo(() => {
    if (!currentUser) return [];
    return state.refundRequests.filter((r) => r.user_id === currentUser.user_id);
  }, [state.refundRequests, currentUser]);

  const appliedPromoCode = useMemo(() => {
    if (!currentCartEntry.promoCode) return null;
    return (
      INITIAL_PROMO_CODES.find(
        (p) => p.code.toUpperCase() === currentCartEntry.promoCode?.toUpperCase() && p.status === 'Active'
      ) ?? null
    );
  }, [currentCartEntry.promoCode]);

  // --- AUTH ---
  const signIn = (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const found = state.users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
      return { ok: false, error: 'Invalid email address or password.' };
    }
    if (!found.is_active) {
      return { ok: false, error: 'Your account has been deactivated. Please contact support.' };
    }
    const expectedPwd = state.passwords[normalized];
    if (expectedPwd && password !== expectedPwd) {
      return { ok: false, error: 'Invalid email address or password.' };
    }
    setState((prev) => ({ ...prev, currentUserId: found.user_id }));
    showToast(`Welcome back, ${found.full_name}!`, 'success');
    return { ok: true };
  };

  const signUp = (fullName: string, email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    if (!fullName.trim()) return { ok: false, error: 'Full name is required.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      return { ok: false, error: 'Password must be at least 8 characters, including letters and digits.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const newUserId = Math.max(...state.users.map((u) => u.user_id), 10) + 1;
    const now = new Date().toISOString();
    const newUser: User = {
      user_id: newUserId,
      full_name: fullName.trim(),
      email: normalized,
      phone_number: null,
      oauth_provider: 'Local',
      oauth_id: null,
      avatar_url: null,
      role: 'Customer',
      is_active: true,
      created_at: now,
      updated_at: now,
      preferred_currency: 'USD ($) / USDT Equivalent',
    };

    const welcomeNoti: AppNotification = {
      notification_id: Math.max(...state.notifications.map((n) => n.notification_id), 10) + 1,
      user_id: newUserId,
      title: 'Welcome to Course! Enjoy 10% Off Your First Enrollment',
      content: 'Use promo code WELCOME10 at checkout on any Web3, programming, or UI/UX course.',
      type: 'Promo',
      is_read: false,
      created_at: now,
      action_label: 'Browse Courses',
      action_link: '/courses',
    };

    setState((prev) => ({
      ...prev,
      currentUserId: newUserId,
      users: [...prev.users, newUser],
      passwords: { ...prev.passwords, [normalized]: password },
      carts: { ...prev.carts, [newUserId]: { courseIds: [], promoCode: null } },
      notifications: [welcomeNoti, ...prev.notifications],
    }));
    showToast(`Account created! Welcome to Course, ${newUser.full_name}.`, 'success');
    return { ok: true };
  };

  const signInWithOAuth = (provider: 'Google' | 'Facebook') => {
    const targetUser =
      provider === 'Google'
        ? state.users.find((u) => u.oauth_provider === 'Google') ?? state.users[0]
        : state.users.find((u) => u.oauth_provider === 'Facebook') ?? state.users[0];
    setState((prev) => ({ ...prev, currentUserId: targetUser.user_id }));
    showToast(`Signed in via ${provider} as ${targetUser.full_name}`, 'success');
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentUserId: null }));
    setChatOpen(false);
    showToast('You have been securely logged out.', 'info');
  };

  const updateProfile = (updates: {
    full_name: string;
    phone_number: string;
    avatar_url?: string | null;
    preferred_currency?: string;
  }) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.user_id === currentUser.user_id
          ? {
              ...u,
              full_name: updates.full_name.trim() || u.full_name,
              phone_number: updates.phone_number.trim() || null,
              avatar_url: updates.avatar_url !== undefined ? updates.avatar_url : u.avatar_url,
              preferred_currency: updates.preferred_currency ?? u.preferred_currency,
              updated_at: new Date().toISOString(),
            }
          : u
      ),
    }));
    showToast('Profile settings saved successfully.', 'success');
  };

  const changePassword = (currentPassword: string, newPassword: string) => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' };
    const email = currentUser.email.toLowerCase();
    const stored = state.passwords[email];
    if (stored && stored !== currentPassword) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      return { ok: false, error: 'New password must be at least 8 characters with letters and digits.' };
    }
    setState((prev) => ({
      ...prev,
      passwords: { ...prev.passwords, [email]: newPassword },
    }));
    showToast('Password updated successfully.', 'success');
    return { ok: true };
  };

  // --- CART ---
  const addToCart = (courseId: number): boolean => {
    if (!currentUser) {
      showToast('Please sign in to add courses to your shopping cart.', 'warning');
      return false;
    }
    if (isCourseOwned(courseId)) {
      showToast('You already own this course. Open it in My Learning!', 'info');
      return false;
    }
    if (currentCartEntry.courseIds.includes(courseId)) {
      showToast('This course is already in your shopping cart.', 'info');
      return false;
    }
    setState((prev) => {
      const existing = prev.carts[currentUser.user_id] ?? { courseIds: [], promoCode: null };
      return {
        ...prev,
        carts: {
          ...prev.carts,
          [currentUser.user_id]: {
            ...existing,
            courseIds: [...existing.courseIds, courseId],
          },
        },
      };
    });
    const course = INITIAL_COURSES.find((c) => c.course_id === courseId);
    showToast(`Added "${course?.title ?? 'Course'}" to your cart.`, 'success');
    return true;
  };

  const removeFromCart = (courseId: number) => {
    if (!currentUser) return;
    setState((prev) => {
      const existing = prev.carts[currentUser.user_id] ?? { courseIds: [], promoCode: null };
      return {
        ...prev,
        carts: {
          ...prev.carts,
          [currentUser.user_id]: {
            ...existing,
            courseIds: existing.courseIds.filter((id) => id !== courseId),
          },
        },
      };
    });
    setSelectedCartIds((prev) => prev.filter((id) => id !== courseId));
    showToast('Course removed from cart.', 'info');
  };

  const toggleCartSelection = (courseId: number) => {
    setSelectedCartIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const selectAllCart = (selected: boolean) => {
    setSelectedCartIds(selected ? [...currentCartEntry.courseIds] : []);
  };

  const applyPromoCode = (code: string) => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const normalized = code.trim().toUpperCase();
    const promo = INITIAL_PROMO_CODES.find((p) => p.code.toUpperCase() === normalized);
    if (!promo) return { ok: false, error: 'Promotional code not found.' };
    if (promo.status === 'Expired') return { ok: false, error: `Promo code ${promo.code} has expired.` };
    if (promo.status !== 'Active') return { ok: false, error: `Promo code ${promo.code} is not active.` };

    setState((prev) => {
      const existing = prev.carts[currentUser.user_id] ?? { courseIds: [], promoCode: null };
      return {
        ...prev,
        carts: {
          ...prev.carts,
          [currentUser.user_id]: { ...existing, promoCode: promo.code },
        },
      };
    });
    showToast(`Promo code ${promo.code} applied!`, 'success');
    return { ok: true };
  };

  const removePromoCode = () => {
    if (!currentUser) return;
    setState((prev) => {
      const existing = prev.carts[currentUser.user_id] ?? { courseIds: [], promoCode: null };
      return {
        ...prev,
        carts: {
          ...prev.carts,
          [currentUser.user_id]: { ...existing, promoCode: null },
        },
      };
    });
  };

  // --- ORDERS & PAYMENT ---
  const createOrder: AppContextValue['createOrder'] = ({
    courseIds,
    paymentMethodCode,
    tokenSymbol = 'USDT',
    networkKey = 'sepolia',
    promoCode = null,
    regeneratedFromOrderId = null,
  }) => {
    if (!currentUser || courseIds.length === 0) return null;

    const method =
      INITIAL_PAYMENT_METHODS.find((m) => m.method_code === paymentMethodCode) ??
      INITIAL_PAYMENT_METHODS[0];
    const selectedCourses = courseIds
      .map((id) => INITIAL_COURSES.find((c) => c.course_id === id))
      .filter((c): c is Course => Boolean(c));

    if (selectedCourses.length === 0) return null;

    const subtotal = selectedCourses.reduce((sum, c) => sum + c.price_usd, 0);
    let discount = 0;
    if (promoCode && promoCode.status === 'Active') {
      discount =
        promoCode.discount_type === 'Percentage'
          ? Number(((subtotal * promoCode.discount_value) / 100).toFixed(2))
          : Math.min(subtotal, promoCode.discount_value);
    }
    const finalAmount = Number(Math.max(0, subtotal - discount).toFixed(2));

    const newOrderId = Math.max(...state.orders.map((o) => o.order_id), 15) + 1;
    const now = new Date();
    const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const orderCode = `ORD-${dateStamp}-${String(newOrderId).padStart(3, '0')}`;
    const expiresAt = new Date(
      now.getTime() + CONFIRMATION_THRESHOLDS.PAYMENT_WINDOW_MINUTES * 60 * 1000
    ).toISOString();

    const isStablecoin = method.method_code === 'STABLECOIN_ERC20';
    const derivationIndex = state.nextDerivationIndex;
    const networkCfg = BLOCKCHAIN_NETWORKS[networkKey];

    const newOrder: Order = {
      order_id: newOrderId,
      order_code: orderCode,
      user_id: currentUser.user_id,
      payment_method_id: method.payment_method_id,
      promo_code_id: promoCode?.promo_code_id ?? null,
      promo_code_label: promoCode?.code ?? null,
      regenerated_from_order_id: regeneratedFromOrderId,
      total_amount_usd: Number(subtotal.toFixed(2)),
      discount_amount: discount,
      final_amount: finalAmount,
      order_status: 'Pending Payment',
      paid_at: null,
      created_at: now.toISOString(),
      expires_at: expiresAt,
      items: selectedCourses.map((c, idx) => ({
        order_item_id: newOrderId * 100 + idx + 1,
        order_id: newOrderId,
        course_id: c.course_id,
        unit_price: c.price_usd,
      })),
      hd_wallet: isStablecoin
        ? {
            wallet_id: newOrderId,
            order_id: newOrderId,
            derivation_index: derivationIndex,
            wallet_address: generateBip44MockAddress(derivationIndex),
            network: networkCfg.shortName,
            token_symbol: tokenSymbol,
            expected_amount: finalAmount,
            wallet_status: 'Active',
            created_at: now.toISOString(),
          }
        : null,
      transactions: [],
    };

    const newNoti: AppNotification = {
      notification_id: Math.max(...state.notifications.map((n) => n.notification_id), 10) + 1,
      user_id: currentUser.user_id,
      title: `Order #${orderCode} Created — Awaiting Payment`,
      content: isStablecoin
        ? `Send exactly ${finalAmount.toFixed(2)} ${tokenSymbol} on ${networkCfg.shortName} within 15 minutes.`
        : `Complete your ${method.method_name} payment of $${finalAmount.toFixed(2)} USD to unlock your courses.`,
      type: 'Order',
      is_read: false,
      created_at: now.toISOString(),
      action_label: 'Complete Payment',
      action_link: `/payment/${orderCode}`,
    };

    setState((prev) => {
      const existingCart = prev.carts[currentUser.user_id] ?? { courseIds: [], promoCode: null };
      const remainingCartIds = existingCart.courseIds.filter((id) => !courseIds.includes(id));
      return {
        ...prev,
        nextDerivationIndex: isStablecoin ? prev.nextDerivationIndex + 1 : prev.nextDerivationIndex,
        orders: [newOrder, ...prev.orders],
        notifications: [newNoti, ...prev.notifications],
        carts: {
          ...prev.carts,
          [currentUser.user_id]: {
            courseIds: remainingCartIds,
            promoCode: remainingCartIds.length > 0 ? existingCart.promoCode : null,
          },
        },
      };
    });

    showToast(`Order #${orderCode} generated!`, 'success');
    return newOrder;
  };

  const cancelOrder = (orderCode: string) => {
    const order = getOrderByCode(orderCode);
    if (!order) return { ok: false, error: 'Order not found.' };
    if (order.order_status !== 'Pending Payment') {
      return { ok: false, error: 'Only unpaid orders without detected deposits can be cancelled.' };
    }
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.order_code === order.order_code
          ? {
              ...o,
              order_status: 'Cancelled',
              hd_wallet: o.hd_wallet ? { ...o.hd_wallet, wallet_status: 'Expired' } : null,
            }
          : o
      ),
    }));
    showToast(`Order #${order.order_code} has been cancelled.`, 'info');
    return { ok: true };
  };

  const regenerateOrder = (expiredOrderCode: string) => {
    const oldOrder = getOrderByCode(expiredOrderCode);
    if (!oldOrder) return null;
    const method =
      INITIAL_PAYMENT_METHODS.find((m) => m.payment_method_id === oldOrder.payment_method_id) ??
      INITIAL_PAYMENT_METHODS[0];
    return createOrder({
      courseIds: oldOrder.items.map((i) => i.course_id),
      paymentMethodCode: method.method_code,
      tokenSymbol: oldOrder.hd_wallet?.token_symbol ?? 'USDC',
      networkKey: oldOrder.hd_wallet?.network.toLowerCase().includes('hardhat') ? 'hardhat' : 'sepolia',
      promoCode: null,
      regeneratedFromOrderId: oldOrder.order_id,
    });
  };

  const syncEnrollmentsForOrder = (
    prevEnrollments: Enrollment[],
    order: Order,
    accessStatus: 'Provisional' | 'Active' | 'Revoked',
    confirmations: number
  ): Enrollment[] => {
    const updated = [...prevEnrollments];
    let maxId = Math.max(...updated.map((e) => e.enrollment_id), 20);
    const now = new Date().toISOString();

    for (const item of order.items) {
      const idx = updated.findIndex(
        (e) => e.user_id === order.user_id && e.course_id === item.course_id
      );
      if (idx >= 0) {
        updated[idx] = {
          ...updated[idx],
          order_id: order.order_id,
          access_status: accessStatus,
          confirmations,
        };
      } else {
        maxId += 1;
        updated.push({
          enrollment_id: maxId,
          user_id: order.user_id,
          course_id: item.course_id,
          order_id: order.order_id,
          access_status: accessStatus,
          enrolled_at: now,
          completed_lectures: [],
          progress_percent: 0,
          last_accessed_at: null,
          confirmations,
        });
      }
    }
    return updated;
  };

  const recordOnchainDeposit: AppContextValue['recordOnchainDeposit'] = (orderCode, tx) => {
    const order = getOrderByCode(orderCode);
    if (!order || !order.hd_wallet) return;

    const confirmations = tx.initialConfirmations ?? 1;
    const isFinal = confirmations >= CONFIRMATION_THRESHOLDS.FINALITY;
    const isProvisional = confirmations >= CONFIRMATION_THRESHOLDS.PROVISIONAL;
    const now = new Date().toISOString();

    const newTx = {
      tx_id: Date.now(),
      wallet_id: order.hd_wallet.wallet_id,
      tx_hash: tx.txHash,
      from_address: tx.fromAddress,
      to_address: order.hd_wallet.wallet_address,
      token_contract: tx.tokenContract,
      amount_received: tx.amountReceived,
      block_number: tx.blockNumber,
      confirmations,
      tx_status: isFinal ? ('Confirmed' as const) : ('Confirming' as const),
      exception_reason: null,
      detected_at: now,
    };

    setState((prev) => {
      const updatedOrders = prev.orders.map((o) =>
        o.order_code === order.order_code
          ? {
              ...o,
              order_status: isFinal ? ('Paid' as const) : ('Confirming' as const),
              paid_at: isFinal ? now : o.paid_at,
              hd_wallet: o.hd_wallet
                ? { ...o.hd_wallet, wallet_status: isFinal ? ('Paid' as const) : ('Active' as const) }
                : null,
              transactions: [newTx, ...(o.transactions ?? [])],
            }
          : o
      );

      let updatedEnrollments = prev.enrollments;
      const newNotifications = [...prev.notifications];
      if (isFinal || isProvisional) {
        updatedEnrollments = syncEnrollmentsForOrder(
          prev.enrollments,
          order,
          isFinal ? 'Active' : 'Provisional',
          confirmations
        );
        newNotifications.unshift({
          notification_id: Math.max(...prev.notifications.map((n) => n.notification_id), 20) + 1,
          user_id: order.user_id,
          title: isFinal
            ? `40-Block Finality Reached — Order #${order.order_code} Paid`
            : `Provisional Access Unlocked (${confirmations}/40 Blocks)`,
          content: isFinal
            ? `Your ${tx.amountReceived.toFixed(2)} ${order.hd_wallet?.token_symbol} payment is finalized. Enrollment is now Active and certificate eligibility is unlocked.`
            : `Deposit detected for Order #${order.order_code}. Full course lectures are unlocked in My Learning while final confirmations complete.`,
          type: 'Payment',
          is_read: false,
          created_at: now,
          action_label: isFinal ? 'View Order Details' : 'Go to My Learning',
          action_link: isFinal ? `/orders/${order.order_code}` : '/my-learning',
        });
      }

      return {
        ...prev,
        orders: updatedOrders,
        enrollments: updatedEnrollments,
        notifications: newNotifications,
      };
    });

    showToast(
      isFinal
        ? `Order #${order.order_code} finalized (40/40 blocks)!`
        : `On-chain deposit detected (${confirmations}/40 blocks).`,
      'success'
    );
  };

  const advanceConfirmations = (orderCode: string, targetConfirmations: number) => {
    const order = getOrderByCode(orderCode);
    if (!order || !order.hd_wallet) return;

    const existingTx = order.transactions?.[0];
    if (!existingTx) {
      recordOnchainDeposit(orderCode, {
        txHash: generateMockTxHash(order.order_id),
        fromAddress: '0xc5ca37E3876aa7e73b3473De556c724F670c9F92',
        amountReceived: order.final_amount,
        blockNumber: 7105100 + order.order_id,
        tokenContract:
          order.hd_wallet.token_symbol === 'USDC'
            ? BLOCKCHAIN_NETWORKS.sepolia.contracts.USDC
            : BLOCKCHAIN_NETWORKS.sepolia.contracts.USDT,
        initialConfirmations: targetConfirmations,
      });
      return;
    }

    const isFinal = targetConfirmations >= CONFIRMATION_THRESHOLDS.FINALITY;
    const isProvisional = targetConfirmations >= CONFIRMATION_THRESHOLDS.PROVISIONAL;
    const now = new Date().toISOString();

    setState((prev) => {
      const updatedOrders = prev.orders.map((o) => {
        if (o.order_code !== order.order_code) return o;
        return {
          ...o,
          order_status: isFinal ? ('Paid' as const) : ('Confirming' as const),
          paid_at: isFinal ? now : o.paid_at,
          hd_wallet: o.hd_wallet
            ? { ...o.hd_wallet, wallet_status: isFinal ? ('Swept' as const) : ('Active' as const) }
            : null,
          transactions: (o.transactions ?? []).map((t, idx) =>
            idx === 0
              ? {
                  ...t,
                  confirmations: targetConfirmations,
                  tx_status: isFinal ? ('Confirmed' as const) : ('Confirming' as const),
                }
              : t
          ),
        };
      });

      const updatedEnrollments =
        isFinal || isProvisional
          ? syncEnrollmentsForOrder(
              prev.enrollments,
              order,
              isFinal ? 'Active' : 'Provisional',
              targetConfirmations
            )
          : prev.enrollments;

      const newNoti: AppNotification = {
        notification_id: Math.max(...prev.notifications.map((n) => n.notification_id), 20) + 1,
        user_id: order.user_id,
        title: isFinal
          ? `40-Block Finality Reached — Order #${order.order_code} Paid`
          : `Provisional Access Unlocked (${targetConfirmations}/40 Blocks)`,
        content: isFinal
          ? `Order #${order.order_code} reached ${targetConfirmations}/40 confirmations. Full Active status & certificate unlocked, Auto-Sweep triggered.`
          : `Order #${order.order_code} reached ${targetConfirmations}/40 confirmations. You can start watching lectures in My Learning immediately!`,
        type: 'Payment',
        is_read: false,
        created_at: now,
        action_label: isFinal ? 'View Order Details' : 'Go to My Learning',
        action_link: isFinal ? `/orders/${order.order_code}` : '/my-learning',
      };

      return {
        ...prev,
        orders: updatedOrders,
        enrollments: updatedEnrollments,
        notifications: [newNoti, ...prev.notifications],
      };
    });

    showToast(
      isFinal
        ? `40/40 Blocks Confirmed! Order finalized & Certificate unlocked.`
        : `Provisional Access Unlocked (${targetConfirmations}/40 blocks)!`,
      'success'
    );
  };

  const simulatePaymentException = (
    orderCode: string,
    reason: ExceptionReason,
    receivedAmount?: number
  ) => {
    const order = getOrderByCode(orderCode);
    if (!order || !order.hd_wallet) return;
    const now = new Date().toISOString();
    const amount =
      receivedAmount ?? (reason === 'UNDERPAYMENT' ? Number((order.final_amount * 0.7).toFixed(2)) : order.final_amount);

    const exTx = {
      tx_id: Date.now(),
      wallet_id: order.hd_wallet.wallet_id,
      tx_hash: generateMockTxHash(order.order_id + 90),
      fromAddress: '0xc5ca37E3876aa7e73b3473De556c724F670c9F92',
      from_address: '0xc5ca37E3876aa7e73b3473De556c724F670c9F92',
      to_address: order.hd_wallet.wallet_address,
      token_contract:
        reason === 'WRONG_TOKEN'
          ? '0xBAD0000000000000000000000000000000000000'
          : BLOCKCHAIN_NETWORKS.sepolia.contracts.USDC,
      amount_received: amount,
      block_number: 7105200,
      confirmations: 2,
      tx_status: 'Exception' as const,
      exception_reason: reason,
      detected_at: now,
    };

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.order_code === order.order_code
          ? { ...o, order_status: 'Payment Exception', transactions: [exTx, ...(o.transactions ?? [])] }
          : o
      ),
      enrollments:
        reason === 'CHAIN_REORG'
          ? syncEnrollmentsForOrder(prev.enrollments, order, 'Revoked', 0)
          : prev.enrollments,
      notifications: [
        {
          notification_id: Math.max(...prev.notifications.map((n) => n.notification_id), 20) + 1,
          user_id: order.user_id,
          title: `Payment Exception Detected — ${reason} on #${order.order_code}`,
          content:
            reason === 'UNDERPAYMENT'
              ? `Received ${amount.toFixed(2)} ${order.hd_wallet?.token_symbol} instead of ${order.final_amount.toFixed(2)}. Please contact Live Support to reconcile.`
              : `Transaction flagged with ${reason}. Please inspect details or contact Live Support.`,
          type: 'System_Alert',
          is_read: false,
          created_at: now,
          action_label: 'View Details',
          action_link: `/orders/${order.order_code}`,
        },
        ...prev.notifications,
      ],
    }));

    showToast(`Payment Exception flagged: ${reason}`, 'error');
  };

  const simulateOrderExpiry = (orderCode: string) => {
    const order = getOrderByCode(orderCode);
    if (!order || order.order_status !== 'Pending Payment') return;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.order_code === order.order_code
          ? {
              ...o,
              order_status: 'Expired',
              expires_at: new Date(Date.now() - 1000).toISOString(),
              hd_wallet: o.hd_wallet ? { ...o.hd_wallet, wallet_status: 'Expired' } : null,
            }
          : o
      ),
    }));
    showToast(`Order #${order.order_code} expired (15m payment window elapsed).`, 'warning');
  };

  const confirmVietQRPayment = (orderCode: string) => {
    const order = getOrderByCode(orderCode);
    if (!order) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.order_code === order.order_code ? { ...o, order_status: 'Paid', paid_at: now } : o
      ),
      enrollments: syncEnrollmentsForOrder(prev.enrollments, order, 'Active', 40),
      notifications: [
        {
          notification_id: Math.max(...prev.notifications.map((n) => n.notification_id), 20) + 1,
          user_id: order.user_id,
          title: `VietQR Payment Confirmed — Order #${order.order_code}`,
          content: `Your bank transfer of $${order.final_amount.toFixed(2)} USD was confirmed. Courses are now Active in My Learning.`,
          type: 'Payment',
          is_read: false,
          created_at: now,
          action_label: 'Go to My Learning',
          action_link: '/my-learning',
        },
        ...prev.notifications,
      ],
    }));
    showToast(`Payment confirmed! Courses unlocked in My Learning.`, 'success');
  };

  // --- LEARNING ---
  const toggleLessonComplete = (courseId: number, lessonId: string) => {
    if (!currentUser) return;
    const course = INITIAL_COURSES.find((c) => c.course_id === courseId);
    const totalLessons = course
      ? course.modules.reduce((acc, m) => acc + m.lessons.length, 0)
      : 4;

    setState((prev) => ({
      ...prev,
      enrollments: prev.enrollments.map((e) => {
        if (e.user_id !== currentUser.user_id || e.course_id !== courseId) return e;
        const exists = e.completed_lectures.includes(lessonId);
        const nextCompleted = exists
          ? e.completed_lectures.filter((l) => l !== lessonId)
          : [...e.completed_lectures, lessonId];
        const percent = Math.min(100, Math.round((nextCompleted.length / Math.max(1, totalLessons)) * 100));
        return {
          ...e,
          completed_lectures: nextCompleted,
          progress_percent: percent,
          last_accessed_at: new Date().toISOString(),
        };
      }),
    }));
  };

  // --- REFUNDS ---
  const getRefundsForOrder = (orderId: number) =>
    state.refundRequests.filter((r) => r.order_id === orderId);

  const submitRefundRequest: AppContextValue['submitRefundRequest'] = ({
    orderId,
    reason,
    destinationAddress,
  }) => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const order = state.orders.find((o) => o.order_id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    if (order.order_status !== 'Paid') {
      return {
        ok: false,
        error: 'Refund requests are only available for finalized Paid orders (≥ 40 confirmations).',
      };
    }
    if (!reason.trim()) return { ok: false, error: 'Please provide a reason for your refund request.' };
    if (!destinationAddress.trim()) {
      return { ok: false, error: 'Please enter a valid 0x wallet address or bank account for refund payout.' };
    }

    const now = new Date().toISOString();
    const newRefund: RefundRequest = {
      refund_id: Math.max(...state.refundRequests.map((r) => r.refund_id), 10) + 1,
      order_id: order.order_id,
      user_id: currentUser.user_id,
      reason: reason.trim(),
      refund_amount: order.final_amount,
      destination_address: destinationAddress.trim(),
      refund_status: 'Pending',
      refund_tx_hash: null,
      reviewed_by: null,
      admin_note: null,
      created_at: now,
      resolved_at: null,
    };

    setState((prev) => ({
      ...prev,
      refundRequests: [newRefund, ...prev.refundRequests],
      notifications: [
        {
          notification_id: Math.max(...prev.notifications.map((n) => n.notification_id), 20) + 1,
          user_id: currentUser.user_id,
          title: `Refund Request Submitted — #${order.order_code}`,
          content: `Your refund request for $${order.final_amount.toFixed(2)} is now Pending review by Sales & Finance.`,
          type: 'Order',
          is_read: false,
          created_at: now,
          action_label: 'View Order Details',
          action_link: `/orders/${order.order_code}`,
        },
        ...prev.notifications,
      ],
    }));

    showToast('Refund request submitted and is now Pending review.', 'success');
    return { ok: true };
  };

  // --- NOTIFICATIONS ---
  const toggleNotificationRead = (notificationId: number) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.notification_id === notificationId ? { ...n, is_read: !n.is_read } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.user_id === currentUser.user_id ? { ...n, is_read: true } : n
      ),
    }));
    showToast('All notifications marked as read.', 'info');
  };

  // --- CHAT ---
  const activeConversation = useMemo(() => {
    if (!currentUser) return null;
    const found = state.conversations.find((c) => c.customer_id === currentUser.user_id);
    if (found) {
      return {
        ...found,
        context_order_code: chatContext.orderCode ?? found.context_order_code,
        context_label: chatContext.label ?? found.context_label,
      };
    }
    return {
      conversation_id: 999,
      conversation_type: 'Customer_Support' as const,
      customer_id: currentUser.user_id,
      sales_id: 7,
      technician_id: null,
      status: 'Open' as const,
      context_order_code: chatContext.orderCode,
      context_label: chatContext.label ?? 'Course Live Support • Sales & Web3 Tech Team',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      messages: [
        {
          message_id: 1,
          conversation_id: 999,
          sender_id: 7,
          sender_name: 'Support',
          sender_role: 'Sales' as const,
          content: `Hi ${currentUser.full_name}! How can we assist you with your courses or Stablecoin payments today?`,
          image_url: null,
          sent_at: new Date().toISOString(),
        },
      ],
    };
  }, [state.conversations, currentUser, chatContext]);

  const openChat = (contextOrderCode?: string, contextLabel?: string) => {
    if (!currentUser) {
      showToast('Please sign in to chat with Course Live Support.', 'warning');
      return;
    }
    if (contextOrderCode || contextLabel) {
      setChatContext({ orderCode: contextOrderCode, label: contextLabel });
    }
    setChatOpen(true);
  };

  const closeChat = () => setChatOpen(false);

  const sendChatMessage = (content: string, imageUrl?: string | null) => {
    if (!currentUser || (!content.trim() && !imageUrl)) return;
    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      message_id: Date.now(),
      conversation_id: activeConversation?.conversation_id ?? 1,
      sender_id: currentUser.user_id,
      sender_name: 'You',
      sender_role: 'Customer',
      content: content.trim(),
      image_url: imageUrl ?? null,
      sent_at: now,
    };

    setState((prev) => {
      const exists = prev.conversations.some((c) => c.customer_id === currentUser.user_id);
      if (exists) {
        return {
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.customer_id === currentUser.user_id
              ? {
                  ...c,
                  context_order_code: chatContext.orderCode ?? c.context_order_code,
                  context_label: chatContext.label ?? c.context_label,
                  updated_at: now,
                  messages: [...c.messages, userMsg],
                }
              : c
          ),
        };
      }
      const newConv: Conversation = {
        ...(activeConversation as Conversation),
        conversation_id: Math.max(...prev.conversations.map((c) => c.conversation_id), 10) + 1,
        messages: [...(activeConversation?.messages ?? []), userMsg],
        updated_at: now,
      };
      return { ...prev, conversations: [newConv, ...prev.conversations] };
    });

    // Simulated helpful Sales/Tech auto-reply after 900ms for smooth demo experience
    setTimeout(() => {
      const replyLower = content.toLowerCase();
      let autoReply =
        'Thanks for reaching out! Our Sales & Web3 Support specialist has received your message and is checking your account right now.';
      if (replyLower.includes('refund')) {
        autoReply =
          'For finalized Paid orders (40/40 confirmations), you can click "Request Refund" directly on the Order Detail page and track status there.';
      } else if (replyLower.includes('underpay') || replyLower.includes('wrong') || replyLower.includes('token') || replyLower.includes('tx')) {
        autoReply =
          'I am escalating this thread to our Blockchain Technician (Truong Quyen) to verify your TxHash on Sepolia Etherscan and reconcile your order.';
      } else if (replyLower.includes('block') || replyLower.includes('confirm')) {
        autoReply =
          'Provisional access unlocks automatically at 2 block confirmations, and full certificate finality completes at 40 blocks!';
      }

      const botMsg: ChatMessage = {
        message_id: Date.now() + 1,
        conversation_id: activeConversation?.conversation_id ?? 1,
        sender_id: 7,
        sender_name: 'Support',
        sender_role: 'Sales',
        content: autoReply,
        image_url: null,
        sent_at: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.customer_id === currentUser.user_id
            ? { ...c, updated_at: botMsg.sent_at, messages: [...c.messages, botMsg] }
            : c
        ),
      }));
    }, 900);
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      currentUserId: 1,
      users: INITIAL_USERS,
      passwords: { ...DEMO_PASSWORDS },
      carts: INITIAL_CARTS,
      orders: INITIAL_ORDERS,
      enrollments: INITIAL_ENROLLMENTS,
      notifications: INITIAL_NOTIFICATIONS,
      conversations: INITIAL_CONVERSATIONS,
      refundRequests: INITIAL_REFUND_REQUESTS,
      nextDerivationIndex: 13,
    });
    showToast('Demo database reset to initial g6_stablecoin records.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        categories: INITIAL_CATEGORIES,
        courses: INITIAL_COURSES,
        publishedCourses,
        promoCodes: INITIAL_PROMO_CODES,
        paymentMethods: INITIAL_PAYMENT_METHODS,
        currentUser,
        signIn,
        signUp,
        signInWithOAuth,
        logout,
        updateProfile,
        changePassword,
        cartCourseIds: currentCartEntry.courseIds,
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
        activeConversation,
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
