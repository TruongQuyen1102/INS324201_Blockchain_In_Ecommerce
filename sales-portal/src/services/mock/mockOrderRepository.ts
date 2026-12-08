import type { OrderRecord } from '../../domain/order.types';
import { ApiError } from '../apiClient';
import { projectAuthorizedOrderDto } from '../orderDtoMapper';
import type { OrderFilterParams, OrderRepository } from '../repositories/interfaces';
import { readMockStore, writeMockStore } from './mockStore';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const inFlightRegenerations = new Set<number>();

export class MockOrderRepository implements OrderRepository {
  async listOrders(params?: OrderFilterParams): Promise<OrderRecord[]> {
    await delay(120);
    const store = readMockStore();
    const search = params?.search?.trim().toLowerCase() ?? '';

    return store.orders
      .map((order) => projectAuthorizedOrderDto(order))
      .filter((order) => {
        const matchesSearch =
          !search ||
          order.orderCode.toLowerCase().includes(search) ||
          String(order.orderId).includes(search) ||
          order.customer.fullName.toLowerCase().includes(search);
        const matchesStatus = params?.status === undefined || order.orderStatus === params.status;
        const matchesChannel =
          params?.channel === undefined || order.paymentChannel === params.channel;
        return matchesSearch && matchesStatus && matchesChannel;
      });
  }

  async getOrderById(orderId: number): Promise<OrderRecord> {
    await delay(100);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new ApiError('Invalid order identifier.', 400, 'INVALID_ORDER_ID');
    }
    const store = readMockStore();
    const found = store.orders.find((o) => o.orderId === orderId);
    if (!found) {
      throw new ApiError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    return projectAuthorizedOrderDto(found);
  }

  /**
   * Provisional mock order regeneration (FR_S_011):
   * - Validates order exists and is eligible (Expired in current mock rule).
   * - Prevents concurrent duplicate execution and rejects if a linked regenerated order already exists.
   * - Preserves original order unchanged and copies items/amounts/channel provisionally (final pricing/discount rules TBD).
   */
  async regenerateOrder(orderId: number): Promise<OrderRecord> {
    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new ApiError('Invalid order identifier.', 400, 'INVALID_ORDER_ID');
    }

    if (inFlightRegenerations.has(orderId)) {
      throw new ApiError(
        'Order regeneration is already in progress for this order.',
        409,
        'REGENERATION_IN_PROGRESS',
      );
    }

    inFlightRegenerations.add(orderId);
    try {
      await delay(180);
      const store = readMockStore();
      const original = store.orders.find((o) => o.orderId === orderId);

      if (!original) {
        throw new ApiError('Original order not found.', 404, 'ORDER_NOT_FOUND');
      }

      if (original.orderStatus !== 'Expired') {
        throw new ApiError(
          `Orders in "${original.orderStatus}" status cannot be regenerated under current provisional mock rules.`,
          400,
          'ORDER_NOT_ELIGIBLE',
        );
      }

      const existingRegenerated = store.orders.find(
        (o) => o.regeneratedFromOrderId === original.orderId,
      );
      if (existingRegenerated) {
        throw new ApiError(
          `Order ${original.orderCode} has already been regenerated as ${existingRegenerated.orderCode}.`,
          409,
          'ORDER_ALREADY_REGENERATED',
        );
      }

      const nextId =
        store.orders.reduce((maxId, o) => (o.orderId > maxId ? o.orderId : maxId), 0) + 1;
      const now = new Date();
      const expiresAt =
        original.paymentChannel === 'STABLECOIN_ERC20'
          ? new Date(now.getTime() + 15 * 60 * 1000).toISOString()
          : null;

      const regenerated: OrderRecord = {
        orderId: nextId,
        orderCode: `DEMO-ORD-${String(nextId).padStart(3, '0')}`,
        customer: { ...original.customer },
        items: original.items.map((item) => ({ ...item })),
        paymentChannel: original.paymentChannel,
        totalAmountUsd: original.totalAmountUsd,
        discountAmount: original.discountAmount,
        finalAmount: original.finalAmount,
        orderStatus: 'Pending Payment',
        createdAt: now.toISOString(),
        expiresAt,
        paidAt: null,
        regeneratedFromOrderId: original.orderId,
        exceptionSummary: null,
        txHash: null,
        confirmations: null,
        requiredConfirmations: original.paymentChannel === 'STABLECOIN_ERC20' ? 40 : null,
      };

      store.orders.push(regenerated);
      writeMockStore(store);
      return projectAuthorizedOrderDto(regenerated);
    } finally {
      inFlightRegenerations.delete(orderId);
    }
  }
}
