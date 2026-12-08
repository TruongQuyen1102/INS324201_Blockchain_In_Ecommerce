export type NotificationType = 'Payment' | 'Order' | 'System_Alert';

export type NotificationFilter = 'all' | 'unread' | 'read';

export interface NotificationRecord {
  notificationId: number;
  title: string;
  content: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  relatedOrderId?: number | null;
  relatedOrderCode?: string | null;
}

export type ConversationType = 'Customer_Support' | 'Internal';
export type ConversationStatus = 'Open' | 'Escalated' | 'Closed';
export type ParticipantRole = 'Customer' | 'Sales' | 'Technician';

export interface ConversationFilterParams {
  type?: ConversationType | 'all';
  search?: string;
}

export interface ConversationParticipant {
  userId: number;
  fullName: string;
  role: ParticipantRole;
  email?: string;
}

export interface ConversationRecord {
  conversationId: number;
  conversationType: ConversationType;
  status: ConversationStatus;
  participants: ConversationParticipant[];
  relatedOrderId?: number | null;
  relatedOrderCode?: string | null;
  assignedTechnicianId?: number | null;
  lastMessagePreview?: string;
  lastMessageAt?: string;
}

export interface ForwardedMessageAttribution {
  messageId: number;
  senderName: string;
  originalSentAt: string;
  originalContent: string;
  note?: string;
}

export interface ChatMessageRecord {
  messageId: number;
  conversationId: number;
  senderId: number;
  senderName: string;
  senderRole: ParticipantRole | 'System';
  content: string;
  /** Read-only display URL when explicitly present; upload workflow remains TBD. */
  imageUrl?: string | null;
  sentAt: string;
  forwardedFrom?: ForwardedMessageAttribution | null;
}

export interface TechnicianSummary {
  userId: number;
  fullName: string;
  specialty: string;
  availabilityStatus: 'Available' | 'Busy';
}
