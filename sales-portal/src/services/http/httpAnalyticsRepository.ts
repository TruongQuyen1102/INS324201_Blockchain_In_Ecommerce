import type {
  CourseRevenueSummary,
  DashboardSummary,
  RevenuePeriod,
  RevenuePoint,
} from '../../domain/analytics.types';
import { apiRequest } from '../apiClient';
import type { AnalyticsRepository } from '../repositories/interfaces';

export class HttpAnalyticsRepository implements AnalyticsRepository {
  async getDashboardSummary(): Promise<DashboardSummary> {
    return apiRequest<DashboardSummary>('/sales/analytics/summary');
  }

  async getRevenueSeries(period: RevenuePeriod, courseId?: number): Promise<RevenuePoint[]> {
    const query = new URLSearchParams({ period });
    if (courseId !== undefined) query.set('courseId', String(courseId));
    return apiRequest<RevenuePoint[]>(`/sales/analytics/revenue?${query.toString()}`);
  }

  async getRevenueByCourse(): Promise<CourseRevenueSummary[]> {
    return apiRequest<CourseRevenueSummary[]>('/sales/analytics/revenue-by-course');
  }
}
