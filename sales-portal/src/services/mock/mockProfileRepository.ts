import type { ChangePasswordInput, SalesUser } from '../../domain/auth.types';
import { ApiError } from '../apiClient';
import type { ProfileRepository } from '../repositories/interfaces';
import {
  syncStoredSessionUser,
  updateMockPassword,
  verifyMockCurrentPassword,
} from './mockAuthRepository';
import { readMockProfile } from './mockProfileStore';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const PROVISIONAL_PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export class MockProfileRepository implements ProfileRepository {
  async getProfile(): Promise<SalesUser> {
    await delay(100);
    return readMockProfile();
  }

  async updateFullName(fullName: string): Promise<SalesUser> {
    await delay(150);
    const trimmed = fullName.trim();
    if (!trimmed) {
      throw new ApiError('Full name is required.', 400, 'FULL_NAME_REQUIRED');
    }

    const current = readMockProfile();
    const next: SalesUser = {
      ...current,
      fullName: trimmed,
    };
    syncStoredSessionUser(next);
    return readMockProfile();
  }

  async updateAvatar(avatarUrl: string | null): Promise<SalesUser> {
    await delay(150);
    const current = readMockProfile();
    const next: SalesUser = {
      ...current,
      avatarUrl,
    };
    syncStoredSessionUser(next);
    return readMockProfile();
  }

  async changePassword(input: ChangePasswordInput): Promise<void> {
    await delay(180);
    if (!input.currentPassword) {
      throw new ApiError('Current password is required.', 400, 'CURRENT_PASSWORD_REQUIRED');
    }

    if (!verifyMockCurrentPassword(input.currentPassword)) {
      throw new ApiError('Current password is incorrect.', 401, 'INCORRECT_CURRENT_PASSWORD');
    }

    if (!PROVISIONAL_PASSWORD_REGEX.test(input.newPassword)) {
      throw new ApiError(
        'New password must be at least 8 characters and include letters and digits.',
        400,
        'WEAK_PASSWORD',
      );
    }

    if (input.newPassword === input.currentPassword) {
      throw new ApiError(
        'New password must be different from your current password.',
        400,
        'PASSWORD_UNCHANGED',
      );
    }

    updateMockPassword(input.newPassword);
  }
}
