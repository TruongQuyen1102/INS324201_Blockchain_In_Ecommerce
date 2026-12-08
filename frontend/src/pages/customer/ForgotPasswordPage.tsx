import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { apiRequest } from '../../services/apiClient';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        auth: false,
        body: { email },
      });
    } catch {
      // still show standard confirmation message
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F3F8FF] px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#DAE1ED] shadow-card p-8">
        <Link to="/" className="inline-block mb-6">
          <img src="/logo-transparent.png" alt="Course" className="h-8 object-contain" />
        </Link>

        {!submitted ? (
          <>
            <h1 className="text-2xl font-bold text-[#002761] mb-2">Reset your password</h1>
            <p className="text-sm text-[#757575] mb-6">
              Enter your registered email address and we will send you a time-limited single-use
              password reset link.
            </p>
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
              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm cursor-pointer"
              >
                Send Reset Link
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#E6F6EF] text-[#1B8057] flex items-center justify-center mb-4">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-[#002761] mb-2">Check your inbox</h2>
            <p className="text-sm text-[#48546E] mb-6">
              If an account exists for <strong className="text-[#1F1F1F]">{email}</strong>, a
              time-limited reset link valid for 30 minutes has been sent.
            </p>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-[#DAE1ED]">
          <Link
            to="/signin"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0056D2] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
