import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  History,
  ImagePlus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useTech, type TechRefundRecord } from '../../context/TechContext';
import { sendStablecoinWithMetaMask } from '../../services/web3Service';

export const TechPaymentGatewayPage: React.FC = () => {
  const {
    overview,
    treasuryConfig,
    treasuryAudits,
    paymentMethods,
    refunds,
    updateTreasury,
    togglePaymentMethod,
    updatePaymentMethodConfig,
    executeRefund,
    showToast,
  } = useTech();

  // Refund Payout Modal State
  const [selectedRefund, setSelectedRefund] = useState<TechRefundRecord | null>(null);
  const [payoutMode, setPayoutMode] = useState<'onchain' | 'manual'>('onchain');
  const [manualTxHash, setManualTxHash] = useState('');
  const [payoutNote, setPayoutNote] = useState('');
  const [payoutBusy, setPayoutBusy] = useState(false);

  const stablecoinMethod = paymentMethods.find((m) => m.method_code === 'STABLECOIN_ERC20');
  const vietqrMethod = paymentMethods.find((m) => m.method_code === 'VIETQR');

  // Treasury form
  const [newTreasuryAddr, setNewTreasuryAddr] = useState('');
  const [lowGasThreshold, setLowGasThreshold] = useState('0.05');
  const [auditReason, setAuditReason] = useState('');
  const [savingTreasury, setSavingTreasury] = useState(false);

  // VietQR form
  const [bankName, setBankName] = useState('MBBank');
  const [bankBin, setBankBin] = useState('970422');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('COURSE EDUCATION JSC');
  const [memoFormat, setMemoFormat] = useState('COURSE {ORDER_CODE}');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [savingQr, setSavingQr] = useState(false);
  const qrInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (treasuryConfig) {
      setNewTreasuryAddr(treasuryConfig.treasury_address || '');
      setLowGasThreshold(String(treasuryConfig.low_gas_threshold_eth ?? 0.05));
    }
  }, [treasuryConfig]);

  useEffect(() => {
    if (vietqrMethod?.config_details) {
      const cfg = vietqrMethod.config_details;
      setBankName(String(cfg.bank_name || cfg.bank || 'MBBank'));
      setBankBin(String(cfg.bank_bin || '970422'));
      setAccountNumber(String(cfg.account_number || cfg.account_no || ''));
      setAccountName(String(cfg.account_name || 'COURSE EDUCATION JSC'));
      setMemoFormat(String(cfg.memo_format || 'COURSE {ORDER_CODE}'));
      setQrImageUrl(String(cfg.qr_image_url || ''));
    }
  }, [vietqrMethod]);

  const handleSaveTreasury = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTreasury(true);
    const ok = await updateTreasury({
      new_address: newTreasuryAddr,
      low_gas_threshold_eth: Number(lowGasThreshold),
      reason: auditReason,
    });
    setSavingTreasury(false);
    if (ok) setAuditReason('');
  };

  const handleQrFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setQrImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveVietQr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vietqrMethod) return;
    setSavingQr(true);
    await updatePaymentMethodConfig(vietqrMethod.payment_method_id, {
      bank_name: bankName.trim(),
      bank_bin: bankBin.trim(),
      account_number: accountNumber.trim(),
      account_name: accountName.trim(),
      memo_format: memoFormat.trim(),
      qr_image_url: qrImageUrl,
    });
    setSavingQr(false);
  };

  const openRefundModal = (rec: TechRefundRecord) => {
    setSelectedRefund(rec);
    // HD Deposit Wallets support server-side Auto On-Chain refund (via MASTER_MNEMONIC + Gas Station).
    // Enterprise Treasury Vault is non-custodial, so default to MetaMask / Manual Tx Hash.
    const isHdSource =
      rec.method_code === 'STABLECOIN_ERC20' && rec.refund_source.startsWith('HD Deposit');
    setPayoutMode(isHdSource ? 'onchain' : 'manual');
    setManualTxHash('');
    setPayoutNote('');
  };

  const handleMetaMaskTreasuryTransfer = async () => {
    if (!selectedRefund) return;
    if (!/^0x[a-fA-F0-9]{40}$/.test(selectedRefund.destination_address)) {
      showToast('Invalid customer wallet address for ERC-20 refund.', 'error');
      return;
    }
    setPayoutBusy(true);
    try {
      const networkKey = selectedRefund.network?.toLowerCase().includes('sepolia')
        ? 'sepolia'
        : 'hardhat';
      const tokenSymbol = selectedRefund.token_symbol === 'USDT' ? 'USDT' : 'USDC';

      const txRes = await sendStablecoinWithMetaMask({
        depositAddress: selectedRefund.destination_address,
        amount: selectedRefund.refund_amount,
        tokenSymbol,
        networkKey,
      });

      setManualTxHash(txRes.txHash);
      const ok = await executeRefund(selectedRefund.refund_id, {
        mode: 'manual',
        refund_tx_hash: txRes.txHash,
        admin_note: payoutNote.trim() || `Paid via MetaMask from ${txRes.fromAddress}`,
      });
      if (ok) setSelectedRefund(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'MetaMask transfer failed.', 'error');
    } finally {
      setPayoutBusy(false);
    }
  };

  const handleExecuteRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRefund) return;
    setPayoutBusy(true);
    const ok = await executeRefund(selectedRefund.refund_id, {
      mode: payoutMode,
      refund_tx_hash: payoutMode === 'manual' ? manualTxHash.trim() : undefined,
      admin_note: payoutNote.trim() || undefined,
    });
    setPayoutBusy(false);
    if (ok) setSelectedRefund(null);
  };

  const approvedCount = refunds.filter((r) => r.refund_status === 'Approved').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold text-[#002761] leading-tight">
          Payment Gateway &amp; Refund Execution
        </h1>
        <p className="text-sm text-[#48546E] mt-1">
          Execute Sales-approved refunds from HD Deposit Wallets or Enterprise Treasury, and manage
          Stablecoin &amp; VietQR gateways.
        </p>
      </div>

      {/* Refund Payout Queue (HD Deposit Wallet + Gas Station vs Enterprise Treasury Vault) */}
      <section className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#FFF4E5] text-[#C86A00] flex items-center justify-center">
              <RotateCcw className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#002761]">
                Refund Payout Queue
                {approvedCount > 0 && (
                  <span className="ml-2 px-2.5 py-0.5 rounded-full bg-[#FFF4E5] text-[#C86A00] text-xs font-bold">
                    {approvedCount} Ready for Payout
                  </span>
                )}
              </h2>
              <p className="text-xs text-[#64748B]">
                Unswept exceptions refund directly from HD Deposit Wallet (Gas Station funded);
                swept orders refund from Enterprise Treasury.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EEF2F7] text-[11px] font-bold uppercase tracking-wider text-[#48546E]">
                <th className="py-3 px-4 text-center">Order &amp; Customer</th>
                <th className="py-3 px-4 text-center">Amount</th>
                <th className="py-3 px-4 text-center">Refund Source</th>
                <th className="py-3 px-4 text-center">Destination Wallet / Bank</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-xs">
              {refunds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#64748B]">
                    No refund requests recorded yet.
                  </td>
                </tr>
              ) : (
                refunds.map((rec) => {
                  const isHdSource = rec.refund_source.startsWith('HD Deposit');
                  const isApproved = rec.refund_status === 'Approved';
                  const isRefunded = rec.refund_status === 'Refunded';

                  return (
                    <tr key={rec.refund_id} className="hover:bg-[#F8FAFF]">
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <p className="font-bold text-[#0056D2]">
                          #{rec.refund_id} • {rec.order_code}
                        </p>
                        <p className="text-[11px] text-[#64748B]">{rec.customer_name}</p>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#002761] whitespace-nowrap text-center">
                        ${rec.refund_amount.toFixed(2)}
                        <span className="block text-[10px] font-normal text-[#64748B]">
                          {rec.method_code === 'VIETQR' ? 'VietQR' : rec.token_symbol}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isHdSource
                              ? 'bg-[#E3EEFF] text-[#0056D2]'
                              : rec.method_code === 'VIETQR'
                              ? 'bg-[#E6F6EF] text-[#1B8057]'
                              : 'bg-[#002761] text-white'
                          }`}
                        >
                          {isHdSource && rec.derivation_index !== null
                            ? `HD Wallet #${rec.derivation_index} (+ Gas Station)`
                            : rec.refund_source}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#334155] text-center max-w-[180px] truncate">
                        {rec.destination_address
                          ? rec.destination_address.length > 20
                            ? `${rec.destination_address.slice(0, 10)}...${rec.destination_address.slice(-6)}`
                            : rec.destination_address
                          : '—'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isRefunded
                              ? 'bg-[#E6F6EF] text-[#1B8057]'
                              : isApproved
                              ? 'bg-[#FFF4E5] text-[#C86A00]'
                              : rec.refund_status === 'Rejected'
                              ? 'bg-[#FDECEC] text-[#D32F2F]'
                              : 'bg-[#F1F5F9] text-[#48546E]'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {rec.refund_status.replace('_', ' ')}
                        </span>
                        {rec.refund_tx_hash && (
                          <p className="font-mono text-[10px] text-[#1B8057] mt-0.5">
                            {rec.refund_tx_hash.slice(0, 12)}...
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        {isApproved ? (
                          <button
                            type="button"
                            onClick={() => openRefundModal(rec)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold shadow-xs cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            Execute Payout
                          </button>
                        ) : isRefunded ? (
                          <span className="inline-flex items-center gap-1 text-[#1B8057] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Settled
                          </span>
                        ) : (
                          <span className="text-[#94A3B8]">Awaiting Sales</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Stablecoin (ERC-20) Gateway & Treasury Card */}
        <form
          onSubmit={handleSaveTreasury}
          className="lg:col-span-7 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF2F7]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E8F1FF] text-[#0056D2] flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#002761]">Stablecoin (ERC-20) Gateway</h2>
                <p className="text-xs text-[#64748B]">BIP44 HD Wallets &amp; Auto-Sweep Engine</p>
              </div>
            </div>

            {stablecoinMethod && (
              <label className="inline-flex items-center gap-2.5 cursor-pointer">
                <span className="text-xs font-bold text-[#002761]">
                  {stablecoinMethod.is_enabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={stablecoinMethod.is_enabled}
                  onClick={() =>
                    void togglePaymentMethod(
                      stablecoinMethod.payment_method_id,
                      !stablecoinMethod.is_enabled
                    )
                  }
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                    stablecoinMethod.is_enabled ? 'bg-[#1B8057]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-all ${
                      stablecoinMethod.is_enabled ? 'left-5.5' : 'left-0.5'
                    }`}
                  />
                </button>
              </label>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#48546E] mb-1.5">
                Master Vault Treasury Address
              </label>
              <input
                type="text"
                required
                value={newTreasuryAddr}
                onChange={(e) => setNewTreasuryAddr(e.target.value)}
                placeholder="0x..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] font-mono text-xs font-semibold text-[#002761] focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#48546E] mb-1.5">
                  Gas Station Wallet (Read-only)
                </label>
                <input
                  type="text"
                  disabled
                  value={overview?.gasStation.address || treasuryConfig?.gas_station_address || '—'}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] bg-[#F8FAFC] font-mono text-xs text-[#64748B] cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#48546E] mb-1.5">
                  Low Gas Alert Threshold (ETH)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.001"
                  value={lowGasThreshold}
                  onChange={(e) => setLowGasThreshold(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm font-semibold text-[#002761] focus:outline-none focus:border-[#0056D2]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#EEF2F7]">
                <span className="text-[#64748B] block">Required Finality Confirmations</span>
                <strong className="text-[#002761] mt-0.5 block">
                  2 Blocks Provisional / 40 Blocks Finalized
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#EEF2F7]">
                <span className="text-[#64748B] block">BIP-44 HD Derivation Path</span>
                <strong className="font-mono text-[#002761] mt-0.5 block">
                  m/44&apos;/60&apos;/0&apos;/0/index
                </strong>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#48546E] mb-1.5">
                Mandatory Audit Reason (for Treasury Update)
              </label>
              <input
                type="text"
                required
                value={auditReason}
                onChange={(e) => setAuditReason(e.target.value)}
                placeholder="e.g. Scheduled quarterly cold-vault key rotation..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingTreasury}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] disabled:opacity-60 text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {savingTreasury ? 'Saving...' : 'Update Treasury & Write Audit Log'}
              </button>
            </div>
          </div>
        </form>

        {/* VietQR Bank Transfer Configuration */}
        <form
          onSubmit={handleSaveVietQr}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF2F7]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E6F6EF] text-[#1B8057] flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#002761]">VietQR Bank Transfer</h2>
                <p className="text-xs text-[#64748B]">Synced immediately to Customer Checkout</p>
              </div>
            </div>

            {vietqrMethod && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <span className="text-xs font-bold text-[#002761]">
                  {vietqrMethod.is_enabled ? 'Enabled' : 'Disabled'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={vietqrMethod.is_enabled}
                  onClick={() =>
                    void togglePaymentMethod(vietqrMethod.payment_method_id, !vietqrMethod.is_enabled)
                  }
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                    vietqrMethod.is_enabled ? 'bg-[#1B8057]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-all ${
                      vietqrMethod.is_enabled ? 'left-5.5' : 'left-0.5'
                    }`}
                  />
                </button>
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#48546E] mb-1">
                Bank Name
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#48546E] mb-1">
                Bank BIN Code
              </label>
              <input
                type="text"
                value={bankBin}
                onChange={(e) => setBankBin(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#48546E] mb-1">
              Bank Account Number
            </label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="0123456789"
              className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm font-mono focus:outline-none focus:border-[#0056D2]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#48546E] mb-1">
              Account Holder Name
            </label>
            <input
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#48546E] mb-1">
              Transfer Memo Format
            </label>
            <input
              type="text"
              value={memoFormat}
              onChange={(e) => setMemoFormat(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm font-mono focus:outline-none focus:border-[#0056D2]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#48546E] mb-1.5">
              Custom VietQR Image
            </label>
            <input
              ref={qrInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleQrFileUpload}
            />
            <div className="flex items-center gap-3">
              {qrImageUrl && (
                <img
                  src={qrImageUrl}
                  alt="VietQR"
                  className="w-16 h-16 rounded-lg object-contain border border-[#DAE1ED] p-1 bg-white"
                />
              )}
              <button
                type="button"
                onClick={() => qrInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#0056D2] cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Upload QR Image
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingQr}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#002761] hover:bg-[#001B44] text-white text-xs font-bold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {savingQr ? 'Saving...' : 'Save VietQR Configuration'}
          </button>
        </form>
      </div>

      {/* Treasury Change Audit Logs (Centered Table) */}
      <section className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#EEF2F7] flex items-center gap-2.5">
          <History className="w-4.5 h-4.5 text-[#0056D2]" />
          <h2 className="text-lg font-bold text-[#002761]">Treasury Change Audit Logs</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EEF2F7] text-[11px] font-bold uppercase tracking-wider text-[#48546E]">
                <th className="py-3 px-4 text-center">Time</th>
                <th className="py-3 px-4 text-center">Changed By</th>
                <th className="py-3 px-4 text-center">Old Address</th>
                <th className="py-3 px-4 text-center">New Address</th>
                <th className="py-3 px-4 text-center">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-xs">
              {treasuryAudits.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#64748B]">
                    No Treasury address changes have been recorded yet.
                  </td>
                </tr>
              ) : (
                treasuryAudits.map((a) => (
                  <tr key={a.audit_id} className="hover:bg-[#F8FAFF]">
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap text-center">
                      {new Date(a.changed_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#002761] whitespace-nowrap text-center">
                      {a.changed_by_name}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#64748B] text-center">
                      {a.old_address.slice(0, 10)}...{a.old_address.slice(-6)}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[#0056D2] text-center">
                      {a.new_address.slice(0, 10)}...{a.new_address.slice(-6)}
                    </td>
                    <td className="py-3 px-4 text-[#334155] text-center">{a.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Execute Refund Payout Modal */}
      {selectedRefund && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleExecuteRefund}
            className="bg-white rounded-2xl border border-[#DAE1ED] max-w-lg w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#EEF2F7] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#002761]">
                  Execute Refund Payout #{selectedRefund.refund_id}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {selectedRefund.order_code} • {selectedRefund.customer_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRefund(null)}
                className="p-1 text-[#64748B] hover:text-[#002761] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F3F8FF] border border-[#DCE8FA] space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Refund Amount</span>
                <strong className="text-[#002761]">
                  ${selectedRefund.refund_amount.toFixed(2)} {selectedRefund.token_symbol}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Auto-Detected Source</span>
                <strong className="text-[#0056D2]">{selectedRefund.refund_source}</strong>
              </div>
              <div className="pt-1 border-t border-[#DCE8FA]">
                <span className="text-[#64748B] block">Customer Destination (`from_address`)</span>
                <code className="font-mono font-bold text-[#002761] break-all">
                  {selectedRefund.destination_address}
                </code>
              </div>
            </div>

            {selectedRefund.method_code === 'STABLECOIN_ERC20' &&
              selectedRefund.refund_source.startsWith('HD Deposit') && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPayoutMode('onchain')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                      payoutMode === 'onchain'
                        ? 'bg-[#E8F1FF] border-[#0056D2] text-[#002761]'
                        : 'bg-white border-[#DAE1ED] text-[#64748B]'
                    }`}
                  >
                    Auto On-Chain ERC-20
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayoutMode('manual')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                      payoutMode === 'manual'
                        ? 'bg-[#E8F1FF] border-[#0056D2] text-[#002761]'
                        : 'bg-white border-[#DAE1ED] text-[#64748B]'
                    }`}
                  >
                    Manual Tx Hash (MetaMask)
                  </button>
                </div>
              )}

            {payoutMode === 'onchain' &&
            selectedRefund.refund_source.startsWith('HD Deposit') ? (
              <div className="p-3 rounded-xl bg-[#E6F6EF]/60 border border-[#B2E3CE] text-xs text-[#1B8057] leading-relaxed">
                Backend will fund ETH gas from Gas Station to Order HD Wallet #
                {selectedRefund.derivation_index}, then transfer {selectedRefund.refund_amount}{' '}
                {selectedRefund.token_symbol} directly back to the customer&apos;s wallet and
                revoke course access.
              </div>
            ) : (
              <div className="space-y-3">
                {selectedRefund.method_code === 'STABLECOIN_ERC20' ? (
                  <div className="p-3 rounded-xl bg-[#FFF8EB] border border-[#FCD9A8] space-y-2">
                    <p className="text-xs text-[#92400E] leading-relaxed">
                      <strong>Non-Custodial Treasury Security:</strong> Funds were already swept to
                      Enterprise Treasury ({overview?.treasury.address.slice(0, 8)}...
                      {overview?.treasury.address.slice(-4)}), whose private key is never stored on
                      the server. Switch MetaMask to your Treasury wallet and click below to sign
                      the on-chain refund:
                    </p>
                    <button
                      type="button"
                      disabled={payoutBusy}
                      onClick={() => void handleMetaMaskTreasuryTransfer()}
                      className="w-full py-2.5 px-3 rounded-lg bg-[#F28100] hover:bg-[#D97200] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      {payoutBusy
                        ? 'Confirming in MetaMask...'
                        : `Send ${selectedRefund.refund_amount} ${selectedRefund.token_symbol} via MetaMask & Confirm`}
                    </button>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-[#002761] mb-1">
                      VietQR Bank Transfer Reference / Receipt ID
                    </label>
                    <input
                      type="text"
                      required
                      value={manualTxHash}
                      onChange={(e) => setManualTxHash(e.target.value)}
                      placeholder="FT261209..."
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DAE1ED] font-mono text-xs focus:outline-none focus:border-[#0056D2]"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#002761] mb-1">
                Technician Settlement Note (optional)
              </label>
              <input
                type="text"
                value={payoutNote}
                onChange={(e) => setPayoutNote(e.target.value)}
                placeholder="e.g. Verified tx confirmed on-chain."
                className="w-full px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedRefund(null)}
                className="px-4 py-2 rounded-lg border border-[#DAE1ED] text-xs font-bold text-[#48546E] cursor-pointer"
              >
                Cancel
              </button>
              {(payoutMode === 'onchain' && selectedRefund.refund_source.startsWith('HD Deposit')) ||
              selectedRefund.method_code !== 'STABLECOIN_ERC20' ? (
                <button
                  type="submit"
                  disabled={payoutBusy}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {payoutBusy
                    ? 'Executing...'
                    : payoutMode === 'onchain'
                    ? 'Execute On-Chain Refund'
                    : 'Confirm Refunded'}
                </button>
              ) : null}
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
