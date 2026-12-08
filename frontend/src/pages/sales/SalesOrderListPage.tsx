import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ClockAlert,
  Download,
  Eye,
  ReceiptText,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import type { OrderStatus } from '../../types';

export const SalesOrderListPage: React.FC = () => {
  const { orders, regenerateOrder, exportOrdersCsv } = useSales();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get('status') ?? 'All');
  const [methodFilter, setMethodFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'amount_desc' | 'amount_asc'>('newest');

  useEffect(() => {
    const qParam = searchParams.get('q');
    const stParam = searchParams.get('status');
    if (qParam !== null) setQuery(qParam);
    if (stParam !== null) setStatusFilter(stParam);
  }, [searchParams]);

  const stats = useMemo(
    () => ({
      total: orders.length,
      paid: orders.filter((o) => o.order_status === 'Paid').length,
      pendingOrConfirming: orders.filter(
        (o) => o.order_status === 'Pending Payment' || o.order_status === 'Confirming'
      ).length,
      exceptions: orders.filter((o) => o.order_status === 'Payment Exception').length,
      expired: orders.filter((o) => o.order_status === 'Expired').length,
    }),
    [orders]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = orders.filter((o) => {
      const matchQ =
        !q ||
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q) ||
        o.course_title.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'All' || o.order_status === statusFilter;
      const matchMethod = methodFilter === 'All' || o.payment_method === methodFilter;
      return matchQ && matchStatus && matchMethod;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return a.order_id - b.order_id;
      if (sortBy === 'amount_desc') return b.final_amount - a.final_amount;
      if (sortBy === 'amount_asc') return a.final_amount - b.final_amount;
      return b.order_id - a.order_id; // newest first
    });
  }, [orders, query, statusFilter, methodFilter, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setMethodFilter('All');
    setSortBy('newest');
    setSearchParams({});
  };

  const handleRegenerate = async (orderCode: string) => {
    const created = await regenerateOrder(orderCode);
    if (created) {
      navigate(`/sales/orders/${created.order_code}`);
    }
  };

  const renderStatusPill = (order: (typeof orders)[number]) => {
    const status: OrderStatus = order.order_status;
    if (status === 'Paid') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E6F6EF] text-[#1B8057]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#1B8057]" />
          Paid
        </span>
      );
    }
    if (status === 'Confirming') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E3EEFF] text-[#0056D2]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0056D2]" />
          Confirming ({order.confirmations ?? 3}/40)
        </span>
      );
    }
    if (status === 'Pending Payment') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFF4E5] text-[#C86A00]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F28100]" />
          Pending Payment
        </span>
      );
    }
    if (status === 'Payment Exception') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FDECEC] text-[#D32F2F]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D32F2F]" />
          Exception: {order.exception_reason || 'REVIEW'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F1F5F9] text-[#48546E]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#64748B]" />
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[28px] font-bold text-[#002761] leading-tight">Order Management</h1>
        <p className="text-sm text-[#48546E] mt-1">
          Monitor customer orders, payment statuses, and payment exceptions.
        </p>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Total Orders</span>
            <span className="w-7 h-7 rounded-lg bg-[#E8F1FF] text-[#0056D2] flex items-center justify-center shrink-0">
              <ReceiptText className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 leading-none">{stats.total}</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Paid Orders</span>
            <span className="w-7 h-7 rounded-lg bg-[#E6F6EF] text-[#1B8057] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 leading-none">{stats.paid}</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Pending &amp; Confirming</span>
            <span className="w-7 h-7 rounded-lg bg-[#FFF4E5] text-[#D97706] flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 leading-none">
            {stats.pendingOrConfirming}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Payment Exceptions</span>
            <span className="w-7 h-7 rounded-lg bg-[#FDECEC] text-[#D32F2F] flex items-center justify-center shrink-0">
              <AlertCircle className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 leading-none">{stats.exceptions}</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Expired Orders</span>
            <span className="w-7 h-7 rounded-lg bg-[#F1F5F9] text-[#48546E] flex items-center justify-center shrink-0">
              <ClockAlert className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 leading-none">{stats.expired}</p>
        </div>
      </div>

      {/* Filter Bar & Table */}
      <section className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by Order ID or student..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DAE1ED] text-sm placeholder-[#94A3B8] focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#002761] focus:outline-none focus:border-[#0056D2]"
            >
              <option value="All">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Confirming">Confirming</option>
              <option value="Pending Payment">Pending Payment</option>
              <option value="Payment Exception">Payment Exception</option>
              <option value="Expired">Expired</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#002761] focus:outline-none focus:border-[#0056D2]"
            >
              <option value="All">All Methods</option>
              <option value="Stablecoin (ERC-20)">Stablecoin (ERC-20)</option>
              <option value="VietQR Bank Transfer">VietQR Bank Transfer</option>
            </select>

            <select
              aria-label="Sort orders"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'newest' | 'oldest' | 'amount_desc' | 'amount_asc')
              }
              className="px-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#002761] focus:outline-none focus:border-[#0056D2]"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="amount_desc">Amount: High to Low</option>
              <option value="amount_asc">Amount: Low to High</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetFilters}
              className="px-3.5 py-2 rounded-lg border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#0056D2] cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() =>
                void exportOrdersCsv(filtered, {
                  q: query,
                  status: statusFilter,
                  method: methodFilter,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EEF2F7] text-[11px] font-bold uppercase tracking-wider text-[#48546E]">
                <th className="py-3 px-5 text-center">Order ID</th>
                <th className="py-3 px-4 text-center">Customer</th>
                <th className="py-3 px-4 text-center">Final Payable</th>
                <th className="py-3 px-4 text-center">Payment Method</th>
                <th className="py-3 px-4 text-center">Payment Status</th>
                <th className="py-3 px-4 text-center">Created Date</th>
                <th className="py-3 px-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-[#64748B]">
                    No orders matched your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => {
                  const canRegen =
                    order.order_status === 'Payment Exception' || order.order_status === 'Expired';

                  return (
                    <tr
                      key={order.order_code}
                      className="hover:bg-[#F8FAFF] transition-colors"
                    >
                      <td className="py-3.5 px-5 font-bold text-[#0056D2] whitespace-nowrap text-center">
                        <Link to={`/sales/orders/${order.order_code}`} className="hover:underline">
                          {order.order_code}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#002761] whitespace-nowrap text-center">
                        {order.customer_name}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#002761] whitespace-nowrap text-center">
                        ${order.final_amount.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#48546E] whitespace-nowrap text-center">
                        {order.payment_method}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <div className="inline-flex flex-col items-center gap-1">
                          {renderStatusPill(order)}
                          {order.refund_request && (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                order.refund_request.status === 'Refunded'
                                  ? 'bg-[#E6F6EF] text-[#1B8057]'
                                  : order.refund_request.status === 'Approved'
                                  ? 'bg-[#E3EEFF] text-[#0056D2]'
                                  : order.refund_request.status === 'Rejected'
                                  ? 'bg-[#FDECEC] text-[#D32F2F]'
                                  : 'bg-[#FFF4E5] text-[#B45309]'
                              }`}
                            >
                              {order.refund_request.status === 'Refunded'
                                ? 'Refunded'
                                : `Refund: ${order.refund_request.status.replace('_', ' ')}`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#64748B] whitespace-nowrap text-center">
                        {order.created_at.split(' at ')[0]}
                      </td>
                      <td className="py-3.5 px-5 text-center whitespace-nowrap">
                        {canRegen ? (
                          <div className="inline-flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRegenerate(order.order_code)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-white hover:border-[#0056D2] text-xs font-bold text-[#0056D2] cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Regenerate
                            </button>
                            <Link
                              to={`/sales/orders/${order.order_code}`}
                              title="Inspect Order Details"
                              className="w-8 h-8 rounded-lg border border-[#DAE1ED] bg-white hover:border-[#0056D2] hover:text-[#0056D2] text-[#48546E] inline-flex items-center justify-center"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        ) : (
                          <Link
                            to={`/sales/orders/${order.order_code}`}
                            title="View Order Details"
                            className="w-8 h-8 rounded-lg border border-[#DAE1ED] bg-white hover:border-[#0056D2] hover:text-[#0056D2] text-[#48546E] inline-flex items-center justify-center"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 border-t border-[#EEF2F7] flex items-center justify-between text-xs text-[#64748B]">
          <span>
            Showing 1–{filtered.length} of {orders.length} orders
          </span>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled
              className="px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed"
            >
              Previous
            </button>
            <span className="w-8 h-8 rounded-lg bg-[#E3EEFF] text-[#0056D2] font-bold flex items-center justify-center">
              1
            </span>
            <button
              type="button"
              disabled
              className="px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
