import { useQuery } from '@tanstack/react-query';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import courseLogo from '../assets/course-logo.png';
import { Button, LoadingState, MaterialIcon, Modal } from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { formatOrderDateTime } from '../features/orders/orderFormatters';
import { getInitialUnreadNotificationCount } from '../services/mock/mockNotificationSummary';
import { notificationRepository } from '../services/repositories';

interface NavItem {
  to: string;
  label: string;
  icon: string;
  showNotificationBadge?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/courses', label: 'Course Management', icon: 'menu_book' },
  { to: '/orders', label: 'Order Management', icon: 'receipt_long' },
  {
    to: '/notifications',
    label: 'Notifications',
    icon: 'notifications',
    showNotificationBadge: true,
  },
  { to: '/messages', label: 'Chat & Messaging', icon: 'chat' },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/courses': 'Course Management',
  '/orders': 'Order Management',
  '/notifications': 'Notifications',
  '/messages': 'Chat & Messaging',
  '/profile': 'Profile Management',
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell() {
  const { session, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bellDropdownOpen, setBellDropdownOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const bellRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const notificationsQuery = useQuery({
    queryKey: ['notifications', 'all'],
    queryFn: () => notificationRepository.listNotifications('all'),
  });

  const notifications = notificationsQuery.data ?? [];
  const user = session?.user;
  const initials = getInitials(user?.fullName ?? 'Demo Sales');
  const unreadCount = notificationsQuery.data
    ? notifications.filter((item) => !item.isRead).length
    : getInitialUnreadNotificationCount();

  const currentTitle =
    Object.entries(ROUTE_TITLES).find(([prefix]) => location.pathname.startsWith(prefix))?.[1] ??
    'Sales Portal';

  const subTitle = location.pathname.match(/^\/courses\/new$/)
    ? { parentPath: '/courses', label: 'Create Course' }
    : location.pathname.match(/^\/courses\/\d+\/edit$/)
      ? { parentPath: '/courses', label: 'Edit Course' }
      : location.pathname.match(/^\/courses\/\d+$/)
        ? { parentPath: '/courses', label: 'Course Details' }
        : location.pathname.match(/^\/orders\/\d+$/)
          ? { parentPath: '/orders', label: 'Order Details' }
          : null;

  useEffect(() => {
    setMobileMenuOpen(false);
    setBellDropdownOpen(false);
    setAccountDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!accountDropdownOpen && !bellDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setAccountDropdownOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellDropdownOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [accountDropdownOpen, bellDropdownOpen]);

  const handleConfirmSignOut = async () => {
    setIsSigningOut(true);
    try {
      await logout();
      setSignOutModalOpen(false);
      navigate('/login', { replace: true });
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-surface-secondary">
      {mobileMenuOpen ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      <aside
        aria-label="Sales Portal Navigation"
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[256px] shrink-0 min-h-screen bg-surface border-r border-border-gray flex flex-col justify-between transition-transform duration-surface-enter ease-surface-enter ${
          mobileMenuOpen
            ? 'translate-x-0 visible'
            : '-translate-x-full invisible lg:translate-x-0 lg:visible'
        }`}
      >
        <div className="flex flex-col gap-lg p-md">
          <div className="flex flex-col gap-xs px-sm pt-xs pb-md border-b border-border-gray">
            <Link to="/dashboard" className="h-10 flex items-center justify-start bg-surface">
              <img
                src={courseLogo}
                alt="Course official logo"
                className="h-full w-auto object-contain"
              />
            </Link>
            <span className="font-label text-label-sm text-slate font-semibold tracking-wide uppercase">
              Sales Portal
            </span>
          </div>

          <nav className="flex flex-col gap-xs">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-sm px-md py-sm rounded font-nav text-nav-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? 'bg-primary-light text-primary font-semibold'
                      : 'text-slate hover:bg-ice-blue hover:text-navy'
                  }`
                }
              >
                <span className="flex items-center gap-sm">
                  <MaterialIcon name={item.icon} size={20} />
                  <span>{item.label}</span>
                </span>
                {item.showNotificationBadge && unreadCount > 0 ? (
                  <span
                    aria-label={`${unreadCount} unread`}
                    className="inline-flex items-center justify-center min-w-[20px] h-5 px-xs rounded-full bg-primary text-on-primary font-label text-label-sm font-semibold tabular-nums"
                  >
                    {unreadCount}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-md border-t border-border-gray flex flex-col gap-sm">
          <div className="flex items-center gap-sm px-xs">
            <div className="w-9 h-9 rounded-full bg-primary-light text-navy flex items-center justify-center shrink-0 font-label text-label-lg font-semibold overflow-hidden border border-border-gray">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0 flex flex-col">
              <span className="font-label text-label-lg text-navy truncate">
                {user?.fullName ?? 'Demo Sales'}
              </span>
              <span className="font-label text-label-sm text-medium-gray truncate">
                {user?.email ?? 'sales@example.test'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSignOutModalOpen(true)}
            className="w-full flex items-center gap-sm px-md py-sm rounded text-slate font-nav text-nav-md hover:bg-error-surface hover:text-on-error-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
          >
            <MaterialIcon name="logout" size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 bg-surface border-b border-border-gray px-lg lg:px-xl py-md flex items-center justify-between gap-md">
          <div className="flex items-center gap-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-border-gray text-slate hover:bg-ice-blue hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <MaterialIcon name="menu" size={22} />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-xs">
              {subTitle ? (
                <>
                  <Link
                    to={subTitle.parentPath}
                    className="font-nav text-nav-md text-medium-gray hover:text-primary"
                  >
                    {currentTitle}
                  </Link>
                  <MaterialIcon name="chevron_right" size={16} className="text-medium-gray" />
                  <span className="font-nav text-nav-md text-navy font-semibold">
                    {subTitle.label}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-nav text-nav-md text-medium-gray">Sales Portal</span>
                  <MaterialIcon name="chevron_right" size={16} className="text-medium-gray" />
                  <span className="font-nav text-nav-md text-navy font-semibold">
                    {currentTitle}
                  </span>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-md">
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => setBellDropdownOpen((prev) => !prev)}
                aria-expanded={bellDropdownOpen}
                aria-haspopup="menu"
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded border border-border-gray bg-surface text-slate hover:bg-ice-blue hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
              >
                <MaterialIcon name="notifications" size={22} />
                {unreadCount > 0 ? (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-4 h-4 px-xs rounded-full bg-error text-on-error font-label text-label-sm font-semibold tabular-nums"
                  >
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {bellDropdownOpen ? (
                <div
                  role="menu"
                  aria-label="Recent notifications"
                  className="absolute right-0 mt-sm w-80 max-w-[calc(100vw-2rem)] rounded-md bg-surface border border-border-gray shadow-lg z-30 overflow-hidden"
                >
                  <div className="px-md py-sm border-b border-border-gray flex items-center justify-between bg-ice-blue">
                    <span className="font-label text-label-lg text-navy">Recent Notifications</span>
                    <span className="font-label text-label-sm font-semibold text-primary tabular-nums">
                      {unreadCount} unread
                    </span>
                  </div>
                  <div className="divide-y divide-border-gray max-h-72 overflow-y-auto">
                    {notifications.slice(0, 4).map((item) => (
                      <Link
                        key={item.notificationId}
                        to="/notifications"
                        onClick={() => setBellDropdownOpen(false)}
                        className={`block px-md py-sm hover:bg-ice-blue transition-colors duration-state-change ${
                          item.isRead ? 'bg-surface' : 'bg-primary-light'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-sm">
                          <span className="font-label text-label-lg text-navy">{item.title}</span>
                          {!item.isRead ? (
                            <span
                              className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>
                        <p className="font-label text-label-sm text-slate line-clamp-2">
                          {item.content}
                        </p>
                        <span className="font-label text-label-sm text-medium-gray tabular-nums">
                          {formatOrderDateTime(item.createdAt)}
                        </span>
                      </Link>
                    ))}
                  </div>
                  <div className="px-md py-sm border-t border-border-gray bg-surface-secondary text-center">
                    <Link
                      to="/notifications"
                      onClick={() => setBellDropdownOpen(false)}
                      className="font-label text-label-lg text-primary hover:text-primary-dark"
                    >
                      View All Notifications
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setAccountDropdownOpen((prev) => !prev)}
                aria-expanded={accountDropdownOpen}
                aria-haspopup="menu"
                className="flex items-center gap-sm px-sm py-xs rounded border border-border-gray bg-surface hover:bg-ice-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change"
              >
                <span className="w-8 h-8 rounded-full bg-primary-light text-navy inline-flex items-center justify-center font-label text-label-lg font-semibold overflow-hidden border border-border-gray">
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </span>
                <span className="hidden sm:flex flex-col items-start text-left">
                  <span className="font-label text-label-lg text-navy leading-tight">
                    {user?.fullName ?? 'Demo Sales'}
                  </span>
                  <span className="font-label text-label-sm text-primary leading-tight">
                    {user?.role ?? 'Sales'}
                  </span>
                </span>
                <MaterialIcon name="expand_more" size={18} className="text-slate" />
              </button>

              {accountDropdownOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-xs w-52 rounded-md bg-surface border border-border-gray shadow-md py-xs z-30"
                >
                  <div className="px-md py-sm border-b border-border-gray">
                    <p className="font-label text-label-lg text-navy">
                      {user?.fullName ?? 'Demo Sales'}
                    </p>
                    <p className="font-label text-label-sm text-medium-gray">
                      Role: {user?.role ?? 'Sales'}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    role="menuitem"
                    className="w-full flex items-center gap-sm px-md py-sm text-left text-slate hover:bg-ice-blue hover:text-navy font-label text-label-lg transition-colors duration-state-change"
                  >
                    <MaterialIcon name="person" size={18} />
                    <span>Profile Settings</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountDropdownOpen(false);
                      setSignOutModalOpen(true);
                    }}
                    className="w-full flex items-center gap-sm px-md py-sm text-left text-error hover:bg-error-surface font-label text-label-lg transition-colors duration-state-change"
                  >
                    <MaterialIcon name="logout" size={18} />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 w-full max-w-[1280px] mx-auto px-lg lg:px-xl py-xl">
          <Suspense fallback={<LoadingState label="Loading Sales Portal view..." />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <Modal
        isOpen={signOutModalOpen}
        onClose={() => {
          if (!isSigningOut) setSignOutModalOpen(false);
        }}
        title="Sign Out"
        description="Are you sure you want to sign out of the Course Sales Portal?"
        footer={
          <>
            <Button
              variant="secondary"
              disabled={isSigningOut}
              onClick={() => setSignOutModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={isSigningOut}
              loadingLabel="Signing out..."
              onClick={handleConfirmSignOut}
            >
              Sign Out
            </Button>
          </>
        }
      />
    </div>
  );
}
