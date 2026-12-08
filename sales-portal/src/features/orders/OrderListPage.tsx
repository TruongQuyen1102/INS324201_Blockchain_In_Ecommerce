import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  MaterialIcon,
  Modal,
  StatusBadge,
  useToast,
} from '../../components';
import type { OrderStatus, PaymentChannel } from '../../domain/order.types';
import { ApiError } from '../../services/apiClient';
import { orderRepository } from '../../services/repositories';
import { exportFilteredOrders, type OrderExportFormat } from './exportOrders';
import { formatOrderDate, formatPaymentChannel } from './orderFormatters';

const PAGE_SIZE = 5;

export function OrderListPage() {
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<OrderExportFormat>('csv');
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: () => orderRepository.listOrders(),
  });

  const allOrders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  const summary = useMemo(() => {
    const total = allOrders.length;
    const paid = allOrders.filter((o) => o.orderStatus === 'Paid').length;
    const pendingOrConfirming = allOrders.filter(
      (o) => o.orderStatus === 'Pending Payment' || o.orderStatus === 'Confirming',
    ).length;
    const exceptions = allOrders.filter((o) => o.orderStatus === 'Payment Exception').length;
    const expired = allOrders.filter((o) => o.orderStatus === 'Expired').length;
    return { total, paid, pendingOrConfirming, exceptions, expired };
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allOrders.filter((order) => {
      const matchesSearch =
        !q ||
        order.orderCode.toLowerCase().includes(q) ||
        String(order.orderId).includes(q) ||
        order.customer.fullName.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'all' || order.orderStatus === (statusFilter as OrderStatus);
      const matchesChannel =
        channelFilter === 'all' || order.paymentChannel === (channelFilter as PaymentChannel);
      return matchesSearch && matchesStatus && matchesChannel;
    });
  }, [allOrders, search, statusFilter, channelFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const pagedOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, safePage]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setChannelFilter('all');
    setCurrentPage(1);
  };

  const handleConfirmExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportFeedback(null);
    try {
      const result = await exportFilteredOrders(filteredOrders, exportFormat);
      const formatLabel = exportFormat === 'csv' ? 'CSV (.csv)' : 'Excel (.xlsx)';
      const message = `Exported ${result.count} authorized order record${result.count === 1 ? '' : 's'} as ${formatLabel} (${result.filename}).`;
      setExportModalOpen(false);
      setExportFeedback({ type: 'success', message });
      showToast(message, 'success');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to export filtered orders. Please try again.';
      setExportFeedback({ type: 'error', message });
      showToast(message, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const startIndex = filteredOrders.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredOrders.length);

  return (
    <div className="flex flex-col gap-lg">
      <section className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
            Order Management
          </h1>
          <p className="font-body text-body-md text-slate">
            Monitor customer orders and payment statuses.
          </p>
        </div>

        <div className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ice-blue border border-border-gray">
          <MaterialIcon name="database" size={16} className="text-primary" />
          <span className="font-label text-label-sm text-slate">
            Synthetic Mock Dataset ({summary.total} orders)
          </span>
        </div>
      </section>

      <section
        aria-label="Order Summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-md items-stretch"
      >
        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-sm">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-sm font-semibold text-slate">Total Orders</h2>
            <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-ice-blue text-primary shrink-0">
              <MaterialIcon name="receipt_long" size={16} />
            </span>
          </header>
          <p className="font-headline text-headline-lg text-navy tabular-nums">{summary.total}</p>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-sm">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-sm font-semibold text-slate">Paid Orders</h2>
            <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-success-surface text-on-success-surface shrink-0">
              <MaterialIcon name="check_circle" size={16} />
            </span>
          </header>
          <p className="font-headline text-headline-lg text-navy tabular-nums">{summary.paid}</p>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-sm">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-sm font-semibold text-slate">
              Pending &amp; Confirming
            </h2>
            <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-warning-surface text-on-warning-surface shrink-0">
              <MaterialIcon name="schedule" size={16} />
            </span>
          </header>
          <p className="font-headline text-headline-lg text-navy tabular-nums">
            {summary.pendingOrConfirming}
          </p>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-sm">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-sm font-semibold text-slate">
              Payment Exceptions
            </h2>
            <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-error-surface text-on-error-surface shrink-0">
              <MaterialIcon name="error" size={16} />
            </span>
          </header>
          <p className="font-headline text-headline-lg text-navy tabular-nums">
            {summary.exceptions}
          </p>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-sm">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-sm font-semibold text-slate">Expired Orders</h2>
            <span className="inline-flex items-center justify-center w-7 h-7 rounded bg-surface-secondary text-slate shrink-0">
              <MaterialIcon name="timer_off" size={16} />
            </span>
          </header>
          <p className="font-headline text-headline-lg text-navy tabular-nums">{summary.expired}</p>
        </article>
      </section>

      <Card className="overflow-hidden">
        <div className="p-md border-b border-border-gray flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <MaterialIcon
                name="search"
                size={20}
                className="text-slate absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by Order ID..."
                aria-label="Search by Order ID"
                className="w-full pl-10 pr-md py-sm rounded bg-surface text-on-surface border border-border-gray placeholder:text-medium-gray focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none text-label-lg"
              />
            </div>

            <select
              aria-label="Filter by Payment Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-sm py-sm rounded bg-surface text-on-surface border border-border-gray text-label-lg font-label focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Pending Payment">Pending Payment</option>
              <option value="Confirming">Confirming</option>
              <option value="Paid">Paid</option>
              <option value="Expired">Expired</option>
              <option value="Payment Exception">Payment Exception</option>
            </select>

            <select
              aria-label="Filter by Payment Method"
              value={channelFilter}
              onChange={(e) => {
                setChannelFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-sm py-sm rounded bg-surface text-on-surface border border-border-gray text-label-lg font-label focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
            >
              <option value="all">All Methods</option>
              <option value="STABLECOIN_ERC20">Stablecoin (ERC-20)</option>
              <option value="VIETQR">VietQR</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            <Button type="button" variant="secondary" onClick={handleResetFilters}>
              Reset Filters
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={ordersQuery.isLoading || filteredOrders.length === 0}
              onClick={() => {
                setExportFeedback(null);
                setExportModalOpen(true);
              }}
              leftIcon={<MaterialIcon name="download" size={18} />}
            >
              Export
            </Button>
          </div>
        </div>

        {exportFeedback ? (
          <div
            role={exportFeedback.type === 'error' ? 'alert' : 'status'}
            className={`mx-md mt-md flex items-center justify-between gap-md p-md rounded-md border ${
              exportFeedback.type === 'error'
                ? 'bg-error-surface border-error text-on-error-surface'
                : 'bg-success-surface border-success text-on-success-surface'
            }`}
          >
            <div className="flex items-center gap-sm">
              <MaterialIcon
                name={exportFeedback.type === 'error' ? 'error' : 'check_circle'}
                size={20}
              />
              <span className="font-label text-label-lg">{exportFeedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setExportFeedback(null)}
              aria-label="Dismiss export feedback"
              className="p-xs rounded hover:bg-surface"
            >
              <MaterialIcon name="close" size={18} />
            </button>
          </div>
        ) : null}

        {ordersQuery.isLoading ? (
          <LoadingState label="Loading orders..." />
        ) : ordersQuery.isError ? (
          <div className="p-md">
            <ErrorState
              message={
                ordersQuery.error instanceof ApiError
                  ? ordersQuery.error.message
                  : 'Failed to load orders.'
              }
              onRetry={() => void ordersQuery.refetch()}
            />
          </div>
        ) : allOrders.length === 0 ? (
          <EmptyState
            icon="receipt_long"
            title="No orders found"
            description="There are no customer orders recorded in the current dataset."
          />
        ) : filteredOrders.length === 0 ? (
          <EmptyState
            icon="search_off"
            title="No matching orders found"
            description="No orders match the current Order ID, payment status, or payment channel filter."
            action={
              <Button variant="primary" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-ice-blue border-b border-border-gray">
                <tr>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Order ID
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Customer Name
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Purchased Course
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy text-right"
                  >
                    Final Payable
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Payment Method
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Payment Status
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Created Date
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy text-right"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-gray">
                {pagedOrders.map((order) => {
                  const coursesLabel =
                    order.items.length > 0 ? order.items.map((item) => item.title).join(', ') : '—';

                  return (
                    <tr
                      key={order.orderId}
                      className="hover:bg-ice-blue transition-colors duration-state-change"
                    >
                      <td className="px-sm py-sm tabular-nums font-label text-label-sm font-semibold text-navy whitespace-nowrap">
                        {order.orderCode}
                      </td>
                      <td className="px-sm py-sm font-label text-label-lg text-on-surface whitespace-nowrap">
                        {order.customer.fullName}
                      </td>
                      <td className="px-sm py-sm font-label text-label-lg text-on-surface">
                        {coursesLabel}
                      </td>
                      <td className="px-sm py-sm text-right tabular-nums font-label text-label-lg text-navy whitespace-nowrap">
                        ${order.finalAmount}
                      </td>
                      <td className="px-sm py-sm font-label text-label-sm text-slate whitespace-nowrap">
                        {formatPaymentChannel(order.paymentChannel)}
                      </td>
                      <td className="px-sm py-sm">
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td className="px-sm py-sm tabular-nums font-label text-label-sm text-medium-gray whitespace-nowrap">
                        {formatOrderDate(order.createdAt)}
                      </td>
                      <td className="px-sm py-sm text-right whitespace-nowrap">
                        <Link
                          to={`/orders/${order.orderId}`}
                          className="text-primary hover:underline font-label text-label-sm font-semibold"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-md py-sm border-t border-border-gray flex flex-wrap items-center justify-between gap-sm bg-surface">
          <span className="font-label text-label-sm text-medium-gray">
            Showing {startIndex}–{endIndex} of {filteredOrders.length} orders
          </span>
          <div className="flex items-center gap-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-sm py-xs rounded border border-border-gray bg-surface text-slate hover:bg-ice-blue disabled:bg-surface-secondary disabled:opacity-60 disabled:cursor-not-allowed font-label text-label-sm"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                aria-current={pageNum === safePage ? 'page' : undefined}
                className={`px-sm py-xs rounded font-label text-label-sm ${
                  pageNum === safePage
                    ? 'bg-primary-light text-primary font-semibold'
                    : 'border border-border-gray bg-surface text-slate hover:bg-ice-blue'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-sm py-xs rounded border border-border-gray bg-surface text-slate hover:bg-ice-blue disabled:bg-surface-secondary disabled:opacity-60 disabled:cursor-not-allowed font-label text-label-sm"
            >
              Next
            </button>
          </div>
        </div>
      </Card>

      <Modal
        isOpen={exportModalOpen}
        onClose={() => {
          if (!isExporting) setExportModalOpen(false);
        }}
        title="Export Orders"
        description={`Export ${filteredOrders.length} filtered authorized order record${filteredOrders.length === 1 ? '' : 's'} across all matching pages.`}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isExporting}
              onClick={() => setExportModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={isExporting}
              loadingLabel="Exporting..."
              disabled={filteredOrders.length === 0}
              onClick={() => void handleConfirmExport()}
              leftIcon={<MaterialIcon name="download" size={18} />}
            >
              Export
            </Button>
          </>
        }
      >
        <fieldset className="flex flex-col gap-sm">
          <legend className="font-label text-label-lg text-navy mb-xs">Export Format</legend>
          <label
            className={`flex items-center gap-sm p-sm rounded border cursor-pointer ${
              exportFormat === 'csv'
                ? 'border-primary bg-primary-light'
                : 'border-border-gray bg-surface hover:bg-ice-blue'
            }`}
          >
            <input
              type="radio"
              name="export-format"
              value="csv"
              checked={exportFormat === 'csv'}
              onChange={() => setExportFormat('csv')}
              className="text-primary focus:ring-primary"
            />
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-on-surface">CSV (.csv)</span>
              <span className="font-label text-label-sm text-slate">
                UTF-8 encoded comma-separated file compatible with Vietnamese characters
              </span>
            </div>
          </label>

          <label
            className={`flex items-center gap-sm p-sm rounded border cursor-pointer ${
              exportFormat === 'xlsx'
                ? 'border-primary bg-primary-light'
                : 'border-border-gray bg-surface hover:bg-ice-blue'
            }`}
          >
            <input
              type="radio"
              name="export-format"
              value="xlsx"
              checked={exportFormat === 'xlsx'}
              onChange={() => setExportFormat('xlsx')}
              className="text-primary focus:ring-primary"
            />
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-on-surface">Excel (.xlsx)</span>
              <span className="font-label text-label-sm text-slate">
                OpenXML workbook with formatted column headers and numeric amounts
              </span>
            </div>
          </label>
        </fieldset>
      </Modal>
    </div>
  );
}
