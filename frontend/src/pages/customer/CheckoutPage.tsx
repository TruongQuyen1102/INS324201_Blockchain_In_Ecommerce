import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Info,
  QrCode,
  User as UserIcon,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BLOCKCHAIN_NETWORKS } from '../../services/apiConfig';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';

export const CheckoutPage: React.FC = () => {
  const {
    currentUser,
    courses,
    cartCourseIds,
    selectedCartCourseIds,
    appliedPromoCode,
    paymentMethods,
    createOrder,
  } = useApp();

  const navigate = useNavigate();
  const [selectedMethod, setSelectedMethod] = useState<'STABLECOIN_ERC20' | 'VIETQR'>(
    'STABLECOIN_ERC20'
  );
  const [tokenSymbol, setTokenSymbol] = useState<'USDT' | 'USDC'>('USDT');
  const [networkKey, setNetworkKey] = useState<'sepolia' | 'hardhat'>('sepolia');

  if (!currentUser) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#002761] mb-3">Sign in to complete checkout</h1>
        <Link
          to="/signin"
          className="inline-flex px-6 py-2.5 rounded-lg bg-[#0056D2] text-white font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const checkoutCourseIds =
    selectedCartCourseIds.length > 0 ? selectedCartCourseIds : cartCourseIds;
  const selectedCourses = checkoutCourseIds
    .map((id) => courses.find((c) => c.course_id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  if (selectedCourses.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#002761] mb-2">No courses selected for checkout</h1>
        <p className="text-sm text-[#757575] mb-6">
          Add at least one course to your cart before proceeding to checkout.
        </p>
        <Link
          to="/courses"
          className="inline-flex px-6 py-2.5 rounded-lg bg-[#0056D2] text-white font-semibold text-sm"
        >
          Browse Courses
        </Link>
      </div>
    );
  }

  const subtotal = selectedCourses.reduce((sum, c) => sum + c.price_usd, 0);
  let discount = 0;
  if (appliedPromoCode) {
    discount =
      appliedPromoCode.discount_type === 'Percentage'
        ? Number(((subtotal * appliedPromoCode.discount_value) / 100).toFixed(2))
        : Math.min(subtotal, appliedPromoCode.discount_value);
  }
  const totalPayable = Math.max(0, Number((subtotal - discount).toFixed(2)));
  const stablecoinEnabled =
    paymentMethods.find((m) => m.method_code === 'STABLECOIN_ERC20')?.is_enabled ?? true;
  const vietqrEnabled =
    paymentMethods.find((m) => m.method_code === 'VIETQR')?.is_enabled ?? true;

  const networkCfg = BLOCKCHAIN_NETWORKS[networkKey];

  const handleConfirmOrder = async () => {
    const order = await createOrder({
      courseIds: selectedCourses.map((c) => c.course_id),
      paymentMethodCode: selectedMethod,
      tokenSymbol,
      networkKey,
      promoCode: appliedPromoCode,
    });
    if (order) {
      navigate(`/payment/${order.order_code}`);
    }
  };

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
        <span className="font-semibold text-[#002761]">Checkout</span>
      </nav>

      {/* Header */}
      <div className="pb-6 border-b border-[#DAE1ED]">
        <h1 className="text-3xl font-bold text-[#002761]">Checkout</h1>
        <p className="text-sm text-[#48546E] mt-1">
          Select your payment method and network to complete your enrollment
        </p>
      </div>

      <div className="mt-7 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Payment Selection */}
        <div className="lg:col-span-7 space-y-6">
          {/* Enrolling As Banner */}
          <div className="rounded-xl bg-[#F3F8FF] border border-[#D4E5FF] px-4 py-3 flex items-center gap-2.5 text-sm text-[#002761]">
            <UserIcon className="w-4 h-4 text-[#0056D2] shrink-0" />
            <span>
              Enrolling as: <strong>{currentUser.full_name}</strong> ({currentUser.email})
            </span>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#002761] mb-4">Payment Method</h2>

            <div className="space-y-4">
              {/* Stablecoin ERC-20 Card */}
              {stablecoinEnabled && (
                <div
                  onClick={() => setSelectedMethod('STABLECOIN_ERC20')}
                  className={`rounded-2xl border-2 p-5 transition-all cursor-pointer ${
                    selectedMethod === 'STABLECOIN_ERC20'
                      ? 'border-[#0056D2] bg-[#F3F8FF]/60 shadow-card'
                      : 'border-[#DAE1ED] bg-white hover:border-[#94B8F5]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedMethod === 'STABLECOIN_ERC20'
                            ? 'border-[#0056D2]'
                            : 'border-[#94A3B8]'
                        }`}
                      >
                        {selectedMethod === 'STABLECOIN_ERC20' && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#0056D2]" />
                        )}
                      </span>
                      <span className="text-base font-bold text-[#002761]">
                        Stablecoin (USDT / USDC • ERC-20)
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F6EF] text-[#1B8057]">
                      <Zap className="w-3.5 h-3.5" />
                      0% Conversion Fee • Instant Unlock
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-3 pl-8">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-white border border-[#DAE1ED] text-[#002761]">
                      ETH
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-white border border-[#DAE1ED] text-[#1B8057]">
                      USDT / USDC
                    </span>
                  </div>

                  {selectedMethod === 'STABLECOIN_ERC20' && (
                    <div
                      className="mt-5 pt-4 border-t border-[#D4E5FF] pl-0 sm:pl-8 space-y-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#48546E] mb-2">
                            Select Token
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setTokenSymbol('USDT')}
                              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                                tokenSymbol === 'USDT'
                                  ? 'bg-[#0056D2] text-white shadow-xs'
                                  : 'bg-white border border-[#DAE1ED] text-[#1F1F1F] hover:border-[#0056D2]'
                              }`}
                            >
                              USDT (Tether)
                            </button>
                            <button
                              type="button"
                              onClick={() => setTokenSymbol('USDC')}
                              className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                                tokenSymbol === 'USDC'
                                  ? 'bg-[#0056D2] text-white shadow-xs'
                                  : 'bg-white border border-[#DAE1ED] text-[#1F1F1F] hover:border-[#0056D2]'
                              }`}
                            >
                              USDC (USD Coin)
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#48546E] mb-2">
                            Blockchain Network
                          </label>
                          <select
                            value={networkKey}
                            onChange={(e) =>
                              setNetworkKey(e.target.value as 'sepolia' | 'hardhat')
                            }
                            className="w-full px-3.5 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-semibold text-[#002761] focus:outline-none focus:border-[#0056D2]"
                          >
                            <option value="sepolia">● Ethereum Sepolia (Testnet)</option>
                            <option value="hardhat">● Hardhat Local (Chain 31337)</option>
                          </select>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#E3EEFF]/70 border border-[#C6DCFF] p-3.5 flex items-start gap-2.5 text-xs text-[#002761] leading-relaxed">
                        <Info className="w-4 h-4 text-[#0056D2] shrink-0 mt-0.5" />
                        <span>
                          A dedicated BIP44 deposit address (0x...) on{' '}
                          <strong>{networkCfg.shortName}</strong> with a 15-minute payment window
                          will be generated upon clicking Confirm Order. Course access unlocks at 2
                          confirmations.
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* VietQR Bank Transfer Card */}
              {vietqrEnabled && (
                <div
                  onClick={() => setSelectedMethod('VIETQR')}
                  className={`rounded-2xl border-2 p-5 transition-all cursor-pointer flex flex-wrap items-center justify-between gap-4 ${
                    selectedMethod === 'VIETQR'
                      ? 'border-[#0056D2] bg-[#F3F8FF]/60 shadow-card'
                      : 'border-[#DAE1ED] bg-white hover:border-[#94B8F5]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selectedMethod === 'VIETQR' ? 'border-[#0056D2]' : 'border-[#94A3B8]'
                      }`}
                    >
                      {selectedMethod === 'VIETQR' && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0056D2]" />
                      )}
                    </span>
                    <div>
                      <p className="text-base font-bold text-[#002761]">VietQR Bank Transfer</p>
                      <p className="text-xs text-[#757575] mt-0.5">
                        Scan QR code via any Vietnamese banking app (24/7 instant settlement)
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F8FF] border border-[#DAE1ED] text-xs font-bold text-[#002761]">
                    <QrCode className="w-3.5 h-3.5 text-[#0056D2]" />
                    VietQR / Napas 247
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#002761]">Order Summary</h2>
              <Link to="/cart" className="text-xs font-semibold text-[#0056D2] hover:underline">
                Edit Cart
              </Link>
            </div>

            <div className="space-y-3">
              {selectedCourses.map((course) => (
                <div key={course.course_id} className="flex items-center gap-3">
                  <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0">
                    <CourseThumbnail
                      categoryId={course.category_id}
                      className="w-full h-full"
                      compact
                    />
                  </div>
                  <p className="flex-1 text-sm font-bold text-[#002761] truncate">{course.title}</p>
                  <p className="text-sm font-bold text-[#002761] shrink-0">
                    ${course.price_usd.toFixed(2)}
                  </p>
                </div>
              ))}
            </div>

            {appliedPromoCode && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6F6EF] text-[#1B8057] text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Promo Code: {appliedPromoCode.code} (
                {appliedPromoCode.discount_type === 'Percentage'
                  ? `-${appliedPromoCode.discount_value}%`
                  : `-$${appliedPromoCode.discount_value}`}
                )
              </div>
            )}

            <div className="pt-4 border-t border-[#DAE1ED] space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#757575]">Selected Channel:</span>
                <span className="font-bold text-[#002761]">
                  {selectedMethod === 'STABLECOIN_ERC20'
                    ? `Stablecoin (${tokenSymbol} • ERC-20)`
                    : 'VietQR Bank Transfer'}
                </span>
              </div>
              {selectedMethod === 'STABLECOIN_ERC20' && (
                <div className="flex items-center justify-between">
                  <span className="text-[#757575]">Network:</span>
                  <span className="font-bold text-[#002761]">{networkCfg.shortName}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2">
                <span className="text-[#48546E]">Subtotal:</span>
                <span className="font-bold text-[#002761]">${subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between text-[#1B8057] font-semibold">
                  <span>Promo Discount:</span>
                  <span>-${discount.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#DAE1ED] flex items-start justify-between">
              <span className="text-base font-bold text-[#002761]">Total Payable</span>
              <div className="text-right">
                <p className="text-xl font-bold text-[#002761]">${totalPayable.toFixed(2)} USD</p>
                {selectedMethod === 'STABLECOIN_ERC20' && (
                  <p className="text-base font-bold text-[#0056D2]">
                    = {totalPayable.toFixed(2)} {tokenSymbol}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmOrder}
              className="w-full py-3.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              Confirm Order &amp; Generate Payment
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-xs text-[#757575] text-center">
              {selectedMethod === 'STABLECOIN_ERC20'
                ? 'Instant unlock at 2 confirmations • 40-block finality'
                : '24/7 VietQR instant verification • Lifetime course access'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
