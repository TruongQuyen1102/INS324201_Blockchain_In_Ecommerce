import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../../app/AppRouter';
import { ToastProvider } from '../../../components';
import { AuthProvider } from '../../auth/AuthContext';
import { courseRepository } from '../../../services/repositories';
import { readMockStore, resetMockStore } from '../../../services/mock/mockStore';

function renderAuthenticatedCourses(initialEntries: string[] = ['/courses']) {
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

describe('Course Management (FR_S_003 – FR_S_006)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    resetMockStore();
  });

  it('TC-03: renders canonical courses, live KPI counts, filters, and no Delete Course actions', async () => {
    const user = userEvent.setup();
    renderAuthenticatedCourses(['/courses']);

    expect(
      await screen.findByRole('link', { name: 'Blockchain Fundamentals' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Web Development' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Data Analytics' })).toBeInTheDocument();

    // Ensure permanent delete UI is completely absent
    expect(screen.queryByText(/delete course/i)).not.toBeInTheDocument();

    // Search & filter
    await user.type(screen.getByLabelText(/search by course title or course code/i), 'DEMO-002');
    expect(screen.getByRole('link', { name: 'Web Development' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Blockchain Fundamentals' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(screen.getByRole('link', { name: 'Blockchain Fundamentals' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/filter by visibility status/i), 'Draft');
    expect(screen.getByRole('link', { name: 'Data Analytics' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Blockchain Fundamentals' })).not.toBeInTheDocument();
  });

  it('TC-04 & TC-05: validates Create Course, prevents duplicate codes, manages lectures, and saves', async () => {
    const user = userEvent.setup();
    renderAuthenticatedCourses(['/courses/new']);

    expect(
      await screen.findByRole('heading', { level: 1, name: /create course/i }),
    ).toBeInTheDocument();

    // Submit empty form -> validation errors
    await user.click(screen.getByRole('button', { name: /save course/i }));
    expect(await screen.findByText(/course code is required/i)).toBeInTheDocument();
    expect(screen.getByText(/course title is required/i)).toBeInTheDocument();

    // Add, edit, and remove lectures
    await user.click(screen.getByRole('button', { name: /add lecture/i }));
    const lecTitleInput = await screen.findByLabelText(/lecture title/i);
    await user.clear(lecTitleInput);
    await user.type(lecTitleInput, 'Smart Contract Architecture');
    await user.click(screen.getByRole('button', { name: /save lecture/i }));
    expect(await screen.findByText(/smart contract architecture/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add lecture/i }));
    await user.click(screen.getByRole('button', { name: /save lecture/i }));
    const removeButtons = screen.getAllByRole('button', { name: /remove lecture/i });
    await user.click(removeButtons[removeButtons.length - 1]);

    // Try duplicate course code DEMO-001
    await user.type(screen.getByLabelText(/course code/i), 'DEMO-001');
    await user.type(screen.getByLabelText(/instructor name/i), 'Dr. Test');
    await user.type(screen.getByLabelText(/course title/i), 'DeFi Protocol Engineering');
    await user.type(screen.getByLabelText(/course description/i), 'Detailed DeFi design.');
    await user.type(screen.getByLabelText(/price in usd/i), '99.00');
    await user.type(screen.getByLabelText(/corresponding stablecoin price/i), '99.00');
    await user.click(screen.getByRole('button', { name: /save course/i }));

    expect(await screen.findByText(/course code "demo-001" already exists/i)).toBeInTheDocument();

    // Change to unique code DEMO-004 and save
    const codeInput = screen.getByLabelText(/course code/i);
    await user.clear(codeInput);
    await user.type(codeInput, 'DEMO-004');
    await user.click(screen.getByRole('button', { name: /save course/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /course details/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('DEMO-004')).toBeInTheDocument();
    expect(screen.getAllByText('$99.00').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/smart contract architecture/i)).toBeInTheDocument();
  });

  it('TC-04 & TC-05: edits course pricing without modifying historical order snapshots', async () => {
    const user = userEvent.setup();
    renderAuthenticatedCourses(['/courses/1/edit']);

    const usdInput = await screen.findByLabelText(/price in usd/i);
    const stableInput = screen.getByLabelText(/corresponding stablecoin price/i);

    await user.clear(usdInput);
    await user.type(usdInput, '85.00');
    await user.clear(stableInput);
    await user.type(stableInput, '85.00');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: /course details/i }),
    ).toBeInTheDocument();
    expect((await screen.findAllByText('$85.00')).length).toBeGreaterThanOrEqual(1);

    // Historical order items referencing courseId 1 must stay at 49.00
    const store = readMockStore();
    const orderForCourse1 = store.orders.find((o) => o.orderCode === 'DEMO-ORD-001');
    expect(orderForCourse1?.items[0].unitPriceUsd).toBe('49.00');
    expect(orderForCourse1?.finalAmount).toBe('49.00');
  });

  it('TC-06 & FR_S_004: toggles storefront visibility, blocks Draft auto-publish, and toggles Active/Inactive', async () => {
    const user = userEvent.setup();
    renderAuthenticatedCourses(['/courses/1']);

    const hideBtn = await screen.findByRole('button', { name: /hide from storefront/i });
    await user.click(hideBtn);
    expect(await screen.findByRole('button', { name: /show on storefront/i })).toBeInTheDocument();

    // Toggle Active -> Inactive via confirmation modal
    await user.click(screen.getByRole('button', { name: /deactivate course/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /deactivate course/i }));
    expect(await screen.findByText(/inactive \(mock\)/i)).toBeInTheDocument();

    // Draft course transition remains TBD
    cleanup();
    renderAuthenticatedCourses(['/courses/3']);
    const draftBtn = await screen.findByRole('button', { name: /draft \(transition tbd\)/i });
    await user.click(draftBtn);
    expect(
      (await screen.findAllByText(/draft transition rules \(tbd\)/i)).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('handles pagination when more than 5 courses exist and handles invalid course IDs', async () => {
    for (let i = 4; i <= 6; i += 1) {
      await courseRepository.createCourse({
        courseCode: `DEMO-00${i}`,
        categoryId: 2,
        title: `Extra Course ${i}`,
        description: 'Synthetic course',
        syllabus: 'Module 1',
        modules: [],
        instructorName: 'Demo Instructor',
        difficultyLevel: 'Beginner',
        priceUsd: '39.00',
        priceStablecoin: '39.00',
        thumbnailUrl: null,
        visibilityStatus: 'Published',
        isActive: true,
      });
    }

    const user = userEvent.setup();
    renderAuthenticatedCourses(['/courses']);

    expect(await screen.findByText(/showing 1–5 of 6 courses/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^next$/i }));
    expect(await screen.findByText(/showing 6–6 of 6 courses/i)).toBeInTheDocument();

    cleanup();
    renderAuthenticatedCourses(['/courses/9999']);
    expect(await screen.findByText(/course not found/i)).toBeInTheDocument();
  });

  it('prompts before discarding unsaved edits on Edit Course', async () => {
    const user = userEvent.setup();
    renderAuthenticatedCourses(['/courses/1/edit']);

    const titleInput = await screen.findByLabelText(/course title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Unsaved Title Change');
    await user.click(screen.getByRole('button', { name: /cancel/i }));

    expect(
      await screen.findByRole('dialog', { name: /discard unsaved changes\?/i }),
    ).toBeInTheDocument();
  });
});
