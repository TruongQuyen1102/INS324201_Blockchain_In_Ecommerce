import type { AuthSession, LoginCredentials } from '../../domain/auth.types';
import type { AuthRepository } from '../repositories/interfaces';
import { ApiError } from '../apiClient';
import { readMockProfile, writeMockProfile } from './mockProfileStore';
import mockFixture from './salesMockData.json';

const SESSION_STORAGE_KEY = 'course_sales_mock_session';

/**
 * Synthetic demonstration credentials for mock authentication.
 * NOT production credentials; never used when VITE_DATA_MODE=api.
 */
export const DEMO_SALES_CREDENTIALS = {
  email: mockFixture.profile.email,
  password: 'DemoSales2026!',
} as const;

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password. Please try again.';

function fnv1aDigest(secret: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < secret.length; i += 1) {
    hash ^= secret.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `mock-v1-${(hash >>> 0).toString(16)}`;
}

/**
 * In-memory password verifier digest (never persisted as plaintext in storage).
 * Resets to DEMO_SALES_CREDENTIALS.password on full page reload in mock mode.
 */
let activePasswordDigest = fnv1aDigest(DEMO_SALES_CREDENTIALS.password);

export function resetMockAuthPassword(): void {
  activePasswordDigest = fnv1aDigest(DEMO_SALES_CREDENTIALS.password);
}

export function verifyMockCurrentPassword(candidate: string): boolean {
  return fnv1aDigest(candidate) === activePasswordDigest;
}

export function updateMockPassword(newPassword: string): void {
  activePasswordDigest = fnv1aDigest(newPassword);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readStoredSession(): AuthSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.user || parsed.user.role !== 'Sales') {
      return null;
    }
    return {
      ...parsed,
      user: readMockProfile(),
    };
  } catch {
    return null;
  }
}

export function syncStoredSessionUser(nextUser: AuthSession['user']): void {
  const persisted = writeMockProfile(nextUser);
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed?.user?.role === 'Sales') {
      window.sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ ...parsed, user: persisted }),
      );
    }
  } catch {
    // Ignore storage errors
  }
}

export class MockAuthRepository implements AuthRepository {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    await delay(250);

    const normalizedEmail = credentials.email.trim().toLowerCase();
    const profile = readMockProfile();
    const expectedEmail = profile.email.toLowerCase();

    if (
      normalizedEmail !== expectedEmail ||
      fnv1aDigest(credentials.password) !== activePasswordDigest
    ) {
      throw new ApiError(INVALID_CREDENTIALS_MESSAGE, 401, 'INVALID_CREDENTIALS');
    }

    const session: AuthSession = {
      user: profile,
      authenticatedAt: new Date().toISOString(),
      isMockSession: true,
    };

    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return session;
  }

  async logout(): Promise<void> {
    await delay(120);
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }

  async getCurrentSession(): Promise<AuthSession | null> {
    return readStoredSession();
  }
}
