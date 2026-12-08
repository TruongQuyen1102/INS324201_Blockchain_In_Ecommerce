import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Lock,
  ReceiptText,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import type { OrderStatus } from '../../types';

export const OrderHistoryPage: React.FC = () => {
  const {
    currentUser,
    courses,
    userOrders,
    getRefundsForOrder,
    cancelOrder,
    regenerateOrder,
  } = useApp();

  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [search, setSearch] = useState('');

  if (!currentUser) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-20 text-center">
        <ReceiptText className="w-12 h-12 text-[#0056D2] mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Sign in to view Order History</h1>
        <Link
          to="/signin"
          className="inline-flex px-6 py-2.5 rounded-lg bg-[#0056D2] text-white font-semibold text-sm mt-3"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const counts = useMemo(() => {
    const c = {
      ALL: userOrders.length,
      'Pending Payment': 0,
      Confirming: 0,
      Paid: 0,
      Expired: 0,
      'Payment Exception': 0,
    };
    userOrders.forEach((o) => {
      if (o.order_status in c) {
        c[o.order_status as keyof typeof c] += 1;
      }
    });
    return c;
  }, [userOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return userOrders.filter((o) => {
      if (statusFilter !== 'ALL' && o.order_status !== statusFilter) return false;
      if (q) {
        const matchCode = o.order_code.toLowerCase().includes(q);
        const matchCourse = o.items.some((item) => {
          const crs = courses.find((c) => c.course_id === item.course_id);
          return crs?.title.toLowerCase().includes(q);
        });
        if (!matchCode && !matchCourse) return false;
      }
      return true;
    });
  }, [userOrders, statusFilter, search, courses]);

  const handleRegenerate = async (orderCode: string) => {
    const newOrder = await regenerateOrder(orderCode);
    if (newOrder) navigate(`/payment/${newOrder.order_code}`);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#DAE1ED]">
        <h1 className="text-3xl font-bold text-[#002761]">Order History</h1>
        <p className="text-sm text-[#48546E] mt-1">
          Track your course purchases, on-chain confirmations, and payment receipts
        </p>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mt-6 mb-7">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'ALL', label: `All Orders (${counts.ALL})` },
              { key: 'Pending Payment', label: `Pending Payment (${counts['Pending Payment']})` },
              { key: 'Confirming', label: `Confirming (${counts.Confirming})` },
              { key: 'Paid', label: `Paid (${counts.Paid})` },
              { key: 'Expired', label: `Expired (${counts.Expired})` },
              {
                key: 'Payment Exception',
                label: `Payment Exception (${counts['Payment Exception']})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-[#002761] text-white'
                  : 'bg-white border border-[#DAE1ED] text-[#48546E] hover:border-[#0056D2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#757575] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID or course..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm focus:outline-none focus:border-[#0056D2]"
          />
        </div>
      </div>

      {/* Order Cards List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-14 text-center shadow-card">
          <ReceiptText className="w-10 h-10 text-[#94A3B8] mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#002761]">No orders found</h2>
          <p className="text-sm text-[#757575] mt-1">
            No orders match the selected status filter or search query.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const latestTx = order.transactions?.[0];
            const confirmations = latestTx?.confirmations ?? 0;
            const isException = order.order_status === 'Payment Exception';
            const latestRefund = getRefundsForOrder(order.order_id)[0] ?? null;
            const courseList = order.items
              .map((i) => courses.find((c) => c.course_id === i.course_id))
              .filter((c): c is NonNullable<typeof c> => Boolean(c));

            const dateStr = new Date(order.created_at).toLocaleString('en-US', {
              month: 'short',
              day: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            const remainingMins = Math.max(
              0,
              Math.floor((new Date(order.expires_at).getTime() - Date.now()) / 60000)
            );

            return (
              <div
                key={order.order_id}
                className={`bg-white rounded-2xl border p-5 shadow-card transition-all ${
                  isException ? 'border-[#F5A8A8] bg-[#FFFDFD]' : 'border-[#DAE1ED]'
                }`}
              >
                {/* Top Meta Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EEF2F7]">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#48546E]">
                    <span className="font-bold text-sm text-[#002761]">#{order.order_code}</span>
                    <span>•</span>
                    <span>{dateStr}</span>
                    <span>•</span>
                    <span className="font-semibold text-[#002761]">
                      {order.hd_wallet
                        ? `Stablecoin (${order.hd_wallet.token_symbol} • ${order.hd_wallet.network})`
                        : 'VietQR Bank Transfer'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <OrderStatusBadge
                      status={order.order_status}
                      confirmations={confirmations}
                      exceptionReason={latestTx?.exception_reason}
                      remainingLabel={
                        order.order_status === 'Pending Payment' && remainingMins > 0
                          ? `${remainingMins}m left`
                          : undefined
                      }
                    />
                    {latestRefund && (
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                          latestRefund.refund_status === 'Refunded'
                            ? 'bg-[#E6F6EF] text-[#1B8057]'
                            : latestRefund.refund_status === 'Approved'
                            ? 'bg-[#E3EEFF] text-[#0056D2]'
                            : latestRefund.refund_status === 'Rejected'
                            ? 'bg-[#FDECEC] text-[#D32F2F]'
                            : 'bg-[#FFF4E5] text-[#B45309]'
                        }`}
                      >
                        {latestRefund.refund_status === 'Refunded'
                          ? 'Refunded'
                          : `Refund: ${latestRefund.refund_status.replace('_', ' ')}`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom Content & Action Row */}
                <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="min-w-0">
                    {/* Clickable course links (FR_C_041) */}
                    <div className="flex flex-wrap items-center gap-1.5 text-base font-bold text-[#0056D2]">
                      {courseList.map((c, idx) => (
                        <React.Fragment key={c.course_id}>
                          <Link to={`/courses/${c.course_code}`} className="hover:underline">
                            {c.title}
                          </Link>
                          {idx < courseList.length - 1 && (
                            <span className="text-[#757575]">,</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    {/* Contextual subline */}
                    {order.order_status === 'Confirming' && (
                      <p className="text-xs font-semibold text-[#1B8057] mt-1.5 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        Provisional access unlocked • Cancellation locked until 40 blocks
                      </p>
                    )}
                    {order.order_status === 'Pending Payment' && (
                      <p className="text-xs text-[#757575] mt-1.5">
                        15-minute BIP44 payment window active
                      </p>
                    )}
                    {order.order_status === 'Paid' && (
                      <p className="text-xs text-[#757575] mt-1.5">
                        Finality reached • Certificate &amp; full access enabled
                      </p>
                    )}
                    {order.order_status === 'Payment Exception' && latestTx && (
                      <p className="text-xs font-semibold text-[#D32F2F] mt-1.5 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Received {latestTx.amount_received.toFixed(2)} /{' '}
                        {order.final_amount.toFixed(2)} {order.hd_wallet?.token_symbol ?? 'USDC'}{' '}
                        on-chain
                      </p>
                    )}
                    {order.order_status === 'Expired' && (
                      <p className="text-xs text-[#757575] mt-1.5">
                        No on-chain transfer detected within 15 minutes
                      </p>
                    )}
                    {order.order_status === 'Cancelled' && (
                      <p className="text-xs text-[#757575] mt-1.5">
                        Order cancelled before payment detection
                      </p>
                    )}
                  </div>

                  {/* Right Amount + Buttons */}
                  <div className="flex flex-wrap items-center gap-4 shrink-0">
                    <div className="text-left md:text-right">
                      <p className="text-lg font-bold text-[#002761]">
                        {order.hd_wallet
                          ? `${order.final_amount.toFixed(2)} ${order.hd_wallet.token_symbol}`
                          : `$${order.final_amount.toFixed(2)} USD`}
                      </p>
                      <p className="text-xs text-[#757575]">
                        ≈ ${order.final_amount.toFixed(2)} USD
                        {isException && latestTx?.exception_reason === 'UNDERPAYMENT' && (
                          <span className="text-[#D32F2F] font-semibold">
                            {' '}
                            • {(order.final_amount - latestTx.amount_received).toFixed(2)} short
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {order.order_status === 'Confirming' && (
                        <Link
                          to={`/payment/${order.order_code}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-semibold"
                        >
                          Track Confirmations
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}

                      {order.order_status === 'Pending Payment' && (
                        <>
                          <Link
                            to={`/payment/${order.order_code}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-semibold"
                          >
                            Complete Payment
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => cancelOrder(order.order_code)}
                            className="px-3.5 py-2 rounded-lg border border-[#F8C2C2] text-[#D32F2F] hover:bg-[#FDECEC] text-xs font-semibold cursor-pointer"
                          >
                            Cancel Order
                          </button>
                        </>
                      )}

                      {order.order_status === 'Paid' && (
                        <>
                          <Link
                            to={`/orders/${order.order_code}`}
                            className="px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-[#002761] hover:border-[#0056D2] text-xs font-semibold"
                          >
                            View Order Detail
                          </Link>
                          <Link
                            to={`/orders/${order.order_code}?refund=1`}
                            className="px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-[#48546E] hover:border-[#D32F2F] hover:text-[#D32F2F] text-xs font-semibold"
                          >
                            Request Refund
                          </Link>
                        </>
                      )}

                      {order.order_status === 'Payment Exception' && (
                        <Link
                          to={`/orders/${order.order_code}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-semibold"
                        >
                          View Details
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}

                      {(order.order_status === 'Expired' || order.order_status === 'Cancelled') && (
                        <>
                          <Link
                            to={`/orders/${order.order_code}`}
                            className="px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-[#002761] hover:border-[#0056D2] text-xs font-semibold"
                          >
                            View Details
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleRegenerate(order.order_code)}
                            className="px-3.5 py-2 rounded-lg border border-[#0056D2] text-[#0056D2] hover:bg-[#0056D2] hover:text-white text-xs font-semibold cursor-pointer"
                          >
                            Regenerate Order
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
