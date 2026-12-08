import type { OrderStatus, PaymentChannel } from './order.types';

export type RevenuePeriod = 'weekly' | 'monthly' | 'quarterly';

export interface RevenuePoint {
  label: string;
  paidOrderCount: number;
  grossPaidAmountUsd: number;
}

export interface CourseRevenueSummary {
  courseId: number;
  title: string;
  paidOrderCount: number;
  grossPaidAmountUsd: number;
}

export interface PaymentChannelDistribution {
  channel: PaymentChannel;
  orderCount: number;
  percentage: number;
}

export interface DashboardSummary {
  grossPaidOrderValueUsd: number;
  totalOrders: number;
  paidOrders: number;
  totalCourses: number;
  statusBreakdown: Record<OrderStatus, number>;
  channelDistribution: PaymentChannelDistribution[];
}
