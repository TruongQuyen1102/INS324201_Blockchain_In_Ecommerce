import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import type { OrderStatus } from '../../types';

type PeriodTab = 'Weekly' | 'Monthly' | 'Quarterly';

const STATUS_BADGE: Record<
  OrderStatus,
  { bg: string; text: string; dot: string }
> = {
  Paid: { bg: 'bg-[#E6F6EF]', text: 'text-[#1B8057]', dot: 'bg-[#1B8057]' },
  Confirming: { bg: 'bg-[#E3EEFF]', text: 'text-[#0056D2]', dot: 'bg-[#0056D2]' },
  'Pending Payment': { bg: 'bg-[#FFF4E5]', text: 'text-[#C86A00]', dot: 'bg-[#F28100]' },
  'Payment Exception': { bg: 'bg-[#FDECEC]', text: 'text-[#D32F2F]', dot: 'bg-[#D32F2F]' },
  Expired: { bg: 'bg-[#F1F5F9]', text: 'text-[#48546E]', dot: 'bg-[#64748B]' },
  Cancelled: { bg: 'bg-[#F1F5F9]', text: 'text-[#64748B]', dot: 'bg-[#94A3B8]' },
};

export const SalesDashboardPage: React.FC = () => {
  const { orders, courses, exportOrdersCsv } = useSales();

  const [period, setPeriod] = useState<PeriodTab>('Weekly');
  const [rangeOption, setRangeOption] = useState('Dec 1 – Dec 7, 2026');
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);

  const paidOrders = useMemo(
    () => orders.filter((o) => o.order_status === 'Paid'),
    [orders]
  );

  const grossPaidValue = useMemo(
    () => paidOrders.reduce((sum, o) => sum + o.final_amount, 0),
    [paidOrders]
  );

  const exceptionCount = useMemo(
    () => orders.filter((o) => o.order_status === 'Payment Exception').length,
    [orders]
  );

  const pendingRefundCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.refund_request &&
          (o.refund_request.status === 'Pending' || o.refund_request.status === 'Under_Review')
      ).length,
    [orders]
  );

  // Payment channel split
  const stablecoinCount = useMemo(
    () => orders.filter((o) => o.payment_method === 'Stablecoin (ERC-20)').length,
    [orders]
  );
  const vietQrCount = orders.length - stablecoinCount;
  const stablecoinPct = orders.length ? Math.round((stablecoinCount / orders.length) * 100) : 0;
  const vietQrPct = orders.length ? 100 - stablecoinPct : 0;

  // Revenue by Course (Paid orders only)
  const revenueByCourse = useMemo(() => {
    const map = new Map<
      string,
      { courseCode: string; title: string; orders: number; revenue: number }
    >();
    paidOrders.forEach((o) => {
      const existing = map.get(o.course_code);
      if (existing) {
        existing.orders += 1;
        existing.revenue += o.final_amount;
      } else {
        map.set(o.course_code, {
          courseCode: o.course_code,
          title: o.course_title,
          orders: 1,
          revenue: o.final_amount,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [paidOrders]);

  const maxCourseRev = revenueByCourse[0]?.revenue || 1;

  // Order status counts
  const statusBreakdown: { status: OrderStatus; count: number }[] = useMemo(() => {
    const statuses: OrderStatus[] = [
      'Paid',
      'Confirming',
      'Pending Payment',
      'Payment Exception',
      'Expired',
    ];
    return statuses.map((s) => ({
      status: s,
      count: orders.filter((o) => o.order_status === s).length,
    }));
  }, [orders]);

  // Chart data by period (anchored to real paid orders without inventing fake history)
  const chartData = useMemo(() => {
    if (period === 'Weekly') {
      return [
        { label: 'Dec 1', value: 0, orders: 0 },
        { label: 'Dec 2', value: 0, orders: 0 },
        { label: 'Dec 3', value: 0, orders: 0 },
        { label: 'Dec 4', value: grossPaidValue, orders: paidOrders.length, highlight: true },
        { label: 'Dec 5', value: 0, orders: 0 },
        { label: 'Dec 6', value: 0, orders: 0 },
        { label: 'Dec 7', value: 0, orders: 0 },
      ];
    }
    if (period === 'Monthly') {
      return [
        { label: 'Wk 1', value: grossPaidValue, orders: paidOrders.length, highlight: true },
        { label: 'Wk 2', value: 0, orders: 0 },
        { label: 'Wk 3', value: 0, orders: 0 },
        { label: 'Wk 4', value: 0, orders: 0 },
      ];
    }
    return [
      { label: 'Oct', value: 0, orders: 0 },
      { label: 'Nov', value: 0, orders: 0 },
      { label: 'Dec', value: grossPaidValue, orders: paidOrders.length, highlight: true },
    ];
  }, [period, grossPaidValue, paidOrders.length]);

  const maxY = Math.max(300, Math.ceil(grossPaidValue / 100) * 100);
  const yTicks = [maxY, Math.round((maxY * 2) / 3), Math.round(maxY / 3), 0];

  // SVG Donut geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const stablecoinArc = (stablecoinPct / 100) * circumference;
  const vietQrArc = (vietQrPct / 100) * circumference;

  const handlePeriodChange = (p: PeriodTab) => {
    setPeriod(p);
    if (p === 'Weekly') setRangeOption('Dec 1 – Dec 7, 2026');
    else if (p === 'Monthly') setRangeOption('December 2026');
    else setRangeOption('Q4 2026 (Oct – Dec)');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#002761] leading-tight">Sales Dashboard</h1>
          <p className="text-sm text-[#48546E] mt-1">
            Monitor revenue, course performance, and customer orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportOrdersCsv(orders)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] hover:text-[#0056D2] text-xs font-bold text-[#002761] shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV / Excel
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Gross Paid Order Value</span>
            <span className="w-8 h-8 rounded-lg bg-[#E8F1FF] text-[#0056D2] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[28px] font-bold text-[#002761] leading-none">
              ${grossPaidValue.toFixed(2)}
            </p>
            <p className="text-xs text-[#64748B] mt-2">{paidOrders.length} finalized Paid orders</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Total Orders</span>
            <span className="w-8 h-8 rounded-lg bg-[#E8F1FF] text-[#0056D2] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[28px] font-bold text-[#002761] leading-none">{orders.length}</p>
            <p className="text-xs text-[#64748B] mt-2">Stablecoin &amp; VietQR</p>
            {exceptionCount > 0 && (
              <p className="text-xs font-semibold text-[#D32F2F] mt-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D32F2F]" />
                {exceptionCount} Payment Exceptions
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Paid Orders</span>
            <span className="w-8 h-8 rounded-lg bg-[#E6F6EF] text-[#1B8057] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[28px] font-bold text-[#002761] leading-none">
              {paidOrders.length}
            </p>
            <p className="text-xs text-[#64748B] mt-2">Confirmed &amp; settled</p>
            {pendingRefundCount > 0 && (
              <p className="text-xs font-semibold text-[#D97706] mt-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F28100]" />
                {pendingRefundCount} Pending Refunds
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#48546E]">Total Courses</span>
            <span className="w-8 h-8 rounded-lg bg-[#E8F1FF] text-[#0056D2] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[28px] font-bold text-[#002761] leading-none">{courses.length}</p>
            <p className="text-xs text-[#64748B] mt-2">Active catalog records</p>
          </div>
        </div>
      </div>

      {/* Row 2: Revenue Overview (8 cols) + Share of All Orders (4 cols) */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Revenue Overview Bar Chart */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs flex flex-col">
          <div>
            <h2 className="text-lg font-bold text-[#002761]">Revenue Overview</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Finalized Paid orders in USD (excludes Pending, Confirming, Expired, and Exceptions)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-4">
            <div className="inline-flex items-center rounded-xl bg-[#F3F6FB] border border-[#DAE1ED] p-1">
              {(['Weekly', 'Monthly', 'Quarterly'] as PeriodTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handlePeriodChange(tab)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    period === tab
                      ? 'bg-white text-[#0056D2] shadow-xs'
                      : 'text-[#48546E] hover:text-[#002761]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative inline-flex items-center">
              <Calendar className="w-3.5 h-3.5 text-[#64748B] absolute left-3 pointer-events-none" />
              <select
                value={rangeOption}
                onChange={(e) => setRangeOption(e.target.value)}
                className="pl-8 pr-7 py-1.5 rounded-lg border border-[#DAE1ED] bg-white text-xs font-semibold text-[#002761] focus:outline-none focus:border-[#0056D2]"
              >
                {period === 'Weekly' && (
                  <>
                    <option value="Dec 1 – Dec 7, 2026">Dec 1 – Dec 7, 2026</option>
                    <option value="Nov 24 – Nov 30, 2026">Nov 24 – Nov 30, 2026</option>
                  </>
                )}
                {period === 'Monthly' && (
                  <>
                    <option value="December 2026">December 2026</option>
                    <option value="November 2026">November 2026</option>
                  </>
                )}
                {period === 'Quarterly' && (
                  <option value="Q4 2026 (Oct – Dec)">Q4 2026 (Oct – Dec)</option>
                )}
              </select>
            </div>
          </div>

          {/* Chart Canvas */}
          <div className="mt-6 flex-1 flex flex-col justify-end">
            <div className="relative h-56 flex items-end gap-2 pl-11 pr-2 pt-4 pb-1">
              {/* Y-Axis Gridlines */}
              <div className="absolute inset-0 pl-11 pr-2 flex flex-col justify-between pointer-events-none">
                {yTicks.map((tick) => (
                  <div key={tick} className="relative flex items-center w-full">
                    <span className="absolute -left-11 text-[11px] font-medium text-[#64748B] w-9 text-right">
                      ${tick}
                    </span>
                    <div className="w-full border-t border-dashed border-[#E2E8F0]" />
                  </div>
                ))}
              </div>

              {/* Bars */}
              <div className="relative z-10 w-full h-full flex items-end justify-around gap-3 pt-1">
                {chartData.map((bar) => {
                  const pct = bar.value > 0 ? Math.max((bar.value / maxY) * 100, 4) : 0;
                  const isHovered = hoveredBar === bar.label;
                  return (
                    <div
                      key={bar.label}
                      onMouseEnter={() => setHoveredBar(bar.label)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className="flex-1 h-full flex flex-col items-center justify-end group relative cursor-pointer"
                    >
                      {/* Tooltip */}
                      {isHovered && (
                        <div className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#002761] text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg shadow-lg z-20 pointer-events-none">
                          {bar.label}: ${bar.value.toFixed(2)} ({bar.orders} paid{' '}
                          {bar.orders === 1 ? 'order' : 'orders'})
                        </div>
                      )}

                      <div className="w-full max-w-[44px] h-full flex items-end">
                        {bar.value > 0 ? (
                          <div
                            style={{ height: `${pct}%` }}
                            className="w-full rounded-t-md bg-[#0056D2] group-hover:bg-[#0044AA] transition-all duration-300 shadow-xs"
                          />
                        ) : (
                          <div className="w-full h-[3px] rounded-full bg-[#DCE4F0]" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* X-Axis Labels */}
            <div className="pl-11 pr-2 mt-2 flex items-center justify-around gap-3">
              {chartData.map((bar) => (
                <span
                  key={bar.label}
                  className={`flex-1 text-center text-xs ${
                    bar.highlight ? 'font-bold text-[#002761]' : 'text-[#64748B]'
                  }`}
                >
                  {bar.label}
                </span>
              ))}
            </div>

            <p className="text-xs text-[#64748B] mt-4">
              Hover the Dec 4 bar to inspect details. No historical growth percentages are projected.
            </p>
          </div>
        </section>

        {/* Share of All Orders Donut */}
        <section className="lg:col-span-4 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#002761]">Share of All Orders</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Payment channel split across all {orders.length} orders
            </p>
          </div>

          <div className="my-6 flex items-center justify-center">
            <div className="relative w-44 h-44">
              <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
                <circle
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke="#EEF2F7"
                  strokeWidth="22"
                />
                {/* Stablecoin Arc */}
                <circle
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke="#0056D2"
                  strokeWidth="22"
                  strokeDasharray={`${stablecoinArc} ${circumference}`}
                  strokeDashoffset="0"
                />
                {/* VietQR Arc */}
                <circle
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke="#002761"
                  strokeWidth="22"
                  strokeDasharray={`${vietQrArc} ${circumference}`}
                  strokeDashoffset={-stablecoinArc}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold text-[#002761] leading-none">
                  {orders.length}
                </span>
                <span className="text-[11px] font-medium text-[#64748B] mt-1">Total Orders</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#EEF2F7] text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold text-[#002761]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0056D2]" />
                Stablecoin (ERC-20)
              </span>
              <span className="font-bold text-[#002761]">
                {stablecoinCount} {stablecoinCount === 1 ? 'order' : 'orders'} — {stablecoinPct}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold text-[#002761]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#002761]" />
                VietQR
              </span>
              <span className="font-bold text-[#002761]">
                {vietQrCount} {vietQrCount === 1 ? 'order' : 'orders'} — {vietQrPct}%
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: Revenue by Course (8 cols) + Order Status Overview (4 cols) */}
      <div className="grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
            <div>
              <h2 className="text-lg font-bold text-[#002761]">Revenue by Course</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Paid orders only, ranked by gross paid value (${grossPaidValue.toFixed(2)} total)
              </p>
            </div>
            <span className="text-xs font-medium text-[#64748B]">
              {revenueByCourse.length} of {courses.length} courses with paid orders
            </span>
          </div>

          <div className="space-y-4">
            {revenueByCourse.map((item) => {
              const widthPct = Math.max(Math.round((item.revenue / maxCourseRev) * 100), 8);
              return (
                <Link
                  key={item.courseCode}
                  to={`/sales/courses/${item.courseCode}`}
                  className="block group"
                >
                  <div className="flex items-center justify-between gap-3 text-sm mb-1.5">
                    <span className="font-bold text-[#002761] group-hover:text-[#0056D2] truncate">
                      {item.title}
                    </span>
                    <span className="text-xs font-bold text-[#0056D2] shrink-0">
                      {item.orders} {item.orders === 1 ? 'order' : 'orders'} · $
                      {item.revenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#E8EEF8] overflow-hidden">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className="h-full rounded-full bg-[#0056D2] group-hover:bg-[#0044AA] transition-all"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-4 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs">
          <h2 className="text-lg font-bold text-[#002761]">Order Status Overview</h2>
          <p className="text-xs text-[#64748B] mt-0.5 mb-4">
            Distribution across {orders.length} total orders
          </p>

          <div className="divide-y divide-[#EEF2F7]">
            {statusBreakdown.map(({ status, count }) => {
              const badge = STATUS_BADGE[status];
              return (
                <Link
                  key={status}
                  to={`/sales/orders?status=${encodeURIComponent(status)}`}
                  className="py-3 flex items-center justify-between hover:bg-[#F8FAFC] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${badge.bg} ${badge.text}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                    {status}
                  </span>
                  <span className="text-base font-bold text-[#002761]">{count}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 4: Recent Orders Table */}
      <section className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden">
        <div className="p-6 pb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#002761]">Recent Orders</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Latest customer orders across Stablecoin (ERC-20) and VietQR
            </p>
          </div>
          <Link
            to="/sales/orders"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#0056D2]"
          >
            View All Orders
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-y border-[#EEF2F7] text-[11px] font-bold uppercase tracking-wider text-[#48546E]">
                <th className="py-3 px-5 text-center">Order ID</th>
                <th className="py-3 px-4 text-center">Customer</th>
                <th className="py-3 px-4 text-center">Purchased Course</th>
                <th className="py-3 px-4 text-center">Amount</th>
                <th className="py-3 px-4 text-center">Payment Method</th>
                <th className="py-3 px-4 text-center">Payment Status</th>
                <th className="py-3 px-4 text-center">Created Date</th>
                <th className="py-3 px-5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {orders.slice(0, 7).map((order) => {
                const badge = STATUS_BADGE[order.order_status];
                return (
                  <tr key={order.order_code} className="hover:bg-[#F8FAFF] transition-colors">
                    <td className="py-3.5 px-5 font-bold text-[#0056D2] whitespace-nowrap text-center">
                      <Link to={`/sales/orders/${order.order_code}`} className="hover:underline">
                        {order.order_code}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#002761] whitespace-nowrap text-center">
                      {order.customer_name}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#1F2937] max-w-[240px] text-center">
                      {order.course_title}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#002761] whitespace-nowrap text-center">
                      ${order.final_amount.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#48546E] whitespace-nowrap text-center">
                      {order.payment_method}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${badge.bg} ${badge.text}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        {order.order_status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64748B] whitespace-nowrap text-center">
                      {order.created_at.split(' at ')[0]}
                    </td>
                    <td className="py-3.5 px-5 text-center whitespace-nowrap">
                      <Link
                        to={`/sales/orders/${order.order_code}`}
                        className="text-xs font-bold text-[#0056D2] hover:underline"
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
      </section>
    </div>
  );
};
