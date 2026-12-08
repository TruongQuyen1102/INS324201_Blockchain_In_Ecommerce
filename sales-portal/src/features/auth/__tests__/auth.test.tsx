import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/AppProviders';
import { AppRoutes } from '../../../app/AppRouter';
import { DEMO_SALES_CREDENTIALS } from '../../../services/mock/mockAuthRepository';

function renderPortal(initialEntries: string[] = ['/login']) {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe('Sales Portal Authentication & Protected Routes (FR_S_001, FR_S_002)', () => {
  it('TC-22: redirects unauthenticated access to protected route /dashboard back to /login', async () => {
    renderPortal(['/dashboard']);
    expect(await screen.findByRole('heading', { name: /welcome to course/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('FR_S_001: validates required email and password fields before submitting', async () => {
    const user = userEvent.setup();
    renderPortal(['/login']);

    await user.click(await screen.findByRole('button', { name: /sign in/i }));
    expect(
      await screen.findByText(/please enter your registered sales email address/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });

  it('TC-01 (invalid): displays error banner on invalid Sales credentials', async () => {
    const user = userEvent.setup();
    renderPortal(['/login']);

    await user.type(await screen.findByLabelText(/email address/i), 'wrong@example.test');
    await user.type(screen.getByLabelText(/^password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText(/invalid email or password\. please try again\./i),
    ).toBeInTheDocument();
  });

  it('FR_S_001: toggles password visibility control', async () => {
    const user = userEvent.setup();
    renderPortal(['/login']);

    const passwordInput = (await screen.findByLabelText(/^password/i)) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput.type).toBe('text');
  });

  it('TC-01 & TC-02: signs in with valid synthetic Sales credentials and invalidates session on Sign Out', async () => {
    const user = userEvent.setup();
    renderPortal(['/login']);

    await user.type(await screen.findByLabelText(/email address/i), DEMO_SALES_CREDENTIALS.email);
    await user.type(screen.getByLabelText(/^password/i), DEMO_SALES_CREDENTIALS.password);
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /sales dashboard/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /course management/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /order management/i })).toBeInTheDocument();

    // Open Sign Out modal from sidebar
    await user.click(screen.getAllByRole('button', { name: /sign out/i })[0]);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const confirmButtons = screen.getAllByRole('button', { name: /^sign out$/i });
    await user.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /welcome to course/i })).toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem('course_sales_mock_session')).toBeNull();
  });

  it('TC-22: rejects non-Sales role session stored in sessionStorage', async () => {
    window.sessionStorage.setItem(
      'course_sales_mock_session',
      JSON.stringify({
        user: {
          userId: 101,
          fullName: 'Customer User',
          email: 'customer@example.test',
          role: 'Customer',
          avatarUrl: null,
        },
        authenticatedAt: '2026-12-07T00:00:00Z',
        isMockSession: true,
      }),
    );

    renderPortal(['/dashboard']);
    expect(await screen.findByRole('heading', { name: /welcome to course/i })).toBeInTheDocument();
  });
});
