import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../../app/AppRouter';
import { ToastProvider } from '../../../components';
import { projectAuthorizedNotificationDto } from '../../../services/communicationDtoMapper';
import { resetMockStore } from '../../../services/mock/mockStore';
import { notificationRepository } from '../../../services/repositories';
import { AuthProvider } from '../../auth/AuthContext';

function renderAuthenticatedNotifications(initialEntries: string[] = ['/notifications']) {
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
          <MemoryRouter initialEntries={initialEntries}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('Phase 6: Notifications Management (FR_S_015 & FR_S_016)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    resetMockStore();
  });

  it('TC-15 & FR_S_015: displays authorized Sales notifications, excludes System_Alert, opens details drawer, and omits unauthorized controls', async () => {
    const user = userEvent.setup();
    renderAuthenticatedNotifications(['/notifications']);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Notifications' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Order Exception Alert')).toBeInTheDocument();
    expect(screen.getByText('Customer Order Paid')).toBeInTheDocument();

    // System_Alert scoped to Technician must never appear
    expect(screen.queryByText('RPC Node Latency Alert')).not.toBeInTheDocument();
    await expect(notificationRepository.getNotificationById(99)).rejects.toMatchObject({
      status: 403,
    });
    await expect(notificationRepository.setReadStatus(99, true)).rejects.toMatchObject({
      status: 403,
    });

    // DTO allowlist strips privileged/unrelated fields
    const projected = projectAuthorizedNotificationDto({
      notificationId: 1,
      title: 'Order Exception Alert',
      content: 'Demo',
      type: 'Payment',
      isRead: false,
      createdAt: '2026-12-04T10:00:00Z',
      recipientUserId: 900,
      passwordHash: 'FORBIDDEN_HASH',
      treasuryAddress: '0xFORBIDDEN',
    });
    expect(JSON.stringify(projected)).not.toContain('FORBIDDEN');
    expect(JSON.stringify(projected)).not.toContain('recipientUserId');

    // No unsupported delete, preference, or bulk mark-all-read buttons
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /mark all/i })).not.toBeInTheDocument();

    // Open Notification Details drawer
    const viewButtons = screen.getAllByRole('button', { name: 'View Details' });
    await user.click(viewButtons[0]);

    const drawer = await screen.findByRole('dialog', { name: 'Notification Details' });
    expect(within(drawer).getByText('Order Exception Alert')).toBeInTheDocument();
    expect(within(drawer).getByText(/UNDERPAYMENT discrepancy/i)).toBeInTheDocument();
    expect(within(drawer).getByRole('link', { name: 'View Related Order' })).toHaveAttribute(
      'href',
      '/orders/6',
    );
  });

  it('TC-16 & FR_S_016: filters notifications, updates Read/Unread status, syncs header bell & sidebar, and persists across reload', async () => {
    const user = userEvent.setup();
    renderAuthenticatedNotifications(['/notifications']);

    expect(await screen.findByText('Order Exception Alert')).toBeInTheDocument();
    expect(screen.getByText('1 Unread')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notifications (1 unread)' })).toBeInTheDocument();

    // Mark notification #1 as Read via button on row
    await user.click(screen.getByRole('button', { name: /mark as read/i }));

    expect(await screen.findByText('0 Unread')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notifications (0 unread)' })).toBeInTheDocument();

    // Verify Unread tab now shows empty state cleanly
    await user.click(screen.getByRole('tab', { name: /unread/i }));
    expect(await screen.findByText('No unread notifications')).toBeInTheDocument();

    // Persistence across fresh mount (simulates browser refresh)
    cleanup();
    renderAuthenticatedNotifications(['/notifications']);
    expect(await screen.findByText('Order Exception Alert')).toBeInTheDocument();
    expect(screen.getByText('0 Unread')).toBeInTheDocument();

    // Toggle back to Unread from Drawer
    await user.click(screen.getAllByRole('button', { name: 'View Details' })[0]);
    const drawer = await screen.findByRole('dialog', { name: 'Notification Details' });
    await user.click(within(drawer).getByRole('button', { name: /mark as unread/i }));

    expect(await screen.findByText('1 Unread')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notifications (1 unread)' })).toBeInTheDocument();
  });
});
