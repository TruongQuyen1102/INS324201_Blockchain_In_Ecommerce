import type {
  ChatMessageRecord,
  ConversationParticipant,
  ConversationRecord,
  ConversationStatus,
  ConversationType,
  ForwardedMessageAttribution,
  NotificationRecord,
  NotificationType,
  ParticipantRole,
  TechnicianSummary,
} from '../domain/communication.types';

const ALLOWED_NOTIFICATION_TYPES: readonly NotificationType[] = [
  'Payment',
  'Order',
  'System_Alert',
];
const ALLOWED_CONVERSATION_TYPES: readonly ConversationType[] = ['Customer_Support', 'Internal'];
const ALLOWED_CONVERSATION_STATUSES: readonly ConversationStatus[] = [
  'Open',
  'Escalated',
  'Closed',
];
const ALLOWED_ROLES: readonly ParticipantRole[] = ['Customer', 'Sales', 'Technician'];

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function sanitizeImageUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return null;
}

export function isSalesAuthorizedNotification(raw: unknown, salesUserId: number): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const src = raw as Record<string, unknown>;
  if (src.type === 'System_Alert') return false;
  if (typeof src.scopeRole === 'string' && src.scopeRole !== 'Sales') return false;
  if (typeof src.recipientUserId === 'number' && src.recipientUserId !== salesUserId) return false;
  return true;
}

/**
 * Explicit allowlist projection for Sales notifications.
 * Strips recipient targeting internals, credentials, or any privileged payload.
 */
export function projectAuthorizedNotificationDto(raw: unknown): NotificationRecord {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawType = asString(src.type, 'Order');
  const type: NotificationType = (ALLOWED_NOTIFICATION_TYPES as readonly string[]).includes(rawType)
    ? (rawType as NotificationType)
    : 'Order';

  return {
    notificationId: asNumber(src.notificationId),
    title: asString(src.title),
    content: asString(src.content),
    type,
    isRead: Boolean(src.isRead),
    createdAt: asString(src.createdAt),
    relatedOrderId: asNullableNumber(src.relatedOrderId),
    relatedOrderCode: asNullableString(src.relatedOrderCode),
  };
}

export function isSalesParticipant(raw: unknown, salesUserId: number): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const src = raw as Record<string, unknown>;
  if (!Array.isArray(src.participants)) return false;
  return src.participants.some((p) => {
    if (!p || typeof p !== 'object') return false;
    return (p as Record<string, unknown>).userId === salesUserId;
  });
}

export function projectAuthorizedConversationDto(raw: unknown): ConversationRecord {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawType = asString(src.conversationType, 'Customer_Support');
  const conversationType: ConversationType = (
    ALLOWED_CONVERSATION_TYPES as readonly string[]
  ).includes(rawType)
    ? (rawType as ConversationType)
    : 'Customer_Support';

  const rawStatus = asString(src.status, 'Open');
  const status: ConversationStatus = (ALLOWED_CONVERSATION_STATUSES as readonly string[]).includes(
    rawStatus,
  )
    ? (rawStatus as ConversationStatus)
    : 'Open';

  const rawParticipants = Array.isArray(src.participants) ? src.participants : [];
  const participants: ConversationParticipant[] = rawParticipants.map((entry) => {
    const p = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const rawRole = asString(p.role, 'Customer');
    const role: ParticipantRole = (ALLOWED_ROLES as readonly string[]).includes(rawRole)
      ? (rawRole as ParticipantRole)
      : 'Customer';
    return {
      userId: asNumber(p.userId),
      fullName: asString(p.fullName),
      role,
      email: typeof p.email === 'string' ? p.email : undefined,
    };
  });

  return {
    conversationId: asNumber(src.conversationId),
    conversationType,
    status,
    participants,
    relatedOrderId: asNullableNumber(src.relatedOrderId),
    relatedOrderCode: asNullableString(src.relatedOrderCode),
    assignedTechnicianId: asNullableNumber(src.assignedTechnicianId),
    lastMessagePreview:
      typeof src.lastMessagePreview === 'string' ? src.lastMessagePreview : undefined,
    lastMessageAt: typeof src.lastMessageAt === 'string' ? src.lastMessageAt : undefined,
  };
}

export function projectAuthorizedMessageDto(raw: unknown): ChatMessageRecord {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawRole = asString(src.senderRole, 'Customer');
  const allowedSenderRoles = [...ALLOWED_ROLES, 'System'] as const;
  const senderRole = (allowedSenderRoles as readonly string[]).includes(rawRole)
    ? (rawRole as ParticipantRole | 'System')
    : 'Customer';

  let forwardedFrom: ForwardedMessageAttribution | null = null;
  if (src.forwardedFrom && typeof src.forwardedFrom === 'object') {
    const f = src.forwardedFrom as Record<string, unknown>;
    forwardedFrom = {
      messageId: asNumber(f.messageId),
      senderName: asString(f.senderName),
      originalSentAt: asString(f.originalSentAt),
      originalContent: asString(f.originalContent),
      note: typeof f.note === 'string' && f.note.trim() ? f.note.trim() : undefined,
    };
  }

  return {
    messageId: asNumber(src.messageId),
    conversationId: asNumber(src.conversationId),
    senderId: asNumber(src.senderId),
    senderName: asString(src.senderName),
    senderRole,
    content: asString(src.content),
    imageUrl: sanitizeImageUrl(src.imageUrl),
    sentAt: asString(src.sentAt),
    forwardedFrom,
  };
}

export function projectAuthorizedTechnicianDto(raw: unknown): TechnicianSummary {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    userId: asNumber(src.userId),
    fullName: asString(src.fullName),
    specialty: asString(src.specialty, 'Technical Support'),
    availabilityStatus: src.availabilityStatus === 'Busy' ? 'Busy' : 'Available',
  };
}
