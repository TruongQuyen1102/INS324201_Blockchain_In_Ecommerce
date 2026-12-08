import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  History,
  ImagePlus,
  Save,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useTech } from '../../context/TechContext';

export const TechPaymentGatewayPage: React.FC = () => {
  const {
    overview,
    treasuryConfig,
    treasuryAudits,
    paymentMethods,
    updateTreasury,
    togglePaymentMethod,
    updatePaymentMethodConfig,
  } = useTech();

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold text-[#002761] leading-tight">
          Payment Gateway Management
        </h1>
        <p className="text-sm text-[#48546E] mt-1">
          Configure Enterprise Treasury Wallet, toggle checkout payment rails, and update VietQR
          bank settlement details.
        </p>
      </div>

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
    </div>
  );
};
