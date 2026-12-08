import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Headphones,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OrderStatusBadge, RefundStatusBadge } from '../../components/common/StatusBadge';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';
import { getExplorerTxUrl, shortenHash } from '../../services/web3Service';

export const OrderDetailPage: React.FC = () => {
  const { orderCode } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    courses,
    paymentMethods,
    getOrderByCode,
    getEnrollmentForCourse,
    getRefundsForOrder,
    submitRefundRequest,
    regenerateOrder,
    openChat,
    showToast,
  } = useApp();

  const order = getOrderByCode(orderCode ?? '');
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(searchParams.get('refund') === '1');
  const [refundReason, setRefundReason] = useState('');
  const [refundDestination, setRefundDestination] = useState(
    order?.transactions?.[0]?.from_address ?? ''
  );
  const [refundError, setRefundError] = useState<string | null>(null);

  if (!order) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Order not found</h1>
        <Link to="/orders" className="text-sm font-semibold text-[#0056D2] hover:underline">
          Back to Order History
        </Link>
      </div>
    );
  }

  const latestTx = order.transactions?.[0];
  const confirmations = latestTx?.confirmations ?? 0;
  const method = paymentMethods.find((m) => m.payment_method_id === order.payment_method_id);
  const existingRefunds = getRefundsForOrder(order.order_id);
  const latestRefund = existingRefunds[0] ?? null;
  const hasActiveOrCompletedRefund = Boolean(
    latestRefund && latestRefund.refund_status !== 'Rejected'
  );

  const createdStr = new Date(order.created_at).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const paidStr = order.paid_at
    ? new Date(order.paid_at).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const milestones = [
    {
      label: 'Order Created',
      sub: new Date(order.created_at).toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      done: true,
    },
    {
      label: 'Deposit Detected',
      sub: latestTx
        ? new Date(latestTx.detected_at).toLocaleString('en-US', {
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'Pending',
      done: Boolean(latestTx) || order.order_status === 'Paid',
    },
    {
      label: 'Provisional Unlock (2/40)',
      sub: confirmations >= 2 || order.order_status === 'Paid' ? 'Unlocked' : 'Awaiting 2 blocks',
      done: (confirmations >= 2 && order.order_status !== 'Payment Exception') || order.order_status === 'Paid',
    },
    {
      label: 'Finalized Paid (40/40)',
      sub: order.paid_at
        ? new Date(order.paid_at).toLocaleString('en-US', {
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'Awaiting finality',
      done: order.order_status === 'Paid',
    },
  ];

  const handleCopyWallet = async () => {
    if (!order.hd_wallet) return;
    try {
      await navigator.clipboard.writeText(order.hd_wallet.wallet_address);
      setCopiedWallet(true);
      showToast('HD Wallet address copied!', 'success');
      setTimeout(() => setCopiedWallet(false), 1800);
    } catch {
      showToast('Unable to copy automatically.', 'warning');
    }
  };

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRefundError(null);
    const res = await submitRefundRequest({
      orderId: order.order_id,
      reason: refundReason,
      destinationAddress: refundDestination,
    });
    if (!res.ok) {
      setRefundError(res.error ?? 'Could not submit refund request.');
      return;
    }
    setRefundModalOpen(false);
    setRefundReason('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0056D2] hover:underline mb-3"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Order History
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#DAE1ED]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold text-[#002761]">Order #{order.order_code}</h1>
            <OrderStatusBadge
              status={order.order_status}
              confirmations={confirmations}
              exceptionReason={latestTx?.exception_reason}
            />
            {latestRefund && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                  latestRefund.refund_status === 'Refunded'
                    ? 'bg-[#E6F6EF] border-[#B2E3CE] text-[#1B8057]'
                    : latestRefund.refund_status === 'Approved'
                    ? 'bg-[#E3EEFF] border-[#BDD7FF] text-[#0056D2]'
                    : latestRefund.refund_status === 'Rejected'
                    ? 'bg-[#FDECEC] border-[#F8C2C2] text-[#D32F2F]'
                    : 'bg-[#FFF4E5] border-[#FCD9A8] text-[#B45309]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {latestRefund.refund_status === 'Refunded'
                  ? 'Refunded'
                  : latestRefund.refund_status === 'Approved'
                  ? 'Refund Approved (Payout Queued)'
                  : latestRefund.refund_status === 'Rejected'
                  ? 'Refund Declined'
                  : `Refund ${latestRefund.refund_status.replace('_', ' ')}`}
              </span>
            )}
          </div>
          <p className="text-sm text-[#48546E] mt-1.5">
            Placed on {createdStr}
            {paidStr ? ` • Finalized at ${paidStr}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {order.order_status === 'Paid' && !hasActiveOrCompletedRefund && (
            <button
              type="button"
              onClick={() => setRefundModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#F8C2C2] text-[#D32F2F] hover:bg-[#FDECEC] text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Request Refund
            </button>
          )}

          {(order.order_status === 'Pending Payment' || order.order_status === 'Confirming') && (
            <Link
              to={`/payment/${order.order_code}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-semibold"
            >
              Open Live Payment Page
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}

          {(order.order_status === 'Expired' || order.order_status === 'Cancelled') && (
            <button
              type="button"
              onClick={async () => {
                const regenerated = await regenerateOrder(order.order_code);
                if (regenerated) navigate(`/payment/${regenerated.order_code}`);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-semibold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Regenerate Order
            </button>
          )}
        </div>
      </div>

      {/* Main Split Content */}
      <div className="mt-7 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Active Refund Status Banner */}
          {latestRefund && (
            <div
              className={`rounded-2xl border p-5 flex items-start gap-3 ${
                latestRefund.refund_status === 'Refunded'
                  ? 'bg-[#E6F6EF] border-[#B2E3CE]'
                  : latestRefund.refund_status === 'Approved'
                  ? 'bg-[#E3EEFF] border-[#BDD7FF]'
                  : latestRefund.refund_status === 'Rejected'
                  ? 'bg-[#FDECEC] border-[#F8C2C2]'
                  : 'bg-[#FFF8EB] border-[#FCD9A8]'
              }`}
            >
              <RotateCcw
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  latestRefund.refund_status === 'Refunded'
                    ? 'text-[#1B8057]'
                    : latestRefund.refund_status === 'Approved'
                    ? 'text-[#0056D2]'
                    : latestRefund.refund_status === 'Rejected'
                    ? 'text-[#D32F2F]'
                    : 'text-[#D97706]'
                }`}
              />
              <div className="space-y-1 text-sm">
                <p className="font-bold text-[#002761]">
                  {latestRefund.refund_status === 'Refunded'
                    ? `Refund Completed — $${latestRefund.refund_amount.toFixed(2)}`
                    : latestRefund.refund_status === 'Approved'
                    ? `Refund Approved — Payout in Progress ($${latestRefund.refund_amount.toFixed(2)})`
                    : latestRefund.refund_status === 'Rejected'
                    ? 'Refund Request Declined'
                    : `Refund Request ${latestRefund.refund_status.replace('_', ' ')} — $${latestRefund.refund_amount.toFixed(2)}`}
                </p>
                <p className="text-xs text-[#48546E]">
                  {latestRefund.refund_status === 'Refunded'
                    ? `Funds have been sent to ${latestRefund.destination_address}. Course access for this order has been revoked.`
                    : latestRefund.refund_status === 'Approved'
                    ? `Approved by Sales. Our Technician team is processing the transfer to ${latestRefund.destination_address}.`
                    : latestRefund.refund_status === 'Rejected'
                    ? latestRefund.admin_note || 'Your refund request did not meet refund policy criteria.'
                    : `Destination: ${latestRefund.destination_address} • Awaiting review by our Sales team.`}
                </p>
                {latestRefund.refund_tx_hash && (
                  <p className="text-xs font-mono font-bold text-[#1B8057] pt-1 break-all">
                    Refund TxHash: {latestRefund.refund_tx_hash}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Payment Exception Callout */}
          {order.order_status === 'Payment Exception' && latestTx && (
            <div className="rounded-2xl bg-[#FDECEC] border border-[#F8C2C2] p-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#D32F2F] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-base font-bold text-[#991B1B]">
                  Payment Exception: {latestTx.exception_reason}
                </p>
                <p className="text-sm text-[#B91C1C]">
                  Received {latestTx.amount_received.toFixed(2)}{' '}
                  {order.hd_wallet?.token_symbol ?? 'USDC'} instead of expected{' '}
                  {order.final_amount.toFixed(2)} {order.hd_wallet?.token_symbol ?? 'USDC'}. Please
                  contact Live Support with TxHash {shortenHash(latestTx.tx_hash)} for reconciliation.
                </p>
              </div>
            </div>
          )}

          {/* Order Status Timeline */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-[#002761]">Order Status Timeline</h2>
              {order.order_status === 'Paid' && (
                <span className="text-xs font-semibold text-[#1B8057]">
                  All 4 milestones completed
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 relative">
              {milestones.map((m, idx) => (
                <div key={idx} className="flex flex-col items-center text-center relative">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 z-10 ${
                      m.done
                        ? 'bg-[#1B8057] text-white'
                        : 'bg-[#E3EEFF] text-[#48546E] border border-[#BDD7FF]'
                    }`}
                  >
                    {m.done ? <Check className="w-4 h-4" /> : <span className="text-xs font-bold">{idx + 1}</span>}
                  </div>
                  <p className="text-xs font-bold text-[#002761]">{m.label}</p>
                  <p className="text-[11px] text-[#757575] mt-0.5">{m.sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Purchased Courses */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-4">
            <h2 className="text-base font-bold text-[#002761]">
              Purchased Courses ({order.items.length})
            </h2>

            <div className="space-y-3">
              {order.items.map((item) => {
                const course = courses.find((c) => c.course_id === item.course_id);
                if (!course) return null;
                const enrollment = getEnrollmentForCourse(course.course_id);
                return (
                  <div
                    key={item.order_item_id}
                    className="rounded-xl border border-[#DAE1ED] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-14 rounded-lg overflow-hidden shrink-0">
                        <CourseThumbnail
                          categoryId={course.category_id}
                          className="w-full h-full"
                          compact
                        />
                      </div>
                      <div>
                        <Link
                          to={`/courses/${course.course_code}`}
                          className="text-base font-bold text-[#0056D2] hover:underline"
                        >
                          {course.title}
                        </Link>
                        <p className="text-xs text-[#757575] mt-0.5">
                          {course.instructor_name} • {course.difficulty_level} •{' '}
                          {course.total_hours} Hours
                        </p>
                        {enrollment && enrollment.access_status === 'Active' && (
                          <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-[#E6F6EF] text-[#1B8057] text-[11px] font-semibold">
                            ● Active • Certificate Unlocked
                          </span>
                        )}
                        {enrollment && enrollment.access_status === 'Provisional' && (
                          <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-[#E3EEFF] text-[#0056D2] text-[11px] font-semibold">
                            ● Provisional • Lectures Unlocked
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <span className="text-lg font-bold text-[#002761]">
                        ${item.unit_price.toFixed(2)}
                      </span>
                      <Link
                        to={
                          enrollment && enrollment.access_status !== 'Revoked'
                            ? `/learn/${course.course_code}`
                            : `/courses/${course.course_code}`
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] hover:underline"
                      >
                        Go to Course
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* On-Chain Settlement Details */}
          {order.hd_wallet && (
            <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#002761]">On-Chain Settlement Details</h2>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E3EEFF] text-[#0056D2] text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  BIP44 Verified (Index #{order.hd_wallet.derivation_index})
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-5 text-sm">
                <div>
                  <p className="text-xs text-[#757575] mb-1">Network &amp; Token</p>
                  <p className="font-bold text-[#002761]">
                    {order.hd_wallet.network} (Testnet) • {order.hd_wallet.token_symbol} (ERC-20)
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#757575] mb-1">Amount Received</p>
                  {latestTx ? (
                    <p
                      className={`font-bold flex items-center gap-1.5 ${
                        latestTx.exception_reason ? 'text-[#D32F2F]' : 'text-[#1B8057]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {latestTx.amount_received.toFixed(2)} {order.hd_wallet.token_symbol} (
                      {latestTx.exception_reason ? latestTx.exception_reason : 'Exact Match'})
                    </p>
                  ) : (
                    <p className="font-semibold text-[#757575]">Awaiting deposit</p>
                  )}
                </div>

                <div>
                  <p className="text-xs text-[#757575] mb-1">Assigned HD Wallet</p>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#DAE1ED] font-mono text-xs text-[#002761] truncate flex-1">
                      {order.hd_wallet.wallet_address}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyWallet}
                      className="p-2 rounded-lg border border-[#DAE1ED] hover:border-[#0056D2] text-[#0056D2] cursor-pointer"
                      title="Copy HD wallet address"
                    >
                      {copiedWallet ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-[#757575] mb-1">Sender Wallet (From)</p>
                  <div className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#DAE1ED] font-mono text-xs text-[#002761] truncate">
                    {latestTx?.from_address ?? '—'}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-[#757575] mb-1">Block &amp; Confirmations</p>
                  <p className="font-bold text-[#002761]">
                    {latestTx
                      ? `Block #${latestTx.block_number} • ${latestTx.confirmations} / 40 Confirmations${
                          latestTx.confirmations >= 40 ? ' (Finalized)' : ''
                        }`
                      : 'Not yet detected'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#757575] mb-1">Transaction Hash (TxHash)</p>
                  {latestTx ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#DAE1ED] font-mono text-xs text-[#002761]">
                        {shortenHash(latestTx.tx_hash, 12, 6)}
                      </span>
                      <a
                        href={getExplorerTxUrl(latestTx.tx_hash, order.hd_wallet.network)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] hover:underline"
                      >
                        Verify on Sepolia Etherscan
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ) : (
                    <span className="text-xs text-[#757575]">—</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Refund Request History (FR_C_031) */}
          {existingRefunds.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-4">
              <h2 className="text-base font-bold text-[#002761]">
                Refund Requests ({existingRefunds.length})
              </h2>
              <div className="space-y-3">
                {existingRefunds.map((ref) => (
                  <div
                    key={ref.refund_id}
                    className="rounded-xl border border-[#DAE1ED] p-4 bg-[#FAFCFF] space-y-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#002761]">
                        Refund #{ref.refund_id} — ${ref.refund_amount.toFixed(2)}
                      </span>
                      <RefundStatusBadge status={ref.refund_status} />
                    </div>
                    <p className="text-xs text-[#48546E]">
                      <strong>Reason:</strong> {ref.reason}
                    </p>
                    {ref.destination_address && (
                      <p className="text-xs text-[#48546E] font-mono truncate">
                        <strong>Payout Destination:</strong> {ref.destination_address}
                      </p>
                    )}
                    {ref.admin_note && (
                      <p className="text-xs text-[#757575]">
                        <strong>Staff Note:</strong> {ref.admin_note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Payment Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-5">
            <h2 className="text-xl font-bold text-[#002761]">Payment Summary</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#757575]">Order ID</span>
                <span className="font-bold text-[#002761]">{order.order_code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#757575]">Payment Channel</span>
                <span className="font-bold text-[#002761]">
                  {order.hd_wallet
                    ? `Stablecoin (${order.hd_wallet.token_symbol} • ERC-20)`
                    : method?.method_name ?? 'VietQR'}
                </span>
              </div>
              {order.hd_wallet && (
                <div className="flex justify-between">
                  <span className="text-[#757575]">Network</span>
                  <span className="font-bold text-[#002761]">{order.hd_wallet.network}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#EEF2F7]">
                <span className="text-[#48546E]">Subtotal</span>
                <span className="font-bold text-[#002761]">${order.total_amount_usd.toFixed(2)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-[#1B8057] font-semibold">
                  <span>Promo Code ({order.promo_code_label ?? 'PROMO'})</span>
                  <span>-${order.discount_amount.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#DAE1ED] flex items-baseline justify-between">
              <span className="text-base font-bold text-[#002761]">Total Paid</span>
              <div className="text-right">
                <p className="text-2xl font-bold text-[#0056D2]">
                  {order.hd_wallet
                    ? `${order.final_amount.toFixed(2)} ${order.hd_wallet.token_symbol}`
                    : `$${order.final_amount.toFixed(2)} USD`}
                </p>
                {order.hd_wallet && (
                  <p className="text-xs text-[#757575]">≈ ${order.final_amount.toFixed(2)} USD</p>
                )}
              </div>
            </div>

            {/* Need Billing Assistance Box */}
            <div className="rounded-xl bg-[#F3F8FF] border border-[#D4E5FF] p-4 space-y-3">
              <div>
                <p className="text-sm font-bold text-[#002761]">Need Billing Assistance?</p>
                <p className="text-xs text-[#48546E] mt-0.5">
                  Questions about your on-chain receipt or refund eligibility?
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  openChat(
                    order.order_code,
                    `Discussing: Order #${order.order_code} (${order.order_status})`
                  )
                }
                className="w-full py-2.5 rounded-lg bg-white border border-[#0056D2] text-[#0056D2] hover:bg-[#0056D2] hover:text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Headphones className="w-4 h-4" />
                Contact Live Support
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Refund Request Modal (FR_C_031) */}
      {refundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002761]/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-[#DAE1ED] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DAE1ED] flex items-center justify-between bg-[#F3F8FF]">
              <h3 className="text-lg font-bold text-[#002761]">
                Request Refund — #{order.order_code}
              </h3>
              <button
                type="button"
                onClick={() => setRefundModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white text-[#48546E] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRefundSubmit} className="p-6 space-y-4">
              <div className="rounded-xl bg-[#E6F6EF] border border-[#B2E3CE] p-3 text-xs text-[#1B8057]">
                Eligible: Order has reached 40-block finality (Paid). Maximum refundable amount:{' '}
                <strong>${order.final_amount.toFixed(2)}</strong>.
              </div>

              {refundError && (
                <div className="rounded-lg bg-[#FDECEC] border border-[#F8C2C2] px-3 py-2 text-xs text-[#D32F2F] font-semibold">
                  {refundError}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-[#002761] mb-1.5">
                  Reason for Refund
                </label>
                <textarea
                  rows={3}
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Describe why you are requesting a refund..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#002761] mb-1.5">
                  {order.hd_wallet
                    ? 'Destination Ethereum Wallet Address (0x...)'
                    : 'Destination Bank Account Details'}
                </label>
                <input
                  type="text"
                  required
                  value={refundDestination}
                  onChange={(e) => setRefundDestination(e.target.value)}
                  placeholder={
                    order.hd_wallet
                      ? '0x...'
                      : 'Bank Name - Account Number - Account Holder'
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm font-mono focus:outline-none focus:border-[#0056D2]"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRefundModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#DAE1ED] text-sm font-semibold text-[#48546E] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-sm font-semibold cursor-pointer"
                >
                  Submit Refund Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
