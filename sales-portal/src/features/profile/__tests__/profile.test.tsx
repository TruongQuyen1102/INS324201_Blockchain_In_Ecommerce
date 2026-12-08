import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../../app/AppRouter';
import { ToastProvider } from '../../../components';
import { AuthProvider } from '../../auth/AuthContext';
import {
  DEMO_SALES_CREDENTIALS,
  resetMockAuthPassword,
} from '../../../services/mock/mockAuthRepository';
import {
  projectAuthorizedProfileDto,
  resetMockProfile,
} from '../../../services/mock/mockProfileStore';

function renderAuthenticatedProfile() {
  window.sessionStorage.setItem(
    'course_sales_mock_session',
    JSON.stringify({
      user: {
        userId: 900,
        fullName: 'Demo Sales',
        email: 'sales@example.test',
        role: 'Sales',
        avatarUrl: null,
      },
      authenticatedAt: '2026-12-07T00:00:00Z',
      isMockSession: true,
    }),
  );

  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
    },
  });

  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/profile']}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('Profile Management (FR_C_019 – FR_C_021)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    resetMockProfile();
    resetMockAuthPassword();
  });

  afterEach(() => {
    cleanup();
    window.sessionStorage.clear();
    resetMockProfile();
    resetMockAuthPassword();
  });

  it('TC-19: loads read-only email/role, validates full name, updates name and syncs AppShell without adding sidebar nav', async () => {
    const user = userEvent.setup();
    renderAuthenticatedProfile();

    const nameInput = (await screen.findByLabelText(/full name/i)) as HTMLInputElement;
    expect(nameInput.value).toBe('Demo Sales');
    expect(screen.getByLabelText(/email address/i)).toBeDisabled();
    expect(screen.getByLabelText(/account role/i)).toBeDisabled();

    // Sidebar must NOT have a Profile link
    const sidebar = screen.getByRole('complementary', { name: /sales portal navigation/i });
    expect(sidebar).not.toHaveTextContent(/profile/i);

    // Empty name validation
    await user.clear(nameInput);
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/full name is required/i)).toBeInTheDocument();

    // Update full name and verify AppShell synchronization
    await user.type(nameInput, 'Nguyen Sales');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(
      (await screen.findAllByText(/personal information updated successfully/i)).length,
    ).toBeGreaterThanOrEqual(1);

    await waitFor(() => {
      expect(screen.getAllByText('Nguyen Sales').length).toBeGreaterThanOrEqual(2);
    });
  });

  it('TC-20: validates avatar format/size, previews, saves, and syncs avatar across AppShell', async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderAuthenticatedProfile();

    const fileInput = (await screen.findByLabelText(/choose avatar image/i)) as HTMLInputElement;

    // Unsupported format
    const badFile = new File(['bad'], 'note.txt', { type: 'text/plain' });
    await user.upload(fileInput, badFile);
    expect(await screen.findByText(/unsupported image format/i)).toBeInTheDocument();

    // Oversized file (> 2 MB)
    const largeBytes = new Uint8Array(2 * 1024 * 1024 + 10);
    const bigFile = new File([largeBytes], 'huge.png', { type: 'image/png' });
    await user.upload(fileInput, bigFile);
    expect(await screen.findByText(/exceeds the 2 mb/i)).toBeInTheDocument();

    // Valid PNG upload + save
    const validPng = new File(['png-bytes'], 'avatar.png', { type: 'image/png' });
    await user.upload(fileInput, validPng);
    expect(await screen.findByRole('button', { name: /save avatar/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /save avatar/i }));
    expect(
      (await screen.findAllByText(/profile picture updated successfully/i)).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('img', { name: /demo sales/i }).length).toBeGreaterThanOrEqual(2);
  });

  it('TC-21: verifies current password, rejects wrong/mismatched passwords, updates login password, and never persists plaintext', async () => {
    const user = userEvent.setup();
    renderAuthenticatedProfile();

    const currentInput = await screen.findByLabelText(/^current password/i);
    const newInput = screen.getByLabelText(/^new password/i);
    const confirmInput = screen.getByLabelText(/^confirm new password/i);

    // Mismatched confirmation
    await user.type(currentInput, DEMO_SALES_CREDENTIALS.password);
    await user.type(newInput, 'NewSales2026!');
    await user.type(confirmInput, 'Mismatch2026!');
    await user.click(screen.getByRole('button', { name: /change password/i }));
    expect(await screen.findByText(/do not match/i)).toBeInTheDocument();

    // Wrong current password
    await user.clear(currentInput);
    await user.clear(confirmInput);
    await user.type(currentInput, 'WrongCurrent1');
    await user.type(confirmInput, 'NewSales2026!');
    await user.click(screen.getByRole('button', { name: /change password/i }));
    expect(await screen.findByText(/current password is incorrect/i)).toBeInTheDocument();

    // Successful password change
    await user.clear(currentInput);
    await user.type(currentInput, DEMO_SALES_CREDENTIALS.password);
    await user.click(screen.getByRole('button', { name: /change password/i }));
    expect(await screen.findByText(/password changed successfully/i)).toBeInTheDocument();

    // Ensure plaintext password is NOT persisted in sessionStorage/localStorage or profile DTO
    expect(window.sessionStorage.getItem('course_sales_mock_session') ?? '').not.toContain(
      'NewSales2026!',
    );
    const projected = projectAuthorizedProfileDto({
      userId: 900,
      fullName: 'Demo Sales',
      email: 'sales@example.test',
      passwordHash: 'secret_hash',
      oauthId: 'oauth_123',
    });
    expect(JSON.stringify(projected)).not.toContain('passwordHash');
    expect(JSON.stringify(projected)).not.toContain('oauthId');

    // Sign out -> old password rejected, new password accepted
    await user.click(screen.getByRole('button', { name: /^sign out$/i }));
    await screen.findByRole('dialog');
    const confirmSignOut = screen.getAllByRole('button', { name: /^sign out$/i });
    await user.click(confirmSignOut[confirmSignOut.length - 1]);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await user.type(await screen.findByLabelText(/email address/i), DEMO_SALES_CREDENTIALS.email);
    await user.type(screen.getByLabelText(/^password/i), DEMO_SALES_CREDENTIALS.password);
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(
      await screen.findByText(/invalid email or password\. please try again\./i),
    ).toBeInTheDocument();

    const pwInput = screen.getByLabelText(/^password/i);
    await user.clear(pwInput);
    await user.type(pwInput, 'NewSales2026!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /sales dashboard/i }),
    ).toBeInTheDocument();
  }, 15000);
});
