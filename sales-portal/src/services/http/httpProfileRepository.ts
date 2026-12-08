import type { ChangePasswordInput, SalesUser } from '../../domain/auth.types';
import { apiRequest } from '../apiClient';
import { projectAuthorizedProfileDto } from '../mock/mockProfileStore';
import type { ProfileRepository } from '../repositories/interfaces';

export class HttpProfileRepository implements ProfileRepository {
  async getProfile(): Promise<SalesUser> {
    const raw = await apiRequest<unknown>('/sales/profile');
    return projectAuthorizedProfileDto(raw);
  }

  async updateFullName(fullName: string): Promise<SalesUser> {
    const raw = await apiRequest<unknown>('/sales/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName }),
    });
    return projectAuthorizedProfileDto(raw);
  }

  async updateAvatar(avatarUrl: string | null): Promise<SalesUser> {
    const raw = await apiRequest<unknown>('/sales/profile/avatar', {
      method: 'POST',
      body: JSON.stringify({ avatarUrl }),
    });
    return projectAuthorizedProfileDto(raw);
  }

  async changePassword(input: ChangePasswordInput): Promise<void> {
    await apiRequest<void>('/sales/profile/change-password', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }
}
