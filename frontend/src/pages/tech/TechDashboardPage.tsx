import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Copy,
  Cpu,
  Eye,
  Fuel,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useTech, type TechLogRow } from '../../context/TechContext';

function shortAddr(addr?: string | null) {
  if (!addr) return '—';
  if (addr.length <= 16) return addr;
  return `${addr.slice(0, 8)}...${addr.slice(-6)}`;
}

export const TechDashboardPage: React.FC = () => {
  const { overview, logs, loading, refreshAll, triggerManualSweep, showToast } = useTech();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedLog, setSelectedLog] = useState<TechLogRow | null>(null);
  const [sweepingId, setSweepingId] = useState<number | null>(null);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((row) => {
      const matchQ =
        !q ||
        row.order_code.toLowerCase().includes(q) ||
        row.wallet_address.toLowerCase().includes(q) ||
        (row.deposit_tx_hash && row.deposit_tx_hash.toLowerCase().includes(q)) ||
        (row.sweep_tx_hash && row.sweep_tx_hash.toLowerCase().includes(q));
      const matchStatus =
        statusFilter === 'All' ||
        row.wallet_status === statusFilter ||
        row.order_status === statusFilter ||
        row.sweep_status === statusFilter;
      return matchQ && matchStatus;
    });
  }, [logs, query, statusFilter]);

  const handleCopy = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    showToast(`Copied ${label} to clipboard.`, 'info');
  };

  const handleManualSweep = async (walletId: number) => {
    setSweepingId(walletId);
    await triggerManualSweep(walletId);
    setSweepingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#002761] leading-tight">
            Technician Operations Dashboard
          </h1>
          <p className="text-sm text-[#48546E] mt-1">
            Monitor ERC-20 Event Watcher, Auto-Sweep Worker, Gas Station ETH, and HD order wallets.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshAll()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#002761] shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Telemetry
        </button>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Gas Station ETH</span>
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                overview?.gasStation.isLow
                  ? 'bg-[#FDECEC] text-[#D32F2F]'
                  : 'bg-[#E8F1FF] text-[#0056D2]'
              }`}
            >
              <Fuel className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 tabular-nums">
            {overview ? `${overview.gasStation.balanceEth.toFixed(4)} ETH` : '— ETH'}
          </p>
          <p
            className={`text-xs mt-1.5 font-semibold ${
              overview?.gasStation.isLow ? 'text-[#D32F2F]' : 'text-[#64748B]'
            }`}
          >
            Threshold: {overview?.gasStation.lowThresholdEth ?? 0.05} ETH
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Treasury Swept Balance</span>
            <span className="w-8 h-8 rounded-lg bg-[#E6F6EF] text-[#1B8057] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 tabular-nums">
            {overview ? `${overview.treasury.totalSweptUsdc.toFixed(2)} USDC` : '0.00 USDC'}
          </p>
          <p className="text-xs text-[#1B8057] font-semibold mt-1.5">
            {overview?.stats.swept_wallets ?? 0} swept • {overview?.stats.ready_to_sweep ?? 0} ready
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Settled Volume</span>
            <span className="w-8 h-8 rounded-lg bg-[#E8F1FF] text-[#0056D2] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 tabular-nums">
            ${(overview?.stats.settled_volume_usd ?? 0).toFixed(2)}
          </p>
          <p className="text-xs text-[#64748B] mt-1.5">
            {overview?.stats.paid_orders ?? 0} paid • {overview?.stats.exception_orders ?? 0}{' '}
            exceptions
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Blockchain RPC</span>
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                overview?.rpcOnline
                  ? 'bg-[#E6F6EF] text-[#1B8057]'
                  : 'bg-[#FFF4E5] text-[#D97706]'
              }`}
            >
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3 tabular-nums">
            {overview?.rpcOnline ? `${overview.rpcLatencyMs} ms` : 'Standby'}
          </p>
          <p className="text-xs text-[#64748B] mt-1.5 truncate">
            {overview
              ? `${overview.network} • Block #${overview.latestBlock}`
              : 'Connecting to node...'}
          </p>
        </div>
      </div>

      {/* Row 2: Worker Monitors + HD Wallet & Treasury */}
      <div className="grid lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#002761]">
                System Health &amp; Worker Monitoring
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Live heartbeats from Node.js background blockchain workers
              </p>
            </div>
            <Cpu className="w-5 h-5 text-[#0056D2]" />
          </div>

          <div className="space-y-3">
            {(() => {
              const priority = ['Event_Watcher', 'Auto_Sweep_Worker', 'RPC_Node_Primary'];
              const allMonitors = overview?.monitors ?? [];
              const picked = priority
                .map((name) => allMonitors.find((m) => m.service_name === name))
                .filter((m): m is NonNullable<typeof m> => Boolean(m));
              const visibleMonitors = picked.length > 0 ? picked : allMonitors.slice(0, 3);

              if (visibleMonitors.length === 0) {
                return <p className="text-xs text-[#64748B] py-4">No worker monitor records yet.</p>;
              }

              return visibleMonitors.map((m) => {
                const online = m.status === 'Online';
                const desc =
                  m.service_name === 'Event_Watcher'
                    ? `Listening to ERC-20 Transfer events on ${overview?.network || 'Hardhat Local'}`
                    : m.service_name === 'Auto_Sweep_Worker'
                    ? 'HD deposit consolidation to Master Vault Treasury'
                    : '40-block finality verifier & RPC node sync';

                return (
                  <div
                    key={m.monitor_id}
                    className="p-4 rounded-xl border border-[#DAE1ED] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#002761]">
                        {m.service_name.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs text-[#48546E] mt-0.5">{desc}</p>
                      <p className="text-[11px] text-[#64748B] mt-1">
                        Last Block: <strong>{m.last_processed_block ?? '—'}</strong> • Heartbeat:{' '}
                        {new Date(m.last_heartbeat).toLocaleTimeString()}
                      </p>
                      {m.error_message && (
                        <p className="text-xs text-[#D32F2F] mt-1 font-medium">{m.error_message}</p>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        online
                          ? 'bg-[#E6F6EF] text-[#1B8057]'
                          : 'bg-[#FDECEC] text-[#D32F2F]'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {m.status}
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#002761]">HD Wallet &amp; Treasury</h2>
              <Link
                to="/tech/payment-gateway"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0056D2] hover:underline"
              >
                Configure
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Non-custodial BIP44 derivation (`m/44&apos;/60&apos;/0&apos;/0/i`)
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F3F8FF] border border-[#DCE8FA]">
              <span className="text-[#64748B] font-semibold block">
                Master Vault Treasury Address
              </span>
              <div className="flex items-center justify-between gap-2 mt-1">
                <code className="font-mono font-bold text-[#002761] break-all">
                  {overview?.treasury.address || '—'}
                </code>
                {overview?.treasury.address && (
                  <button
                    type="button"
                    onClick={() => handleCopy(overview.treasury.address, 'Treasury address')}
                    className="p-1.5 rounded-lg bg-white border border-[#DAE1ED] text-[#48546E] hover:text-[#0056D2] shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DAE1ED]">
              <span className="text-[#64748B] font-semibold block">Gas Station Wallet</span>
              <div className="flex items-center justify-between gap-2 mt-1">
                <code className="font-mono font-bold text-[#002761] break-all">
                  {overview?.gasStation.address || '—'}
                </code>
                {overview?.gasStation.address && (
                  <button
                    type="button"
                    onClick={() => handleCopy(overview.gasStation.address, 'Gas Station address')}
                    className="p-1.5 rounded-lg bg-white border border-[#DAE1ED] text-[#48546E] hover:text-[#0056D2] shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#EEF2F7]">
              <p className="text-lg font-bold text-[#002761]">{overview?.stats.total_wallets ?? 0}</p>
              <p className="text-[11px] text-[#64748B]">HD Wallets</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#FFF4E5]/60 border border-[#FDE68A]">
              <p className="text-lg font-bold text-[#C86A00]">
                {overview?.stats.ready_to_sweep ?? 0}
              </p>
              <p className="text-[11px] text-[#92400E]">Ready Sweep</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#E6F6EF]/70 border border-[#B2E3CE]">
              <p className="text-lg font-bold text-[#1B8057]">{overview?.stats.swept_wallets ?? 0}</p>
              <p className="text-[11px] text-[#1B8057]">Swept</p>
            </div>
          </div>
        </section>
      </div>

      {/* Row 3: On-Chain ERC-20 Transactions & Sweep Logs Table (Centered Cells) */}
      <section className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#002761]">
              Recent On-Chain ERC-20 Transactions &amp; Sweep Logs
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Inspect BIP44 deposit wallets, block confirmations, and trigger manual Treasury sweeps
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-64">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Order code, wallet, tx hash..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#DAE1ED] text-xs focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-white text-xs font-semibold text-[#002761] focus:outline-none focus:border-[#0056D2]"
            >
              <option value="All">All Statuses</option>
              <option value="Paid">Paid (Ready to Sweep)</option>
              <option value="Swept">Swept</option>
              <option value="Confirming">Confirming</option>
              <option value="Payment Exception">Payment Exception</option>
              <option value="Pending Payment">Pending Payment</option>
              <option value="Expired">Expired</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EEF2F7] text-[11px] font-bold uppercase tracking-wider text-[#48546E]">
                <th className="py-3 px-4 text-center">Course Order</th>
                <th className="py-3 px-4 text-center">HD Wallet (Index)</th>
                <th className="py-3 px-4 text-center">Amount</th>
                <th className="py-3 px-4 text-center">Confirmations</th>
                <th className="py-3 px-4 text-center">Wallet / Order Status</th>
                <th className="py-3 px-4 text-center">Sweep Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#64748B]">
                    No blockchain logs matched your search.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((row) => {
                  const canManualSweep =
                    row.wallet_status !== 'Swept' &&
                    (row.order_status === 'Paid' || row.wallet_status === 'Paid');

                  return (
                    <tr key={row.wallet_id} className="hover:bg-[#F8FAFF] transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <p className="font-bold text-[#0056D2]">{row.order_code}</p>
                        <p className="text-[11px] text-[#64748B]">{row.network}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <code className="text-xs font-mono font-semibold text-[#002761]">
                          {shortAddr(row.wallet_address)}
                        </code>
                        <p className="text-[11px] text-[#64748B]">Index #{row.derivation_index}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <p className="font-bold text-[#002761]">
                          {row.expected_amount.toFixed(2)} {row.token_symbol}
                        </p>
                        {row.amount_received !== null && (
                          <p className="text-[11px] text-[#64748B]">
                            Recv: {row.amount_received.toFixed(2)}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center font-semibold text-xs text-[#002761]">
                        {row.confirmations}/40
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            row.wallet_status === 'Swept' || row.order_status === 'Paid'
                              ? 'bg-[#E6F6EF] text-[#1B8057]'
                              : row.order_status === 'Payment Exception'
                              ? 'bg-[#FDECEC] text-[#D32F2F]'
                              : row.order_status === 'Confirming'
                              ? 'bg-[#E3EEFF] text-[#0056D2]'
                              : 'bg-[#F1F5F9] text-[#48546E]'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {row.exception_reason || row.order_status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        {row.sweep_status ? (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              row.sweep_status === 'Completed'
                                ? 'bg-[#E6F6EF] text-[#1B8057]'
                                : row.sweep_status === 'Failed'
                                ? 'bg-[#FDECEC] text-[#D32F2F]'
                                : 'bg-[#FFF4E5] text-[#C86A00]'
                            }`}
                          >
                            {row.sweep_status}
                          </span>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <div className="inline-flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedLog(row)}
                            title="Inspect Transaction Breakdown"
                            className="w-8 h-8 rounded-lg border border-[#DAE1ED] bg-white hover:border-[#0056D2] hover:text-[#0056D2] text-[#48546E] inline-flex items-center justify-center cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canManualSweep && (
                            <button
                              type="button"
                              disabled={sweepingId === row.wallet_id}
                              onClick={() => void handleManualSweep(row.wallet_id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              {sweepingId === row.wallet_id ? 'Sweeping...' : 'Sweep'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transaction Breakdown Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DAE1ED] max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#EEF2F7] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#002761]">Transaction Breakdown</h3>
                <p className="text-xs text-[#64748B]">
                  {selectedLog.order_code} • BIP44 Index #{selectedLog.derivation_index}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg hover:bg-[#F3F8FF] text-[#64748B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-[#64748B] shrink-0">Derivation Path</dt>
                <dd className="font-mono font-bold text-[#002761]">
                  m/44&apos;/60&apos;/0&apos;/0/{selectedLog.derivation_index}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#64748B] shrink-0">Deposit HD Wallet</dt>
                <dd className="font-mono font-semibold text-[#002761] break-all text-right">
                  {selectedLog.wallet_address}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#64748B] shrink-0">Deposit Tx Hash</dt>
                <dd className="font-mono text-[#0056D2] break-all text-right">
                  {selectedLog.deposit_tx_hash || 'Not detected'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#64748B] shrink-0">Sender Address</dt>
                <dd className="font-mono text-[#334155] break-all text-right">
                  {selectedLog.from_address || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#64748B] shrink-0">Sweep Tx Hash</dt>
                <dd className="font-mono text-[#1B8057] break-all text-right">
                  {selectedLog.sweep_tx_hash || 'Not swept yet'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#64748B] shrink-0">Gas Funding Tx</dt>
                <dd className="font-mono text-[#334155] break-all text-right">
                  {selectedLog.gas_tx_hash || '—'}
                </dd>
              </div>
              {selectedLog.sweep_error && (
                <div className="p-3 rounded-xl bg-[#FDECEC] border border-[#FECACA] text-[#D32F2F] font-semibold">
                  Sweep Error: {selectedLog.sweep_error}
                </div>
              )}
            </dl>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 rounded-lg bg-[#002761] text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
