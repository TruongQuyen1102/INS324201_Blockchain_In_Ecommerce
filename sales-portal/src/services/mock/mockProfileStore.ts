import type { SalesUser } from '../../domain/auth.types';
import { ApiError } from '../apiClient';
import mockFixture from './salesMockData.json';

const PROFILE_STORAGE_KEY = 'course_sales_mock_profile_v1';

/**
 * Defense-in-depth DTO allowlist projection for Sales Profile.
 * Excludes password hashes, OAuth identifiers, activation flags, and tokens.
 */
export function projectAuthorizedProfileDto(raw: unknown): SalesUser {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    userId: typeof src.userId === 'number' ? src.userId : mockFixture.profile.userId,
    fullName:
      typeof src.fullName === 'string' && src.fullName.trim()
        ? src.fullName
        : mockFixture.profile.fullName,
    email: typeof src.email === 'string' ? src.email : mockFixture.profile.email,
    role: 'Sales',
    avatarUrl: typeof src.avatarUrl === 'string' ? src.avatarUrl : null,
  };
}

let inMemoryProfile: SalesUser = projectAuthorizedProfileDto(mockFixture.profile);

function safeGetLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

export function readMockProfile(): SalesUser {
  const storage = safeGetLocalStorage();
  if (storage) {
    try {
      const raw = storage.getItem(PROFILE_STORAGE_KEY);
      if (raw) {
        const parsed = projectAuthorizedProfileDto(JSON.parse(raw));
        inMemoryProfile = parsed;
        return { ...parsed };
      }
    } catch {
      // Fall through to in-memory seed
    }
  }
  return { ...inMemoryProfile };
}

export function writeMockProfile(next: SalesUser): SalesUser {
  const projected = projectAuthorizedProfileDto(next);
  inMemoryProfile = projected;

  const storage = safeGetLocalStorage();
  if (storage) {
    try {
      storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(projected));
    } catch {
      throw new ApiError(
        'Browser storage quota exceeded while saving profile image. Try a smaller image.',
        507,
        'STORAGE_QUOTA_EXCEEDED',
      );
    }
  }

  return { ...projected };
}

export function resetMockProfile(): void {
  inMemoryProfile = projectAuthorizedProfileDto(mockFixture.profile);
  const storage = safeGetLocalStorage();
  if (storage) {
    try {
      storage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
