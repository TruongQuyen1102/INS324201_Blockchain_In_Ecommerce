import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FlaskConical,
  Lock,
  RefreshCw,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OrderStatusBadge } from '../../components/common/StatusBadge';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';
import {
  getExplorerAddressUrl,
  getExplorerTxUrl,
  hasMetaMask,
  sendStablecoinWithMetaMask,
  shortenHash,
} from '../../services/web3Service';

export const PaymentPage: React.FC = () => {
  const { orderCode } = useParams();
  const navigate = useNavigate();
  const {
    courses,
    paymentMethods,
    getOrderByCode,
    refreshOrderByCode,
    cancelOrder,
    regenerateOrder,
    recordOnchainDeposit,
    advanceConfirmations,
    simulatePaymentException,
    simulateOrderExpiry,
    confirmVietQRPayment,
    openChat,
    showToast,
  } = useApp();

  const order = getOrderByCode(orderCode ?? '');
  const [copiedField, setCopiedField] = useState<'amount' | 'address' | 'memo' | null>(null);
  const [metaMaskLoading, setMetaMaskLoading] = useState(false);
  const [metaMaskError, setMetaMaskError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  // Poll backend every 5s while Pending Payment or Confirming so Event Watcher updates live
  useEffect(() => {
    if (!orderCode) return;
    refreshOrderByCode(orderCode);
    const poll = setInterval(() => {
      if (order?.order_status === 'Pending Payment' || order?.order_status === 'Confirming') {
        refreshOrderByCode(orderCode);
      }
    }, 5000);
    return () => clearInterval(poll);
  }, [orderCode, order?.order_status]);

  useEffect(() => {
    if (!order || order.order_status !== 'Pending Payment') return;

    const compute = () => {
      const diff = Math.max(0, Math.floor((new Date(order.expires_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        simulateOrderExpiry(order.order_code);
      }
    };

    compute();
    const timer = setInterval(compute, 1000);
    return () => clearInterval(timer);
  }, [order?.order_code, order?.order_status, order?.expires_at]);

  if (!order) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Order not found</h1>
        <Link to="/orders" className="text-sm font-semibold text-[#0056D2] hover:underline">
          View Order History
        </Link>
      </div>
    );
  }

  const method = paymentMethods.find((m) => m.payment_method_id === order.payment_method_id);
  const isStablecoin = Boolean(order.hd_wallet);
  const latestTx = order.transactions?.[0];
  const confirmations = latestTx?.confirmations ?? 0;
  const progressPct = Math.min(100, Math.round((confirmations / 40) * 100));

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const copyText = async (value: string, field: 'amount' | 'address' | 'memo') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      showToast('Copied to clipboard!', 'success');
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      showToast('Unable to copy automatically — please select and copy.', 'warning');
    }
  };

  const handlePayWithMetaMask = async () => {
    if (!order.hd_wallet) return;
    setMetaMaskError(null);
    setMetaMaskLoading(true);
    try {
      const networkKey = order.hd_wallet.network.toLowerCase().includes('hardhat')
        ? 'hardhat'
        : 'sepolia';
      const result = await sendStablecoinWithMetaMask({
        depositAddress: order.hd_wallet.wallet_address,
        amount: order.hd_wallet.expected_amount,
        tokenSymbol: order.hd_wallet.token_symbol,
        networkKey,
      });

      recordOnchainDeposit(order.order_code, {
        txHash: result.txHash,
        fromAddress: result.fromAddress,
        amountReceived: order.hd_wallet.expected_amount,
        blockNumber: result.blockNumber,
        tokenContract: result.tokenContract,
        initialConfirmations: 2,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'MetaMask transaction cancelled or failed.';
      setMetaMaskError(msg);
      showToast(msg, 'error');
    } finally {
      setMetaMaskLoading(false);
    }
  };

  const handleCancel = async () => {
    const res = await cancelOrder(order.order_code);
    if (res.ok) navigate('/orders');
  };

  const handleRegenerate = async () => {
    const regenerated = await regenerateOrder(order.order_code);
    if (regenerated) navigate(`/payment/${regenerated.order_code}`);
  };

  const createdDateStr = new Date(order.created_at).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-[#757575] mb-3">
        <Link to="/" className="hover:text-[#0056D2]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/cart" className="hover:text-[#0056D2]">
          Cart
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/checkout" className="hover:text-[#0056D2]">
          Checkout
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-[#002761]">Payment</span>
      </nav>

      {/* Top Title + Status + Cancel/Lock */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DAE1ED]">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-[#002761]">Complete Your Payment</h1>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F3F8FF] border border-[#DAE1ED] text-[#002761]">
            Order #{order.order_code}
          </span>
          <OrderStatusBadge
            status={order.order_status}
            confirmations={confirmations}
            exceptionReason={latestTx?.exception_reason}
          />
        </div>

        {order.order_status === 'Pending Payment' && (
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#F8C2C2] text-[#D32F2F] hover:bg-[#FDECEC] text-sm font-semibold cursor-pointer"
          >
            <XCircle className="w-4 h-4" />
            Cancel Order
          </button>
        )}

        {order.order_status === 'Confirming' && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F3F5F8] border border-[#DAE1ED] text-xs font-semibold text-[#48546E]">
            <Lock className="w-3.5 h-3.5" />
            Payment detected. Cancellation locked until 40 blocks.
          </div>
        )}
      </div>

      {/* Main Split Content */}
      <div className="mt-7 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Payment Panel */}
        <div className="lg:col-span-7 space-y-6">
          {/* STABLECOIN PAYMENT FLOW */}
          {isStablecoin && order.hd_wallet && (
            <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-6">
              {/* STATE 1: PENDING PAYMENT */}
              {order.order_status === 'Pending Payment' && (
                <>
                  {/* Countdown Timer Bar */}
                  <div className="rounded-xl bg-[#FFF8EE] border border-[#FFD699] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#C26500]">
                      <Clock className="w-4 h-4 text-[#F28100]" />
                      <span>Payment Window Expires In:</span>
                      <span className="font-mono text-lg font-bold text-[#002761]">
                        {mins}:{secs}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#DAE1ED] text-xs font-bold text-[#002761]">
                      <span className="w-2 h-2 rounded-full bg-[#1B8057]" />
                      {order.hd_wallet.network} (Testnet)
                    </span>
                  </div>

                  {/* QR + Amount + Address */}
                  <div className="grid sm:grid-cols-12 gap-6 items-center">
                    <div className="sm:col-span-4 flex flex-col items-center">
                      <div className="p-3 rounded-2xl bg-white border border-[#DAE1ED] shadow-xs">
                        <QRCodeSVG
                          value={`ethereum:${order.hd_wallet.wallet_address}`}
                          size={148}
                          fgColor="#002761"
                          bgColor="#FFFFFF"
                          level="M"
                        />
                      </div>
                      <p className="text-xs text-[#48546E] font-medium mt-2.5 text-center">
                        Scan with MetaMask or Web3 Wallet
                      </p>
                    </div>

                    <div className="sm:col-span-8 space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-[#002761] mb-1.5">
                          Exact Amount to Send (ERC-20)
                        </label>
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DAE1ED]">
                          <span className="font-mono text-lg font-bold text-[#002761]">
                            {order.hd_wallet.expected_amount.toFixed(2)}{' '}
                            {order.hd_wallet.token_symbol}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(order.hd_wallet!.expected_amount.toFixed(2), 'amount')
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-semibold cursor-pointer"
                          >
                            {copiedField === 'amount' ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedField === 'amount' ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#002761] mb-1.5">
                          Dedicated BIP44 Deposit Address (42 chars) • Index #
                          {order.hd_wallet.derivation_index}
                        </label>
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#DAE1ED]">
                          <span className="font-mono text-xs sm:text-sm font-bold text-[#002761] break-all">
                            {order.hd_wallet.wallet_address}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(order.hd_wallet!.wallet_address, 'address')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-semibold shrink-0 cursor-pointer"
                          >
                            {copiedField === 'address' ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedField === 'address' ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>

                      {/* Real MetaMask Pay Button */}
                      <div className="pt-1">
                        <button
                          type="button"
                          disabled={metaMaskLoading}
                          onClick={handlePayWithMetaMask}
                          className="w-full py-2.5 px-4 rounded-xl bg-[#002761] hover:bg-[#003E9C] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
                        >
                          <Wallet className="w-4 h-4 text-[#F28100]" />
                          {metaMaskLoading
                            ? 'Confirming in MetaMask...'
                            : hasMetaMask()
                            ? `Pay ${order.hd_wallet.expected_amount.toFixed(2)} ${order.hd_wallet.token_symbol} with MetaMask`
                            : 'Connect & Pay with MetaMask (Extension Required)'}
                        </button>
                        {metaMaskError && (
                          <p className="text-xs text-[#D32F2F] mt-1.5">{metaMaskError}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Warning Notice */}
                  <div className="rounded-xl bg-[#FFF8EE] border border-[#FFD699] p-4 flex items-start gap-3 text-xs text-[#7C4000] leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-[#F28100] shrink-0 mt-0.5" />
                    <p>
                      <strong>Note:</strong> Please ensure you are sending{' '}
                      <strong>{order.hd_wallet.token_symbol} (ERC-20)</strong> on the{' '}
                      <strong>{order.hd_wallet.network}</strong> network. Sending the wrong token or
                      network may result in permanent loss of funds.
                    </p>
                  </div>
                </>
              )}

              {/* STATE 2: CONFIRMING (2/40 PROVISIONAL UNLOCK) */}
              {order.order_status === 'Confirming' && (
                <>
                  <div className="rounded-xl bg-[#E6F6EF] border border-[#8FD6B8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#1B8057] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold text-[#115E3F]">
                          {confirmations >= 2
                            ? `Deposit Detected! Provisional Course Access Unlocked (${confirmations}/40 Confirmations)`
                            : `Deposit Detected on-chain (${confirmations}/40 Confirmations)`}
                        </p>
                        <p className="text-xs text-[#1B8057] mt-0.5">
                          {confirmations >= 2
                            ? 'You can start watching your lectures immediately while final 40-block confirmation completes.'
                            : 'Waiting for 2 block confirmations to unlock provisional course access...'}
                        </p>
                      </div>
                    </div>
                    {confirmations >= 2 && (
                      <Link
                        to="/my-learning"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B8057] hover:bg-[#146544] text-white text-xs font-semibold shrink-0"
                      >
                        Go to My Learning
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </>
              )}

              {/* STATE 3: PAID (40/40 FINALIZED) */}
              {order.order_status === 'Paid' && (
                <div className="rounded-xl bg-[#E6F6EF] border border-[#8FD6B8] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-6 h-6 text-[#1B8057] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-base font-bold text-[#115E3F]">
                        Payment Finalized (40/40 Block Confirmations)!
                      </p>
                      <p className="text-xs text-[#1B8057] mt-1">
                        Your enrollment is now Active, verified certificate eligibility is unlocked,
                        and Auto-Sweep to Enterprise Treasury has been queued.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/orders/${order.order_code}`}
                      className="px-3.5 py-2 rounded-lg bg-white border border-[#B2E3CE] text-[#1B8057] text-xs font-semibold hover:bg-[#F3FBF7]"
                    >
                      Order Receipt
                    </Link>
                    <Link
                      to="/my-learning"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B8057] hover:bg-[#146544] text-white text-xs font-semibold"
                    >
                      My Learning
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {/* STATE 4: PAYMENT EXCEPTION */}
              {order.order_status === 'Payment Exception' && (
                <div className="rounded-xl bg-[#FDECEC] border border-[#F8C2C2] p-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#D32F2F] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-base font-bold text-[#991B1B]">
                        Payment Exception Detected ({latestTx?.exception_reason ?? 'DISCREPANCY'})
                      </p>
                      <p className="text-xs text-[#B91C1C] mt-1 leading-relaxed">
                        {latestTx?.exception_reason === 'UNDERPAYMENT'
                          ? `We detected ${latestTx.amount_received.toFixed(2)} ${order.hd_wallet.token_symbol} instead of the required ${order.hd_wallet.expected_amount.toFixed(2)} ${order.hd_wallet.token_symbol} (${(
                              order.hd_wallet.expected_amount - latestTx.amount_received
                            ).toFixed(2)} short). Course unlocking and Auto-Sweep are paused pending reconciliation.`
                          : `The detected on-chain transfer did not satisfy the required payment conditions (${latestTx?.exception_reason}). Please contact Live Support with your transaction hash.`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pl-8">
                    <button
                      type="button"
                      onClick={() =>
                        openChat(
                          order.order_code,
                          `Payment Exception: #${order.order_code} (${latestTx?.exception_reason})`
                        )
                      }
                      className="px-4 py-2 rounded-lg bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-semibold cursor-pointer"
                    >
                      Contact Live Support to Resolve
                    </button>
                    <button
                      type="button"
                      onClick={handleRegenerate}
                      className="px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] text-[#002761] text-xs font-semibold hover:bg-[#F3F8FF] cursor-pointer"
                    >
                      Create New Order
                    </button>
                  </div>
                </div>
              )}

              {/* STATE 5: EXPIRED / CANCELLED */}
              {(order.order_status === 'Expired' || order.order_status === 'Cancelled') && (
                <div className="rounded-xl bg-[#F3F5F8] border border-[#DAE1ED] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-base font-bold text-[#002761]">
                      {order.order_status === 'Expired'
                        ? 'Payment Request Expired (15-Minute Window Elapsed)'
                        : 'Order Cancelled'}
                    </p>
                    <p className="text-xs text-[#48546E] mt-1">
                      Do not send funds to the expired address. Generate a fresh BIP44 order to
                      complete your purchase safely.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate Order
                  </button>
                </div>
              )}

              {/* DETECTED ON-CHAIN TRANSACTION BOX (shown whenever a tx exists) */}
              {latestTx && (
                <div className="rounded-xl border border-[#DAE1ED] p-4 space-y-3 bg-[#FAFCFF]">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#002761]">
                      Detected On-Chain Transaction
                    </h3>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-[#DAE1ED] text-[11px] font-bold text-[#002761]">
                      <span className="w-2 h-2 rounded-full bg-[#1B8057]" />
                      {order.hd_wallet.network}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#757575]">Transaction Hash (TxHash):</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#002761]">
                          {shortenHash(latestTx.tx_hash, 12, 6)}
                        </span>
                        <a
                          href={getExplorerTxUrl(latestTx.tx_hash, order.hd_wallet.network)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#0056D2] font-semibold hover:underline"
                        >
                          View on Sepolia Etherscan
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#757575]">Amount Received:</span>
                      <span className="font-bold text-[#002761]">
                        {latestTx.amount_received.toFixed(2)} {order.hd_wallet.token_symbol} (
                        {order.hd_wallet.network} • ERC-20)
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#757575]">Deposit Address:</span>
                      <span className="font-mono font-semibold text-[#002761] break-all">
                        {order.hd_wallet.wallet_address}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* ON-CHAIN CONFIRMATION PROGRESS (0 / 40 BLOCKS) */}
              <div className="rounded-xl border border-[#DAE1ED] p-4 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-[#002761] flex items-center gap-2">
                    <RefreshCw
                      className={`w-4 h-4 text-[#0056D2] ${
                        order.order_status === 'Pending Payment' ||
                        order.order_status === 'Confirming'
                          ? 'animate-spin'
                          : ''
                      }`}
                    />
                    On-Chain Confirmation Progress: {confirmations} / 40 Blocks (
                    {progressPct}%)
                  </span>
                  <span className="text-xs font-semibold text-[#1B8057]">
                    {confirmations >= 40
                      ? '40/40 Finalized'
                      : confirmations >= 2
                      ? `${confirmations} Confirmations Reached`
                      : 'Listening for deposit...'}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-2 rounded-full bg-[#E3EEFF] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      confirmations >= 40 ? 'bg-[#1B8057]' : 'bg-[#0056D2]'
                    }`}
                    style={{ width: `${Math.max(confirmations > 0 ? 5 : 2, progressPct)}%` }}
                  />
                </div>

                {/* 3 Milestone Cards */}
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div
                    className={`rounded-xl border p-3 ${
                      latestTx
                        ? 'border-[#B2E3CE] bg-[#F3FBF7]'
                        : 'border-[#0056D2] bg-[#F3F8FF]'
                    }`}
                  >
                    <p className="font-bold text-[#002761]">
                      {latestTx ? 'Deposit Detected' : 'Awaiting Deposit'}
                    </p>
                    <p className="text-[#48546E] mt-1">
                      {latestTx ? `Block #${latestTx.block_number}` : '0/40 confirmations'}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border p-3 ${
                      confirmations >= 2
                        ? 'border-[#0056D2] bg-[#F3F8FF]'
                        : 'border-[#DAE1ED] bg-white'
                    }`}
                  >
                    <p className="font-bold text-[#002761]">2 Blocks • Provisional Access</p>
                    <p className="text-[#48546E] mt-1">
                      {confirmations >= 2
                        ? '2/40 Confirmations — Unlocked'
                        : 'Unlocks full lectures immediately'}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border p-3 ${
                      confirmations >= 40
                        ? 'border-[#B2E3CE] bg-[#F3FBF7]'
                        : 'border-[#DAE1ED] bg-white'
                    }`}
                  >
                    <p className="font-bold text-[#002761]">40 Blocks • Finality &amp; Certificate</p>
                    <p className="text-[#48546E] mt-1">
                      {confirmations >= 40
                        ? 'Paid • Auto-Sweep & Refund enabled'
                        : `${Math.max(0, 40 - confirmations)} blocks remaining • Auto-Sweep & Refund unlocked at 40/40`}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <a
                    href={getExplorerAddressUrl(order.hd_wallet.wallet_address)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] hover:underline"
                  >
                    View Deposit Address on Sepolia Etherscan
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* VIETQR PAYMENT FLOW */}
          {!isStablecoin && (
            <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#002761]">VietQR Bank Transfer</h2>
                <span className="px-3 py-1 rounded-full bg-[#E3EEFF] text-[#0056D2] text-xs font-semibold">
                  Vietcombank • Napas 247
                </span>
              </div>

              {order.order_status === 'Paid' ? (
                <div className="rounded-xl bg-[#E6F6EF] border border-[#B2E3CE] p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#1B8057]">VietQR Payment Confirmed!</p>
                    <p className="text-xs text-[#1B8057] mt-1">
                      Your enrollment is active in My Learning.
                    </p>
                  </div>
                  <Link
                    to="/my-learning"
                    className="px-4 py-2 rounded-lg bg-[#1B8057] text-white text-xs font-semibold"
                  >
                    Go to My Learning
                  </Link>
                </div>
              ) : (
                <div className="grid sm:grid-cols-12 gap-6 items-center">
                  <div className="sm:col-span-5 flex flex-col items-center">
                    <div className="p-3 rounded-2xl border border-[#DAE1ED] bg-white">
                      <QRCodeSVG
                        value={`VIETQR|VCB|1029384756|${order.final_amount.toFixed(2)}|${order.order_code}`}
                        size={160}
                        fgColor="#002761"
                      />
                    </div>
                    <p className="text-xs text-[#757575] mt-2">Scan via any Vietnamese Banking App</p>
                  </div>
                  <div className="sm:col-span-7 space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b border-[#DAE1ED]">
                      <span className="text-[#757575]">Bank Name</span>
                      <span className="font-bold text-[#002761]">Vietcombank</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-[#DAE1ED]">
                      <span className="text-[#757575]">Account Number</span>
                      <span className="font-mono font-bold text-[#002761]">1029384756</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-[#DAE1ED]">
                      <span className="text-[#757575]">Amount</span>
                      <span className="font-bold text-[#0056D2]">
                        ${order.final_amount.toFixed(2)} USD
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2">
                      <span className="text-[#757575]">Transfer Reference</span>
                      <button
                        type="button"
                        onClick={() => copyText(order.order_code, 'memo')}
                        className="inline-flex items-center gap-1.5 font-mono font-bold text-[#0056D2] cursor-pointer"
                      >
                        {order.order_code}
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => confirmVietQRPayment(order.order_code)}
                      className="w-full mt-2 py-2.5 rounded-lg bg-[#1B8057] hover:bg-[#146544] text-white font-semibold text-sm cursor-pointer"
                    >
                      Simulate VietQR Bank Confirmation
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* INTERACTIVE BLOCKCHAIN SIMULATOR FOR FRONTEND DEMO */}
          {isStablecoin &&
            order.order_status !== 'Paid' &&
            order.order_status !== 'Cancelled' && (
              <div className="rounded-2xl border border-dashed border-[#94B8F5] bg-[#F3F8FF] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#002761]">
                  <FlaskConical className="w-4 h-4 text-[#0056D2]" />
                  Web3 Event Watcher Demo Controls (Frontend Preview without waiting for Sepolia blocks)
                </div>
                <div className="flex flex-wrap gap-2">
                  {order.order_status === 'Pending Payment' && (
                    <>
                      <button
                        type="button"
                        onClick={() => advanceConfirmations(order.order_code, 2)}
                        className="px-3 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-semibold cursor-pointer"
                      >
                        Simulate Deposit (2/40 • Provisional Unlock)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          simulatePaymentException(order.order_code, 'UNDERPAYMENT')
                        }
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#F8C2C2] text-[#D32F2F] hover:bg-[#FDECEC] text-xs font-semibold cursor-pointer"
                      >
                        Simulate Underpayment
                      </button>
                      <button
                        type="button"
                        onClick={() => simulateOrderExpiry(order.order_code)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#DAE1ED] text-[#48546E] hover:bg-white text-xs font-semibold cursor-pointer"
                      >
                        Simulate 15m Timeout
                      </button>
                    </>
                  )}
                  {order.order_status === 'Confirming' && (
                    <>
                      <button
                        type="button"
                        onClick={() => advanceConfirmations(order.order_code, 40)}
                        className="px-3 py-1.5 rounded-lg bg-[#1B8057] hover:bg-[#146544] text-white text-xs font-semibold cursor-pointer"
                      >
                        Fast-Forward 40 Blocks (Finalize Paid &amp; Certificate)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          simulatePaymentException(order.order_code, 'CHAIN_REORG')
                        }
                        className="px-3 py-1.5 rounded-lg bg-white border border-[#F8C2C2] text-[#D32F2F] hover:bg-[#FDECEC] text-xs font-semibold cursor-pointer"
                      >
                        Simulate Chain Reorg
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
        </div>

        {/* Right Order Summary Card */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[#002761]">Order Summary</h2>
                <p className="text-xs text-[#757575] mt-0.5">Created: {createdDateStr}</p>
              </div>
              <span className="text-xs font-bold text-[#0056D2]">Order #{order.order_code}</span>
            </div>

            <div className="space-y-3">
              {order.items.map((item) => {
                const course = courses.find((c) => c.course_id === item.course_id);
                return (
                  <div key={item.order_item_id} className="flex items-center gap-3">
                    <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0">
                      <CourseThumbnail
                        categoryId={course?.category_id ?? 1}
                        className="w-full h-full"
                        compact
                      />
                    </div>
                    <p className="flex-1 text-sm font-bold text-[#002761] truncate">
                      {course?.title ?? `Course #${item.course_id}`}
                    </p>
                    <p className="text-sm font-bold text-[#002761]">${item.unit_price.toFixed(2)}</p>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#DAE1ED] space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#757575]">Payment Method:</span>
                <span className="font-bold text-[#002761]">
                  {order.hd_wallet
                    ? `Stablecoin (${order.hd_wallet.token_symbol} • ERC-20)`
                    : method?.method_name ?? 'VietQR'}
                </span>
              </div>
              {order.hd_wallet && (
                <div className="flex justify-between">
                  <span className="text-[#757575]">Network:</span>
                  <span className="font-bold text-[#002761]">{order.hd_wallet.network}</span>
                </div>
              )}
              <div className="flex justify-between pt-1">
                <span className="text-[#48546E]">Subtotal:</span>
                <span className="font-bold text-[#002761]">${order.total_amount_usd.toFixed(2)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-[#1B8057] font-semibold">
                  <span>Promo ({order.promo_code_label ?? 'DISCOUNT'}):</span>
                  <span>-${order.discount_amount.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#DAE1ED] flex items-baseline justify-between">
              <span className="text-base font-bold text-[#002761]">
                {order.order_status === 'Paid' || order.order_status === 'Confirming'
                  ? 'Total Paid'
                  : 'Total Due'}
              </span>
              <div className="text-right">
                <p
                  className={`text-2xl font-bold ${
                    order.order_status === 'Paid' || order.order_status === 'Confirming'
                      ? 'text-[#1B8057]'
                      : 'text-[#0056D2]'
                  }`}
                >
                  {order.hd_wallet
                    ? `${order.final_amount.toFixed(2)} ${order.hd_wallet.token_symbol}`
                    : `$${order.final_amount.toFixed(2)} USD`}
                </p>
                {order.hd_wallet && (
                  <p className="text-xs text-[#757575]">(≈ ${order.final_amount.toFixed(2)} USD)</p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#DAE1ED] text-center text-xs text-[#757575]">
              Need help with your transfer?{' '}
              <button
                type="button"
                onClick={() =>
                  openChat(
                    order.order_code,
                    `Discussing: Order #${order.order_code} (${order.order_status})`
                  )
                }
                className="font-semibold text-[#0056D2] hover:underline cursor-pointer"
              >
                Contact Support via Live Chat
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
