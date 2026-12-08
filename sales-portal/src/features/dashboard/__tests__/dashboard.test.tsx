import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../../app/AppRouter';
import { ToastProvider } from '../../../components';
import { AuthProvider } from '../../auth/AuthContext';
import { resetMockStore } from '../../../services/mock/mockStore';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div style={{ width: 600, height: 240 }}>{children}</div>
    ),
  };
});

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

function renderAuthenticatedDashboard(initialEntries: string[] = ['/dashboard']) {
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

describe('Sales Dashboard Analytics (FR_S_012 & FR_S_013)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    resetMockStore();
  });

  it('TC-12 & TC-13: computes KPI metrics, payment channel ratio, and revenue by course from canonical Paid orders', async () => {
    renderAuthenticatedDashboard(['/dashboard']);

    expect(await screen.findByRole('heading', { name: 'Sales Dashboard' })).toBeInTheDocument();

    // Canonical dataset: 2 Paid orders * $49.00 = $98.00, 7 Total Orders, 3 Total Courses
    expect(screen.getByText('$98.00')).toBeInTheDocument();
    expect(screen.getByText(/gross paid order value/i)).toBeInTheDocument();
    expect(screen.getByText('2 finalized Paid orders')).toBeInTheDocument();
    expect(screen.getByText('Confirmed & settled')).toBeInTheDocument();
    expect(screen.getByText('Catalog records')).toBeInTheDocument();

    // Payment channel ratio (FR_S_013): 6 Stablecoin (85.7%) vs 1 VietQR (14.3%)
    expect(screen.getByText('Share of All Orders')).toBeInTheDocument();
    expect(screen.getByText('6 orders — 85.7%')).toBeInTheDocument();
    expect(screen.getByText('1 order — 14.3%')).toBeInTheDocument();

    // Revenue by course ranks courses with Paid order items
    expect(await screen.findByText(/1 of 3 courses with paid orders/i)).toBeInTheDocument();
    const revenueByCourseCard = screen.getByText('Revenue by Course').closest('section');
    expect(revenueByCourseCard).not.toBeNull();
    expect(
      within(revenueByCourseCard! as HTMLElement).getByText('Blockchain Fundamentals'),
    ).toBeInTheDocument();
    expect(
      within(revenueByCourseCard! as HTMLElement).getByText('2 orders · $98.00'),
    ).toBeInTheDocument();

    // Order Status Overview & provisional rule disclaimer
    expect(screen.getByText('Order Status Overview')).toBeInTheDocument();
    expect(screen.getByText(/provisional mock rule:/i)).toBeInTheDocument();
    expect(screen.getByText('Recent Orders')).toBeInTheDocument();
  });

  it('TC-12: switches Weekly, Monthly, and Quarterly period tabs and filters revenue by course', async () => {
    const user = userEvent.setup();
    renderAuthenticatedDashboard(['/dashboard']);

    expect(await screen.findByRole('heading', { name: 'Sales Dashboard' })).toBeInTheDocument();

    const weeklyTab = screen.getByRole('tab', { name: 'Weekly' });
    const monthlyTab = screen.getByRole('tab', { name: 'Monthly' });
    const quarterlyTab = screen.getByRole('tab', { name: 'Quarterly' });

    expect(weeklyTab).toHaveAttribute('aria-selected', 'true');

    await user.click(monthlyTab);
    expect(monthlyTab).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByLabelText('Revenue overview bar chart')).toBeInTheDocument();

    await user.click(quarterlyTab);
    expect(quarterlyTab).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByLabelText('Revenue overview bar chart')).toBeInTheDocument();

    // Filter by Course #2 (Smart Contract Engineering & Security — Draft with 0 Paid orders)
    const courseFilter = screen.getByLabelText('Filter revenue by course');
    await user.selectOptions(courseFilter, '2');

    expect(await screen.findByText('No Paid order revenue for this selection')).toBeInTheDocument();

    // Switch back to Course #1 (Bitcoin and Blockchain Protocol Fundamentals — 1 Paid order)
    await user.selectOptions(courseFilter, '1');
    expect(await screen.findByLabelText('Revenue overview bar chart')).toBeInTheDocument();
  });
});
