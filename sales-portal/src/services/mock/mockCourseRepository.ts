import type {
  CourseCategory,
  CourseFormPayload,
  CourseRecord,
  CourseVisibilityStatus,
} from '../../domain/course.types';
import { ApiError } from '../apiClient';
import type { CourseFilterParams, CourseRepository } from '../repositories/interfaces';
import { MOCK_CATEGORIES, readMockStore, writeMockStore } from './mockStore';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizePrice(value: string): string {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new ApiError('Please enter a valid non-negative price.', 400, 'INVALID_PRICE');
  }
  return parsed.toFixed(2);
}

export class MockCourseRepository implements CourseRepository {
  async listCategories(): Promise<CourseCategory[]> {
    return [...MOCK_CATEGORIES];
  }

  async listCourses(params?: CourseFilterParams): Promise<CourseRecord[]> {
    await delay(120);
    const store = readMockStore();
    const search = params?.search?.trim().toLowerCase() ?? '';

    return store.courses.filter((course) => {
      const matchesSearch =
        !search ||
        course.title.toLowerCase().includes(search) ||
        course.courseCode.toLowerCase().includes(search) ||
        course.instructorName.toLowerCase().includes(search);
      const matchesCategory =
        params?.categoryId === undefined || course.categoryId === params.categoryId;
      const matchesDifficulty =
        params?.difficultyLevel === undefined || course.difficultyLevel === params.difficultyLevel;
      const matchesVisibility =
        params?.visibilityStatus === undefined ||
        course.visibilityStatus === params.visibilityStatus;

      return matchesSearch && matchesCategory && matchesDifficulty && matchesVisibility;
    });
  }

  async getCourseById(courseId: number): Promise<CourseRecord> {
    await delay(100);
    if (!Number.isInteger(courseId) || courseId <= 0) {
      throw new ApiError('Invalid course identifier.', 400, 'INVALID_COURSE_ID');
    }
    const store = readMockStore();
    const found = store.courses.find((c) => c.courseId === courseId);
    if (!found) {
      throw new ApiError('Course not found.', 404, 'COURSE_NOT_FOUND');
    }
    return found;
  }

  async createCourse(payload: CourseFormPayload): Promise<CourseRecord> {
    await delay(180);
    const store = readMockStore();
    const normalizedCode = payload.courseCode.trim().toUpperCase();

    if (!normalizedCode) {
      throw new ApiError('Course code is required.', 400, 'COURSE_CODE_REQUIRED');
    }

    const duplicate = store.courses.some(
      (c) => c.courseCode.trim().toUpperCase() === normalizedCode,
    );
    if (duplicate) {
      throw new ApiError(
        `Course code "${normalizedCode}" already exists. Please use a unique code.`,
        409,
        'DUPLICATE_COURSE_CODE',
      );
    }

    const nextId =
      store.courses.reduce((maxId, c) => (c.courseId > maxId ? c.courseId : maxId), 0) + 1;

    const created: CourseRecord = {
      courseId: nextId,
      courseCode: normalizedCode,
      categoryId: payload.categoryId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      syllabus: payload.syllabus.trim(),
      modules: payload.modules.map((mod) => ({
        ...mod,
        lectures: mod.lectures.map((lec) => ({ ...lec })),
      })),
      instructorName: payload.instructorName.trim(),
      difficultyLevel: payload.difficultyLevel,
      priceUsd: normalizePrice(payload.priceUsd),
      priceStablecoin: normalizePrice(payload.priceStablecoin),
      thumbnailUrl: payload.thumbnailUrl,
      visibilityStatus: payload.visibilityStatus,
      isActive: payload.isActive,
    };

    store.courses.push(created);
    writeMockStore(store);
    return created;
  }

  async updateCourse(courseId: number, payload: CourseFormPayload): Promise<CourseRecord> {
    await delay(180);
    const store = readMockStore();
    const index = store.courses.findIndex((c) => c.courseId === courseId);
    if (index === -1) {
      throw new ApiError('Course not found.', 404, 'COURSE_NOT_FOUND');
    }

    const normalizedCode = payload.courseCode.trim().toUpperCase();
    const duplicate = store.courses.some(
      (c) => c.courseId !== courseId && c.courseCode.trim().toUpperCase() === normalizedCode,
    );
    if (duplicate) {
      throw new ApiError(
        `Course code "${normalizedCode}" already exists. Please use a unique code.`,
        409,
        'DUPLICATE_COURSE_CODE',
      );
    }

    // Preserve immutable courseId and never mutate historical store.orders price snapshots.
    const updated: CourseRecord = {
      courseId,
      courseCode: normalizedCode,
      categoryId: payload.categoryId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      syllabus: payload.syllabus.trim(),
      modules: payload.modules.map((mod) => ({
        ...mod,
        lectures: mod.lectures.map((lec) => ({ ...lec })),
      })),
      instructorName: payload.instructorName.trim(),
      difficultyLevel: payload.difficultyLevel,
      priceUsd: normalizePrice(payload.priceUsd),
      priceStablecoin: normalizePrice(payload.priceStablecoin),
      thumbnailUrl: payload.thumbnailUrl,
      visibilityStatus: payload.visibilityStatus,
      isActive: payload.isActive,
    };

    store.courses[index] = updated;
    writeMockStore(store);
    return updated;
  }

  async updateVisibility(
    courseId: number,
    visibilityStatus: CourseVisibilityStatus,
  ): Promise<CourseRecord> {
    await delay(150);
    const store = readMockStore();
    const index = store.courses.findIndex((c) => c.courseId === courseId);
    if (index === -1) {
      throw new ApiError('Course not found.', 404, 'COURSE_NOT_FOUND');
    }

    const current = store.courses[index];
    if (current.visibilityStatus === 'Draft' && visibilityStatus !== 'Draft') {
      throw new ApiError(
        'Draft publishing transition rules are pending backend confirmation (TBD). Edit the course to review details.',
        400,
        'DRAFT_TRANSITION_TBD',
      );
    }

    const updated: CourseRecord = {
      ...current,
      visibilityStatus,
    };
    store.courses[index] = updated;
    writeMockStore(store);
    return updated;
  }

  async setActiveStatus(courseId: number, isActive: boolean): Promise<CourseRecord> {
    await delay(150);
    const store = readMockStore();
    const index = store.courses.findIndex((c) => c.courseId === courseId);
    if (index === -1) {
      throw new ApiError('Course not found.', 404, 'COURSE_NOT_FOUND');
    }

    const updated: CourseRecord = {
      ...store.courses[index],
      isActive,
    };
    store.courses[index] = updated;
    writeMockStore(store);
    return updated;
  }
}
