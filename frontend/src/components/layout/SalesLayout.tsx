import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutGrid,
  LogOut,
  MessageSquare,
  ReceiptText,
  Search,
  User as UserIcon,
  X,
  AlertCircle,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';

function buildBreadcrumb(pathname: string): { label: string; to?: string }[] {
  const base: { label: string; to?: string }[] = [{ label: 'Sales Portal', to: '/sales/dashboard' }];
  if (pathname.startsWith('/sales/dashboard')) {
    base.push({ label: 'Dashboard' });
  } else if (pathname.startsWith('/sales/courses/new')) {
    base.push({ label: 'Course Management', to: '/sales/courses' }, { label: 'Create Course' });
  } else if (pathname.match(/^\/sales\/courses\/[^/]+\/edit/)) {
    base.push({ label: 'Course Management', to: '/sales/courses' }, { label: 'Edit Course' });
  } else if (pathname.match(/^\/sales\/courses\/[^/]+/)) {
    base.push({ label: 'Course Management', to: '/sales/courses' }, { label: 'Course Details' });
  } else if (pathname.startsWith('/sales/courses')) {
    base.push({ label: 'Course Management' });
  } else if (pathname.match(/^\/sales\/orders\/[^/]+/)) {
    base.push({ label: 'Order Management', to: '/sales/orders' }, { label: 'Order Details' });
  } else if (pathname.startsWith('/sales/orders')) {
    base.push({ label: 'Order Management' });
  } else if (pathname.startsWith('/sales/chat')) {
    base.push({ label: 'Chat & Messaging' });
  } else if (pathname.startsWith('/sales/notifications')) {
    base.push({ label: 'Notifications' });
  } else if (pathname.startsWith('/sales/profile')) {
    base.push({ label: 'Profile Settings' });
  }
  return base;
}

export const SalesLayout: React.FC = () => {
  const {
    staffUser,
    staffLogout,
    orders,
    unreadChatCount,
    unreadNotiCount,
    toasts,
    dismissToast,
  } = useSales();

  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [staffUser?.avatar_url]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!staffUser) {
    return <Navigate to="/staff/login" replace />;
  }
  if (staffUser.role === 'Technician') {
    return <Navigate to="/tech/dashboard" replace />;
  }

  const exceptionCount = orders.filter((o) => o.order_status === 'Payment Exception').length;
  const breadcrumbs = buildBreadcrumb(location.pathname);

  const initials = (() => {
    const parts = staffUser.full_name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  })();

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    navigate(q ? `/sales/orders?q=${encodeURIComponent(q)}` : '/sales/orders');
  };

  const handleLogout = () => {
    setProfileOpen(false);
    staffLogout();
    navigate('/staff/login');
  };

  const navItems = [
    {
      label: 'Dashboard',
      to: '/sales/dashboard',
      Icon: LayoutGrid,
      active: location.pathname.startsWith('/sales/dashboard'),
      badge: 0,
      badgeStyle: '',
    },
    {
      label: 'Course Management',
      to: '/sales/courses',
      Icon: BookOpen,
      active: location.pathname.startsWith('/sales/courses'),
      badge: 0,
      badgeStyle: '',
    },
    {
      label: 'Order Management',
      to: '/sales/orders',
      Icon: ReceiptText,
      active: location.pathname.startsWith('/sales/orders'),
      badge: exceptionCount,
      badgeStyle: 'bg-[#FDECEC] text-[#D32F2F]',
    },
    {
      label: 'Chat & Messaging',
      to: '/sales/chat',
      Icon: MessageSquare,
      active: location.pathname.startsWith('/sales/chat'),
      badge: unreadChatCount,
      badgeStyle: 'bg-[#0056D2] text-white',
    },
  ];

  const isNotifications = location.pathname.startsWith('/sales/notifications');

  return (
    <div className="min-h-screen flex bg-[#F5F7FB] text-[#1F1F1F]">
      {/* Left Sidebar */}
      <aside
        className={`bg-white border-r border-[#DAE1ED] flex flex-col shrink-0 transition-all duration-200 sticky top-0 h-screen z-30 ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {/* Bespoke Sidebar Brand Header (80px height — exact match to reference HTML) */}
        <div
          style={{
            height: '80px',
            paddingLeft: collapsed ? '16px' : '20px',
            paddingRight: collapsed ? '16px' : '18px',
            background: 'linear-gradient(180deg, #F5F9FF 0%, #FFFFFF 100%)',
          }}
          className="relative border-b border-[#DAE1ED] flex items-center justify-between gap-1 shrink-0 z-30"
        >
          {/* Original Course Logo (32px height) */}
          <Link
            to="/sales/dashboard"
            className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0056D2] rounded shrink-0"
          >
            <img
              src="/logo-transparent.png"
              alt="Course official logo"
              style={{ height: '32px' }}
              className={collapsed ? 'w-8 object-contain object-left' : 'w-auto object-contain'}
            />
          </Link>

          {/* Elevated White Sales Pill Badge (13px Bold, 6px 12px padding) */}
          {!collapsed && (
            <span
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #DAE1ED',
                boxShadow: '0 2px 6px rgba(0, 86, 210, 0.08)',
                padding: '6px 12px',
              }}
              className="inline-flex items-center gap-1.5 rounded-full shrink-0"
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  backgroundColor: '#0056D2',
                  boxShadow: '0 0 6px rgba(0, 86, 210, 0.55)',
                }}
                className="rounded-full shrink-0"
                aria-hidden="true"
              />
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#002761',
                  lineHeight: 1,
                }}
              >
                Sales
              </span>
            </span>
          )}

          {/* Signature Floating Edge Collapse Button (24x24 circular) */}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              width: '24px',
              height: '24px',
              right: '-12px',
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: '#FFFFFF',
              border: '1px solid #DAE1ED',
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)',
            }}
            className="inline-flex absolute items-center justify-center rounded-full hover:bg-[#F3F8FF] transition-colors z-40 cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="w-3.5 h-3.5 text-[#475569]" strokeWidth={2.2} />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5 text-[#475569]" strokeWidth={2.2} />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1.5 flex-1">
          {navItems.map(({ label, to, Icon, active, badge, badgeStyle }) => (
            <Link
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={`relative flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                active
                  ? 'bg-[#E8F1FF] text-[#0056D2] shadow-xs border-l-[3px] border-[#0056D2]'
                  : 'text-[#334155] hover:bg-[#F3F8FF] hover:text-[#0056D2]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4.5 h-4.5 shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </span>
              {!collapsed && badge > 0 && (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${badgeStyle}`}
                >
                  {badge}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main Column (Top Header + Page Content) */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (64px height — exact match to reference HTML) */}
        <header
          style={{ height: '64px' }}
          className="bg-white border-b border-[#DAE1ED] px-5 sm:px-7 flex items-center justify-between gap-4 sticky top-0 z-20"
        >
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-1.5 text-sm min-w-0 truncate">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-[#94A3B8]">/</span>}
                  {crumb.to && !isLast ? (
                    <Link to={crumb.to} className="text-[#64748B] hover:text-[#0056D2] truncate">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-bold text-[#002761] truncate">{crumb.label}</span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Right Controls: Search + Notification Bell + Avatar Dropdown */}
          <div className="flex items-center gap-3 shrink-0">
            <form onSubmit={handleGlobalSearch} className="hidden md:block w-64">
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search Order ID or student..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-[#F8FAFC] text-sm placeholder-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#0056D2]"
                />
              </div>
            </form>

            {/* Notifications Bell Icon */}
            <Link
              to="/sales/notifications"
              aria-label="Sales Notifications"
              className={`relative w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                isNotifications
                  ? 'bg-[#E3EEFF] border-[#94B8F5] text-[#0056D2]'
                  : 'bg-white border-[#DAE1ED] text-[#334155] hover:border-[#0056D2] hover:text-[#0056D2]'
              }`}
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadNotiCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D32F2F] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotiCount}
                </span>
              )}
            </Link>

            {/* Avatar Dropdown Menu (Profile + Logout — same clean style as Customer) */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#DAE1ED] bg-white hover:border-[#0056D2] hover:bg-[#F3F8FF] cursor-pointer"
              >
                {staffUser.avatar_url && !avatarError ? (
                  <img
                    src={staffUser.avatar_url}
                    alt={staffUser.full_name}
                    onError={() => setAvatarError(true)}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[#E3EEFF] text-[#0056D2] text-xs font-bold flex items-center justify-center">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline text-sm font-semibold text-[#002761]">
                  {staffUser.full_name}{' '}
                  <span className="font-normal text-[#64748B]">({staffUser.role})</span>
                </span>
                <ChevronDown className="w-4 h-4 text-[#64748B]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#DAE1ED] shadow-xl py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-[#DAE1ED]">
                    <p className="text-sm font-bold text-[#002761] truncate">
                      {staffUser.full_name}
                    </p>
                    <p className="text-xs text-[#757575] truncate">{staffUser.email}</p>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/sales/profile"
                      onClick={() => setProfileOpen(false)}
                      className={`flex items-center gap-2.5 px-4 py-2 text-sm font-medium ${
                        location.pathname.startsWith('/sales/profile')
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
        </header>

        {/* Page Content */}
        <main className="flex-1 p-5 sm:p-7 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Sales Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed top-20 right-5 z-50 space-y-2 max-w-sm w-full pointer-events-none">
          {toasts.map((t) => {
            const cls = {
              success: 'bg-[#E6F6EF] border-[#B2E3CE] text-[#1B8057]',
              error: 'bg-[#FDECEC] border-[#F8C2C2] text-[#D32F2F]',
              info: 'bg-[#E3EEFF] border-[#BDD7FF] text-[#0056D2]',
            }[t.type];
            const Icon = {
              success: CheckCircle2,
              error: AlertCircle,
              info: Info,
            }[t.type];

            return (
              <div
                key={t.id}
                className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${cls}`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="flex-1">{t.message}</span>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
