import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../../app/AppRouter';
import { ToastProvider } from '../../../components';
import { ApiError } from '../../../services/apiClient';
import { resetMockStore } from '../../../services/mock/mockStore';
import { orderRepository } from '../../../services/repositories';
import { AuthProvider } from '../../auth/AuthContext';

function renderAuthenticatedOrderRoute(initialEntries: string[]) {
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

describe('Phase 5: Order Exceptions & Regeneration (FR_S_010 & FR_S_011)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    resetMockStore();
  });

  it('TC-10: inspects Payment Exception discrepancy details, exception classifications, and forbids manual overrides', async () => {
    renderAuthenticatedOrderRoute(['/orders/6']);

    expect(await screen.findByText(/payment exception — underpayment/i)).toBeInTheDocument();
    const exceptionSection = screen.getByText('Exception Information').closest('section');
    expect(exceptionSection).not.toBeNull();
    expect(within(exceptionSection! as HTMLElement).getByText('49.00 USDC')).toBeInTheDocument();
    expect(within(exceptionSection! as HTMLElement).getByText('35.00 USDC')).toBeInTheDocument();
    expect(
      within(exceptionSection! as HTMLElement).getByText('14.00 USDC short'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /coordinate in chat/i })).toHaveAttribute(
      'href',
      '/messages?orderId=6',
    );

    // Reference catalog of all 6 payment exception types
    expect(screen.getByText(/Wrong Token \(WRONG_TOKEN\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Late Payment \(LATE_PAYMENT\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Duplicate Payment \(DUPLICATE_PAYMENT\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Chain Reorganization \(CHAIN_REORG\)/i)).toBeInTheDocument();

    // Forbidden manual resolution controls must never appear
    expect(screen.queryByRole('button', { name: /mark as paid/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /approve refund/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /override/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /regenerate order/i })).not.toBeInTheDocument();
  });

  it('TC-11: regenerates an Expired order into a linked Pending Payment order while preserving original', async () => {
    const user = userEvent.setup();
    renderAuthenticatedOrderRoute(['/orders/4']);

    expect(await screen.findByText('Payment Window Expired')).toBeInTheDocument();
    const openModalBtn = await screen.findByRole('button', { name: /^regenerate order$/i });
    await user.click(openModalBtn);

    // Confirmation modal opens
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByText(/a new order in pending payment status will be created/i),
    ).toBeInTheDocument();

    const confirmButtons = screen.getAllByRole('button', { name: /^regenerate order$/i });
    await user.click(confirmButtons[confirmButtons.length - 1]);

    // Original order preserved + success feedback linking to DEMO-ORD-008
    const viewNewOrderLink = await screen.findByRole('link', { name: 'View New Order' });
    expect(screen.getByText(/DEMO-ORD-004 preserved/i)).toBeInTheDocument();
    expect(screen.getAllByText('Expired').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole('button', { name: /^regenerate order$/i })).not.toBeInTheDocument();

    // Navigate to the new order and verify parent reference
    await user.click(viewNewOrderLink);
    expect(await screen.findByRole('link', { name: 'Original Order #4' })).toHaveAttribute(
      'href',
      '/orders/4',
    );
    expect(screen.getByText(/DEMO-ORD-008 · Created/)).toBeInTheDocument();
    const headerSection = screen.getByRole('heading', { name: 'Order Details' }).closest('section');
    expect(headerSection).not.toBeNull();
    expect(within(headerSection! as HTMLElement).getByText('Pending Payment')).toBeInTheDocument();

    // Revisiting original order #4 keeps duplicate regeneration disabled
    cleanup();
    renderAuthenticatedOrderRoute(['/orders/4']);
    expect(
      await screen.findByRole('link', { name: /view new order \(DEMO-ORD-008\)/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Payment Window Expired')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^regenerate order$/i })).not.toBeInTheDocument();
  });

  it('TC-25: enforces idempotency against concurrent double regeneration and rejects non-Expired orders', async () => {
    // Concurrent double invocation on Expired order #4
    const [first, second] = await Promise.allSettled([
      orderRepository.regenerateOrder(4),
      orderRepository.regenerateOrder(4),
    ]);

    const fulfilled = [first, second].filter((r) => r.status === 'fulfilled');
    const rejected = [first, second].filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    if (rejected[0]?.status === 'rejected') {
      expect(rejected[0].reason).toBeInstanceOf(ApiError);
      expect((rejected[0].reason as ApiError).status).toBe(409);
    }

    // Subsequent regeneration call on already-regenerated order #4 also rejects with 409
    await expect(orderRepository.regenerateOrder(4)).rejects.toMatchObject({
      status: 409,
    });

    // Non-Expired Paid order #3 cannot be regenerated (400)
    await expect(orderRepository.regenerateOrder(3)).rejects.toMatchObject({
      status: 400,
    });
  });
});
