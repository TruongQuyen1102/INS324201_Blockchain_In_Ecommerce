import type {
  ChatMessageRecord,
  ConversationFilterParams,
  ConversationRecord,
  TechnicianSummary,
} from '../../domain/communication.types';
import { apiRequest } from '../apiClient';
import {
  projectAuthorizedConversationDto,
  projectAuthorizedMessageDto,
  projectAuthorizedTechnicianDto,
} from '../communicationDtoMapper';
import type { ConversationRepository } from '../repositories/interfaces';

/**
 * Future HTTP boundary for /sales/conversations endpoints.
 * Inactive while VITE_DATA_MODE=mock.
 */
export class HttpConversationRepository implements ConversationRepository {
  async listConversations(params?: ConversationFilterParams): Promise<ConversationRecord[]> {
    const query = new URLSearchParams();
    if (params?.type && params.type !== 'all') query.set('type', params.type);
    if (params?.search?.trim()) query.set('search', params.search.trim());
    const qs = query.toString();
    const data = await apiRequest<unknown[]>(`/sales/conversations${qs ? `?${qs}` : ''}`);
    return data.map((c) => projectAuthorizedConversationDto(c));
  }

  async getConversationById(conversationId: number): Promise<ConversationRecord> {
    const data = await apiRequest<unknown>(`/sales/conversations/${conversationId}`);
    return projectAuthorizedConversationDto(data);
  }

  async listMessages(conversationId: number): Promise<ChatMessageRecord[]> {
    const data = await apiRequest<unknown[]>(`/sales/conversations/${conversationId}/messages`);
    return data.map((m) => projectAuthorizedMessageDto(m));
  }

  async sendMessage(conversationId: number, content: string): Promise<ChatMessageRecord> {
    const data = await apiRequest<unknown>(`/sales/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
    return projectAuthorizedMessageDto(data);
  }

  async listTechnicians(): Promise<TechnicianSummary[]> {
    const data = await apiRequest<unknown[]>('/sales/technicians');
    return data.map((t) => projectAuthorizedTechnicianDto(t));
  }

  async addTechnician(conversationId: number, technicianId: number): Promise<ConversationRecord> {
    const data = await apiRequest<unknown>(`/sales/conversations/${conversationId}/technicians`, {
      method: 'POST',
      body: JSON.stringify({ technicianId }),
    });
    return projectAuthorizedConversationDto(data);
  }

  async forwardMessage(
    conversationId: number,
    messageId: number,
    technicianId: number,
    note?: string,
  ): Promise<{ conversation: ConversationRecord; forwardedMessage: ChatMessageRecord }> {
    const data = await apiRequest<{ conversation: unknown; forwardedMessage: unknown }>(
      `/sales/conversations/${conversationId}/forward`,
      {
        method: 'POST',
        body: JSON.stringify({ messageId, technicianId, note }),
      },
    );
    return {
      conversation: projectAuthorizedConversationDto(data.conversation),
      forwardedMessage: projectAuthorizedMessageDto(data.forwardedMessage),
    };
  }

  async openOrderCoordinationThread(orderId: number): Promise<ConversationRecord> {
    const data = await apiRequest<unknown>(`/sales/orders/${orderId}/conversation`, {
      method: 'POST',
    });
    return projectAuthorizedConversationDto(data);
  }
}
