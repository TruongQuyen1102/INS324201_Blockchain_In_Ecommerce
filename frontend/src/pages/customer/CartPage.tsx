import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  ShoppingCart,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';

export const CartPage: React.FC = () => {
  const {
    currentUser,
    courses,
    categories,
    cartCourseIds,
    selectedCartCourseIds,
    appliedPromoCode,
    removeFromCart,
    toggleCartSelection,
    selectAllCart,
    applyPromoCode,
    removePromoCode,
  } = useApp();

  const navigate = useNavigate();
  const [promoInput, setPromoInput] = useState(appliedPromoCode?.code ?? '');
  const [promoError, setPromoError] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-20 text-center">
        <ShoppingCart className="w-12 h-12 text-[#0056D2] mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Sign in to view your cart</h1>
        <p className="text-sm text-[#757575] mb-6">
          Add courses and pay with USDT/USDC Stablecoins or VietQR.
        </p>
        <Link
          to="/signin"
          className="inline-flex items-center px-6 py-2.5 rounded-lg bg-[#0056D2] text-white font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const cartCourses = cartCourseIds
    .map((id) => courses.find((c) => c.course_id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const selectedCourses = cartCourses.filter((c) => selectedCartCourseIds.includes(c.course_id));
  const allSelected = cartCourses.length > 0 && selectedCourses.length === cartCourses.length;

  const subtotal = selectedCourses.reduce((sum, c) => sum + c.price_usd, 0);
  let discount = 0;
  if (appliedPromoCode && subtotal > 0) {
    discount =
      appliedPromoCode.discount_type === 'Percentage'
        ? Number(((subtotal * appliedPromoCode.discount_value) / 100).toFixed(2))
        : Math.min(subtotal, appliedPromoCode.discount_value);
  }
  const totalPayable = Math.max(0, Number((subtotal - discount).toFixed(2)));

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    if (!promoInput.trim()) return;
    const res = await applyPromoCode(promoInput);
    if (!res.ok) setPromoError(res.error ?? 'Invalid promo code.');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-[#757575] mb-3">
        <Link to="/" className="hover:text-[#0056D2]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span>Cart</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-[#002761]">Cart List</span>
      </nav>

      {/* Header */}
      <div className="pb-6 border-b border-[#DAE1ED]">
        <h1 className="text-3xl font-bold text-[#002761]">Shopping Cart</h1>
        <p className="text-sm text-[#48546E] mt-1">
          {cartCourses.length} {cartCourses.length === 1 ? 'course' : 'courses'} in your cart •
          Lifetime access upon enrollment
        </p>
      </div>

      {cartCourses.length === 0 ? (
        <div className="mt-8 bg-white rounded-2xl border border-[#DAE1ED] p-14 text-center shadow-card">
          <div className="w-14 h-14 rounded-full bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center mx-auto mb-4">
            <ShoppingCart className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#002761]">Your shopping cart is empty</h2>
          <p className="text-sm text-[#757575] mt-1 mb-6">
            Explore our published Web3, AI, and engineering tracks to start learning.
          </p>
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm"
          >
            Browse Courses
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-7 grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Course Items */}
          <div className="lg:col-span-8 space-y-4">
            {/* Select All Bar */}
            <div className="bg-white rounded-xl border border-[#DAE1ED] px-5 py-3.5 flex items-center justify-between shadow-xs">
              <label className="inline-flex items-center gap-3 text-sm font-bold text-[#002761] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => selectAllCart(e.target.checked)}
                  className="w-4.5 h-4.5 rounded accent-[#0056D2]"
                />
                Select All ({cartCourses.length} {cartCourses.length === 1 ? 'course' : 'courses'})
              </label>
              <span className="text-xs text-[#757575]">{selectedCourses.length} selected</span>
            </div>

            {cartCourses.map((course) => {
              const cat = categories.find((c) => c.category_id === course.category_id);
              const isChecked = selectedCartCourseIds.includes(course.course_id);

              return (
                <div
                  key={course.course_id}
                  className={`bg-white rounded-2xl border p-5 shadow-card flex flex-col sm:flex-row sm:items-center gap-4 transition-colors ${
                    isChecked ? 'border-[#BFD7FF]' : 'border-[#DAE1ED]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleCartSelection(course.course_id)}
                    className="w-4.5 h-4.5 rounded accent-[#0056D2] shrink-0 cursor-pointer"
                  />

                  <Link
                    to={`/courses/${course.course_code}`}
                    className="w-full sm:w-36 h-24 rounded-xl overflow-hidden shrink-0"
                  >
                    <CourseThumbnail
                      categoryId={course.category_id}
                      className="w-full h-full"
                      compact
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    {cat && (
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E3EEFF] text-[#0056D2] mb-1.5">
                        {cat.category_name}
                      </span>
                    )}
                    <Link
                      to={`/courses/${course.course_code}`}
                      className="block text-base font-bold text-[#002761] hover:text-[#0056D2] truncate"
                    >
                      {course.title}
                    </Link>
                    <p className="text-xs text-[#757575] mt-1 flex items-center gap-1.5 flex-wrap">
                      <span>{course.instructor_name}</span>
                      <span>• {course.difficulty_level}</span>
                      <span>• {course.total_hours} total hours</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-0.5 font-bold text-[#002761]">
                        <Star className="w-3.5 h-3.5 fill-[#F28100] text-[#F28100]" />
                        {course.rating.toFixed(2)}
                      </span>
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 sm:pl-4">
                    <p className="text-xl font-bold text-[#0056D2]">
                      ${course.price_usd.toFixed(2)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(course.course_id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#D32F2F] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="pt-2">
              <Link
                to="/courses"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0056D2] hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                Continue Browsing Courses
              </Link>
            </div>
          </div>

          {/* Right Order Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-5">
              <h2 className="text-xl font-bold text-[#002761]">Order Summary</h2>

              {/* Promo Code Input */}
              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1.5">
                  Promotional Code
                </label>
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="e.g. WELCOME10"
                    className="flex-1 px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-sm uppercase focus:outline-none focus:border-[#0056D2]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg border border-[#0056D2] text-[#0056D2] hover:bg-[#0056D2] hover:text-white text-sm font-semibold cursor-pointer"
                  >
                    Apply
                  </button>
                </form>

                {promoError && (
                  <p className="text-xs text-[#D32F2F] font-medium mt-1.5">{promoError}</p>
                )}

                {appliedPromoCode && (
                  <div className="mt-2.5 flex items-center justify-between px-3 py-2 rounded-lg bg-[#E6F6EF] border border-[#B2E3CE] text-xs font-semibold text-[#1B8057]">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {appliedPromoCode.code} applied (
                      {appliedPromoCode.discount_type === 'Percentage'
                        ? `${appliedPromoCode.discount_value}% off`
                        : `$${appliedPromoCode.discount_value} off`}
                      )
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removePromoCode();
                        setPromoInput('');
                      }}
                      className="hover:opacity-75 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {!appliedPromoCode && (
                  <p className="text-[11px] text-[#757575] mt-1.5">
                    Try active codes: <span className="font-mono font-semibold">WELCOME10</span>,{' '}
                    <span className="font-mono font-semibold">WEB3SAVE5</span>,{' '}
                    <span className="font-mono font-semibold">G6VIP20</span>
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#DAE1ED] space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-[#48546E]">
                  <span>Subtotal ({selectedCourses.length} selected):</span>
                  <span className="font-semibold text-[#002761]">${subtotal.toFixed(2)}</span>
                </div>

                {appliedPromoCode && discount > 0 && (
                  <div className="flex items-center justify-between text-[#1B8057] font-medium">
                    <span>
                      Promo Discount ({appliedPromoCode.code}
                      {appliedPromoCode.discount_type === 'Percentage'
                        ? ` - ${appliedPromoCode.discount_value}%`
                        : ''}
                      ):
                    </span>
                    <span>-${discount.toFixed(2)}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-[#DAE1ED] flex items-baseline justify-between">
                  <span className="text-base font-bold text-[#002761]">Total Payable</span>
                  <span className="text-2xl font-bold text-[#0056D2]">
                    ${totalPayable.toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={selectedCourses.length === 0}
                onClick={() => navigate('/checkout')}
                className="w-full py-3 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-xs text-[#757575] text-center flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0056D2]" />
                Instant course unlock upon payment confirmation
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
