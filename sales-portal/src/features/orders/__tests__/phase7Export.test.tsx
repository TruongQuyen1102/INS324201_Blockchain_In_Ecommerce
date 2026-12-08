import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { unzipSync, strFromU8 } from 'fflate';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../../app/AppRouter';
import { ToastProvider } from '../../../components';
import type { OrderRecord } from '../../../domain/order.types';
import { resetMockStore } from '../../../services/mock/mockStore';
import { AuthProvider } from '../../auth/AuthContext';
import {
  buildOrdersCsvBlob,
  buildOrdersCsvContent,
  buildOrdersXlsxBlob,
  exportFilteredOrders,
  ORDER_EXPORT_HEADERS,
  sanitizeSpreadsheetCell,
} from '../exportOrders';

function renderAuthenticatedOrderList() {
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
          <MemoryRouter initialEntries={['/orders']}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe('Phase 7: Order Export (FR_S_014)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    resetMockStore();
  });

  it('TC-14 (security & formatting): prevents formula injection, supports Vietnamese UTF-8 BOM, omits forbidden fields, and rejects empty datasets', async () => {
    expect(sanitizeSpreadsheetCell('=CMD|"/C calc"!A0')).toBe('\'=CMD|"/C calc"!A0');
    expect(sanitizeSpreadsheetCell('+1+1')).toBe("'+1+1");
    expect(sanitizeSpreadsheetCell('-10')).toBe("'-10");
    expect(sanitizeSpreadsheetCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(sanitizeSpreadsheetCell('\t=1')).toBe("'\t=1");
    expect(sanitizeSpreadsheetCell('Nguyen Van A')).toBe('Nguyen Van A');

    const maliciousSyntheticOrder = {
      orderId: 88,
      orderCode: 'DEMO-ORD-088',
      customer: {
        userId: 188,
        fullName: '=HYPERLINK("https://evil.test","Nguyễn Thị Minh Anh")',
        email: 'minh@example.test',
      },
      items: [{ courseId: 1, title: 'Khóa học Blockchain — Cơ bản', unitPriceUsd: '49.00' }],
      paymentChannel: 'VIETQR',
      totalAmountUsd: '49.00',
      discountAmount: '0.00',
      finalAmount: '49.00',
      orderStatus: 'Paid',
      createdAt: '2026-12-04T10:00:00Z',
      expiresAt: null,
      paidAt: '2026-12-04T10:10:00Z',
      regeneratedFromOrderId: null,
      exceptionSummary: null,
      // Forbidden fields that must never appear in exported files
      txHash: '0xFORBIDDEN_TX_HASH',
      treasuryAddress: '0xFORBIDDEN_TREASURY',
      mnemonic: 'forbidden mnemonic seed',
      xpub: 'xpubFORBIDDEN',
      derivationIndex: 42,
    } as unknown as OrderRecord;

    const csv = buildOrdersCsvContent([maliciousSyntheticOrder]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain(ORDER_EXPORT_HEADERS.join(','));
    expect(csv).toContain("'=HYPERLINK(");
    expect(csv).toContain('Nguyễn Thị Minh Anh');
    expect(csv).toContain('Khóa học Blockchain — Cơ bản');
    expect(csv).toContain('49.00');
    expect(csv).not.toContain('FORBIDDEN');
    expect(csv).not.toContain('mnemonic');
    expect(csv).not.toContain('xpub');

    const csvBlob = buildOrdersCsvBlob([maliciousSyntheticOrder]);
    expect(csvBlob.type).toContain('text/csv');

    // Valid OOXML Excel workbook containing escaped formula & Vietnamese string in shared strings / sheet XML
    const xlsxBlob = await buildOrdersXlsxBlob([maliciousSyntheticOrder]);
    const xlsxBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error ?? new Error('Failed to read xlsx Blob'));
      reader.readAsArrayBuffer(xlsxBlob);
    });
    const xlsxBytes = new Uint8Array(xlsxBuffer);
    // Standard ZIP/OOXML magic header "PK"
    expect(xlsxBytes[0]).toBe(0x50);
    expect(xlsxBytes[1]).toBe(0x4b);

    const unzipped = unzipSync(xlsxBytes);
    const workbookText = Object.values(unzipped)
      .map((bytes) => strFromU8(bytes))
      .join('\n');
    expect(workbookText).toContain('DEMO-ORD-088');
    expect(workbookText).toContain('Nguyễn Thị Minh Anh');
    expect(workbookText).toContain("'=HYPERLINK");
    expect(workbookText).not.toContain('FORBIDDEN');
    expect(workbookText).not.toContain('mnemonic');

    // Empty filtered list throws gracefully
    await expect(exportFilteredOrders([], 'csv')).rejects.toThrow(/no matching authorized orders/i);
  });

  it('TC-14 (UI workflow): exports ALL filtered rows across pagination in CSV and Excel formats, and disables on empty results', async () => {
    const user = userEvent.setup();

    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const downloads: { filename: string; type: string }[] = [];

    URL.createObjectURL = vi.fn((blob: Blob) => {
      downloads.push({ filename: '', type: blob.type });
      return 'blob:mock-export';
    });
    URL.revokeObjectURL = vi.fn();

    const origCreateElement = document.createElement.bind(document);
    const clickSpy = vi.fn();
    const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === 'a') {
        const anchor = el as HTMLAnchorElement;
        anchor.click = () => {
          if (downloads.length > 0) {
            downloads[downloads.length - 1].filename = anchor.download;
          }
          clickSpy();
        };
      }
      return el;
    });

    try {
      renderAuthenticatedOrderList();

      // Page 1 shows only 5 of 7 orders, yet Export covers all 7 filtered records across pagination
      expect(await screen.findByText('DEMO-ORD-001')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /^export$/i }));

      const dialog = await screen.findByRole('dialog', { name: 'Export Orders' });
      expect(
        within(dialog).getByText(/export 7 filtered authorized order records/i),
      ).toBeInTheDocument();

      await user.click(within(dialog).getByRole('button', { name: /^export$/i }));
      expect(
        (await screen.findAllByText(/exported 7 authorized order records as CSV \(\.csv\)/i))
          .length,
      ).toBeGreaterThanOrEqual(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(downloads[0].filename).toMatch(/^course-orders-export-\d{4}-\d{2}-\d{2}\.csv$/);

      // Apply Status filter "Paid" -> exports only the 2 Paid orders as Excel (.xlsx)
      await user.selectOptions(screen.getByLabelText(/filter by payment status/i), 'Paid');
      await user.click(screen.getByRole('button', { name: /^export$/i }));

      const xlsxDialog = await screen.findByRole('dialog', { name: 'Export Orders' });
      expect(
        within(xlsxDialog).getByText(/export 2 filtered authorized order records/i),
      ).toBeInTheDocument();
      await user.click(within(xlsxDialog).getByLabelText(/excel \(\.xlsx\)/i));
      await user.click(within(xlsxDialog).getByRole('button', { name: /^export$/i }));

      expect(
        (await screen.findAllByText(/exported 2 authorized order records as Excel \(\.xlsx\)/i))
          .length,
      ).toBeGreaterThanOrEqual(1);
      expect(clickSpy).toHaveBeenCalledTimes(2);
      expect(downloads[1].filename).toMatch(/^course-orders-export-\d{4}-\d{2}-\d{2}\.xlsx$/);

      // Empty filtered set disables Export button gracefully
      await user.type(screen.getByLabelText(/search by order id/i), 'NO-MATCH-999');
      expect(screen.getByRole('button', { name: /^export$/i })).toBeDisabled();
    } finally {
      createElementSpy.mockRestore();
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });
});
