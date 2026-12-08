import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutGrid,
  LogOut,
  MessageSquare,
  User as UserIcon,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useTech } from '../../context/TechContext';

function buildTechBreadcrumb(pathname: string): { label: string; to?: string }[] {
  const base: { label: string; to?: string }[] = [
    { label: 'Technician Portal', to: '/tech/dashboard' },
  ];
  if (pathname.startsWith('/tech/dashboard')) base.push({ label: 'Dashboard' });
  else if (pathname.startsWith('/tech/payment-gateway')) base.push({ label: 'Payment Gateway' });
  else if (pathname.startsWith('/tech/users')) base.push({ label: 'User Management' });
  else if (pathname.startsWith('/tech/chat')) base.push({ label: 'Chat & Messages' });
  else if (pathname.startsWith('/tech/notifications')) base.push({ label: 'Notifications' });
  else if (pathname.startsWith('/tech/profile')) base.push({ label: 'Profile Settings' });
  return base;
}

export const TechLayout: React.FC = () => {
  const {
    techUser,
    techLogout,
    unreadChatCount,
    unreadNotiCount,
    toasts,
    dismissToast,
  } = useTech();

  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [techUser?.avatar_url]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!techUser) {
    return <Navigate to="/staff/login" replace />;
  }

  const breadcrumbs = buildTechBreadcrumb(location.pathname);

  const initials = (() => {
    const parts = techUser.full_name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  })();

  const handleLogout = () => {
    setProfileOpen(false);
    techLogout();
    navigate('/staff/login');
  };

  const navItems = [
    {
      label: 'Dashboard',
      to: '/tech/dashboard',
      Icon: LayoutGrid,
      active: location.pathname.startsWith('/tech/dashboard'),
      badge: 0,
    },
    {
      label: 'Payment Gateway',
      to: '/tech/payment-gateway',
      Icon: Wallet,
      active: location.pathname.startsWith('/tech/payment-gateway'),
      badge: 0,
    },
    {
      label: 'User Management',
      to: '/tech/users',
      Icon: Users,
      active: location.pathname.startsWith('/tech/users'),
      badge: 0,
    },
    {
      label: 'Chat & Messages',
      to: '/tech/chat',
      Icon: MessageSquare,
      active: location.pathname.startsWith('/tech/chat'),
      badge: unreadChatCount,
    },
  ];

  const isNotifications = location.pathname.startsWith('/tech/notifications');

  return (
    <div className="min-h-screen flex bg-[#F5F7FB] text-[#1F1F1F]">
      {/* Left Sidebar (matching exact bespoke design of Sales Portal) */}
      <aside
        className={`bg-white border-r border-[#DAE1ED] flex flex-col shrink-0 transition-all duration-200 sticky top-0 h-screen z-30 ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        <div
          style={{
            height: '80px',
            paddingLeft: collapsed ? '16px' : '20px',
            paddingRight: collapsed ? '16px' : '18px',
            background: 'linear-gradient(180deg, #F5F9FF 0%, #FFFFFF 100%)',
          }}
          className="relative border-b border-[#DAE1ED] flex items-center justify-between gap-1 shrink-0 z-30"
        >
          <Link to="/tech/dashboard" className="flex items-center rounded shrink-0">
            <img
              src="/logo-transparent.png"
              alt="Course official logo"
              style={{ height: '32px' }}
              className={collapsed ? 'w-8 object-contain object-left' : 'w-auto object-contain'}
            />
          </Link>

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
                  backgroundColor: '#1B8057',
                  boxShadow: '0 0 6px rgba(27, 128, 87, 0.55)',
                }}
                className="rounded-full shrink-0"
                aria-hidden="true"
              />
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#002761', lineHeight: 1 }}>
                Tech
              </span>
            </span>
          )}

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

        <nav className="p-3 space-y-1.5 flex-1">
          {navItems.map(({ label, to, Icon, active, badge }) => (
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
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#0056D2] text-white text-[11px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          style={{ height: '64px' }}
          className="bg-white border-b border-[#DAE1ED] px-5 sm:px-7 flex items-center justify-between gap-4 sticky top-0 z-20"
        >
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

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/tech/notifications"
              aria-label="Technician Notifications"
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

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#DAE1ED] bg-white hover:border-[#0056D2] hover:bg-[#F3F8FF] cursor-pointer"
              >
                {techUser.avatar_url && !avatarError ? (
                  <img
                    src={techUser.avatar_url}
                    alt={techUser.full_name}
                    onError={() => setAvatarError(true)}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[#E3EEFF] text-[#0056D2] text-xs font-bold flex items-center justify-center">
                    {initials}
                  </span>
                )}
                <span className="hidden sm:inline text-sm font-semibold text-[#002761]">
                  {techUser.full_name}{' '}
                  <span className="font-normal text-[#64748B]">(Tech)</span>
                </span>
                <ChevronDown className="w-4 h-4 text-[#64748B]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#DAE1ED] shadow-xl py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-[#DAE1ED]">
                    <p className="text-sm font-bold text-[#002761] truncate">
                      {techUser.full_name}
                    </p>
                    <p className="text-xs text-[#757575] truncate">{techUser.email}</p>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/tech/profile"
                      onClick={() => setProfileOpen(false)}
                      className={`flex items-center gap-2.5 px-4 py-2 text-sm font-medium ${
                        location.pathname.startsWith('/tech/profile')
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

        <main className="flex-1 p-5 sm:p-7 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Technician Toast Stack */}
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
