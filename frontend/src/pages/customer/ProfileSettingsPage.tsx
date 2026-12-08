import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Lock,
  RotateCcw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ProfileSettingsPage: React.FC = () => {
  const {
    currentUser,
    userEnrollments,
    userOrders,
    updateProfile,
    changePassword,
    resetDemoData,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(currentUser?.full_name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone_number ?? '');
  const [currency, setCurrency] = useState(
    currentUser?.preferred_currency ?? 'USD ($) / USDT Equivalent'
  );
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    currentUser?.avatar_url ?? null
  );
  const [avatarError, setAvatarError] = useState(false);

  const [showPwdForm, setShowPwdForm] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);

  if (!currentUser) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-20 text-center">
        <UserIcon className="w-12 h-12 text-[#0056D2] mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Sign in to manage your profile</h1>
        <Link
          to="/signin"
          className="inline-flex px-6 py-2.5 rounded-lg bg-[#0056D2] text-white font-semibold text-sm mt-3"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const activeEnrolledCount = userEnrollments.filter((e) => e.access_status !== 'Revoked').length;
  const finalizedOrdersCount = userOrders.filter((o) => o.order_status === 'Paid').length;

  const memberSince = new Date(currentUser.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarError(false);
        setAvatarPreview(reader.result);
        updateProfile({
          full_name: fullName,
          phone_number: phone,
          avatar_url: reader.result,
          preferred_currency: currency,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      full_name: fullName,
      phone_number: phone,
      avatar_url: avatarPreview,
      preferred_currency: currency,
    });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    if (newPwd !== confirmPwd) {
      setPwdError('New passwords do not match.');
      return;
    }
    const res = await changePassword(currentPwd, newPwd);
    if (!res.ok) {
      setPwdError(res.error ?? 'Failed to update password.');
      return;
    }
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setShowPwdForm(false);
  };

  const initials = (() => {
    const parts = currentUser.full_name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  })();

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#DAE1ED] flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#002761]">Profile Settings</h1>
          <p className="text-sm text-[#48546E] mt-1">
            Manage your personal details, account security, and learning preferences
          </p>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DAE1ED] bg-white hover:border-[#0056D2] text-xs font-semibold text-[#48546E] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset SQL Demo Data
        </button>
      </div>

      <div className="mt-7 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Profile Summary Card */}
        <aside className="lg:col-span-4">
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card text-center">
            {/* Avatar with Camera Upload Trigger */}
            <div className="relative inline-block mb-4">
              {avatarPreview && !avatarError ? (
                <img
                  src={avatarPreview}
                  alt={currentUser.full_name}
                  onError={() => setAvatarError(true)}
                  className="w-24 h-24 rounded-full object-cover border-2 border-[#DAE1ED]"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#E3EEFF] text-[#0056D2] border-2 border-[#DAE1ED] flex items-center justify-center text-2xl font-bold">
                  {initials}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload profile photo"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#0056D2] hover:bg-[#0048B0] text-white flex items-center justify-center shadow-md border-2 border-white cursor-pointer"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <h2 className="text-xl font-bold text-[#002761]">{currentUser.full_name}</h2>
            <p className="text-sm text-[#757575] mt-0.5">{currentUser.email}</p>

            <div className="mt-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E3EEFF] text-[#0056D2] text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Learner
              </span>
            </div>

            <div className="mt-6 pt-5 border-t border-[#DAE1ED] space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#757575]">Member Since</span>
                <span className="font-bold text-[#002761]">{memberSince}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#757575]">Enrolled Courses</span>
                <span className="font-bold text-[#002761]">{activeEnrolledCount} Active</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#757575]">Completed Orders</span>
                <span className="font-bold text-[#002761]">{finalizedOrdersCount} Finalized</span>
              </div>
            </div>

            <div className="mt-4 text-right">
              <Link
                to="/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] hover:underline"
              >
                View Order History
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Right Forms */}
        <div className="lg:col-span-8 space-y-6">
          {/* Personal Information Card */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-5"
          >
            <h2 className="text-xl font-bold text-[#002761]">Personal Information</h2>

            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#E3EEFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    disabled
                    value={currentUser.email}
                    className="w-full pl-3.5 pr-24 py-2.5 rounded-lg border border-[#DAE1ED] bg-[#F5F7FA] text-sm text-[#48546E] cursor-not-allowed"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F6EF] text-[#1B8057] text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+84 912 345 678"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#E3EEFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1.5">
                  Preferred Currency Display
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] bg-white text-sm focus:outline-none focus:border-[#0056D2]"
                >
                  <option value="USD ($) / USDT Equivalent">USD ($) / USDT Equivalent</option>
                  <option value="USD ($) / USDC Equivalent">USD ($) / USDC Equivalent</option>
                  <option value="VND (VietQR) / USD">VND (VietQR) / USD</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm shadow-sm cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>

          {/* Password & Security Card */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#002761]">Password &amp; Security</h3>
                  <p className="text-xs text-[#757575] mt-0.5">
                    Last updated on {memberSince} • Keep your account secure with a strong password
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowPwdForm((v) => !v);
                  setPwdError(null);
                }}
                className="px-4 py-2 rounded-lg border border-[#0056D2] text-[#0056D2] hover:bg-[#0056D2] hover:text-white text-sm font-semibold cursor-pointer"
              >
                {showPwdForm ? 'Cancel' : 'Change Password'}
              </button>
            </div>

            {showPwdForm && (
              <form
                onSubmit={handlePasswordSubmit}
                className="pt-4 border-t border-[#DAE1ED] space-y-4"
              >
                {pwdError && (
                  <div className="px-3.5 py-2.5 rounded-lg bg-[#FDECEC] border border-[#F8C2C2] text-xs font-semibold text-[#D32F2F]">
                    {pwdError}
                  </div>
                )}

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#002761] mb-1.5">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#002761] mb-1.5">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      placeholder="Min 8 chars, letters + digits"
                      className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#002761] mb-1.5">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-semibold cursor-pointer"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
