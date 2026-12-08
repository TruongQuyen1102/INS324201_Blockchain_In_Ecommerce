import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  ClockAlert,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';
import type { ExceptionReason } from '../../types';

const EXCEPTION_LABELS: { code: NonNullable<ExceptionReason>; label: string }[] = [
  { code: 'UNDERPAYMENT', label: 'Underpayment' },
  { code: 'OVERPAYMENT', label: 'Overpayment' },
  { code: 'WRONG_TOKEN', label: 'Wrong Token' },
  { code: 'LATE_PAYMENT', label: 'Late Payment' },
  { code: 'DUPLICATE_PAYMENT', label: 'Duplicate Payment' },
  { code: 'CHAIN_REORG', label: 'Chain Reorganization' },
];

export const SalesOrderDetailPage: React.FC = () => {
  const { orderCode } = useParams<{ orderCode: string }>();
  const navigate = useNavigate();
  const {
    getOrderByCode,
    courses,
    regenerateOrder,
    reviewRefund,
    initiateExceptionRefund,
    openConversationForCustomer,
    escalateOrderToTech,
  } = useSales();

  const order = orderCode ? getOrderByCode(orderCode) : undefined;
  const [reviewNote, setReviewNote] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  // Exception Refund Modal State
  const [excRefundOpen, setExcRefundOpen] = useState(false);
  const [excAmount, setExcAmount] = useState('');
  const [excDest, setExcDest] = useState('');
  const [excReason, setExcReason] = useState('');
  const [excNote, setExcNote] = useState('');
  const [excBusy, setExcBusy] = useState(false);

  if (!order) {
    return (
      <div className="bg-white rounded-2xl border border-[#DAE1ED] p-12 text-center">
        <h2 className="text-xl font-bold text-[#002761]">Order not found</h2>
        <p className="text-sm text-[#64748B] mt-1">
          The requested order code does not exist in your records.
        </p>
        <Link
          to="/sales/orders"
          className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-[#0056D2] text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Orders
        </Link>
      </div>
    );
  }

  const courseRecord = courses.find(
    (c) => c.course_code.toLowerCase() === order.course_code.toLowerCase()
  );

  const isException = order.order_status === 'Payment Exception';
  const isExpired = order.order_status === 'Expired';
  const isPaid = order.order_status === 'Paid';
  const isConfirming = order.order_status === 'Confirming';

  const initials = (() => {
    const parts = order.customer_name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  })();

  const handleMessageStudent = async () => {
    const convId = await openConversationForCustomer(
      order.customer_name,
      order.customer_email,
      order.order_code
    );
    navigate(`/sales/chat?conv=${convId}`);
  };

  const handleEscalateTech = async () => {
    const convId = await escalateOrderToTech(order.order_code);
    navigate(`/sales/chat?conv=${convId}`);
  };

  const handleRegenerate = async () => {
    const created = await regenerateOrder(order.order_code);
    if (created) {
      navigate(`/sales/orders/${created.order_code}`);
    }
  };

  const openExceptionRefundModal = () => {
    const defaultAmt =
      order.exception_reason === 'OVERPAYMENT' && order.received_amount
        ? Math.max(0, order.received_amount - order.final_amount)
        : order.received_amount || order.final_amount;
    setExcAmount(defaultAmt.toFixed(2));
    setExcDest(order.sender_address || '');
    setExcReason(
      `Payment exception (${order.exception_reason || 'REVIEW'}) — return received funds to sender wallet`
    );
    setExcNote('Verified on-chain receipt by Sales. Queued for Technician payout.');
    setExcRefundOpen(true);
  };

  const handleSubmitExceptionRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    setExcBusy(true);
    const ok = await initiateExceptionRefund(order.order_code, {
      refund_amount: Number(excAmount),
      destination_address: excDest.trim(),
      reason: excReason.trim(),
      staff_note: excNote.trim(),
    });
    setExcBusy(false);
    if (ok) setExcRefundOpen(false);
  };

  const handleReviewRefund = async (status: 'Approved' | 'Rejected') => {
    if (!order.refund_request) return;
    setReviewBusy(true);
    await reviewRefund(order.refund_request.refund_id, status, reviewNote);
    setReviewBusy(false);
    setReviewNote('');
  };

  const tokenUnit = order.token_symbol ?? 'USDC';
  const receivedVal = order.received_amount ?? 0;
  const diffVal = Math.abs(order.final_amount - receivedVal);

  // Timeline progress index (0 = created, 1 = detected, 2 = 2-block provisional, 3 = 40-block finalized)
  const completedStep = isPaid ? 3 : isConfirming ? 2 : 0;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/sales/orders"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#0056D2] shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Orders
        </Link>

        {!isException && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleMessageStudent}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#002761] shadow-xs cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#0056D2]" />
              Message Student
            </button>
            {isExpired && !order.regenerated_into_order_code && (
              <button
                type="button"
                onClick={handleRegenerate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#002761] shadow-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate Order
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dark Navy Order Header */}
      <section className="rounded-2xl bg-gradient-to-br from-[#001B44] via-[#002761] to-[#00398A] text-white p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{order.order_code}</h1>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                isPaid
                  ? 'bg-[#1B8057]/25 border border-[#34D399]/40 text-[#6EE7B7]'
                  : isException
                  ? 'bg-[#D32F2F]/25 border border-[#F87171]/40 text-[#FCA5A5]'
                  : isExpired
                  ? 'bg-white/15 border border-white/25 text-[#E2E8F0]'
                  : 'bg-[#0056D2]/40 border border-[#93C5FD]/40 text-[#DBEAFE]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isPaid
                    ? 'bg-[#34D399]'
                    : isException
                    ? 'bg-[#F87171]'
                    : isExpired
                    ? 'bg-[#CBD5E1]'
                    : 'bg-[#60A5FA]'
                }`}
              />
              {order.order_status}
            </span>
          </div>

          <p className="text-xs text-[#BFDBFE]">
            Created {order.created_at} • Channel: {order.payment_method}
            {order.network ? ` • Network: ${order.network}` : ''}
          </p>
        </div>

        <div className="sm:text-right space-y-1.5">
          <p className="text-2xl sm:text-[28px] font-bold leading-none">
            ${order.final_amount.toFixed(2)} USD
          </p>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
              isPaid
                ? 'bg-[#1B8057]/25 border border-[#34D399]/40 text-[#6EE7B7]'
                : isException
                ? 'bg-[#D32F2F]/25 border border-[#F87171]/40 text-[#FCA5A5]'
                : 'bg-white/15 border border-white/20 text-[#DBEAFE]'
            }`}
          >
            {isPaid ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                {order.payment_method === 'Stablecoin (ERC-20)'
                  ? `${order.final_amount.toFixed(2)} ${tokenUnit} Settled`
                  : 'VietQR Settled'}
              </>
            ) : isException ? (
              `${order.final_amount.toFixed(2)} ${tokenUnit} Expected`
            ) : isExpired ? (
              '15m Window Elapsed'
            ) : (
              `${order.final_amount.toFixed(2)} ${tokenUnit} Payable`
            )}
          </span>
        </div>
      </section>

      {/* Contextual Status Banner OR 4-Step Timeline */}
      {isException ? (
        <section className="rounded-2xl bg-[#FFF5F5] border border-[#FECACA] p-5 flex items-start gap-3.5">
          <AlertCircle className="w-5 h-5 text-[#D32F2F] shrink-0 mt-0.5" />
          <div className="flex-1 space-y-3">
            <div>
              <h2 className="text-base font-bold text-[#B91C1C]">
                Payment Exception — {order.exception_reason || 'REQUIRES REVIEW'}
              </h2>
              <p className="text-sm text-[#991B1B] mt-0.5">
                {order.exception_reason === 'UNDERPAYMENT'
                  ? `Received ${receivedVal.toFixed(2)} ${tokenUnit} of ${order.final_amount.toFixed(2)} ${tokenUnit} expected. This order requires further assistance.`
                  : order.exception_reason === 'WRONG_TOKEN'
                  ? `Received unsupported ERC-20 token instead of expected ${tokenUnit}. Escalate to Technician for recovery assessment.`
                  : `Order flagged for ${order.exception_reason}. Sales may coordinate with the student or escalate to Technician.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleMessageStudent}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#002761] cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#0056D2]" />
                Contact Customer
              </button>
              <button
                type="button"
                onClick={handleEscalateTech}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Escalate to Technician
              </button>
              <button
                type="button"
                onClick={handleRegenerate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate Order
              </button>
              {!order.refund_request && (
                <button
                  type="button"
                  onClick={openExceptionRefundModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B8057] hover:bg-[#156946] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Initiate Exception Refund
                </button>
              )}
            </div>
          </div>
        </section>
      ) : isExpired ? (
        <section className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ClockAlert className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-[#92400E]">Payment Window Expired</h2>
              <p className="text-sm text-[#A16207] mt-0.5">
                No valid payment arrived within the 15-minute checkout window ({order.expires_at}).
                The dedicated address is no longer monitored for new checkout settlement.
              </p>
            </div>
          </div>

          {order.regenerated_into_order_code ? (
            <Link
              to={`/sales/orders/${order.regenerated_into_order_code}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#FCD34D] text-xs font-bold text-[#0056D2] hover:border-[#0056D2] shrink-0"
            >
              Regenerated into {order.regenerated_into_order_code} →
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate Order
            </button>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs">
          <div className="grid sm:grid-cols-4 gap-4 relative">
            {[
              {
                title: 'Order Created',
                sub: `${order.created_at.split(' at ')[1] || '10:00 AM'} • 15m window started`,
                done: completedStep >= 0,
              },
              {
                title: 'Payment Detected',
                sub:
                  completedStep >= 1
                    ? `Exact ${order.final_amount.toFixed(2)} ${tokenUnit} matched`
                    : 'Awaiting ERC-20 transfer',
                done: completedStep >= 1,
              },
              {
                title: '2 Blocks: Provisional',
                sub:
                  completedStep >= 2
                    ? 'Course content unlocked'
                    : 'Provisional unlock at 2 blocks',
                done: completedStep >= 2,
              },
              {
                title: '40 Blocks: Finalized',
                sub: isPaid
                  ? `${order.paid_at?.split('• ')[1] || 'Settled'} • Paid & Certificate unlocked`
                  : isConfirming
                  ? `${order.confirmations ?? 3}/40 confirmations`
                  : 'Pending final settlement',
                done: completedStep >= 3,
              },
            ].map((step, idx) => (
              <div key={idx} className="flex flex-col items-center text-center relative">
                {idx < 3 && (
                  <div
                    className={`hidden sm:block absolute top-4 left-[55%] w-[90%] h-0.5 ${
                      completedStep > idx ? 'bg-[#1B8057]' : 'bg-[#DAE1ED]'
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${
                    step.done
                      ? 'bg-[#1B8057] text-white'
                      : 'bg-[#F1F5F9] border border-[#CBD5E1] text-[#64748B]'
                  }`}
                >
                  {step.done ? <Check className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                </div>
                <p className="text-xs font-bold text-[#002761] mt-2.5">{step.title}</p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    idx === 3 && isPaid ? 'font-semibold text-[#1B8057]' : 'text-[#64748B]'
                  }`}
                >
                  {step.sub}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Body Grid: 8 cols left + 4 cols right */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Exception Information Card (only for Payment Exception) */}
          {isException && (
            <section className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#002761]">Exception Information</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Sales personnel may inspect exceptions and coordinate assistance, but cannot
                  override backend validation.
                </p>
              </div>

              <span className="inline-block px-3 py-1 rounded-lg bg-[#FDECEC] text-[#D32F2F] text-xs font-bold">
                {EXCEPTION_LABELS.find((e) => e.code === order.exception_reason)?.label ??
                  order.exception_reason}
              </span>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-[#DAE1ED] bg-[#F8FAFC] p-4">
                  <p className="text-xs font-medium text-[#64748B]">Expected Amount</p>
                  <p className="text-xl font-bold text-[#002761] mt-1">
                    {order.final_amount.toFixed(2)} {tokenUnit}
                  </p>
                </div>

                <div className="rounded-xl border border-[#DAE1ED] bg-[#F8FAFC] p-4">
                  <p className="text-xs font-medium text-[#64748B]">Received Amount</p>
                  <p className="text-xl font-bold text-[#002761] mt-1">
                    {receivedVal.toFixed(2)}{' '}
                    {order.exception_reason === 'WRONG_TOKEN' ? 'DAI' : tokenUnit}
                  </p>
                </div>

                <div className="rounded-xl border border-[#F87171] bg-[#FFF5F5] p-4">
                  <p className="text-xs font-semibold text-[#D32F2F]">
                    {order.exception_reason === 'WRONG_TOKEN'
                      ? 'Token Mismatch'
                      : 'Outstanding Difference'}
                  </p>
                  <p className="text-xl font-bold text-[#D32F2F] mt-1">
                    {order.exception_reason === 'WRONG_TOKEN'
                      ? 'Unsupported ERC-20'
                      : `${diffVal.toFixed(2)} ${tokenUnit}`}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#002761] mb-2">
                  Supported Backend Exception Types
                </p>
                <div className="flex flex-wrap gap-2">
                  {EXCEPTION_LABELS.map((item) => {
                    const active = item.code === order.exception_reason;
                    return (
                      <span
                        key={item.code}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          active
                            ? 'bg-[#FDECEC] border-[#FECACA] text-[#D32F2F]'
                            : 'bg-white border-[#DAE1ED] text-[#64748B]'
                        }`}
                      >
                        {item.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Purchased Courses Card */}
          <section className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EEF2F7]">
              <h2 className="text-lg font-bold text-[#002761]">Purchased Courses</h2>
            </div>

            <div className="px-6 py-2.5 bg-[#F8FAFC] border-b border-[#EEF2F7] flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#48546E]">
              <span>Course</span>
              <span>Course Price</span>
            </div>

            <div className="p-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 border border-[#DAE1ED]">
                  <CourseThumbnail
                    categoryId={courseRecord?.category_id ?? 1}
                    compact
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0">
                  <Link
                    to={`/sales/courses/${order.course_code}`}
                    className="text-sm font-bold text-[#002761] hover:text-[#0056D2] block truncate"
                  >
                    {order.course_title}
                  </Link>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {order.course_code} • {order.course_category} • Instructor:{' '}
                    <strong className="text-[#334155]">{order.instructor_name}</strong>
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      order.enrollment_status === 'Active'
                        ? 'bg-[#E6F6EF] text-[#1B8057]'
                        : order.enrollment_status === 'Provisional'
                        ? 'bg-[#E3EEFF] text-[#0056D2]'
                        : order.enrollment_status === 'Revoked'
                        ? 'bg-[#FDECEC] text-[#D32F2F]'
                        : 'bg-[#F1F5F9] text-[#64748B]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        order.enrollment_status === 'Active'
                          ? 'bg-[#1B8057]'
                          : order.enrollment_status === 'Provisional'
                          ? 'bg-[#0056D2]'
                          : order.enrollment_status === 'Revoked'
                          ? 'bg-[#D32F2F]'
                          : 'bg-[#64748B]'
                      }`}
                    />
                    Enrollment: {order.enrollment_status}
                  </span>
                </div>
              </div>

              <span className="text-base font-bold text-[#002761] shrink-0">
                ${order.original_amount.toFixed(2)}
              </span>
            </div>
          </section>

          {/* Refund Request History (if exists) */}
          {order.refund_request && (
            <section className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="text-lg font-bold text-[#002761]">Refund Request History</h2>
                  <span className="text-xs text-[#64748B]">
                    Refund Request #{order.refund_request.refund_id}
                  </span>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                    order.refund_request.status === 'Refunded' ||
                    order.refund_request.status === 'Approved'
                      ? 'bg-[#E6F6EF] text-[#1B8057]'
                      : order.refund_request.status === 'Rejected'
                      ? 'bg-[#FDECEC] text-[#D32F2F]'
                      : 'bg-[#FFF4E5] text-[#C86A00]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {order.refund_request.status.replace('_', ' ')}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#64748B]">Requested Amount</p>
                  <p className="font-bold text-[#0056D2] mt-0.5">
                    ${order.refund_request.amount.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Reason</p>
                  <p className="font-bold text-[#002761] mt-0.5">{order.refund_request.reason}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-[#EEF2F7] space-y-2">
                {order.refund_request.destination_address && (
                  <div>
                    <p className="text-xs text-[#64748B]">Refund Destination Wallet / Bank</p>
                    <code className="text-xs font-mono font-bold text-[#002761] break-all">
                      {order.refund_request.destination_address}
                    </code>
                  </div>
                )}
                {order.refund_request.refund_tx_hash && (
                  <div>
                    <p className="text-xs text-[#64748B]">Refund Payout Tx Hash / Reference</p>
                    <code className="text-xs font-mono font-bold text-[#1B8057] break-all">
                      {order.refund_request.refund_tx_hash}
                    </code>
                  </div>
                )}
                <div>
                  <p className="text-xs text-[#64748B]">Staff Note</p>
                  <p className="text-sm text-[#334155] mt-0.5">{order.refund_request.staff_note}</p>
                </div>
              </div>

              {(order.refund_request.status === 'Pending' ||
                order.refund_request.status === 'Under_Review') && (
                <div className="pt-4 border-t border-[#DAE1ED] space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#002761] mb-1">
                      Sales Review Note (sent to Customer &amp; Technician)
                    </label>
                    <input
                      type="text"
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="e.g. Verified eligibility & enrollment progress. Approved for Technician payout."
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={reviewBusy}
                      onClick={() => void handleReviewRefund('Approved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B8057] hover:bg-[#156946] disabled:opacity-60 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve Refund (Send to Tech)
                    </button>
                    <button
                      type="button"
                      disabled={reviewBusy}
                      onClick={() => void handleReviewRefund('Rejected')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#F8C2C2] bg-[#FFF5F5] hover:bg-[#FDECEC] disabled:opacity-60 text-[#D32F2F] text-xs font-bold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject Request
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right Sidebar: Customer Profile + Payment Summary */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Customer Profile */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#002761]">
                {isException ? 'Customer Information' : 'Customer Profile'}
              </h3>
              {order.customer_active && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F6EF] text-[#1B8057] text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1B8057]" />
                  Active
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#E8F1FF] text-[#0056D2] font-bold text-sm flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#002761] truncate">{order.customer_name}</p>
                <p className="text-xs text-[#64748B] truncate">{order.customer_email}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EEF2F7] flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Phone</span>
              <span className="font-bold text-[#002761]">{order.customer_phone}</span>
            </div>

            <div className="rounded-xl bg-[#F3F8FF] border border-[#DCE8FA] py-2.5 px-3 text-center text-xs font-semibold text-[#002761]">
              {order.customer_total_orders} Total Orders •{' '}
              <span className="text-[#0056D2]">
                {order.customer_active_enrollments} Active{' '}
                {order.customer_active_enrollments === 1 ? 'Enrollment' : 'Enrollments'}
              </span>
            </div>
          </div>

          {/* Payment Summary (strict Sales DTO — NO Treasury / Gas / HD Index) */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-3">
            <h3 className="text-base font-bold text-[#002761]">Payment Summary</h3>

            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Original Amount</dt>
                <dd className="font-bold text-[#002761]">${order.original_amount.toFixed(2)}</dd>
              </div>

              {order.promo_code && order.discount_amount > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="text-[#64748B]">Promo Code {order.promo_code}</dt>
                  <dd className="font-bold text-[#1B8057]">-${order.discount_amount.toFixed(2)}</dd>
                </div>
              )}

              <div className="pt-2.5 border-t border-[#EEF2F7] flex items-center justify-between">
                <dt className="text-sm font-bold text-[#002761]">Final Payable Amount</dt>
                <dd className="text-lg font-bold text-[#002761]">
                  ${order.final_amount.toFixed(2)}
                </dd>
              </div>

              <div className="pt-2 border-t border-[#EEF2F7] space-y-2">
                <div className="flex items-center justify-between">
                  <dt className="text-[#64748B]">Payment Method</dt>
                  <dd className="font-bold text-[#002761]">{order.payment_method}</dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="text-[#64748B]">Payment Status</dt>
                  <dd
                    className={`font-bold ${
                      isPaid
                        ? 'text-[#1B8057]'
                        : isException
                        ? 'text-[#D32F2F]'
                        : 'text-[#002761]'
                    }`}
                  >
                    {order.order_status}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="text-[#64748B]">Payment Deadline</dt>
                  <dd className="font-medium text-[#334155]">{order.expires_at}</dd>
                </div>

                {order.paid_at && (
                  <div className="flex items-center justify-between">
                    <dt className="text-[#64748B]">Completion Date</dt>
                    <dd className="font-medium text-[#334155]">{order.paid_at}</dd>
                  </div>
                )}

                {order.regenerated_from_order_code && (
                  <div className="flex items-center justify-between">
                    <dt className="text-[#64748B]">Regenerated From</dt>
                    <dd>
                      <Link
                        to={`/sales/orders/${order.regenerated_from_order_code}`}
                        className="font-bold text-[#0056D2] hover:underline"
                      >
                        {order.regenerated_from_order_code}
                      </Link>
                    </dd>
                  </div>
                )}
              </div>
            </dl>
          </div>
        </aside>
      </div>

      {/* Initiate Exception Refund Modal */}
      {excRefundOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitExceptionRefund}
            className="bg-white rounded-2xl border border-[#DAE1ED] max-w-lg w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#EEF2F7] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#002761]">Initiate Exception Refund</h3>
                <p className="text-xs text-[#64748B]">
                  Order #{order.order_code} • Approves &amp; queues payout for Technician
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExcRefundOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#002761] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1">
                  Refund Amount (USD / {tokenUnit})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={excAmount}
                  onChange={(e) => setExcAmount(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-sm font-bold text-[#002761] focus:outline-none focus:border-[#0056D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1">
                  Customer Sender Wallet (`from_address`)
                </label>
                <input
                  type="text"
                  required
                  value={excDest}
                  onChange={(e) => setExcDest(e.target.value)}
                  placeholder="0x..."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DAE1ED] font-mono text-xs focus:outline-none focus:border-[#0056D2]"
                />
                <p className="text-[11px] text-[#64748B] mt-1">
                  Must match the source address that transferred the funds (`from_address`).
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1">Reason</label>
                <input
                  type="text"
                  required
                  value={excReason}
                  onChange={(e) => setExcReason(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1">Staff Note</label>
                <input
                  type="text"
                  value={excNote}
                  onChange={(e) => setExcNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExcRefundOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#DAE1ED] text-xs font-bold text-[#48546E] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={excBusy}
                className="px-5 py-2 rounded-lg bg-[#1B8057] hover:bg-[#156946] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                {excBusy ? 'Submitting...' : 'Approve & Queue for Technician'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
