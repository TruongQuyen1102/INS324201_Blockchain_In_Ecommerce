export type CourseDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type CourseVisibilityStatus = 'Published' | 'Hidden' | 'Draft';

export interface CourseCategory {
  categoryId: number;
  categoryCode: string;
  categoryName: string;
}

export interface CourseLecture {
  lectureId: string;
  title: string;
  durationMinutes?: number;
  summary?: string;
}

export interface CourseModule {
  moduleId: string;
  title: string;
  lectures: CourseLecture[];
}

export interface CourseRecord {
  courseId: number;
  courseCode: string;
  categoryId: number;
  title: string;
  description: string;
  syllabus: string;
  modules: CourseModule[];
  instructorName: string;
  difficultyLevel: CourseDifficulty;
  priceUsd: string;
  priceStablecoin: string;
  thumbnailUrl: string | null;
  visibilityStatus: CourseVisibilityStatus;
  /**
   * Mock-only domain flag representing FR_S_004 Active/Inactive status.
   * Kept separate from storefront visibilityStatus until backend mapping is confirmed.
   */
  isActive: boolean;
}

export interface CourseFormPayload {
  courseCode: string;
  categoryId: number;
  title: string;
  description: string;
  syllabus: string;
  modules: CourseModule[];
  instructorName: string;
  difficultyLevel: CourseDifficulty;
  priceUsd: string;
  priceStablecoin: string;
  thumbnailUrl: string | null;
  visibilityStatus: CourseVisibilityStatus;
  isActive: boolean;
}
