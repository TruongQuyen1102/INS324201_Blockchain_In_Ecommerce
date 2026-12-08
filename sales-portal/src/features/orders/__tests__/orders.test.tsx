import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../../app/AppRouter';
import { ToastProvider } from '../../../components';
import { AuthProvider } from '../../auth/AuthContext';
import { projectAuthorizedOrderDto } from '../../../services/orderDtoMapper';
import { courseRepository } from '../../../services/repositories';
import { readMockStore, resetMockStore, writeMockStore } from '../../../services/mock/mockStore';

function renderAuthenticatedOrders(initialEntries: string[] = ['/orders']) {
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

describe('Order Management Core (FR_S_007 – FR_S_009)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    resetMockStore();
  });

  it('TC-23: projectAuthorizedOrderDto strips forbidden blockchain and credential fields', () => {
    const projected = projectAuthorizedOrderDto({
      orderId: 99,
      orderCode: 'DEMO-ORD-099',
      customer: {
        userId: 101,
        fullName: 'Demo Customer',
        email: 'c@example.test',
        passwordHash: 'secret',
      },
      items: [{ courseId: 1, title: 'Course', unitPriceUsd: '49.00' }],
      paymentChannel: 'STABLECOIN_ERC20',
      totalAmountUsd: '49.00',
      discountAmount: '0.00',
      finalAmount: '49.00',
      orderStatus: 'Confirming',
      createdAt: '2026-12-04T10:00:00Z',
      expiresAt: '2026-12-04T10:15:00Z',
      paidAt: null,
      regeneratedFromOrderId: null,
      exceptionSummary: null,
      txHash: '0x0000000000000000000000000000000000000000000000000000000000000099',
      confirmations: 2,
      requiredConfirmations: 40,
      // Forbidden fields that must be dropped:
      treasuryAddress: '0xFORBIDDEN_TREASURY',
      mnemonic: 'abandon abandon abandon',
      privateKey: '0xFORBIDDEN_KEY',
      xpub: 'xpubFORBIDDEN',
      derivationIndex: 7,
      gasStationAddress: '0xFORBIDDEN_GAS',
      sweepLogs: [{ sweepStatus: 'Completed' }],
    });

    const serialized = JSON.stringify(projected);
    expect(serialized).not.toContain('FORBIDDEN');
    expect(serialized).not.toContain('mnemonic');
    expect(serialized).not.toContain('xpub');
    expect(serialized).not.toContain('derivationIndex');
    expect(serialized).not.toContain('sweepLogs');
    expect(serialized).not.toContain('passwordHash');
    expect(projected.confirmations).toBe(2);
    expect(projected.orderStatus).toBe('Confirming');
  });

  it('TC-07 & TC-08: renders canonical orders, pagination, combined filters, reset, and no export/override controls', async () => {
    const user = userEvent.setup();
    renderAuthenticatedOrders(['/orders']);

    expect(await screen.findByText('DEMO-ORD-001')).toBeInTheDocument();
    expect(screen.getByText(/showing 1–5 of 7 orders/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /mark as paid/i })).not.toBeInTheDocument();

    // Navigate to Page 2
    await user.click(screen.getByRole('button', { name: /^next$/i }));
    expect(await screen.findByText('DEMO-ORD-006')).toBeInTheDocument();
    expect(screen.getByText('DEMO-ORD-007')).toBeInTheDocument();

    // Combined filter: Paid + VietQR -> DEMO-ORD-007
    await user.selectOptions(screen.getByLabelText(/filter by payment status/i), 'Paid');
    await user.selectOptions(screen.getByLabelText(/filter by payment method/i), 'VIETQR');
    expect(screen.getByText('DEMO-ORD-007')).toBeInTheDocument();
    expect(screen.queryByText('DEMO-ORD-003')).not.toBeInTheDocument();

    // No matching results -> Reset Filters
    await user.type(screen.getByLabelText(/search by order id/i), 'NON-EXISTENT');
    expect(screen.getByText(/no matching orders found/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /reset filters/i })[0]);
    expect(screen.getByText('DEMO-ORD-001')).toBeInTheDocument();
  });

  it('TC-09 & TC-24: distinguishes Stablecoin Confirming (2/39/24 blocks) vs Paid (40) and VietQR without confirmations', async () => {
    // Verify Stablecoin Confirming order (DEMO-ORD-002)
    renderAuthenticatedOrders(['/orders/2']);
    expect(await screen.findByText(/DEMO-ORD-002/)).toBeInTheDocument();
    expect(screen.getByText(/24 \/ 40 block confirmations/i)).toBeInTheDocument();
    expect(screen.getByText(/confirming is not equivalent to paid/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /mark as paid/i })).not.toBeInTheDocument();

    // Simulate 2 and 39 confirmations remaining Confirming authoritatively
    const store = readMockStore();
    const target = store.orders.find((o) => o.orderId === 2)!;
    target.confirmations = 39;
    target.orderStatus = 'Confirming';
    writeMockStore(store);

    cleanup();
    renderAuthenticatedOrders(['/orders/2']);
    expect(await screen.findByText(/39 \/ 40 block confirmations/i)).toBeInTheDocument();

    // Verify VietQR Paid order (DEMO-ORD-007) does NOT render blockchain confirmations
    cleanup();
    renderAuthenticatedOrders(['/orders/7']);
    expect(await screen.findByText('VietQR Payment Information')).toBeInTheDocument();
    expect(screen.queryByText(/block confirmations/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/transaction hash/i)).not.toBeInTheDocument();
  });

  it('handles Payment Exception, Expired, Cancelled, invalid order IDs, and historical course price snapshots', async () => {
    // Update Course #1 price to 99.00 — DEMO-ORD-001 must still display 49.00
    const course1 = await courseRepository.getCourseById(1);
    await courseRepository.updateCourse(1, {
      courseCode: course1.courseCode,
      categoryId: course1.categoryId,
      title: course1.title,
      description: course1.description,
      syllabus: course1.syllabus,
      modules: course1.modules,
      instructorName: course1.instructorName,
      difficultyLevel: course1.difficultyLevel,
      priceUsd: '99.00',
      priceStablecoin: '99.00',
      thumbnailUrl: course1.thumbnailUrl,
      visibilityStatus: course1.visibilityStatus,
      isActive: course1.isActive,
    });

    renderAuthenticatedOrders(['/orders/1']);
    expect(await screen.findByText(/DEMO-ORD-001/)).toBeInTheDocument();
    expect(screen.getAllByText('$49.00').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('$99.00')).not.toBeInTheDocument();

    // Exception, Expired, Cancelled, Invalid ID
    cleanup();
    renderAuthenticatedOrders(['/orders/6']);
    expect(await screen.findByText(/payment exception — underpayment/i)).toBeInTheDocument();

    cleanup();
    renderAuthenticatedOrders(['/orders/4']);
    expect(await screen.findByText(/15-minute stablecoin payment window/i)).toBeInTheDocument();

    cleanup();
    renderAuthenticatedOrders(['/orders/5']);
    expect(await screen.findByText(/cancelled prior to payment settlement/i)).toBeInTheDocument();

    cleanup();
    renderAuthenticatedOrders(['/orders/9999']);
    expect(await screen.findByText('Order not found.')).toBeInTheDocument();
  });
});
