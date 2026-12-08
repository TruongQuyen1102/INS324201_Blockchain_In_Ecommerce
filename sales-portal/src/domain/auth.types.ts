export type SalesRole = 'Sales';

export interface SalesUser {
  userId: number;
  fullName: string;
  email: string;
  role: SalesRole;
  avatarUrl: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthSession {
  user: SalesUser;
  authenticatedAt: string;
  isMockSession: boolean;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}
