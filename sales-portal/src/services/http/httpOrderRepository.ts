import type { OrderRecord } from '../../domain/order.types';
import { apiRequest } from '../apiClient';
import { projectAuthorizedOrderDto } from '../orderDtoMapper';
import type { OrderFilterParams, OrderRepository } from '../repositories/interfaces';

export class HttpOrderRepository implements OrderRepository {
  async listOrders(params?: OrderFilterParams): Promise<OrderRecord[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    if (params?.channel) query.set('channel', params.channel);
    const qs = query.toString();
    const rawList = await apiRequest<unknown[]>(`/sales/orders${qs ? `?${qs}` : ''}`);
    return Array.isArray(rawList) ? rawList.map(projectAuthorizedOrderDto) : [];
  }

  async getOrderById(orderId: number): Promise<OrderRecord> {
    const raw = await apiRequest<unknown>(`/sales/orders/${orderId}`);
    return projectAuthorizedOrderDto(raw);
  }

  async regenerateOrder(orderId: number): Promise<OrderRecord> {
    const raw = await apiRequest<unknown>(`/sales/orders/${orderId}/regenerate`, {
      method: 'POST',
    });
    return projectAuthorizedOrderDto(raw);
  }
}
