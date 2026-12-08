import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  MaterialIcon,
  StatusBadge,
} from '../../components';
import type { RevenuePeriod } from '../../domain/analytics.types';
import type { OrderStatus } from '../../domain/order.types';
import { ApiError } from '../../services/apiClient';
import {
  analyticsRepository,
  courseRepository,
  orderRepository,
} from '../../services/repositories';
import { formatOrderDate, formatPaymentChannel } from '../orders/orderFormatters';

const PERIOD_TABS: { value: RevenuePeriod; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
];

const CHANNEL_COLORS: Record<string, string> = {
  STABLECOIN_ERC20: '#0056D2',
  VIETQR: '#002761',
};

const ORDER_STATUSES: OrderStatus[] = [
  'Paid',
  'Confirming',
  'Pending Payment',
  'Payment Exception',
  'Expired',
  'Cancelled',
];

export function SalesDashboardPage() {
  const [period, setPeriod] = useState<RevenuePeriod>('weekly');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');

  const courseIdParam = selectedCourseId === 'all' ? undefined : Number(selectedCourseId);

  const summaryQuery = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => analyticsRepository.getDashboardSummary(),
  });

  const revenueQuery = useQuery({
    queryKey: ['analytics-revenue', period, courseIdParam ?? 'all'],
    queryFn: () => analyticsRepository.getRevenueSeries(period, courseIdParam),
  });

  const courseRevenueQuery = useQuery({
    queryKey: ['analytics-revenue-by-course'],
    queryFn: () => analyticsRepository.getRevenueByCourse(),
  });

  const coursesQuery = useQuery({
    queryKey: ['courses'],
    queryFn: () => courseRepository.listCourses(),
  });

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: () => orderRepository.listOrders(),
  });

  if (summaryQuery.isLoading) {
    return <LoadingState label="Loading Sales Dashboard analytics..." />;
  }

  if (summaryQuery.isError || !summaryQuery.data) {
    return (
      <ErrorState
        title="Unable to load Sales Dashboard"
        message={
          summaryQuery.error instanceof ApiError
            ? summaryQuery.error.message
            : 'Could not retrieve Sales analytics.'
        }
        onRetry={() => void summaryQuery.refetch()}
      />
    );
  }

  const summary = summaryQuery.data;
  const revenueSeries = revenueQuery.data ?? [];
  const courseRevenue = courseRevenueQuery.data ?? [];
  const maxCourseRevenue = Math.max(1, ...courseRevenue.map((entry) => entry.grossPaidAmountUsd));
  const recentOrders = (ordersQuery.data ?? []).slice(0, 5);

  return (
    <div className="flex flex-col gap-lg min-w-0">
      <section className="flex flex-wrap items-end justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
            Sales Dashboard
          </h1>
          <p className="font-body text-body-md text-slate">
            Monitor revenue, course performance, and customer orders.
          </p>
        </div>

        <div className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-ice-blue border border-border-gray">
          <MaterialIcon name="database" size={16} className="text-primary" />
          <span className="font-label text-label-sm text-slate">
            Provisional Mock Analytics ({summary.totalOrders} orders)
          </span>
        </div>
      </section>

      {/* 4 Compact KPI Cards */}
      <section
        aria-label="Key Performance Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-md items-stretch"
      >
        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-md">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-lg text-slate">Gross Paid Order Value</h2>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-ice-blue text-primary shrink-0">
              <MaterialIcon name="payments" size={18} />
            </span>
          </header>
          <div className="flex flex-col gap-xs">
            <p className="font-headline text-headline-lg text-navy tabular-nums">
              ${summary.grossPaidOrderValueUsd.toFixed(2)}
            </p>
            <p className="font-label text-label-sm text-medium-gray">
              {summary.paidOrders} finalized Paid order{summary.paidOrders === 1 ? '' : 's'}
            </p>
          </div>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-md">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-lg text-slate">Total Orders</h2>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-ice-blue text-primary shrink-0">
              <MaterialIcon name="shopping_bag" size={18} />
            </span>
          </header>
          <div className="flex flex-col gap-xs">
            <p className="font-headline text-headline-lg text-navy tabular-nums">
              {summary.totalOrders}
            </p>
            <p className="font-label text-label-sm text-medium-gray">Stablecoin &amp; VietQR</p>
          </div>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-md">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-lg text-slate">Paid Orders</h2>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-success-surface text-on-success-surface shrink-0">
              <MaterialIcon name="check_circle" size={18} />
            </span>
          </header>
          <div className="flex flex-col gap-xs">
            <p className="font-headline text-headline-lg text-navy tabular-nums">
              {summary.paidOrders}
            </p>
            <p className="font-label text-label-sm text-medium-gray">Confirmed &amp; settled</p>
          </div>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-md">
          <header className="flex items-center justify-between gap-xs">
            <h2 className="font-label text-label-lg text-slate">Total Courses</h2>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-ice-blue text-primary shrink-0">
              <MaterialIcon name="menu_book" size={18} />
            </span>
          </header>
          <div className="flex flex-col gap-xs">
            <p className="font-headline text-headline-lg text-navy tabular-nums">
              {summary.totalCourses}
            </p>
            <p className="font-label text-label-sm text-medium-gray">Catalog records</p>
          </div>
        </article>
      </section>

      {/* Analytics Row 1: Revenue Overview + Payment Method Distribution */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-lg items-stretch min-w-0">
        <Card className="xl:col-span-8 min-w-0 p-lg flex flex-col justify-between gap-lg">
          <header className="flex flex-wrap items-center justify-between gap-md min-w-0">
            <div>
              <h2 className="font-title text-title-lg text-navy">Revenue Overview</h2>
              <p className="font-label text-label-sm text-medium-gray">
                Finalized Paid orders in USD (excludes Pending, Confirming, Expired, Cancelled, and
                Exceptions)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-sm max-w-full min-w-0">
              <div
                role="tablist"
                aria-label="Revenue period"
                className="inline-flex rounded border border-border-gray bg-surface-secondary p-xs max-w-full overflow-x-auto"
              >
                {PERIOD_TABS.map((tab) => {
                  const active = period === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPeriod(tab.value)}
                      className={`px-sm py-xs rounded font-label text-label-sm transition-colors duration-state-change ${
                        active
                          ? 'bg-surface text-primary font-semibold shadow-sm'
                          : 'text-slate hover:text-navy'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label="Filter revenue by course"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full sm:w-auto max-w-full sm:max-w-[260px] min-w-0 px-sm py-xs rounded bg-surface text-on-surface border border-border-gray text-label-sm font-label focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none truncate"
              >
                <option value="all">All Courses</option>
                {(coursesQuery.data ?? []).map((course) => (
                  <option key={course.courseId} value={course.courseId}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>
          </header>

          {revenueQuery.isLoading ? (
            <LoadingState label="Loading revenue chart..." />
          ) : revenueSeries.length === 0 ? (
            <EmptyState
              icon="bar_chart"
              title="No Paid order revenue for this selection"
              description="Only finalized Paid orders are counted. Select All Courses or another period to inspect recorded mock sales."
            />
          ) : (
            <div className="w-full h-[240px]" aria-label="Revenue overview bar chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueSeries} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DAE1ED" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#48546E', fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: '#48546E', fontSize: 12 }}
                    tickFormatter={(val: number) => `$${val}`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(0, 86, 210, 0.06)' }}
                    formatter={(value) => [`$${Number(value).toFixed(2)} USD`, 'Gross Paid']}
                    contentStyle={{
                      borderRadius: '8px',
                      borderColor: '#DAE1ED',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="grossPaidAmountUsd"
                    fill="#0056D2"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <p className="font-label text-label-sm text-medium-gray">
            Provisional mock rule: Revenue includes finalized Paid orders only. Final revenue
            recognition and period boundaries remain subject to backend confirmation.
          </p>
        </Card>

        <Card className="xl:col-span-4 min-w-0 p-lg flex flex-col justify-between gap-lg">
          <header>
            <h2 className="font-title text-title-lg text-navy">Share of All Orders</h2>
            <p className="font-label text-label-sm text-medium-gray">
              Payment channel ratio across all {summary.totalOrders} orders (provisional
              denominator)
            </p>
          </header>

          <div className="relative h-[190px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={summary.channelDistribution}
                  dataKey="orderCount"
                  nameKey="channel"
                  innerRadius={52}
                  outerRadius={74}
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {summary.channelDistribution.map((entry) => (
                    <Cell key={entry.channel} fill={CHANNEL_COLORS[entry.channel] ?? '#0056D2'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [
                    `${value} orders`,
                    formatPaymentChannel(name as 'STABLECOIN_ERC20' | 'VIETQR'),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-headline text-headline-md text-navy tabular-nums">
                {summary.totalOrders}
              </span>
              <span className="font-label text-label-sm text-medium-gray">Total Orders</span>
            </div>
          </div>

          <div className="flex flex-col gap-sm pt-sm border-t border-border-gray">
            {summary.channelDistribution.map((entry) => (
              <div key={entry.channel} className="flex items-center justify-between gap-sm">
                <span className="flex items-center gap-sm">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: CHANNEL_COLORS[entry.channel] ?? '#0056D2' }}
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-lg text-on-surface">
                    {formatPaymentChannel(entry.channel)}
                  </span>
                </span>
                <span className="font-label text-label-lg text-navy tabular-nums">
                  {entry.orderCount} order{entry.orderCount === 1 ? '' : 's'} — {entry.percentage}%
                </span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Analytics Row 2: Revenue by Course + Order Status Overview */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-lg items-stretch min-w-0">
        <Card className="xl:col-span-8 min-w-0 p-lg flex flex-col gap-md">
          <header className="flex flex-wrap items-center justify-between gap-sm">
            <div>
              <h2 className="font-title text-title-lg text-navy">Revenue by Course</h2>
              <p className="font-label text-label-sm text-medium-gray">
                Finalized Paid order items ranked by gross value ($
                {summary.grossPaidOrderValueUsd.toFixed(2)} total)
              </p>
            </div>
            <span className="font-label text-label-sm text-slate">
              {courseRevenue.length} of {summary.totalCourses} courses with Paid orders
            </span>
          </header>

          {courseRevenue.length === 0 ? (
            <EmptyState
              icon="menu_book"
              title="No Paid course revenue yet"
              description="Courses with finalized Paid orders will appear here."
            />
          ) : (
            <div className="flex flex-col gap-md">
              {courseRevenue.map((item) => {
                const widthPct = Math.max(
                  8,
                  Math.round((item.grossPaidAmountUsd / maxCourseRevenue) * 100),
                );
                return (
                  <div key={item.courseId} className="flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-md">
                      <span className="font-label text-label-lg text-on-surface">{item.title}</span>
                      <span className="font-label text-label-lg text-navy tabular-nums">
                        {item.paidOrderCount} order{item.paidOrderCount === 1 ? '' : 's'} · $
                        {item.grossPaidAmountUsd.toFixed(2)}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-ice-blue overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="xl:col-span-4 min-w-0 p-lg flex flex-col justify-between gap-md">
          <header>
            <h2 className="font-title text-title-lg text-navy">Order Status Overview</h2>
            <p className="font-label text-label-sm text-medium-gray">
              Distribution across {summary.totalOrders} total orders
            </p>
          </header>

          <div className="flex flex-col divide-y divide-border-gray">
            {ORDER_STATUSES.map((status) => (
              <div key={status} className="py-sm flex items-center justify-between gap-sm">
                <StatusBadge status={status} />
                <span className="font-title text-title-lg text-navy tabular-nums">
                  {summary.statusBreakdown[status] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Recent Orders */}
      <Card className="overflow-hidden min-w-0 w-full">
        <header className="px-lg py-md border-b border-border-gray flex flex-wrap items-center justify-between gap-md">
          <div>
            <h2 className="font-title text-title-lg text-navy">Recent Orders</h2>
            <p className="font-label text-label-sm text-medium-gray">
              Latest customer orders across Stablecoin (ERC-20) and VietQR
            </p>
          </div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
          >
            <span>View All Orders</span>
            <MaterialIcon name="arrow_forward" size={18} />
          </Link>
        </header>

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
                  Customer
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
                  Amount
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
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-gray">
              {recentOrders.map((order) => (
                <tr
                  key={order.orderId}
                  className="hover:bg-ice-blue transition-colors duration-state-change"
                >
                  <td className="px-sm py-md tabular-nums font-label text-label-sm font-semibold text-navy whitespace-nowrap">
                    {order.orderCode}
                  </td>
                  <td className="px-sm py-md font-label text-label-lg text-on-surface whitespace-nowrap">
                    {order.customer.fullName}
                  </td>
                  <td className="px-sm py-md font-label text-label-lg text-on-surface">
                    {order.items.map((item) => item.title).join(', ')}
                  </td>
                  <td className="px-sm py-md text-right tabular-nums font-label text-label-lg text-on-surface whitespace-nowrap">
                    ${order.finalAmount}
                  </td>
                  <td className="px-sm py-md font-label text-label-sm text-slate whitespace-nowrap">
                    {formatPaymentChannel(order.paymentChannel)}
                  </td>
                  <td className="px-sm py-md">
                    <StatusBadge status={order.orderStatus} />
                  </td>
                  <td className="px-sm py-md tabular-nums font-label text-label-sm text-medium-gray whitespace-nowrap">
                    {formatOrderDate(order.createdAt)}
                  </td>
                  <td className="px-sm py-md text-right whitespace-nowrap">
                    <Link
                      to={`/orders/${order.orderId}`}
                      className="text-primary hover:underline font-label text-label-sm font-semibold"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
