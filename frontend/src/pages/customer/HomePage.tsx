import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Blocks,
  CheckCircle2,
  Cloud,
  Code2,
  Cpu,
  GraduationCap,
  LockOpen,
  Palette,
  QrCode,
  ShieldCheck,
  Star,
  Wallet,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';

const TOP_FIELDS = [
  { code: 'WEB-DEV', name: 'Programming', count: '180 Courses', Icon: Code2 },
  { code: 'BLOCKCHAIN', name: 'Blockchain', count: '95 Courses', Icon: Blocks },
  { code: 'DATA-SCI', name: 'Data Science', count: '110 Courses', Icon: Cpu },
  { code: 'UI-UX', name: 'UI/UX', count: '64 Courses', Icon: Palette },
  { code: 'SECURITY', name: 'Cybersecurity', count: '48 Courses', Icon: ShieldCheck },
  { code: 'CLOUD', name: 'Cloud', count: '72 Courses', Icon: Cloud },
];

const HOME_TESTIMONIALS = [
  {
    quote:
      '"Paid with USDT, course unlocked instantly! The Solidity labs are practical and up to date."',
    author: 'Linh Nguyen',
    role: 'Smart Contract Engineer',
  },
  {
    quote:
      '"Zero international card fees when checking out with USDC. The Full-Stack TypeScript track is top-tier."',
    author: 'Alex Rivera',
    role: 'Full-Stack Developer',
  },
  {
    quote:
      '"Clean, distraction-free lessons and verified certificates I can share directly with hiring managers."',
    author: 'Priya Nair',
    role: 'Applied Data Scientist',
  },
];

export const HomePage: React.FC = () => {
  const { publishedCourses, addToCart, isCourseOwned, cartCourseIds } = useApp();
  const navigate = useNavigate();
  const [featuredTab, setFeaturedTab] = useState<'All' | 'Web3' | 'AI' | 'WebDev'>('All');

  const filteredFeatured = publishedCourses.filter((c) => {
    if (featuredTab === 'All') return true;
    if (featuredTab === 'Web3') return c.category_id === 1 || c.category_id === 5;
    if (featuredTab === 'AI') return c.category_id === 3 || c.category_id === 4;
    return c.category_id === 2 || c.category_id === 6 || c.category_id === 7;
  });

  const leadCourse = filteredFeatured[0] ?? publishedCourses[0];
  const sideCourses = filteredFeatured.slice(1, 4);

  const handleCourseAction = (courseId: number, courseCode: string) => {
    if (isCourseOwned(courseId)) {
      navigate(`/learn/${courseCode}`);
      return;
    }
    if (cartCourseIds.includes(courseId)) {
      navigate('/cart');
      return;
    }
    addToCart(courseId);
  };

  return (
    <div className="bg-white">
      {/* 1. HERO SECTION */}
      <section className="hero-gradient text-white relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 75% 30%, #3B82F6 0%, transparent 45%), radial-gradient(circle at 15% 80%, #1D4ED8 0%, transparent 40%)',
          }}
        />
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 lg:py-22 relative z-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <h1 className="text-4xl sm:text-5xl font-bold leading-[1.15] tracking-tight">
              Upgrade Your Skills
              <br />
              with Web3 Technology
            </h1>
            <p className="text-base sm:text-lg text-[#CFE2FF] mt-4 max-w-xl leading-relaxed">
              Master in-demand skills. Pay seamlessly with Fiat or Stablecoin (ERC-20).
            </p>

            <div className="flex flex-wrap items-center gap-3.5 mt-7">
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white text-[#0056D2] hover:bg-[#F3F8FF] font-semibold text-sm shadow-md"
              >
                Browse Courses
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#stablecoin-payment"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/30 bg-white/10 hover:bg-white/15 text-white font-semibold text-sm backdrop-blur-xs"
              >
                Learn about Crypto Payment
              </a>
            </div>

            <div className="mt-9 pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-semibold text-white/95">
              <span>15,000+ Students</span>
              <span className="text-white/30">|</span>
              <span>500+ Courses</span>
              <span className="text-white/30">|</span>
              <span>&lt;30s On-chain Payment</span>
              <span className="text-white/30">|</span>
              <span>0% Conversion Fee</span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#BDD3F5]">
              <span>Accepted:</span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 font-semibold text-white">
                USDT
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 font-semibold text-white">
                USDC
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 font-semibold text-white">
                VietQR
              </span>
            </div>
          </div>

          {/* Right Floating Glass Card */}
          <div className="lg:col-span-5 relative hidden sm:block">
            <div className="relative ml-auto max-w-md">
              {/* Background rotated card */}
              <div className="absolute -top-6 right-0 w-72 h-44 rounded-2xl bg-[#0056D2]/60 border border-white/20 backdrop-blur-md p-4 shadow-2xl">
                <div className="flex justify-end">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F6EF] text-[#1B8057] text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </span>
                </div>
              </div>

              {/* Foreground white card */}
              <div className="relative mt-10 bg-white text-[#002761] rounded-2xl p-6 shadow-2xl border border-white/40 -rotate-1">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#0056D2] text-white flex items-center justify-center shadow-md">
                    <Blocks className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E3EEFF] text-[#0056D2]">
                    Web3 Track
                  </span>
                </div>
                <h3 className="text-xl font-bold text-[#002761]">Smart Contract Engineering</h3>
                <p className="text-xs text-[#48546E] mt-1">
                  ERC-20, BIP44 HD Wallets &amp; 40-Block Reorg Protection
                </p>

                <div className="mt-5 pt-4 border-t border-[#DAE1ED] flex items-center justify-between text-xs font-semibold text-[#0056D2]">
                  <span>Instant Unlock • 2 Blocks Provisional</span>
                  <span className="px-2 py-0.5 rounded bg-[#E6F6EF] text-[#1B8057]">0% Fee</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EXPLORE TOP FIELDS */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl sm:text-[28px] font-bold text-[#002761]">Explore Top Fields</h2>
          <Link
            to="/courses"
            className="text-sm font-semibold text-[#0056D2] hover:underline"
          >
            View all fields
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {TOP_FIELDS.map(({ code, name, count, Icon }) => (
            <Link
              key={code}
              to={`/courses?category=${code}`}
              className="group bg-white rounded-xl border border-[#DAE1ED] p-4 flex items-center gap-3 hover:border-[#0056D2] hover:shadow-card-hover"
            >
              <div className="w-10 h-10 rounded-lg bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center shrink-0 group-hover:bg-[#0056D2] group-hover:text-white transition-colors">
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#002761] truncate">{name}</p>
                <p className="text-xs text-[#757575]">{count}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. FEATURED COURSES (BENTO GRID) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl sm:text-[28px] font-bold text-[#002761]">Featured Courses</h2>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'All', label: 'All' },
                { key: 'Web3', label: 'Web3 & Blockchain' },
                { key: 'AI', label: 'AI & Data' },
                { key: 'WebDev', label: 'Web Dev' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFeaturedTab(tab.key)}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                  featuredTab === tab.key
                    ? 'bg-[#0056D2] text-white'
                    : 'bg-white border border-[#DAE1ED] text-[#48546E] hover:border-[#0056D2]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {leadCourse && (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Large Left Bento Card */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DAE1ED] shadow-card hover:shadow-card-hover overflow-hidden flex flex-col">
              <Link to={`/courses/${leadCourse.course_code}`}>
                <CourseThumbnail
                  categoryId={leadCourse.category_id}
                  courseCode={leadCourse.course_code}
                  title={leadCourse.title}
                  thumbnailUrl={leadCourse.thumbnail_url}
                  badgeText={leadCourse.badge ?? 'Bestseller'}
                  className="h-56"
                />
              </Link>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <Link
                    to={`/courses/${leadCourse.course_code}`}
                    className="text-xl font-bold text-[#002761] hover:text-[#0056D2] leading-snug block"
                  >
                    {leadCourse.title}
                  </Link>
                  <p className="text-sm text-[#48546E] mt-2.5 leading-relaxed line-clamp-3">
                    {leadCourse.description}
                  </p>
                  <p className="text-xs text-[#757575] mt-3">
                    {leadCourse.total_hours} Hours • {leadCourse.total_lectures} Lectures
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 text-sm">
                    <Star className="w-4 h-4 fill-[#F28100] text-[#F28100]" />
                    <span className="font-bold text-[#002761]">{leadCourse.rating.toFixed(2)}</span>
                    <span className="text-[#757575]">• {leadCourse.instructor_name}</span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#DAE1ED] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-[#757575]">
                      ${leadCourse.price_usd.toFixed(2)}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#0056D2] text-white">
                      {leadCourse.price_stablecoin.toFixed(2)} USDT
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E6F6EF] text-[#1B8057]">
                      0% FX Fee
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCourseAction(leadCourse.course_id, leadCourse.course_code)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0056D2] hover:bg-[#0048B0] text-white shrink-0 cursor-pointer"
                  >
                    {isCourseOwned(leadCourse.course_id)
                      ? 'Go to Course'
                      : cartCourseIds.includes(leadCourse.course_id)
                      ? 'In Cart'
                      : 'Add to Cart'}
                  </button>
                </div>
              </div>
            </div>

            {/* Right 3 Stacked Horizontal Cards */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              {sideCourses.map((course) => {
                const owned = isCourseOwned(course.course_id);
                const inCart = cartCourseIds.includes(course.course_id);
                return (
                  <div
                    key={course.course_id}
                    className="bg-white rounded-2xl border border-[#DAE1ED] shadow-card hover:shadow-card-hover overflow-hidden grid sm:grid-cols-12"
                  >
                    <Link to={`/courses/${course.course_code}`} className="sm:col-span-4">
                      <CourseThumbnail
                        categoryId={course.category_id}
                        courseCode={course.course_code}
                        title={course.title}
                        thumbnailUrl={course.thumbnail_url}
                        badgeText={course.badge ?? 'New'}
                        className="h-40 sm:h-full min-h-[144px]"
                      />
                    </Link>
                    <div className="sm:col-span-8 p-5 flex flex-col justify-between">
                      <div>
                        <Link
                          to={`/courses/${course.course_code}`}
                          className="text-lg font-bold text-[#002761] hover:text-[#0056D2] leading-snug block"
                        >
                          {course.title}
                        </Link>
                        <p className="text-xs text-[#757575] mt-1.5 flex items-center gap-1.5 flex-wrap">
                          <span>
                            {course.total_hours} Hours • {course.total_lectures} Lectures
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#1F1F1F]">
                            {course.rating.toFixed(2)}
                            <Star className="w-3.5 h-3.5 fill-[#F28100] text-[#F28100]" />
                          </span>
                          <span>{course.instructor_name}</span>
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#DAE1ED] flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#757575]">
                            ${course.price_usd.toFixed(2)} USD
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#0056D2] text-white">
                            {course.price_stablecoin.toFixed(2)} USDT
                          </span>
                          <span className="hidden sm:inline px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E6F6EF] text-[#1B8057]">
                            Zero Fee
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCourseAction(course.course_id, course.course_code)}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-[#0056D2] text-[#0056D2] hover:bg-[#0056D2] hover:text-white cursor-pointer"
                        >
                          {owned ? 'Go to Course' : inCart ? 'View Cart' : 'Add to Cart'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 4. PAY WITH STABLECOIN PROMO SECTION */}
      <section id="stablecoin-payment" className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16">
        <div className="promo-gradient rounded-3xl p-8 sm:p-12 text-white grid lg:grid-cols-12 gap-8 items-center shadow-xl">
          <div className="lg:col-span-7">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Pay with Stablecoin - Zero Volatility
            </h2>
            <p className="text-sm text-[#BDD3F5] mt-2">
              USD-pegged ERC-20 payments with dedicated BIP44 deposit addresses and automatic
              2-block course unlocking.
            </p>

            <div className="grid sm:grid-cols-3 gap-4 mt-7">
              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <div className="w-9 h-9 rounded-lg bg-[#0056D2] flex items-center justify-center mb-3">
                  <Wallet className="w-5 h-5 text-white" />
                </div>
                <p className="text-sm font-bold">1. Select Course &amp; Crypto Method</p>
                <p className="text-xs text-[#BDD3F5] mt-1">
                  Choose USDT or USDC on Ethereum Sepolia or Hardhat Local.
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <div className="w-9 h-9 rounded-lg bg-[#0056D2] flex items-center justify-center mb-3">
                  <QrCode className="w-5 h-5 text-white" />
                </div>
                <p className="text-sm font-bold">2. Scan QR &amp; Sign Transaction</p>
                <p className="text-xs text-[#BDD3F5] mt-1">
                  Approve directly from MetaMask or any Web3 mobile wallet.
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4">
                <div className="w-9 h-9 rounded-lg bg-[#1B8057] flex items-center justify-center mb-3">
                  <LockOpen className="w-5 h-5 text-white" />
                </div>
                <p className="text-sm font-bold">3. Auto-unlock Course Access</p>
                <p className="text-xs text-[#BDD3F5] mt-1">
                  Provisional access at 2 blocks; verified certificate at 40 blocks.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl p-5 text-[#002761] shadow-2xl max-w-sm ml-auto">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-[#0056D2] text-white">
                    USDT
                  </span>
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#F3F8FF] text-[#48546E]">
                    VietQR
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E3EEFF] text-[#0056D2]">
                  Ready to Scan • 0% Fee
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-24 h-24 rounded-xl bg-[#F3F8FF] border border-[#DAE1ED] flex items-center justify-center shrink-0">
                  <QrCode className="w-16 h-16 text-[#002761]" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#757575]">ERC-20 Checkout</p>
                  <p className="text-2xl font-bold text-[#0056D2]">49.00 USDT</p>
                  <p className="text-xs text-[#48546E] mt-1">Auto-unlocks on confirmation</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS */}
      <section className="bg-[#F3F8FF] py-16 border-y border-[#DAE1ED]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#002761]">
              Loved by Learners Worldwide
            </h2>
            <p className="text-sm text-[#48546E] mt-2">
              Trusted by developers, analysts, and designers across 90+ countries.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {HOME_TESTIMONIALS.map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#F28100] mb-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[#1F1F1F] leading-relaxed">{item.quote}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#DAE1ED]">
                  <p className="text-sm font-bold text-[#002761]">{item.author}</p>
                  <p className="text-xs text-[#757575]">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. WHY LEARN WITH COURSE */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#002761] text-center mb-10">
          Why Learn with Course?
        </h2>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-[#F8FAFC] rounded-2xl border border-[#DAE1ED] p-7 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#002761]">Industry Experts</h3>
            <p className="text-sm text-[#48546E] mt-2">
              Learn from top engineers, researchers, and Web3 architects building live systems.
            </p>
          </div>

          <div className="bg-[#F8FAFC] rounded-2xl border border-[#DAE1ED] p-7 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#002761]">Flexible Payment</h3>
            <p className="text-sm text-[#48546E] mt-2">
              Pay seamlessly with Stablecoin (USDT/USDC), VietQR, or credit cards with zero FX fees.
            </p>
          </div>

          <div className="bg-[#F8FAFC] rounded-2xl border border-[#DAE1ED] p-7 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center mx-auto mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#002761]">Auto-Unlock</h3>
            <p className="text-sm text-[#48546E] mt-2">
              Instant provisional course access at 2 confirmations &amp; full finality at 40 blocks.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
