import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Blocks,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  QrCode,
  User as UserIcon,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SignUpPage: React.FC = () => {
  const { signUp, signInWithOAuth } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await signUp(fullName, email, password);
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

        {/* Orbiting Web3 Showcase Graphic with 3D Glass Instant Enrollment Card */}
        <div className="relative z-10 flex items-center justify-center my-4">
          <div className="relative w-80 h-80 xl:w-[360px] xl:h-[360px] flex items-center justify-center">
            {/* Soft radial blue glow behind center */}
            <div
              aria-hidden="true"
              className="absolute w-52 h-52 rounded-full bg-[#38BDF8]/20 blur-3xl pointer-events-none"
            />

            {/* Slow-rotating outer dashed orbit ring with glowing orbital nodes */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-dashed border-white/25 animate-spin-slow pointer-events-none"
            >
              <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#38BDF8] shadow-[0_0_12px_#38BDF8]" />
              <span className="absolute bottom-8 right-5 w-2.5 h-2.5 rounded-full bg-[#34D399] shadow-[0_0_10px_#34D399]" />
              <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2 h-2 rounded-full bg-[#FBBF24] shadow-[0_0_10px_#FBBF24]" />
            </div>

            {/* Inner subtle ring */}
            <div
              aria-hidden="true"
              className="absolute inset-8 rounded-full border border-white/15 bg-white/[0.03] pointer-events-none"
            />

            {/* 4 Floating Orbit Pills */}
            <div
              style={{ animationDelay: '0s' }}
              className="animate-float-soft z-30 absolute top-4 -left-4 px-3.5 py-1.5 rounded-xl bg-[#002761]/95 border border-[#3B82F6]/40 shadow-xl text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md hover:border-[#60A5FA]"
            >
              <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
              USDT / USDC
            </div>
            <div
              style={{ animationDelay: '1.2s' }}
              className="animate-float-soft z-30 absolute top-7 -right-6 px-3.5 py-1.5 rounded-xl bg-[#002761]/95 border border-[#3B82F6]/40 shadow-xl text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md hover:border-[#60A5FA]"
            >
              <Zap className="w-3.5 h-3.5 text-[#FBBF24]" />
              Instant On-Chain Unlock
            </div>
            <div
              style={{ animationDelay: '2.1s' }}
              className="animate-float-soft z-30 absolute bottom-6 -left-5 px-3.5 py-1.5 rounded-xl bg-[#002761]/95 border border-[#3B82F6]/40 shadow-xl text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md hover:border-[#60A5FA]"
            >
              <QrCode className="w-3.5 h-3.5 text-[#60A5FA]" />
              USDT &amp; VietQR Ready
            </div>
            <div
              style={{ animationDelay: '3s' }}
              className="animate-float-soft z-30 absolute bottom-4 -right-2 px-3.5 py-1.5 rounded-xl bg-[#002761]/95 border border-[#3B82F6]/40 shadow-xl text-xs font-semibold backdrop-blur-md hover:border-[#60A5FA]"
            >
              ERC-20 • BIP44
            </div>

            {/* Center 3D Glassmorphic "Instant Enrollment" Card */}
            <div className="relative z-20 w-56 xl:w-60 rounded-2xl bg-gradient-to-br from-[#0A4CB8]/90 via-[#04368A]/90 to-[#002159]/95 border border-white/25 backdrop-blur-xl p-4 shadow-[0_20px_45px_rgba(0,10,35,0.65)] -rotate-1 hover:rotate-0 hover:scale-[1.03] transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-[#0056D2] border border-white/25 flex items-center justify-center shadow-md">
                  <Blocks className="w-4.5 h-4.5 text-white" />
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B8057]/90 border border-[#34D399]/40 text-[10px] font-bold text-white">
                  <CheckCircle2 className="w-3 h-3" />
                  0% FX Fee
                </span>
              </div>

              <p className="text-sm font-bold text-white leading-tight">Instant Enrollment</p>
              <p className="text-[11px] text-[#BDD3F5] mt-0.5">
                USD-Pegged Stablecoin Gateway
              </p>

              {/* Mini 2-block unlock progress bar */}
              <div className="mt-3 pt-2.5 border-t border-white/15">
                <div className="flex items-center justify-between text-[10px] font-semibold mb-1">
                  <span className="text-[#93C5FD]">On-Chain Access</span>
                  <span className="text-[#34D399]">2 Blocks Unlock</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div className="w-3/4 h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#34D399]" />
                </div>
              </div>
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
              onClick={async () => {
                await signInWithOAuth('Google');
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
              onClick={async () => {
                await signInWithOAuth('Facebook');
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
