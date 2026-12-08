import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useSales } from '../../context/SalesContext';

export const StaffLoginPage: React.FC = () => {
  const { staffLogin } = useSales();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await staffLogin(email, password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Invalid staff credentials.');
      return;
    }
    if (res.role === 'Technician') {
      navigate('/tech/dashboard');
    } else {
      navigate('/sales/dashboard');
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden grid lg:grid-cols-2 bg-white">
      {/* Left Navy Operations Panel with 3D Blockchain Illustration */}
      <div className="hidden lg:flex flex-col justify-between bg-[#02173B] text-white px-10 xl:px-12 py-8 relative overflow-hidden">
        {/* Ambient radial glow matching the illustration backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(16, 70, 165, 0.42) 0%, rgba(2, 23, 59, 0.96) 70%)',
          }}
        />

        {/* Top Pill */}
        <div className="relative z-10">
          <span className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-white/20 bg-white/5 text-[11px] font-semibold tracking-widest uppercase text-[#CFE2FF]">
            INTERNAL • STAFF PORTAL
          </span>
        </div>

        {/* Center 3D Blockchain Illustration (HD transparent PNG blended seamlessly) */}
        <div className="relative z-10 flex items-center justify-center my-2 flex-1 min-h-0">
          <div className="relative w-full max-w-[540px] xl:max-w-[600px] flex items-center justify-center">
            {/* Soft ambient glow behind the 3D network */}
            <div
              aria-hidden="true"
              className="absolute inset-6 rounded-full pointer-events-none blur-3xl opacity-45"
              style={{
                background:
                  'radial-gradient(circle at 52% 48%, rgba(37, 130, 255, 0.55) 0%, rgba(0, 86, 210, 0.15) 55%, transparent 78%)',
              }}
            />
            <img
              src="/staff-login-hero.png"
              alt="Sales & Tech Blockchain Operations"
              className="relative z-10 w-full max-h-[56vh] object-contain select-none mix-blend-screen"
            />
          </div>
        </div>

        {/* Bottom Caption */}
        <div className="relative z-10">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Sales &amp; Tech Operations
          </h1>
          <p className="text-sm text-[#A9C2E8] mt-1.5 max-w-md leading-relaxed">
            Unified internal workspace for order settlement &amp; system administration.
          </p>
        </div>
      </div>

      {/* Right White Staff Sign-In Panel */}
      <div className="flex flex-col justify-between px-6 sm:px-12 py-6 xl:py-8 overflow-y-auto">
        <div className="flex items-center">
          <img src="/logo-transparent.png" alt="Course" className="h-8 object-contain" />
        </div>

        <div className="max-w-[420px] w-full mx-auto my-auto py-6">
          <h2 className="text-3xl font-bold text-[#002761] mb-1.5">Sign in to Staff Portal</h2>
          <p className="text-sm text-[#64748B] mb-7">
            Enter your assigned staff credentials to continue.
          </p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-[#FDECEC] border border-[#F8C2C2] text-sm text-[#D32F2F] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#1F1F1F] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@course.edu"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#E3EEFF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1F1F1F] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#E3EEFF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1F1F1F] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm pt-0.5">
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
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#0056D2] hover:bg-[#0048B0] disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-[#0056D2]/25 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        <div className="pt-4 border-t border-[#EEF2F7] flex items-center justify-between text-xs text-[#94A3B8] max-w-[420px] w-full mx-auto">
          <span>© 2026 Course Inc.</span>
          <span>Internal Policy Security</span>
        </div>
      </div>
    </div>
  );
};
