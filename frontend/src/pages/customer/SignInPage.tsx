import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const TESTIMONIALS = [
  { quote: '"Instant USDT checkout and zero conversion fees!"', author: 'Alex Tran • Web3 Dev', offset: 'ml-0' },
  { quote: '"Paid with USDT and unlocked my course instantly."', author: 'Linh Nguyen • Smart Contract Eng', offset: 'ml-8' },
  { quote: '"VietQR payment unlocked my Python track in seconds."', author: 'Minh Le • Data Analyst', offset: 'ml-0' },
  { quote: '"Clean UI and hands-on AI projects worth every cent."', author: 'Sarah Chen • Product Designer', offset: 'ml-8' },
  { quote: '"Verified certificates recruiters actually trust."', author: 'Elena Vo • Security Auditor', offset: 'ml-0' },
];

export const SignInPage: React.FC = () => {
  const { signIn, signInWithOAuth } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = signIn(email, password);
    if (!res.ok) {
      setError(res.error ?? 'Sign in failed.');
      return;
    }
    navigate('/');
  };

  const quickFillDemo = (demoEmail: string, demoPwd: string) => {
    setEmail(demoEmail);
    setPassword(demoPwd);
    setError(null);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">
      {/* Left Hero Panel (Navy) */}
      <div className="hidden lg:flex flex-col justify-between bg-[#002761] text-white p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #0056D2 0%, transparent 50%), radial-gradient(circle at 80% 70%, #0A5BD3 0%, transparent 45%)',
          }}
        />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold mb-6">
            <ShieldCheck className="w-4 h-4 text-[#60A5FA]" />
            Web3 EdTech Platform
          </div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Welcome Back to
            <br />
            Future Learning
          </h1>
          <p className="text-sm text-[#BDD3F5] max-w-md leading-relaxed">
            Pick up your courses, track verified on-chain certificates, and unlock new lessons with
            zero conversion fees.
          </p>
        </div>

        {/* Stacked Glass Testimonials */}
        <div className="relative z-10 my-8 space-y-3 max-w-md">
          <div className="flex justify-end">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0A3B8C]/90 border border-white/15 text-xs font-semibold shadow-lg">
              +15,000 Verified Students
            </span>
          </div>

          {TESTIMONIALS.map((t, i) => (
            <div
              key={i}
              className={`${t.offset} rounded-2xl bg-[#003E9C]/45 border border-white/15 backdrop-blur-md px-4 py-3 shadow-lg`}
            >
              <div className="flex items-center gap-0.5 text-[#FBBF24] mb-1">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className="w-3 h-3 fill-current" />
                ))}
              </div>
              <p className="text-xs text-white/95 font-medium">{t.quote}</p>
              <p className="text-[11px] text-[#BDD3F5] mt-1">{t.author}</p>
            </div>
          ))}

          <div className="flex justify-end">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0A3B8C]/90 border border-white/15 text-xs font-semibold">
              <Star className="w-3 h-3 fill-[#FBBF24] text-[#FBBF24]" />
              4.9/5 Top Rated
            </span>
          </div>
        </div>

        {/* Bottom Stats */}
        <div className="relative z-10 grid grid-cols-3 gap-6 pt-6 border-t border-white/15 max-w-md">
          <div>
            <p className="text-lg font-bold">15,000+</p>
            <p className="text-xs text-[#9AB8E6]">Learners</p>
          </div>
          <div>
            <p className="text-lg font-bold">4.9/5</p>
            <p className="text-xs text-[#9AB8E6]">Rating</p>
          </div>
          <div>
            <p className="text-lg font-bold">500+</p>
            <p className="text-xs text-[#9AB8E6]">Courses</p>
          </div>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex flex-col justify-between p-6 sm:p-12">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center">
            <img src="/logo-transparent.png" alt="Course" className="h-8 object-contain" />
          </Link>
          <Link to="/" className="text-xs font-semibold text-[#0056D2] hover:underline">
            Back to Home
          </Link>
        </div>

        <div className="max-w-md w-full mx-auto my-8">
          <h2 className="text-3xl font-bold text-[#002761] mb-1.5">Sign in to your account</h2>
          <p className="text-sm text-[#757575] mb-6">
            Enter your email and password to access your courses.
          </p>

          {/* Quick Demo Credentials Helper */}
          <div className="mb-5 p-3 rounded-xl bg-[#F3F8FF] border border-[#D4E5FF] text-xs">
            <p className="font-semibold text-[#002761] mb-1.5">Demo Customer Accounts (from SQL):</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => quickFillDemo('anh.nguyen@gmail.com', 'anh12345')}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-[#002761] font-medium cursor-pointer"
              >
                Nguyen Minh Anh
              </button>
              <button
                type="button"
                onClick={() => quickFillDemo('linh.pham@gmail.com', 'linh123')}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-[#002761] font-medium cursor-pointer"
              >
                Pham Thi Ngoc Linh (Demo)
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-lg bg-[#FDECEC] border border-[#F8C2C2] text-sm text-[#D32F2F] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#002761] mb-1.5">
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
              <label className="block text-sm font-semibold text-[#002761] mb-1.5">Password</label>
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

            <div className="flex items-center justify-between text-sm">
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
              className="w-full py-3 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm shadow-md shadow-[#0056D2]/20 cursor-pointer"
            >
              Sign In
            </button>
          </form>

          <p className="text-center text-sm text-[#757575] mt-5">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="font-semibold text-[#0056D2] hover:underline">
              Sign up here
            </Link>
          </p>

          <div className="relative my-6">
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
              onClick={() => {
                signInWithOAuth('Google');
                navigate('/');
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#DAE1ED] bg-white hover:bg-[#F3F8FF] text-sm font-semibold text-[#1F1F1F] cursor-pointer"
            >
              <span className="font-bold text-[#EA4335]">G</span>
              Google
            </button>
            <button
              type="button"
              onClick={() => {
                signInWithOAuth('Facebook');
                navigate('/');
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-[#DAE1ED] bg-white hover:bg-[#F3F8FF] text-sm font-semibold text-[#1F1F1F] cursor-pointer"
            >
              <span className="font-bold text-[#1877F2]">f</span>
              Facebook
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#757575] max-w-md w-full mx-auto">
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
