import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  MaterialIcon,
  Modal,
  StatusBadge,
  useToast,
} from '../../components';
import type { OrderRecord, PaymentExceptionCode } from '../../domain/order.types';
import { ApiError } from '../../services/apiClient';
import { orderRepository } from '../../services/repositories';
import { formatOrderDateTime, formatPaymentChannel } from './orderFormatters';

const EXCEPTION_CATALOG: { code: PaymentExceptionCode; label: string; description: string }[] = [
  {
    code: 'UNDERPAYMENT',
    label: 'Underpayment',
    description: 'The received token amount is lower than the expected order amount.',
  },
  {
    code: 'OVERPAYMENT',
    label: 'Overpayment',
    description: 'The received token amount exceeds the expected order amount.',
  },
  {
    code: 'WRONG_TOKEN',
    label: 'Wrong Token',
    description: 'The detected transfer used an unsupported ERC-20 token contract.',
  },
  {
    code: 'LATE_PAYMENT',
    label: 'Late Payment',
    description: 'The on-chain transfer was detected after the payment window expired.',
  },
  {
    code: 'DUPLICATE_PAYMENT',
    label: 'Duplicate Payment',
    description: 'An additional transfer was detected for an already settled order.',
  },
  {
    code: 'CHAIN_REORG',
    label: 'Chain Reorganization',
    description:
      'A previously detected confirming transaction was reverted before 40-block finality.',
  },
];

function formatExceptionDiscrepancy(expected?: string, received?: string): string {
  if (!expected || !received) return 'See exception details';
  const exp = Number(expected);
  const rec = Number(received);
  if (!Number.isFinite(exp) || !Number.isFinite(rec)) return 'See exception details';
  const diff = Number((exp - rec).toFixed(2));
  if (diff > 0) return `${diff.toFixed(2)} USDC short`;
  if (diff < 0) return `${Math.abs(diff).toFixed(2)} USDC overpaid`;
  return '0.00 USDC';
}

export function OrderDetailsPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const numericId = Number(orderId);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [regenModalOpen, setRegenModalOpen] = useState(false);
  const [newlyRegeneratedOrder, setNewlyRegeneratedOrder] = useState<OrderRecord | null>(null);
  const [regenError, setRegenError] = useState<string | null>(null);

  const orderQuery = useQuery({
    queryKey: ['order', numericId],
    queryFn: () => orderRepository.getOrderById(numericId),
    enabled: Number.isInteger(numericId) && numericId > 0,
  });

  const allOrdersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: () => orderRepository.listOrders(),
  });

  const regenerateMutation = useMutation({
    mutationFn: (id: number) => orderRepository.regenerateOrder(id),
    onSuccess: (created) => {
      setRegenError(null);
      setNewlyRegeneratedOrder(created);
      setRegenModalOpen(false);
      queryClient.setQueryData(['order', created.orderId], created);
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      showToast(`New order ${created.orderCode} created.`, 'success');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Unable to regenerate order.';
      setRegenError(msg);
      setRegenModalOpen(false);
      showToast(msg, 'error');
    },
  });

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return (
      <div className="flex flex-col gap-lg">
        <ErrorState title="Invalid order ID" message="The requested order identifier is invalid." />
        <div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
          >
            <MaterialIcon name="arrow_back" size={18} />
            <span>Back to Orders</span>
          </Link>
        </div>
      </div>
    );
  }

  if (orderQuery.isLoading) {
    return <LoadingState label="Loading order details..." />;
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <div className="flex flex-col gap-lg">
        <ErrorState
          title="Unable to load order"
          message={
            orderQuery.error instanceof ApiError
              ? orderQuery.error.message
              : 'Unable to load the selected order.'
          }
          onRetry={() => void orderQuery.refetch()}
        />
        <div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
          >
            <MaterialIcon name="arrow_back" size={18} />
            <span>Back to Orders</span>
          </Link>
        </div>
      </div>
    );
  }

  const order = orderQuery.data;
  const isStablecoin = order.paymentChannel === 'STABLECOIN_ERC20';
  const requiredConfs = order.requiredConfirmations ?? 40;

  const existingLinkedRegenerated =
    newlyRegeneratedOrder && newlyRegeneratedOrder.regeneratedFromOrderId === order.orderId
      ? newlyRegeneratedOrder
      : (allOrdersQuery.data?.find((o) => o.regeneratedFromOrderId === order.orderId) ?? null);

  const activeExceptionMeta = EXCEPTION_CATALOG.find(
    (item) => item.code === order.exceptionSummary?.code,
  );

  const checkingLinkedRegenerated =
    order.orderStatus === 'Expired' &&
    existingLinkedRegenerated === null &&
    allOrdersQuery.isLoading;

  const canRegenerate =
    order.orderStatus === 'Expired' &&
    !checkingLinkedRegenerated &&
    existingLinkedRegenerated === null;

  return (
    <div className="flex flex-col gap-lg">
      <section className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center gap-sm">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
              Order Details
            </h1>
            <StatusBadge status={order.orderStatus} />
          </div>
          <p className="font-body text-body-md text-slate tabular-nums">
            {order.orderCode} · Created {formatOrderDateTime(order.createdAt)}
          </p>
          {order.regeneratedFromOrderId ? (
            <p className="font-label text-label-sm text-primary">
              Regenerated from{' '}
              <Link
                to={`/orders/${order.regeneratedFromOrderId}`}
                className="underline hover:text-primary-dark"
              >
                Original Order #{order.regeneratedFromOrderId}
              </Link>
            </p>
          ) : null}
        </div>

        <Link
          to="/orders"
          className="inline-flex items-center gap-xs px-md py-sm min-h-[40px] rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
        >
          <MaterialIcon name="arrow_back" size={18} />
          <span>Back to Orders</span>
        </Link>
      </section>

      {/* FR_S_010: Prominent Payment Exception Alert Panel */}
      {order.orderStatus === 'Payment Exception' ? (
        <section
          role="alert"
          className="p-lg rounded-md bg-error-surface border border-error text-on-error-surface flex flex-wrap items-start justify-between gap-md"
        >
          <div className="flex items-start gap-md">
            <MaterialIcon name="error" size={28} className="text-error shrink-0" />
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-error-surface">
                Payment Exception —{' '}
                {activeExceptionMeta?.label ?? order.exceptionSummary?.code ?? 'Discrepancy'}
              </h2>
              <p className="font-body text-body-md text-on-error-surface max-w-2xl">
                {order.exceptionSummary?.message ??
                  activeExceptionMeta?.description ??
                  'This payment encountered a validation discrepancy.'}
              </p>
              <p className="font-label text-label-sm text-on-error-surface">
                Sales may inspect discrepancy details and coordinate via messaging (Phase 6), but
                cannot manually settle payments or override backend status.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            <Link
              to={`/messages?orderId=${order.orderId}`}
              className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface text-navy border border-border-gray hover:bg-ice-blue font-label text-label-lg"
            >
              <MaterialIcon name="chat" size={18} />
              <span>Coordinate in Chat</span>
            </Link>
          </div>
        </section>
      ) : null}

      {/* FR_S_010 & FR_S_011: Expired Order Alert & Regeneration Trigger */}
      {order.orderStatus === 'Expired' ? (
        <section
          role="status"
          className="p-lg rounded-md bg-warning-surface border border-warning text-on-warning-surface flex flex-wrap items-start justify-between gap-md"
        >
          <div className="flex items-start gap-md">
            <MaterialIcon name="timer_off" size={28} className="shrink-0" />
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-lg text-on-warning-surface">
                Payment Window Expired
              </h2>
              <p className="font-body text-body-md text-on-warning-surface max-w-2xl">
                The payment window for this order has expired.
                {isStablecoin
                  ? ' Stablecoin (ERC-20) orders use a 15-minute stablecoin payment window.'
                  : ''}{' '}
                {checkingLinkedRegenerated
                  ? 'Checking regeneration eligibility...'
                  : canRegenerate
                    ? 'You may initiate regeneration of a new Pending Payment order while preserving this original record.'
                    : 'A linked regenerated order already exists for this expired order.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            {canRegenerate ? (
              <Button
                type="button"
                variant="primary"
                isLoading={regenerateMutation.isPending}
                loadingLabel="Regenerating..."
                onClick={() => {
                  setRegenError(null);
                  setRegenModalOpen(true);
                }}
                leftIcon={<MaterialIcon name="autorenew" size={18} />}
              >
                Regenerate Order
              </Button>
            ) : existingLinkedRegenerated ? (
              <Link
                to={`/orders/${existingLinkedRegenerated.orderId}`}
                className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
              >
                <MaterialIcon name="open_in_new" size={18} />
                <span>View New Order ({existingLinkedRegenerated.orderCode})</span>
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      {regenError ? (
        <div
          role="alert"
          className="flex items-center gap-sm p-md rounded-md bg-error-surface border border-error text-on-error-surface"
        >
          <MaterialIcon name="error" size={20} />
          <span className="font-label text-label-lg">{regenError}</span>
        </div>
      ) : null}

      {existingLinkedRegenerated && order.orderStatus === 'Expired' ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-md p-md rounded-md bg-success-surface border border-success text-on-success-surface"
        >
          <div className="flex items-center gap-sm">
            <MaterialIcon name="check_circle" size={20} />
            <span className="font-label text-label-lg">
              New order{' '}
              <strong className="tabular-nums">{existingLinkedRegenerated.orderCode}</strong>{' '}
              created ({existingLinkedRegenerated.orderStatus}). Original order {order.orderCode}{' '}
              preserved.
            </span>
          </div>
          <Link
            to={`/orders/${existingLinkedRegenerated.orderId}`}
            className="inline-flex items-center gap-xs px-md py-xs rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
          >
            View New Order
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-lg items-start">
        <div className="xl:col-span-8 flex flex-col gap-lg">
          {/* FR_S_010: Dedicated Exception Information Card */}
          {order.orderStatus === 'Payment Exception' ? (
            <Card className="p-lg flex flex-col gap-md">
              <header className="flex flex-wrap items-center justify-between gap-sm pb-sm border-b border-border-gray">
                <div>
                  <h2 className="font-title text-title-lg text-navy">Exception Information</h2>
                  <p className="font-label text-label-sm text-medium-gray">
                    Sales personnel may inspect exceptions and coordinate assistance, but cannot
                    override backend validation.
                  </p>
                </div>
                <span className="px-sm py-xs rounded bg-error-surface text-on-error-surface font-label text-label-sm font-semibold">
                  {activeExceptionMeta?.label ?? order.exceptionSummary?.code ?? 'Exception'}
                </span>
              </header>

              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                <div className="p-md rounded bg-ice-blue border border-border-gray flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-slate">Expected Amount</dt>
                  <dd className="font-headline text-headline-sm text-navy tabular-nums">
                    {order.exceptionSummary?.expectedAmount ?? order.finalAmount} USDC
                  </dd>
                </div>
                <div className="p-md rounded bg-ice-blue border border-border-gray flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-slate">Received Amount</dt>
                  <dd className="font-headline text-headline-sm text-navy tabular-nums">
                    {order.exceptionSummary?.receivedAmount
                      ? `${order.exceptionSummary.receivedAmount} USDC`
                      : 'Unavailable'}
                  </dd>
                </div>
                <div className="p-md rounded bg-error-surface border border-error flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-on-error-surface">
                    Payment Discrepancy
                  </dt>
                  <dd className="font-headline text-headline-sm text-error tabular-nums">
                    {formatExceptionDiscrepancy(
                      order.exceptionSummary?.expectedAmount ?? order.finalAmount,
                      order.exceptionSummary?.receivedAmount,
                    )}
                  </dd>
                </div>
              </dl>

              <div className="pt-sm border-t border-border-gray flex flex-col gap-xs">
                <span className="font-label text-label-sm font-semibold text-slate">
                  Supported Backend Exception Types
                </span>
                <div className="flex flex-wrap gap-xs">
                  {EXCEPTION_CATALOG.map((item) => {
                    const isActive = item.code === order.exceptionSummary?.code;
                    return (
                      <span
                        key={item.code}
                        className={`px-sm py-xs rounded-full font-label text-label-sm ${
                          isActive
                            ? 'bg-error-surface text-on-error-surface font-semibold'
                            : 'bg-surface-secondary text-slate border border-border-gray'
                        }`}
                      >
                        {item.label} ({item.code})
                      </span>
                    );
                  })}
                </div>
              </div>
            </Card>
          ) : null}

          <Card className="overflow-hidden">
            <header className="px-lg py-md border-b border-border-gray">
              <h2 className="font-title text-title-lg text-navy">Purchased Courses</h2>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-ice-blue border-b border-border-gray">
                  <tr>
                    <th
                      scope="col"
                      className="px-md py-sm font-label text-label-sm font-semibold text-navy"
                    >
                      Course
                    </th>
                    <th
                      scope="col"
                      className="px-md py-sm font-label text-label-sm font-semibold text-navy text-right"
                    >
                      Historical Order Price
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-gray">
                  {order.items.map((item) => (
                    <tr key={`${order.orderId}-${item.courseId}`}>
                      <td className="px-md py-md">
                        <div className="flex flex-col">
                          <span className="font-label text-label-lg text-navy">{item.title}</span>
                          <span className="font-label text-label-sm text-medium-gray">
                            Course ID #{item.courseId} · Checkout price snapshot
                          </span>
                        </div>
                      </td>
                      <td className="px-md py-md text-right tabular-nums font-label text-label-lg text-navy">
                        ${item.unitPriceUsd}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {isStablecoin ? (
            <Card className="p-lg flex flex-col gap-md">
              <header className="flex flex-wrap items-center justify-between gap-sm pb-sm border-b border-border-gray">
                <div>
                  <h2 className="font-title text-title-lg text-navy">
                    Stablecoin (ERC-20) Payment Information
                  </h2>
                  <p className="font-label text-label-sm text-medium-gray">
                    Business-level payment status. Final Paid status requires {requiredConfs} block
                    confirmations.
                  </p>
                </div>
                <StatusBadge status={order.orderStatus} />
              </header>

              {order.orderStatus === 'Confirming' ? (
                <div
                  role="status"
                  className="p-md rounded bg-info-surface border border-info text-on-info-surface flex items-start gap-sm"
                >
                  <MaterialIcon name="info" size={20} className="mt-xs" />
                  <p className="font-label text-label-lg">
                    This order is currently Confirming (
                    {order.confirmations !== null && order.confirmations !== undefined
                      ? `${order.confirmations} / ${requiredConfs}`
                      : `Pending ${requiredConfs}`}{' '}
                    block confirmations). Confirming is not equivalent to Paid—final settlement is
                    determined solely by the backend after {requiredConfs} confirmations.
                  </p>
                </div>
              ) : null}

              {order.orderStatus === 'Cancelled' ? (
                <div
                  role="status"
                  className="p-md rounded bg-surface-secondary border border-border-gray text-slate flex items-start gap-sm"
                >
                  <MaterialIcon name="cancel" size={20} className="mt-xs" />
                  <p className="font-label text-label-lg">
                    This order was cancelled prior to payment settlement.
                  </p>
                </div>
              ) : null}

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">Payment Method</dt>
                  <dd className="font-label text-label-lg text-navy">
                    {formatPaymentChannel(order.paymentChannel)}
                  </dd>
                </div>
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">
                    Expected Stablecoin Amount
                  </dt>
                  <dd className="font-label text-label-lg text-navy tabular-nums">
                    {order.finalAmount} USDC
                  </dd>
                </div>
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">
                    Confirmation Progress
                  </dt>
                  <dd className="font-label text-label-lg text-primary tabular-nums">
                    {order.confirmations !== null && order.confirmations !== undefined
                      ? `${order.confirmations} / ${requiredConfs} confirmations`
                      : 'No confirmed block count'}
                  </dd>
                </div>
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">Transaction Hash</dt>
                  <dd className="font-label text-label-sm text-on-surface tabular-nums break-all">
                    {order.txHash ?? 'Not detected'}
                  </dd>
                </div>
              </dl>
            </Card>
          ) : (
            <Card className="p-lg flex flex-col gap-md">
              <header className="flex flex-wrap items-center justify-between gap-sm pb-sm border-b border-border-gray">
                <div>
                  <h2 className="font-title text-title-lg text-navy">VietQR Payment Information</h2>
                  <p className="font-label text-label-sm text-medium-gray">
                    Traditional bank QR transfer settlement details.
                  </p>
                </div>
                <span className="px-sm py-xs rounded bg-ice-blue text-navy font-label text-label-sm font-semibold">
                  VietQR
                </span>
              </header>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">Payment Method</dt>
                  <dd className="font-label text-label-lg text-navy">VietQR</dd>
                </div>
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">Payable Amount</dt>
                  <dd className="font-label text-label-lg text-navy tabular-nums">
                    ${order.finalAmount} USD
                  </dd>
                </div>
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">
                    Payment Completion Date
                  </dt>
                  <dd className="font-label text-label-lg text-on-surface tabular-nums">
                    {order.paidAt ? formatOrderDateTime(order.paidAt) : 'Pending settlement'}
                  </dd>
                </div>
                <div className="flex flex-col gap-xs">
                  <dt className="font-label text-label-sm text-medium-gray">
                    Authorized Order Reference
                  </dt>
                  <dd className="font-label text-label-lg text-navy tabular-nums">
                    {order.orderCode}
                  </dd>
                </div>
              </dl>
            </Card>
          )}
        </div>

        <div className="xl:col-span-4 flex flex-col gap-lg">
          <Card className="p-lg flex flex-col gap-md">
            <h2 className="font-title text-title-lg text-navy">Customer Information</h2>
            <dl className="flex flex-col gap-sm">
              <div className="flex flex-col gap-xs">
                <dt className="font-label text-label-sm text-medium-gray">Full Name</dt>
                <dd className="font-label text-label-lg text-navy">{order.customer.fullName}</dd>
              </div>
              <div className="flex flex-col gap-xs">
                <dt className="font-label text-label-sm text-medium-gray">Email Address</dt>
                <dd className="font-body text-body-md text-on-surface">{order.customer.email}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-lg flex flex-col gap-md">
            <h2 className="font-title text-title-lg text-navy">Payment Summary</h2>
            <dl className="flex flex-col divide-y divide-border-gray">
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Original Amount</dt>
                <dd className="font-label text-label-lg text-on-surface tabular-nums">
                  ${order.totalAmountUsd}
                </dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Discount Amount</dt>
                <dd className="font-label text-label-lg text-success tabular-nums">
                  -${order.discountAmount}
                </dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-navy font-semibold">
                  Final Payable Amount
                </dt>
                <dd className="font-title text-title-lg text-navy tabular-nums">
                  ${order.finalAmount}
                </dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Payment Method</dt>
                <dd className="font-label text-label-lg text-navy">
                  {formatPaymentChannel(order.paymentChannel)}
                </dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Payment Deadline</dt>
                <dd className="font-label text-label-sm text-medium-gray tabular-nums">
                  {order.expiresAt ? formatOrderDateTime(order.expiresAt) : 'Not applicable'}
                </dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Completion Date</dt>
                <dd className="font-label text-label-sm text-on-surface tabular-nums">
                  {order.paidAt
                    ? formatOrderDateTime(order.paidAt)
                    : order.orderStatus === 'Confirming'
                      ? `Pending ${requiredConfs} confirmations`
                      : 'Not completed'}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      {/* FR_S_011: Regenerate Order Confirmation Modal */}
      <Modal
        isOpen={regenModalOpen}
        onClose={() => {
          if (!regenerateMutation.isPending) setRegenModalOpen(false);
        }}
        title="Regenerate Order"
        footer={
          <>
            <Button
              variant="secondary"
              disabled={regenerateMutation.isPending}
              onClick={() => setRegenModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={regenerateMutation.isPending}
              loadingLabel="Regenerating..."
              onClick={() => regenerateMutation.mutate(order.orderId)}
            >
              Regenerate Order
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-md">
          <dl className="p-md rounded bg-ice-blue border border-border-gray flex flex-col gap-xs">
            <div className="flex justify-between gap-sm">
              <dt className="font-label text-label-sm text-slate">Original Order ID</dt>
              <dd className="font-label text-label-sm font-semibold text-navy tabular-nums">
                {order.orderCode}
              </dd>
            </div>
            <div className="flex justify-between gap-sm">
              <dt className="font-label text-label-sm text-slate">Customer</dt>
              <dd className="font-label text-label-sm font-semibold text-navy">
                {order.customer.fullName}
              </dd>
            </div>
            <div className="flex justify-between gap-sm">
              <dt className="font-label text-label-sm text-slate">Purchased Course(s)</dt>
              <dd className="font-label text-label-sm font-semibold text-navy">
                {order.items.map((i) => i.title).join(', ')}
              </dd>
            </div>
            <div className="flex justify-between gap-sm">
              <dt className="font-label text-label-sm text-slate">Payable Amount</dt>
              <dd className="font-label text-label-sm font-semibold text-navy tabular-nums">
                ${order.finalAmount}
              </dd>
            </div>
          </dl>
          <p className="font-body text-body-md text-slate">
            A new order in Pending Payment status will be created for this customer using the
            provisional mock pricing rule. The original expired order will be preserved unchanged.
          </p>
        </div>
      </Modal>
    </div>
  );
}
