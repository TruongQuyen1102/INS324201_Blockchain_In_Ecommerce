import type {
  ChatMessageRecord,
  ConversationParticipant,
  ConversationRecord,
  ConversationStatus,
  ConversationType,
  NotificationRecord,
  NotificationType,
  ParticipantRole,
  TechnicianSummary,
} from '../../domain/communication.types';
import type {
  CourseCategory,
  CourseDifficulty,
  CourseModule,
  CourseRecord,
  CourseVisibilityStatus,
} from '../../domain/course.types';
import type { OrderRecord, OrderStatus, PaymentChannel } from '../../domain/order.types';
import mockFixture from './salesMockData.json';

const MOCK_STORE_STORAGE_KEY = 'course_sales_mock_store_v1';

export const MOCK_SALES_USER_ID = 900;

export const MOCK_CATEGORIES: CourseCategory[] = [
  { categoryId: 1, categoryCode: 'BLOCKCHAIN', categoryName: 'Blockchain & Web3' },
  { categoryId: 2, categoryCode: 'WEB-DEV', categoryName: 'Web Development' },
  { categoryId: 3, categoryCode: 'DATA-AI', categoryName: 'Data & AI' },
  { categoryId: 4, categoryCode: 'CLOUD-DEVOPS', categoryName: 'Cloud & DevOps' },
  { categoryId: 5, categoryCode: 'DESIGN-MOBILE', categoryName: 'Design & Mobile' },
];

export interface StoredNotificationRecord extends NotificationRecord {
  scopeRole?: 'Sales' | 'Technician';
  recipientUserId?: number;
}

export interface MockStoreState {
  courses: CourseRecord[];
  orders: OrderRecord[];
  notifications: StoredNotificationRecord[];
  technicians: TechnicianSummary[];
  conversations: ConversationRecord[];
  messages: ChatMessageRecord[];
}

function buildInitialModules(courseId: number, syllabusText: string): CourseModule[] {
  return [
    {
      moduleId: `mod-${courseId}-1`,
      title: syllabusText || 'Module 1: Core Foundations',
      lectures: [
        {
          lectureId: `lec-${courseId}-1-1`,
          title: 'Lesson 1: Course Overview & Learning Objectives',
          durationMinutes: 15,
          summary: 'Introduction to concepts, scope, and practical outcomes.',
        },
        {
          lectureId: `lec-${courseId}-1-2`,
          title: 'Lesson 2: Guided Walkthrough & Practice',
          durationMinutes: 25,
          summary: 'Step-by-step exercises and applied review.',
        },
      ],
    },
  ];
}

function inferParticipantRole(userId: number): ParticipantRole {
  if (userId === 900) return 'Sales';
  if (userId >= 901) return 'Technician';
  return 'Customer';
}

function createSeedCommunicationState() {
  const notifications: StoredNotificationRecord[] = [
    ...mockFixture.notifications.map((raw) => ({
      notificationId: raw.notificationId,
      title: raw.notificationId === 1 ? 'Order Exception Alert' : 'Customer Order Paid',
      content:
        raw.notificationId === 1
          ? 'Demo Customer 6 encountered an UNDERPAYMENT discrepancy on DEMO-ORD-006 (expected 49.00 USDC, received 35.00 USDC).'
          : 'Order DEMO-ORD-003 ($49.00) from Demo Customer 3 has reached 40/40 block confirmations and settled as Paid.',
      type: raw.type as NotificationType,
      isRead: raw.isRead,
      createdAt: raw.createdAt,
      relatedOrderId: raw.notificationId === 1 ? 6 : 3,
      relatedOrderCode: raw.notificationId === 1 ? 'DEMO-ORD-006' : 'DEMO-ORD-003',
      scopeRole: 'Sales' as const,
      recipientUserId: MOCK_SALES_USER_ID,
    })),
    // Internal Technician-scoped System_Alert fixture (must never be exposed to Sales UI)
    {
      notificationId: 99,
      title: 'RPC Node Latency Alert',
      content: 'Internal worker heartbeat threshold exceeded on testnet RPC endpoint.',
      type: 'System_Alert',
      isRead: false,
      createdAt: '2026-12-04T10:20:00Z',
      relatedOrderId: null,
      relatedOrderCode: null,
      scopeRole: 'Technician',
      recipientUserId: 901,
    },
  ];

  const technicians: TechnicianSummary[] = [
    ...mockFixture.technicians.map((tech) => ({
      userId: tech.userId,
      fullName: tech.fullName,
      specialty: 'Payment & Order Verification',
      availabilityStatus: 'Available' as const,
    })),
    {
      userId: 902,
      fullName: 'Synthetic Support Tech',
      specialty: 'Technical Support',
      availabilityStatus: 'Available',
    },
  ];

  const conversations: ConversationRecord[] = [
    ...mockFixture.conversations.map((raw) => {
      const participants: ConversationParticipant[] = raw.participants.map((p) => {
        const role = inferParticipantRole(p.userId);
        return {
          userId: p.userId,
          fullName: p.fullName,
          role,
          email: role === 'Customer' ? `customer${p.userId - 100}@example.test` : undefined,
        };
      });
      const tech = participants.find((p) => p.role === 'Technician');
      return {
        conversationId: raw.conversationId,
        conversationType: raw.conversationType as ConversationType,
        status: raw.status as ConversationStatus,
        participants,
        relatedOrderId: raw.conversationId === 1 ? 1 : null,
        relatedOrderCode: raw.conversationId === 1 ? 'DEMO-ORD-001' : null,
        assignedTechnicianId: tech?.userId ?? null,
        lastMessagePreview:
          raw.conversationId === 1
            ? 'Can you help with my course order?'
            : 'Please share the order reference.',
        lastMessageAt: '2026-12-04T10:00:00Z',
      };
    }),
    // Payment Exception thread for Phase 5 -> Phase 6 reconciliation integration (DEMO-ORD-006)
    {
      conversationId: 3,
      conversationType: 'Customer_Support',
      status: 'Open',
      participants: [
        {
          userId: 106,
          fullName: 'Demo Customer 6',
          role: 'Customer',
          email: 'customer6@example.test',
        },
        {
          userId: 900,
          fullName: 'Demo Sales',
          role: 'Sales',
        },
      ],
      relatedOrderId: 6,
      relatedOrderCode: 'DEMO-ORD-006',
      assignedTechnicianId: null,
      lastMessagePreview: 'Hi, I sent 35.00 USDC instead of 49.00 USDC for DEMO-ORD-006.',
      lastMessageAt: '2026-12-04T10:12:00Z',
    },
    // Closed thread fixture representing documented Closed state
    {
      conversationId: 4,
      conversationType: 'Customer_Support',
      status: 'Closed',
      participants: [
        {
          userId: 103,
          fullName: 'Demo Customer 3',
          role: 'Customer',
          email: 'customer3@example.test',
        },
        {
          userId: 900,
          fullName: 'Demo Sales',
          role: 'Sales',
        },
      ],
      relatedOrderId: 3,
      relatedOrderCode: 'DEMO-ORD-003',
      assignedTechnicianId: null,
      lastMessagePreview: 'Thank you, my Paid course access is active now.',
      lastMessageAt: '2026-12-04T10:14:00Z',
    },
    // Unauthorized thread excluding Sales (must never be listed or readable by Sales; TC-26)
    {
      conversationId: 999,
      conversationType: 'Customer_Support',
      status: 'Open',
      participants: [
        {
          userId: 102,
          fullName: 'Demo Customer 2',
          role: 'Customer',
          email: 'customer2@example.test',
        },
        {
          userId: 901,
          fullName: 'Demo Technician',
          role: 'Technician',
        },
      ],
      relatedOrderId: 2,
      relatedOrderCode: 'DEMO-ORD-002',
      assignedTechnicianId: 901,
      lastMessagePreview: 'Private non-Sales diagnostic thread.',
      lastMessageAt: '2026-12-04T10:15:00Z',
    },
  ];

  const messages: ChatMessageRecord[] = [
    ...mockFixture.messages.map((raw) => {
      const senderRole = inferParticipantRole(raw.senderId);
      const senderName =
        senderRole === 'Customer'
          ? 'Demo Customer'
          : senderRole === 'Technician'
            ? 'Demo Technician'
            : 'Demo Sales';
      return {
        messageId: raw.messageId,
        conversationId: raw.conversationId,
        senderId: raw.senderId,
        senderName,
        senderRole,
        content: raw.content,
        imageUrl: null,
        sentAt: raw.sentAt,
        forwardedFrom: null,
      };
    }),
    {
      messageId: 3,
      conversationId: 3,
      senderId: 106,
      senderName: 'Demo Customer 6',
      senderRole: 'Customer',
      content: 'Hi, I sent 35.00 USDC instead of 49.00 USDC for DEMO-ORD-006.',
      imageUrl: null,
      sentAt: '2026-12-04T10:12:00Z',
      forwardedFrom: null,
    },
    {
      messageId: 4,
      conversationId: 4,
      senderId: 103,
      senderName: 'Demo Customer 3',
      senderRole: 'Customer',
      content: 'Thank you, my Paid course access is active now.',
      imageUrl: null,
      sentAt: '2026-12-04T10:14:00Z',
      forwardedFrom: null,
    },
    {
      messageId: 9991,
      conversationId: 999,
      senderId: 901,
      senderName: 'Demo Technician',
      senderRole: 'Technician',
      content: 'Restricted non-Sales diagnostic message.',
      imageUrl: null,
      sentAt: '2026-12-04T10:15:00Z',
      forwardedFrom: null,
    },
  ];

  return { notifications, technicians, conversations, messages };
}

function createSeedState(): MockStoreState {
  const courses: CourseRecord[] = mockFixture.courses.map((raw) => ({
    courseId: raw.courseId,
    courseCode: raw.courseCode,
    categoryId: raw.categoryId,
    title: raw.title,
    description: raw.description,
    syllabus: raw.syllabus,
    modules: buildInitialModules(raw.courseId, raw.syllabus),
    instructorName: raw.instructorName,
    difficultyLevel: raw.difficultyLevel as CourseDifficulty,
    priceUsd: raw.priceUsd,
    priceStablecoin: raw.priceStablecoin,
    thumbnailUrl: raw.thumbnailUrl,
    visibilityStatus: raw.visibilityStatus as CourseVisibilityStatus,
    isActive: true,
  }));

  const orders: OrderRecord[] = mockFixture.orders.map((raw) => {
    const channel = raw.paymentChannel as PaymentChannel;
    const status = raw.orderStatus as OrderStatus;
    const isStablecoin = channel === 'STABLECOIN_ERC20';

    const syntheticTxHash =
      isStablecoin &&
      (status === 'Confirming' || status === 'Paid' || status === 'Payment Exception')
        ? `0x${String(raw.orderId).padStart(64, '0')}`
        : null;

    const confirmations =
      isStablecoin && status === 'Confirming' ? 24 : isStablecoin && status === 'Paid' ? 40 : null;

    const requiredConfirmations = isStablecoin ? 40 : null;

    return {
      orderId: raw.orderId,
      orderCode: raw.orderCode,
      customer: { ...raw.customer },
      items: raw.items.map((item) => ({ ...item })),
      paymentChannel: channel,
      totalAmountUsd: raw.totalAmountUsd,
      discountAmount: raw.discountAmount,
      finalAmount: raw.finalAmount,
      orderStatus: status,
      createdAt: raw.createdAt,
      expiresAt: raw.expiresAt,
      paidAt: raw.paidAt,
      regeneratedFromOrderId: raw.regeneratedFromOrderId,
      exceptionSummary: raw.exceptionSummary
        ? {
            ...raw.exceptionSummary,
            expectedAmount: status === 'Payment Exception' ? raw.finalAmount : undefined,
            receivedAmount: status === 'Payment Exception' ? '35.00' : undefined,
          }
        : null,
      txHash: syntheticTxHash,
      confirmations,
      requiredConfirmations,
    };
  });

  const communication = createSeedCommunicationState();
  return { courses, orders, ...communication };
}

function hydrateMissingFields(parsed: Partial<MockStoreState>): MockStoreState {
  const seed = createSeedState();
  return {
    courses: Array.isArray(parsed.courses) ? parsed.courses : seed.courses,
    orders: Array.isArray(parsed.orders) ? parsed.orders : seed.orders,
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : seed.notifications,
    technicians: Array.isArray(parsed.technicians) ? parsed.technicians : seed.technicians,
    conversations: Array.isArray(parsed.conversations) ? parsed.conversations : seed.conversations,
    messages: Array.isArray(parsed.messages) ? parsed.messages : seed.messages,
  };
}

function cloneState(state: MockStoreState): MockStoreState {
  return JSON.parse(JSON.stringify(state)) as MockStoreState;
}

let inMemoryFallback: MockStoreState | null = null;

function safeGetStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function readMockStore(): MockStoreState {
  const storage = safeGetStorage();
  if (storage) {
    try {
      const raw = storage.getItem(MOCK_STORE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MockStoreState>;
        if (Array.isArray(parsed?.courses) && Array.isArray(parsed?.orders)) {
          const hydrated = hydrateMissingFields(parsed);
          inMemoryFallback = cloneState(hydrated);
          return cloneState(hydrated);
        }
      }
    } catch {
      // Fall through to in-memory seed
    }
  }

  if (!inMemoryFallback) {
    inMemoryFallback = createSeedState();
    if (storage) {
      try {
        storage.setItem(MOCK_STORE_STORAGE_KEY, JSON.stringify(inMemoryFallback));
      } catch {
        // Ignore storage errors
      }
    }
  }

  return cloneState(inMemoryFallback);
}

export function writeMockStore(nextState: MockStoreState): void {
  const copy = cloneState(nextState);
  inMemoryFallback = copy;
  const storage = safeGetStorage();
  if (storage) {
    try {
      storage.setItem(MOCK_STORE_STORAGE_KEY, JSON.stringify(copy));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }
}

export function resetMockStore(): void {
  const seeded = createSeedState();
  writeMockStore(seeded);
}
