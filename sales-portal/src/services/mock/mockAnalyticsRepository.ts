import type {
  CourseRevenueSummary,
  DashboardSummary,
  PaymentChannelDistribution,
  RevenuePeriod,
  RevenuePoint,
} from '../../domain/analytics.types';
import type { OrderStatus, PaymentChannel } from '../../domain/order.types';
import type { AnalyticsRepository } from '../repositories/interfaces';
import { readMockStore } from './mockStore';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getBucketLabel(isoDate: string, period: RevenuePeriod): { key: string; label: string } {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return { key: 'unknown', label: 'Unknown' };
  }

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();

  if (period === 'weekly') {
    const label = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date);
    const key = date.toISOString().slice(0, 10);
    return { key, label };
  }

  if (period === 'monthly') {
    const label = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
    const key = `${year}-${String(month + 1).padStart(2, '0')}`;
    return { key, label };
  }

  const quarter = Math.floor(month / 3) + 1;
  return { key: `${year}-Q${quarter}`, label: `Q${quarter} ${year}` };
}

/**
 * Provisional Mock Analytics Repository (FR_S_012, FR_S_013):
 * - Revenue includes Paid orders only.
 * - Total Orders includes all orders.
 * - Revenue by Course sums Paid order item snapshots.
 * - Payment Method Distribution counts all orders.
 * Definitions remain subject to backend confirmation.
 */
export class MockAnalyticsRepository implements AnalyticsRepository {
  async getDashboardSummary(): Promise<DashboardSummary> {
    await delay(100);
    const store = readMockStore();

    const statusBreakdown: Record<OrderStatus, number> = {
      'Pending Payment': 0,
      Confirming: 0,
      Paid: 0,
      Expired: 0,
      'Payment Exception': 0,
      Cancelled: 0,
    };

    let grossPaidOrderValueUsd = 0;
    let paidOrders = 0;
    const channelCounts: Record<PaymentChannel, number> = {
      STABLECOIN_ERC20: 0,
      VIETQR: 0,
    };

    for (const order of store.orders) {
      statusBreakdown[order.orderStatus] = (statusBreakdown[order.orderStatus] ?? 0) + 1;
      channelCounts[order.paymentChannel] = (channelCounts[order.paymentChannel] ?? 0) + 1;
      if (order.orderStatus === 'Paid') {
        paidOrders += 1;
        grossPaidOrderValueUsd += Number(order.finalAmount) || 0;
      }
    }

    const totalOrders = store.orders.length;
    const channelDistribution: PaymentChannelDistribution[] = (
      ['STABLECOIN_ERC20', 'VIETQR'] as const
    ).map((channel) => {
      const orderCount = channelCounts[channel];
      const percentage =
        totalOrders > 0 ? Number(((orderCount / totalOrders) * 100).toFixed(1)) : 0;
      return { channel, orderCount, percentage };
    });

    return {
      grossPaidOrderValueUsd: Number(grossPaidOrderValueUsd.toFixed(2)),
      totalOrders,
      paidOrders,
      totalCourses: store.courses.length,
      statusBreakdown,
      channelDistribution,
    };
  }

  async getRevenueSeries(period: RevenuePeriod, courseId?: number): Promise<RevenuePoint[]> {
    await delay(100);
    const store = readMockStore();
    const buckets = new Map<string, RevenuePoint>();

    for (const order of store.orders) {
      if (order.orderStatus !== 'Paid') continue;

      let contributedAmount = 0;
      if (courseId !== undefined) {
        const matchingItems = order.items.filter((item) => item.courseId === courseId);
        if (matchingItems.length === 0) continue;
        contributedAmount = matchingItems.reduce(
          (sum, item) => sum + (Number(item.unitPriceUsd) || 0),
          0,
        );
      } else {
        contributedAmount = Number(order.finalAmount) || 0;
      }

      const timestamp = order.paidAt ?? order.createdAt;
      const { key, label } = getBucketLabel(timestamp, period);
      const existing = buckets.get(key) ?? {
        label,
        paidOrderCount: 0,
        grossPaidAmountUsd: 0,
      };
      existing.paidOrderCount += 1;
      existing.grossPaidAmountUsd = Number(
        (existing.grossPaidAmountUsd + contributedAmount).toFixed(2),
      );
      buckets.set(key, existing);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, point]) => point);
  }

  async getRevenueByCourse(): Promise<CourseRevenueSummary[]> {
    await delay(100);
    const store = readMockStore();
    const courseTotals = new Map<number, CourseRevenueSummary>();

    for (const order of store.orders) {
      if (order.orderStatus !== 'Paid') continue;
      for (const item of order.items) {
        const existing = courseTotals.get(item.courseId) ?? {
          courseId: item.courseId,
          title: item.title,
          paidOrderCount: 0,
          grossPaidAmountUsd: 0,
        };
        existing.paidOrderCount += 1;
        existing.grossPaidAmountUsd = Number(
          (existing.grossPaidAmountUsd + (Number(item.unitPriceUsd) || 0)).toFixed(2),
        );
        courseTotals.set(item.courseId, existing);
      }
    }

    return Array.from(courseTotals.values()).sort(
      (a, b) => b.grossPaidAmountUsd - a.grossPaidAmountUsd,
    );
  }
}
