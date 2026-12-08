import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LayoutGrid,
  LogOut,
  MessageSquare,
  ReceiptText,
  Search,
  ShoppingCart,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Navbar: React.FC = () => {
  const {
    categories,
    currentUser,
    cartCourseIds,
    unreadNotificationCount,
    logout,
  } = useApp();

  const navigate = useNavigate();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [catOpen, setCatOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const catRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [currentUser?.avatar_url]);

  const activeCategories = categories.filter((c) => c.status === 'Active');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/courses?q=${encodeURIComponent(q)}` : '/courses');
  };

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/');
  };

  const initials = currentUser
    ? (() => {
        const parts = currentUser.full_name.trim().split(/\s+/).filter(Boolean);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
      })()
    : '';

  const isMyLearning = location.pathname.startsWith('/my-learning');
  const isNotifications = location.pathname.startsWith('/notifications');

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#DAE1ED]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-3 sm:gap-5">
        {/* Left: Brand Logo + Categories + My Learning */}
        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          <Link to="/" className="flex items-center shrink-0">
            <img
              src="/logo-transparent.png"
              alt="Course"
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </Link>

          {/* Categories Pill Dropdown */}
          <div className="relative" ref={catRef}>
            <button
              type="button"
              onClick={() => setCatOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold bg-[#E3EEFF] text-[#002761] hover:bg-[#D5E6FF] cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4 text-[#0056D2]" />
              <span className="hidden md:inline">Categories</span>
              <ChevronDown
                className={`w-4 h-4 text-[#002761] transition-transform ${
                  catOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {catOpen && (
              <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl border border-[#DAE1ED] shadow-xl py-2 z-50">
                <Link
                  to="/courses"
                  onClick={() => setCatOpen(false)}
                  className="block px-4 py-2 text-sm font-semibold text-[#0056D2] hover:bg-[#F3F8FF]"
                >
                  All Published Courses
                </Link>
                <div className="my-1 border-t border-[#DAE1ED]" />
                {activeCategories.map((cat) => (
                  <Link
                    key={cat.category_id}
                    to={`/courses?category=${cat.category_code}`}
                    onClick={() => setCatOpen(false)}
                    className="flex items-center justify-between px-4 py-2 text-sm text-[#1F1F1F] hover:bg-[#F3F8FF] hover:text-[#0056D2]"
                  >
                    <span>{cat.category_name}</span>
                    {cat.course_count ? (
                      <span className="text-xs text-[#757575]">{cat.course_count}</span>
                    ) : null}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {currentUser && (
            <Link
              to="/my-learning"
              className={`hidden lg:inline-flex items-center text-sm font-semibold py-5 border-b-2 ${
                isMyLearning
                  ? 'text-[#0056D2] border-[#0056D2]'
                  : 'text-[#1F1F1F] border-transparent hover:text-[#0056D2]'
              }`}
            >
              My Learning
            </Link>
          )}
        </div>

        {/* Center: Search Bar */}
        <form onSubmit={handleSearch} className="flex-1 max-w-md hidden sm:block">
          <div className="relative">
            <Search className="w-4 h-4 text-[#0056D2] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search courses, Web3 skills, or instructors..."
              className="w-full pl-10 pr-4 py-2 rounded-full border border-[#DAE1ED] bg-white text-sm text-[#1F1F1F] placeholder-[#757575] focus:outline-none focus:border-[#0056D2] focus:ring-2 focus:ring-[#E3EEFF]"
            />
          </div>
        </form>

        {/* Right: Guest Auth OR Logged-In Actions */}
        {!currentUser ? (
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/signin"
              className="px-3 py-2 text-sm font-semibold text-[#0056D2] hover:text-[#0048B0]"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0056D2] hover:bg-[#0048B0] shadow-sm"
            >
              Sign Up
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Cart Button */}
            <Link
              to="/cart"
              aria-label="Shopping Cart"
              className="relative p-2 rounded-full text-[#1F1F1F] hover:bg-[#F3F8FF] hover:text-[#0056D2]"
            >
              <ShoppingCart className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0056D2] text-white text-[11px] font-bold flex items-center justify-center">
                {cartCourseIds.length}
              </span>
            </Link>

            {/* Notification Bell */}
            <Link
              to="/notifications"
              aria-label="Notifications"
              className={`relative p-2 rounded-full ${
                isNotifications
                  ? 'bg-[#E3EEFF] text-[#0056D2]'
                  : 'text-[#1F1F1F] hover:bg-[#F3F8FF] hover:text-[#0056D2]'
              }`}
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D32F2F] text-white text-[11px] font-bold flex items-center justify-center">
                  {unreadNotificationCount}
                </span>
              )}
            </Link>

            {/* Avatar Dropdown Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-[#DAE1ED] hover:border-[#0056D2] hover:bg-[#F3F8FF] cursor-pointer"
              >
                {currentUser.avatar_url && !avatarError ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.full_name}
                    onError={() => setAvatarError(true)}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[#E3EEFF] text-[#0056D2] text-xs font-bold flex items-center justify-center">
                    {initials}
                  </span>
                )}
                <span className="hidden md:inline text-sm font-semibold text-[#002761] max-w-[130px] truncate">
                  {currentUser.full_name}
                </span>
                <ChevronDown className="w-4 h-4 text-[#48546E]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#DAE1ED] shadow-xl py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-[#DAE1ED]">
                    <p className="text-sm font-bold text-[#002761] truncate">
                      {currentUser.full_name}
                    </p>
                    <p className="text-xs text-[#757575] truncate">{currentUser.email}</p>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/my-learning"
                      onClick={() => setProfileOpen(false)}
                      className="lg:hidden flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-[#1F1F1F] hover:bg-[#F3F8FF] hover:text-[#0056D2]"
                    >
                      <LayoutGrid className="w-4 h-4 text-[#48546E]" />
                      My Learning
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setProfileOpen(false)}
                      className={`flex items-center gap-2.5 px-4 py-2 text-sm font-medium ${
                        location.pathname.startsWith('/orders')
                          ? 'bg-[#E3EEFF] text-[#0056D2] font-semibold'
                          : 'text-[#1F1F1F] hover:bg-[#F3F8FF] hover:text-[#0056D2]'
                      }`}
                    >
                      <ReceiptText className="w-4 h-4" />
                      Order History
                    </Link>
                    <Link
                      to="/messages"
                      onClick={() => setProfileOpen(false)}
                      className={`flex items-center gap-2.5 px-4 py-2 text-sm font-medium ${
                        location.pathname.startsWith('/messages')
                          ? 'bg-[#E3EEFF] text-[#0056D2] font-semibold'
                          : 'text-[#1F1F1F] hover:bg-[#F3F8FF] hover:text-[#0056D2]'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      Support Messages
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className={`flex items-center gap-2.5 px-4 py-2 text-sm font-medium ${
                        location.pathname.startsWith('/profile')
                          ? 'bg-[#E3EEFF] text-[#0056D2] font-semibold'
                          : 'text-[#1F1F1F] hover:bg-[#F3F8FF] hover:text-[#0056D2]'
                      }`}
                    >
                      <UserIcon className="w-4 h-4" />
                      Profile
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-[#DAE1ED]">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#D32F2F] hover:bg-[#FDECEC] cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
