import type { AuthSession, LoginCredentials } from '../../domain/auth.types';
import { apiRequest } from '../apiClient';
import type { AuthRepository } from '../repositories/interfaces';

export class HttpAuthRepository implements AuthRepository {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    return apiRequest<AuthSession>('/sales/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async logout(): Promise<void> {
    await apiRequest<void>('/sales/auth/logout', {
      method: 'POST',
    });
  }

  async getCurrentSession(): Promise<AuthSession | null> {
    try {
      return await apiRequest<AuthSession>('/sales/auth/me');
    } catch {
      return null;
    }
  }
}
