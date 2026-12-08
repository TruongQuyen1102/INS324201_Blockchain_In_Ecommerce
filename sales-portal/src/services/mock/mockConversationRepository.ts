import type {
  ChatMessageRecord,
  ConversationFilterParams,
  ConversationRecord,
  TechnicianSummary,
} from '../../domain/communication.types';
import { ApiError } from '../apiClient';
import {
  isSalesParticipant,
  projectAuthorizedConversationDto,
  projectAuthorizedMessageDto,
  projectAuthorizedTechnicianDto,
} from '../communicationDtoMapper';
import type { ConversationRepository } from '../repositories/interfaces';
import { MOCK_SALES_USER_ID, readMockStore, writeMockStore } from './mockStore';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const inFlightSends = new Set<string>();
const inFlightEscalations = new Set<number>();

export class MockConversationRepository implements ConversationRepository {
  async listConversations(params?: ConversationFilterParams): Promise<ConversationRecord[]> {
    await delay(100);
    const store = readMockStore();
    const search = params?.search?.trim().toLowerCase() ?? '';
    const typeFilter = params?.type ?? 'all';

    return store.conversations
      .filter((conv) => isSalesParticipant(conv, MOCK_SALES_USER_ID))
      .filter((conv) => typeFilter === 'all' || conv.conversationType === typeFilter)
      .filter((conv) => {
        if (!search) return true;
        const participantText = conv.participants.map((p) => p.fullName.toLowerCase()).join(' ');
        const orderText = (conv.relatedOrderCode ?? '').toLowerCase();
        const previewText = (conv.lastMessagePreview ?? '').toLowerCase();
        return (
          participantText.includes(search) ||
          orderText.includes(search) ||
          previewText.includes(search)
        );
      })
      .map((conv) => projectAuthorizedConversationDto(conv));
  }

  async getConversationById(conversationId: number): Promise<ConversationRecord> {
    await delay(80);
    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      throw new ApiError('Invalid conversation identifier.', 400, 'INVALID_CONVERSATION_ID');
    }
    const store = readMockStore();
    const found = store.conversations.find((c) => c.conversationId === conversationId);
    if (!found) {
      throw new ApiError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
    }
    if (!isSalesParticipant(found, MOCK_SALES_USER_ID)) {
      throw new ApiError(
        'Access denied: you are not an authorized participant in this conversation.',
        403,
        'FORBIDDEN_CONVERSATION',
      );
    }
    return projectAuthorizedConversationDto(found);
  }

  async listMessages(conversationId: number): Promise<ChatMessageRecord[]> {
    await delay(90);
    const store = readMockStore();
    const found = store.conversations.find((c) => c.conversationId === conversationId);
    if (!found) {
      throw new ApiError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
    }
    if (!isSalesParticipant(found, MOCK_SALES_USER_ID)) {
      throw new ApiError(
        'Access denied: you are not an authorized participant in this conversation.',
        403,
        'FORBIDDEN_CONVERSATION',
      );
    }

    return store.messages
      .filter((m) => m.conversationId === conversationId)
      .map((m) => projectAuthorizedMessageDto(m));
  }

  async sendMessage(conversationId: number, content: string): Promise<ChatMessageRecord> {
    const trimmed = content.trim();
    if (!trimmed) {
      throw new ApiError('Message content cannot be empty.', 400, 'EMPTY_MESSAGE');
    }

    const sendKey = `${conversationId}:${trimmed}`;
    if (inFlightSends.has(sendKey)) {
      throw new ApiError('Message send is already in progress.', 409, 'DUPLICATE_SEND');
    }

    inFlightSends.add(sendKey);
    try {
      await delay(120);
      const store = readMockStore();
      const convIndex = store.conversations.findIndex((c) => c.conversationId === conversationId);
      if (convIndex === -1) {
        throw new ApiError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
      }

      const conv = store.conversations[convIndex];
      if (!isSalesParticipant(conv, MOCK_SALES_USER_ID)) {
        throw new ApiError(
          'Access denied: you cannot reply to an unrelated conversation.',
          403,
          'FORBIDDEN_CONVERSATION',
        );
      }

      if (conv.status === 'Closed') {
        throw new ApiError(
          'This conversation is closed and no longer accepts replies.',
          400,
          'CONVERSATION_CLOSED',
        );
      }

      const salesParticipant = conv.participants.find((p) => p.userId === MOCK_SALES_USER_ID);
      const nextMessageId =
        store.messages.reduce((maxId, m) => (m.messageId > maxId ? m.messageId : maxId), 0) + 1;
      const nowIso = new Date().toISOString();

      const newMessage: ChatMessageRecord = {
        messageId: nextMessageId,
        conversationId,
        senderId: MOCK_SALES_USER_ID,
        senderName: salesParticipant?.fullName ?? 'Demo Sales',
        senderRole: 'Sales',
        content: trimmed,
        imageUrl: null,
        sentAt: nowIso,
        forwardedFrom: null,
      };

      store.messages.push(newMessage);
      store.conversations[convIndex] = {
        ...conv,
        lastMessagePreview: trimmed,
        lastMessageAt: nowIso,
      };
      writeMockStore(store);

      return projectAuthorizedMessageDto(newMessage);
    } finally {
      inFlightSends.delete(sendKey);
    }
  }

  async listTechnicians(): Promise<TechnicianSummary[]> {
    await delay(80);
    const store = readMockStore();
    return store.technicians.map((t) => projectAuthorizedTechnicianDto(t));
  }

  /**
   * Provisional mock Technician escalation (FR_S_018):
   * Adds an eligible Technician directly to the authorized conversation, updates status to Escalated,
   * and appends a transparent System notice without removing Sales or Customer access.
   */
  async addTechnician(conversationId: number, technicianId: number): Promise<ConversationRecord> {
    if (inFlightEscalations.has(conversationId)) {
      throw new ApiError(
        'Technician assignment is already in progress.',
        409,
        'ESCALATION_IN_PROGRESS',
      );
    }

    inFlightEscalations.add(conversationId);
    try {
      await delay(140);
      const store = readMockStore();
      const convIndex = store.conversations.findIndex((c) => c.conversationId === conversationId);
      if (convIndex === -1) {
        throw new ApiError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
      }

      const conv = store.conversations[convIndex];
      if (!isSalesParticipant(conv, MOCK_SALES_USER_ID)) {
        throw new ApiError(
          'Access denied: you are not an authorized participant in this conversation.',
          403,
          'FORBIDDEN_CONVERSATION',
        );
      }

      if (conv.status === 'Closed') {
        throw new ApiError('Cannot escalate a closed conversation.', 400, 'CONVERSATION_CLOSED');
      }

      const tech = store.technicians.find((t) => t.userId === technicianId);
      if (!tech) {
        throw new ApiError(
          'Selected recipient is not an eligible Technician.',
          400,
          'INVALID_TECHNICIAN',
        );
      }

      if (conv.participants.some((p) => p.userId === technicianId)) {
        throw new ApiError(
          `${tech.fullName} is already assigned to this conversation.`,
          409,
          'DUPLICATE_TECHNICIAN',
        );
      }

      const existingTech = conv.participants.find((p) => p.role === 'Technician');
      if (existingTech) {
        throw new ApiError(
          `Technician ${existingTech.fullName} is already assigned to this conversation.`,
          409,
          'TECHNICIAN_ALREADY_ASSIGNED',
        );
      }

      const nowIso = new Date().toISOString();
      const noticeContent = `A Technician (${tech.fullName}) has been added to assist with this conversation.`;
      const nextMessageId =
        store.messages.reduce((maxId, m) => (m.messageId > maxId ? m.messageId : maxId), 0) + 1;

      const updatedConv: ConversationRecord = {
        ...conv,
        status: 'Escalated',
        assignedTechnicianId: tech.userId,
        participants: [
          ...conv.participants,
          { userId: tech.userId, fullName: tech.fullName, role: 'Technician' },
        ],
        lastMessagePreview: noticeContent,
        lastMessageAt: nowIso,
      };

      store.conversations[convIndex] = updatedConv;
      store.messages.push({
        messageId: nextMessageId,
        conversationId,
        senderId: MOCK_SALES_USER_ID,
        senderName: 'System',
        senderRole: 'System',
        content: noticeContent,
        imageUrl: null,
        sentAt: nowIso,
        forwardedFrom: null,
      });

      writeMockStore(store);
      return projectAuthorizedConversationDto(updatedConv);
    } finally {
      inFlightEscalations.delete(conversationId);
    }
  }

  /**
   * Provisional mock Message Forwarding (FR_S_018):
   * Preserves original message content and attribution intact without modifying/deleting the source
   * message, attaches handover context and eligible Technician participant if needed, and sets
   * Customer_Support thread status to Escalated.
   */
  async forwardMessage(
    conversationId: number,
    messageId: number,
    technicianId: number,
    note?: string,
  ): Promise<{ conversation: ConversationRecord; forwardedMessage: ChatMessageRecord }> {
    await delay(140);
    const store = readMockStore();
    const convIndex = store.conversations.findIndex((c) => c.conversationId === conversationId);
    if (convIndex === -1) {
      throw new ApiError('Conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
    }

    const conv = store.conversations[convIndex];
    if (!isSalesParticipant(conv, MOCK_SALES_USER_ID)) {
      throw new ApiError(
        'Access denied: you are not an authorized participant in this conversation.',
        403,
        'FORBIDDEN_CONVERSATION',
      );
    }

    if (conv.status === 'Closed') {
      throw new ApiError(
        'Cannot forward messages from a closed conversation.',
        400,
        'CONVERSATION_CLOSED',
      );
    }

    const sourceMessage = store.messages.find(
      (m) => m.messageId === messageId && m.conversationId === conversationId,
    );
    if (!sourceMessage) {
      throw new ApiError(
        'Selected message not found in this conversation.',
        404,
        'MESSAGE_NOT_FOUND',
      );
    }

    const tech = store.technicians.find((t) => t.userId === technicianId);
    if (!tech) {
      throw new ApiError(
        'Forwarding is restricted to eligible Technicians.',
        403,
        'UNAUTHORIZED_RECIPIENT',
      );
    }

    const nowIso = new Date().toISOString();
    const salesParticipant = conv.participants.find((p) => p.userId === MOCK_SALES_USER_ID);
    const hasTechParticipant = conv.participants.some((p) => p.userId === tech.userId);
    const nextParticipants = hasTechParticipant
      ? conv.participants
      : [
          ...conv.participants,
          { userId: tech.userId, fullName: tech.fullName, role: 'Technician' as const },
        ];

    const cleanNote = note?.trim();
    const summaryText = cleanNote
      ? `Forwarded message #${sourceMessage.messageId} to ${tech.fullName}: "${cleanNote}"`
      : `Forwarded message #${sourceMessage.messageId} from ${sourceMessage.senderName} to ${tech.fullName} for review.`;

    const nextMessageId =
      store.messages.reduce((maxId, m) => (m.messageId > maxId ? m.messageId : maxId), 0) + 1;

    const forwardedMessage: ChatMessageRecord = {
      messageId: nextMessageId,
      conversationId,
      senderId: MOCK_SALES_USER_ID,
      senderName: salesParticipant?.fullName ?? 'Demo Sales',
      senderRole: 'Sales',
      content: summaryText,
      imageUrl: null,
      sentAt: nowIso,
      forwardedFrom: {
        messageId: sourceMessage.messageId,
        senderName: sourceMessage.senderName,
        originalSentAt: sourceMessage.sentAt,
        originalContent: sourceMessage.content,
        note: cleanNote || undefined,
      },
    };

    const updatedConv: ConversationRecord = {
      ...conv,
      status: conv.conversationType === 'Customer_Support' ? 'Escalated' : conv.status,
      assignedTechnicianId: tech.userId,
      participants: nextParticipants,
      lastMessagePreview: summaryText,
      lastMessageAt: nowIso,
    };

    store.conversations[convIndex] = updatedConv;
    store.messages.push(forwardedMessage);
    writeMockStore(store);

    return {
      conversation: projectAuthorizedConversationDto(updatedConv),
      forwardedMessage: projectAuthorizedMessageDto(forwardedMessage),
    };
  }

  /**
   * Phase 5 -> Phase 6 Integration (FR_S_010, FR_S_017, FR_S_018):
   * Locates or creates an authorized Customer_Support thread associated with an order
   * using authorized order metadata only (never exposes wallet keys or sweep logs).
   */
  async openOrderCoordinationThread(orderId: number): Promise<ConversationRecord> {
    await delay(80);
    const store = readMockStore();
    const order = store.orders.find((o) => o.orderId === orderId);
    if (!order) {
      throw new ApiError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    const existing = store.conversations.find(
      (c) =>
        isSalesParticipant(c, MOCK_SALES_USER_ID) &&
        (c.relatedOrderId === order.orderId || c.relatedOrderCode === order.orderCode),
    );
    if (existing) {
      return projectAuthorizedConversationDto(existing);
    }

    const nextConvId =
      store.conversations.reduce(
        (maxId, c) => (c.conversationId > maxId ? c.conversationId : maxId),
        0,
      ) + 1;
    const nowIso = new Date().toISOString();
    const preview = `Coordination opened for ${order.orderCode} (${order.orderStatus}).`;

    const created: ConversationRecord = {
      conversationId: nextConvId,
      conversationType: 'Customer_Support',
      status: 'Open',
      participants: [
        {
          userId: order.customer.userId,
          fullName: order.customer.fullName,
          role: 'Customer',
          email: order.customer.email,
        },
        {
          userId: MOCK_SALES_USER_ID,
          fullName: 'Demo Sales',
          role: 'Sales',
        },
      ],
      relatedOrderId: order.orderId,
      relatedOrderCode: order.orderCode,
      assignedTechnicianId: null,
      lastMessagePreview: preview,
      lastMessageAt: nowIso,
    };

    const nextMsgId =
      store.messages.reduce((maxId, m) => (m.messageId > maxId ? m.messageId : maxId), 0) + 1;

    store.conversations.unshift(created);
    store.messages.push({
      messageId: nextMsgId,
      conversationId: nextConvId,
      senderId: MOCK_SALES_USER_ID,
      senderName: 'System',
      senderRole: 'System',
      content: preview,
      imageUrl: null,
      sentAt: nowIso,
      forwardedFrom: null,
    });

    writeMockStore(store);
    return projectAuthorizedConversationDto(created);
  }
}
