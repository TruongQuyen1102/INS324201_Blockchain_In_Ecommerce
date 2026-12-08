import type {
  CourseCategory,
  CourseFormPayload,
  CourseRecord,
  CourseVisibilityStatus,
} from '../../domain/course.types';
import { apiRequest } from '../apiClient';
import type { CourseFilterParams, CourseRepository } from '../repositories/interfaces';

export class HttpCourseRepository implements CourseRepository {
  async listCategories(): Promise<CourseCategory[]> {
    return apiRequest<CourseCategory[]>('/sales/categories');
  }

  async listCourses(params?: CourseFilterParams): Promise<CourseRecord[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.categoryId !== undefined) query.set('categoryId', String(params.categoryId));
    if (params?.difficultyLevel) query.set('difficultyLevel', params.difficultyLevel);
    if (params?.visibilityStatus) query.set('visibilityStatus', params.visibilityStatus);
    const qs = query.toString();
    return apiRequest<CourseRecord[]>(`/sales/courses${qs ? `?${qs}` : ''}`);
  }

  async getCourseById(courseId: number): Promise<CourseRecord> {
    return apiRequest<CourseRecord>(`/sales/courses/${courseId}`);
  }

  async createCourse(payload: CourseFormPayload): Promise<CourseRecord> {
    return apiRequest<CourseRecord>('/sales/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateCourse(courseId: number, payload: CourseFormPayload): Promise<CourseRecord> {
    return apiRequest<CourseRecord>(`/sales/courses/${courseId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async updateVisibility(
    courseId: number,
    visibilityStatus: CourseVisibilityStatus,
  ): Promise<CourseRecord> {
    return apiRequest<CourseRecord>(`/sales/courses/${courseId}/visibility`, {
      method: 'PATCH',
      body: JSON.stringify({ visibilityStatus }),
    });
  }

  async setActiveStatus(courseId: number, isActive: boolean): Promise<CourseRecord> {
    return apiRequest<CourseRecord>(`/sales/courses/${courseId}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  }
}
