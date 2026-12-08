import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, QrCode, ShieldCheck, User as UserIcon, Zap } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SignUpPage: React.FC = () => {
  const { signUp, signInWithOAuth } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = signUp(fullName, email, password);
    if (!res.ok) {
      setError(res.error ?? 'Sign up failed.');
      return;
    }
    navigate('/');
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden grid lg:grid-cols-2 bg-white">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between hero-gradient text-white px-8 xl:px-12 py-6 xl:py-8 relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
            Web3 EdTech Platform
          </div>
          <h1 className="text-2xl xl:text-3xl font-bold leading-tight mb-2">
            Start Your Journey in
            <br />
            Future Learning
          </h1>
          <p className="text-xs xl:text-sm text-[#BDD3F5] max-w-sm leading-relaxed">
            Enroll in industry-grade Web3, AI, and engineering tracks. Pay seamlessly with ERC-20
            Stablecoins or VietQR with instant 2-block course unlocking.
          </p>
        </div>

        {/* Orbiting Web3 Showcase Graphic */}
        <div className="relative z-10 flex items-center justify-center my-4">
          <div className="relative w-64 h-64 xl:w-72 xl:h-72 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-dashed border-white/25" />
            <div className="absolute inset-7 rounded-full border border-white/20 bg-white/5 backdrop-blur-xs" />

            <div className="absolute top-4 -left-2 px-3 py-1.5 rounded-xl bg-[#002761]/90 border border-white/20 shadow-xl text-xs font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
              USDT / USDC
            </div>
            <div className="absolute top-6 -right-4 px-3 py-1.5 rounded-xl bg-[#002761]/90 border border-white/20 shadow-xl text-xs font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#FBBF24]" />
              Instant On-Chain Unlock
            </div>
            <div className="absolute bottom-6 -left-3 px-3 py-1.5 rounded-xl bg-[#002761]/90 border border-white/20 shadow-xl text-xs font-semibold flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-[#60A5FA]" />
              USDT &amp; VietQR Ready
            </div>
            <div className="absolute bottom-4 right-0 px-3 py-1.5 rounded-xl bg-[#002761]/90 border border-white/20 shadow-xl text-xs font-semibold">
              ERC-20 • BIP44
            </div>

            <div className="text-center px-4">
              <p className="text-xl xl:text-2xl font-bold">0% FX Fee</p>
              <p className="text-[11px] text-[#BDD3F5] mt-1">USD-pegged Stablecoin Gateway</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[#9AB8E6]">
          Trusted by 15,000+ developers, analysts, and designers across 90+ countries.
        </div>
      </div>

      {/* Right Sign-Up Form */}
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
            Create your account
          </h2>
          <p className="text-xs xl:text-sm text-[#757575] mb-5">
            Start learning in-demand Web3, AI, and engineering skills today.
          </p>

          {error && (
            <div className="mb-3.5 px-3.5 py-2.5 rounded-lg bg-[#FDECEC] border border-[#F8C2C2] text-xs text-[#D32F2F] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs xl:text-sm font-semibold text-[#002761] mb-1">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#757575] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyen Van A"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#E3EEFF]"
                />
              </div>
            </div>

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
                  placeholder="Create a strong password"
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
              <p className="text-[11px] text-[#757575] mt-1">
                Must be at least 8 characters, including letters and digits.
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm shadow-md shadow-[#0056D2]/20 cursor-pointer"
            >
              Create Account
            </button>
          </form>

          <p className="text-center text-xs xl:text-sm text-[#757575] mt-4">
            Already have an account?{' '}
            <Link to="/signin" className="font-semibold text-[#0056D2] hover:underline">
              Sign in here
            </Link>
          </p>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#DAE1ED]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-[#757575]">Or sign up with</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                signInWithOAuth('Google');
                navigate('/');
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-[#DAE1ED] bg-white hover:bg-[#F3F8FF] text-xs xl:text-sm font-semibold text-[#1F1F1F] cursor-pointer"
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
              onClick={() => {
                signInWithOAuth('Facebook');
                navigate('/');
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-[#DAE1ED] bg-white hover:bg-[#F3F8FF] text-xs xl:text-sm font-semibold text-[#1F1F1F] cursor-pointer"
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
