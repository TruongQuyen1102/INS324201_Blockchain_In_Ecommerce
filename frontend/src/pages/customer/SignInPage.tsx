import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const TESTIMONIALS = [
  {
    quote: '"Instant USDT checkout and zero conversion fees!"',
    author: 'Alex Tran • Web3 Dev',
    initials: 'AT',
    avatarBg: 'from-[#38BDF8] to-[#0284C7]',
    align: 'mr-auto',
    zIndex: 'z-10',
    delay: '0s',
  },
  {
    quote: '"Paid with USDT and unlocked my course instantly."',
    author: 'Linh Nguyen • Smart Contract Eng',
    initials: 'LN',
    avatarBg: 'from-[#34D399] to-[#059669]',
    align: 'ml-auto',
    zIndex: 'z-20',
    delay: '0.8s',
  },
  {
    quote: '"VietQR payment unlocked my Python track in seconds."',
    author: 'Minh Le • Data Analyst',
    initials: 'ML',
    avatarBg: 'from-[#A78BFA] to-[#7C3AED]',
    align: 'mr-auto',
    zIndex: 'z-10',
    delay: '1.6s',
  },
  {
    quote: '"Clean UI and hands-on AI projects worth every cent."',
    author: 'Sarah Chen • Product Designer',
    initials: 'SC',
    avatarBg: 'from-[#FB923C] to-[#EA580C]',
    align: 'ml-auto',
    zIndex: 'z-20',
    delay: '2.4s',
  },
  {
    quote: '"Verified certificates recruiters actually trust."',
    author: 'Elena Vo • Security Auditor',
    initials: 'EV',
    avatarBg: 'from-[#F472B6] to-[#DB2777]',
    align: 'mr-auto',
    zIndex: 'z-10',
    delay: '3.2s',
  },
];

export const SignInPage: React.FC = () => {
  const { signIn, signInWithOAuth } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await signIn(email, password);
    if (!res.ok) {
      setError(res.error ?? 'Sign in failed.');
      return;
    }
    navigate('/');
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden grid lg:grid-cols-2 bg-white">
      {/* Left Hero Panel (Navy) — sized to fit 100% desktop viewport without zooming out */}
      <div className="hidden lg:flex flex-col items-center justify-center bg-[#002761] text-white px-8 xl:px-10 py-5 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #0056D2 0%, transparent 50%), radial-gradient(circle at 80% 70%, #0A5BD3 0%, transparent 45%)',
          }}
        />

        <div className="relative z-10 w-full h-full flex flex-col justify-between">
          <div className="w-full text-left">
            <h1 className="text-3xl font-bold leading-tight mb-1.5">
              Welcome Back to Future Learning
            </h1>
            <p className="text-xs xl:text-sm text-[#BDD3F5] max-w-lg leading-snug">
              Pick up your courses, track verified on-chain certificates, and unlock new lessons with
              zero conversion fees.
            </p>
          </div>

          {/* Stacked Glass Testimonials — zig-zag overlapping cards matching design mockup */}
          <div className="relative my-1.5 w-full max-w-[540px] mx-auto">
            {/* Subtle decorative quote watermark & concentric rings */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-5 -left-2 text-[96px] leading-none font-serif text-white/[0.08]"
            >
              &ldquo;
            </span>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full border border-white/[0.06]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full border border-white/[0.04]"
            />

            {/* Top Verified Students Pill with overlapping mini avatars */}
            <div className="flex justify-end mb-1.5 relative z-30">
              <span className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1 rounded-full bg-[#0A3B8C]/95 border border-[#3B82F6]/35 text-[11px] font-semibold shadow-lg backdrop-blur-md">
                <span className="flex -space-x-1.5">
                  <span className="w-4.5 h-4.5 rounded-full bg-gradient-to-br from-[#38BDF8] to-[#0284C7] ring-1 ring-[#002761] text-[8px] font-bold flex items-center justify-center">
                    A
                  </span>
                  <span className="w-4.5 h-4.5 rounded-full bg-gradient-to-br from-[#34D399] to-[#059669] ring-1 ring-[#002761] text-[8px] font-bold flex items-center justify-center">
                    L
                  </span>
                  <span className="w-4.5 h-4.5 rounded-full bg-gradient-to-br from-[#FB923C] to-[#EA580C] ring-1 ring-[#002761] text-[8px] font-bold flex items-center justify-center">
                    M
                  </span>
                </span>
                +15,000 Verified Students
              </span>
            </div>

            <div className="flex flex-col">
              {TESTIMONIALS.map((t, i) => (
                <div
                  key={i}
                  style={{ animationDelay: t.delay }}
                  className={`relative w-[76%] ${t.align} ${t.zIndex} ${
                    i > 0 ? '-mt-2.5' : ''
                  } animate-float-soft rounded-2xl bg-gradient-to-br from-[#0642A3]/80 to-[#002E7A]/90 border border-[#3B82F6]/30 backdrop-blur-md px-4 py-2 shadow-[0_10px_28px_rgba(0,10,35,0.5)] transition-all duration-300 hover:z-40 hover:-translate-y-1 hover:scale-[1.02] hover:border-[#60A5FA]/75 hover:from-[#0B55CC]/95 hover:to-[#003B99]/95 hover:shadow-[0_16px_34px_rgba(0,86,210,0.45)] cursor-default`}
                >
                  {/* Line 1: 5 stars */}
                  <div className="flex items-center gap-0.5 text-[#FBBF24]">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="w-3 h-3 fill-current" />
                    ))}
                  </div>
                  {/* Line 2: Quote */}
                  <p className="text-[12.5px] text-white font-semibold mt-1 leading-snug">
                    {t.quote}
                  </p>
                  {/* Line 3: Avatar + Author */}
                  <div className="flex items-center gap-2 mt-1.5">
                    <span
                      className={`w-5 h-5 rounded-full bg-gradient-to-br ${t.avatarBg} text-white text-[9px] font-bold flex items-center justify-center shrink-0 ring-1 ring-white/30`}
                    >
                      {t.initials}
                    </span>
                    <span className="text-[11px] font-medium text-[#DBEAFE] truncate">
                      {t.author}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Top Rated Pill */}
            <div className="flex justify-end mt-1.5 relative z-30">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0A3B8C]/95 border border-[#3B82F6]/35 text-[11px] font-semibold shadow-lg backdrop-blur-md">
                <Star className="w-3 h-3 fill-[#FBBF24] text-[#FBBF24]" />
                4.9/5 Top Rated
              </span>
            </div>
          </div>

          {/* Bottom Stats */}
          <div className="grid grid-cols-3 gap-6 pt-3 border-t border-white/15 w-full max-w-[540px] mx-auto text-center">
            <div>
              <p className="text-lg xl:text-xl font-bold leading-tight">15,000+</p>
              <p className="text-xs text-[#9AB8E6]">Learners</p>
            </div>
            <div>
              <p className="text-lg xl:text-xl font-bold leading-tight">4.9/5</p>
              <p className="text-xs text-[#9AB8E6]">Rating</p>
            </div>
            <div>
              <p className="text-lg xl:text-xl font-bold leading-tight">500+</p>
              <p className="text-xs text-[#9AB8E6]">Courses</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex flex-col justify-between px-6 sm:px-10 xl:px-12 py-5 xl:py-7 overflow-y-auto">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center">
            <img src="/logo-transparent.png" alt="Course" className="h-7 object-contain" />
          </Link>
          <Link to="/" className="text-xs font-semibold text-[#0056D2] hover:underline">
            Back to Home
          </Link>
        </div>

        <div className="max-w-[400px] w-full mx-auto my-auto py-4">
          <h2 className="text-2xl xl:text-[28px] font-bold text-[#002761] mb-1">
            Sign in to your account
          </h2>
          <p className="text-xs xl:text-sm text-[#757575] mb-5">
            Enter your email and password to access your courses.
          </p>

          {error && (
            <div className="mb-3.5 px-3.5 py-2.5 rounded-lg bg-[#FDECEC] border border-[#F8C2C2] text-xs text-[#D32F2F] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs xl:text-sm font-semibold text-[#002761] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#757575] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#E3EEFF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs xl:text-sm font-semibold text-[#002761] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#757575] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#E3EEFF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#757575] hover:text-[#1F1F1F] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs xl:text-sm pt-0.5">
              <label className="inline-flex items-center gap-2 text-[#1F1F1F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0056D2]"
                />
                Remember me
              </label>
              <Link
                to="/forgot-password"
                className="font-semibold text-[#0056D2] hover:text-[#0048B0]"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm shadow-md shadow-[#0056D2]/20 cursor-pointer"
            >
              Sign In
            </button>
          </form>

          <p className="text-center text-xs xl:text-sm text-[#757575] mt-4">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="font-semibold text-[#0056D2] hover:underline">
              Sign up here
            </Link>
          </p>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#DAE1ED]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-[#757575]">Or continue with</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={async () => {
                await signInWithOAuth('Google');
                navigate('/');
              }}
              className="flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg border border-[#DAE1ED] bg-white hover:bg-[#F3F8FF] text-sm font-semibold text-[#1F1F1F] cursor-pointer"
            >
              <img
                src="/google-logo.png"
                alt="Google"
                className="w-4.5 h-4.5 object-contain shrink-0"
              />
              Google
            </button>
            <button
              type="button"
              onClick={async () => {
                await signInWithOAuth('Facebook');
                navigate('/');
              }}
              className="flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg border border-[#DAE1ED] bg-white hover:bg-[#F3F8FF] text-sm font-semibold text-[#1F1F1F] cursor-pointer"
            >
              <img
                src="/facebook-logo.png"
                alt="Facebook"
                className="w-4.5 h-4.5 object-contain shrink-0"
              />
              Facebook
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#757575] max-w-[400px] w-full mx-auto">
          <span>© 2026 Course Inc.</span>
          <div className="flex gap-4">
            <Link to="/" className="hover:text-[#0056D2]">
              Terms
            </Link>
            <Link to="/" className="hover:text-[#0056D2]">
              Privacy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
