import type { Row } from 'write-excel-file/browser';
import type { OrderRecord } from '../../domain/order.types';
import { projectAuthorizedOrderDto } from '../../services/orderDtoMapper';
import { formatOrderDateTime, formatPaymentChannel } from './orderFormatters';

export type OrderExportFormat = 'csv' | 'xlsx';

export const ORDER_EXPORT_HEADERS = [
  'Order Code',
  'Customer Name',
  'Purchased Courses',
  'Order Amount (USD)',
  'Payment Method',
  'Payment Status',
  'Order Creation Date',
] as const;

export interface AuthorizedOrderExportRow {
  orderCode: string;
  customerName: string;
  purchasedCourses: string;
  orderAmountUsd: string;
  paymentMethod: string;
  paymentStatus: string;
  orderCreationDate: string;
}

const FORMULA_PREFIX_REGEX = /^\s*[=+\-@]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel CWE-1236) in text fields
 * starting with =, +, -, @ (even after leading whitespace), or leading tab / CR.
 */
export function sanitizeSpreadsheetCell(value: string): string {
  if (!value) return '';
  if (value.startsWith('\t') || value.startsWith('\r') || FORMULA_PREFIX_REGEX.test(value)) {
    return `'${value}`;
  }
  return value;
}

function escapeCsvField(value: string): string {
  const safe = sanitizeSpreadsheetCell(value);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function formatExportFilename(format: OrderExportFormat, date = new Date()): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `course-orders-export-${yyyy}-${mm}-${dd}.${format}`;
}

/**
 * Projects each order through the Sales allowlist DTO mapper and maps ONLY
 * authorized business-level export columns (excludes txHash, confirmation counts,
 * Treasury/Gas configs, mnemonics, XPUB, derivation paths, and passwords).
 */
export function buildAuthorizedOrderExportRows(orders: OrderRecord[]): AuthorizedOrderExportRow[] {
  return orders.map((raw) => {
    const order = projectAuthorizedOrderDto(raw);
    const courses = order.items.length > 0 ? order.items.map((item) => item.title).join('; ') : '—';

    return {
      orderCode: order.orderCode,
      customerName: order.customer.fullName,
      purchasedCourses: courses,
      orderAmountUsd: order.finalAmount,
      paymentMethod: formatPaymentChannel(order.paymentChannel),
      paymentStatus: order.orderStatus,
      orderCreationDate: formatOrderDateTime(order.createdAt),
    };
  });
}

export function buildOrdersCsvContent(orders: OrderRecord[]): string {
  const rows = buildAuthorizedOrderExportRows(orders);
  const headerLine = ORDER_EXPORT_HEADERS.map((h) => escapeCsvField(h)).join(',');
  const dataLines = rows.map((row) =>
    [
      row.orderCode,
      row.customerName,
      row.purchasedCourses,
      row.orderAmountUsd,
      row.paymentMethod,
      row.paymentStatus,
      row.orderCreationDate,
    ]
      .map((cell) => escapeCsvField(cell))
      .join(','),
  );

  // Prefix UTF-8 BOM so Microsoft Excel renders Vietnamese diacritics properly
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export function buildOrdersCsvBlob(orders: OrderRecord[]): Blob {
  const csv = buildOrdersCsvContent(orders);
  return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
}

export async function buildOrdersXlsxBlob(orders: OrderRecord[]): Promise<Blob> {
  const rows = buildAuthorizedOrderExportRows(orders);
  const { default: writeXlsxFile } = await import('write-excel-file/browser');

  const headerRow: Row = ORDER_EXPORT_HEADERS.map((heading) => ({
    value: heading,
    type: String,
    fontWeight: 'bold' as const,
  }));

  const dataRows: Row[] = rows.map((row) => {
    const numericAmount = Number(row.orderAmountUsd);
    const amountCell = Number.isFinite(numericAmount)
      ? { value: numericAmount, type: Number, format: '$#,##0.00' }
      : { value: sanitizeSpreadsheetCell(row.orderAmountUsd), type: String };

    return [
      { value: sanitizeSpreadsheetCell(row.orderCode), type: String },
      { value: sanitizeSpreadsheetCell(row.customerName), type: String },
      { value: sanitizeSpreadsheetCell(row.purchasedCourses), type: String },
      amountCell,
      { value: sanitizeSpreadsheetCell(row.paymentMethod), type: String },
      { value: sanitizeSpreadsheetCell(row.paymentStatus), type: String },
      { value: sanitizeSpreadsheetCell(row.orderCreationDate), type: String },
    ];
  });

  const sheetData: Row[] = [headerRow, ...dataRows];

  return writeXlsxFile(sheetData, {
    sheet: 'Orders',
    columns: [
      { width: 18 },
      { width: 24 },
      { width: 34 },
      { width: 18 },
      { width: 22 },
      { width: 20 },
      { width: 26 },
    ],
  }).toBlob();
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportFilteredOrders(
  orders: OrderRecord[],
  format: OrderExportFormat,
  date = new Date(),
): Promise<{ filename: string; count: number; blob: Blob }> {
  if (orders.length === 0) {
    throw new Error('No matching authorized orders available to export.');
  }

  const filename = formatExportFilename(format, date);
  const blob = format === 'csv' ? buildOrdersCsvBlob(orders) : await buildOrdersXlsxBlob(orders);

  triggerBlobDownload(blob, filename);

  return {
    filename,
    count: orders.length,
    blob,
  };
}
