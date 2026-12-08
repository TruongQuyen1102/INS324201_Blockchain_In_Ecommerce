import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../../app/AppRouter';
import { ToastProvider } from '../../../components';
import { ApiError } from '../../../services/apiClient';
import { resetMockStore } from '../../../services/mock/mockStore';
import { conversationRepository } from '../../../services/repositories';
import { AuthProvider } from '../../auth/AuthContext';

function renderAuthenticatedMessages(initialEntries: string[] = ['/messages']) {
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

describe('Phase 6: Chat, Messaging & Technician Escalation (FR_S_017 & FR_S_018)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    resetMockStore();
  });

  it('TC-17 & TC-26: loads authorized Customer_Support & Internal threads, rejects empty send, preserves draft on API error, sends & persists messages, and denies unrelated thread #999', async () => {
    const user = userEvent.setup();
    renderAuthenticatedMessages(['/messages']);

    expect(
      await screen.findByRole('heading', { level: 1, name: /chat & messaging/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Can you help with my course order?')).toBeInTheDocument();

    // Unrelated conversation #999 must not appear in UI and must reject at repository layer
    expect(screen.queryByText('Private non-Sales diagnostic thread.')).not.toBeInTheDocument();
    await expect(conversationRepository.getConversationById(999)).rejects.toMatchObject({
      status: 403,
    });
    await expect(conversationRepository.listMessages(999)).rejects.toMatchObject({ status: 403 });
    await expect(conversationRepository.sendMessage(999, 'Attempt')).rejects.toMatchObject({
      status: 403,
    });

    // Empty input validation
    const input = screen.getByLabelText('Type your message') as HTMLInputElement;
    await user.click(screen.getByRole('button', { name: /^send$/i }));
    expect(await screen.findByText('Please enter a message before sending.')).toBeInTheDocument();

    // Simulate failed API send -> retains draft text for retry
    const sendSpy = vi
      .spyOn(conversationRepository, 'sendMessage')
      .mockRejectedValueOnce(new ApiError('Simulated network error.', 503, 'NETWORK_ERROR'));

    await user.type(input, 'Checking your payment status now.');
    await user.click(screen.getByRole('button', { name: /^send$/i }));
    expect((await screen.findAllByText('Simulated network error.')).length).toBeGreaterThanOrEqual(
      1,
    );
    expect(input.value).toBe('Checking your payment status now.');
    sendSpy.mockRestore();

    // Retry succeeds and clears draft
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Checking your payment status now.')).toBeInTheDocument();
    expect(input.value).toBe('');

    // Persists across reload
    cleanup();
    renderAuthenticatedMessages(['/messages']);
    expect(await screen.findByText('Checking your payment status now.')).toBeInTheDocument();
  });

  it('TC-18 & Phase 5 Reconciliation: navigates from Payment Exception Details to chat, adds Technician cleanly, prevents duplicates, and forwards message preserving original', async () => {
    const user = userEvent.setup();
    renderAuthenticatedMessages(['/orders/6']);

    const coordLink = await screen.findByRole('link', { name: 'Coordinate in Chat' });
    expect(coordLink).toHaveAttribute('href', '/messages?orderId=6');
    await user.click(coordLink);

    // Arrives at Conversation #3 linked to DEMO-ORD-006
    expect(
      await screen.findByText('Hi, I sent 35.00 USDC instead of 49.00 USDC for DEMO-ORD-006.'),
    ).toBeInTheDocument();
    const infoAside = screen.getByRole('complementary', { name: 'Conversation Information' });
    expect(within(infoAside).getByText('DEMO-ORD-006')).toBeInTheDocument();
    expect(within(infoAside).getByText('UNDERPAYMENT · Received 35.00 USDC')).toBeInTheDocument();

    // Add Technician via modal -> escalates conversation
    await user.click(screen.getByRole('button', { name: /^add technician$/i }));
    const addDialog = await screen.findByRole('dialog', {
      name: 'Add Technician to Conversation',
    });
    await user.click(within(addDialog).getByRole('button', { name: /^add technician$/i }));

    expect(
      await screen.findByText(/A Technician \(Demo Technician\) has been added to assist/i),
    ).toBeInTheDocument();
    expect(within(infoAside).getByText('Escalated')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^add technician$/i })).not.toBeInTheDocument();

    // Repository enforces duplicate Technician prevention (409)
    await expect(conversationRepository.addTechnician(3, 901)).rejects.toMatchObject({
      status: 409,
    });
    await expect(conversationRepository.addTechnician(3, 902)).rejects.toMatchObject({
      status: 409,
    });

    // Forward selected customer message to Technician -> preserves original & adds attribution
    await user.click(screen.getByRole('button', { name: 'Forward message from Demo Customer 6' }));
    const fwdDialog = await screen.findByRole('dialog', { name: 'Forward to Technician' });
    expect(
      within(fwdDialog).getByText(
        /Hi, I sent 35\.00 USDC instead of 49\.00 USDC for DEMO-ORD-006\./,
      ),
    ).toBeInTheDocument();

    await user.type(within(fwdDialog).getByLabelText(/handover note/i), 'Verify TX confirmations.');
    await user.click(within(fwdDialog).getByRole('button', { name: /forward conversation/i }));

    expect(await screen.findByText(/Forwarded original from Demo Customer 6/i)).toBeInTheDocument();
    // Original message still present intact
    expect(
      screen.getByText('Hi, I sent 35.00 USDC instead of 49.00 USDC for DEMO-ORD-006.'),
    ).toBeInTheDocument();
  });
});
