// ============================================================
// Navbar Component (components/common/Navbar.jsx)
// Top sticky navigation bar: Logo, post-login Location Pill,
// Nav links (Home, Services, AI Estimate, Plans, Wallet, Dashboard), Bell & Profile.
// ============================================================

import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bell,
  Menu,
  X,
  LogOut,
  User,
  MapPin,
  Wrench,
  CheckCheck,
  Sparkles,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import { useLocationContext } from '../../context/LocationContext';
import { logout } from '../../store/slices/authSlice';
import {
  markNotificationRead,
  markAllNotificationsRead,
  clearNotifications,
} from '../../store/slices/notificationSlice';

export default function Navbar() {
  const { user } = useSelector((state) => state.auth);
  const { items: notifications, unreadCount } = useSelector((state) => state.notifications);
  const { locality: activeLocality, mode: locationMode, setPickerOpen } = useLocationContext();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const notifRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 16);
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'vendor'
      ? '/vendor/dashboard'
      : '/customer/dashboard';

  const navLinks = [
    { to: '/', label: 'Home', match: (p) => p === '/' },
    { to: '/services', label: 'Services', match: (p) => p.startsWith('/services') },
    { to: '/ai-estimator', label: 'AI Estimate', match: (p) => p.startsWith('/ai-estimator') },
    { to: '/plans', label: 'Plans', match: (p) => p.startsWith('/plans') },
    ...(user
      ? [
          {
            to: '/wallet',
            label: 'Wallet',
            match: (p) => p.startsWith('/wallet'),
          },
          {
            to: dashboardPath,
            label: 'Dashboard',
            match: (p) => p.includes('/dashboard') || p.startsWith('/bookings'),
          },
        ]
      : [{ to: '/contact', label: 'Contact', match: (p) => p.startsWith('/contact') }]),
  ];

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearNotifications());
    setMobileOpen(false);
    navigate('/');
  };

  const handleNotifClick = (n) => {
    if (!n.isRead) dispatch(markNotificationRead(n._id));
    setNotifOpen(false);
    if (n.bookingId) {
      navigate(`/bookings/${n.bookingId}`);
    } else if (user) {
      navigate(dashboardPath);
    }
  };

  return (
    <header
      style={{
        background:
          'linear-gradient(90deg, rgba(4,19,21,0.96) 0%, rgba(6,42,41,0.96) 50%, rgba(13,17,29,0.96) 100%)',
      }}
      className={`sticky top-0 z-50 h-16 w-full border-b backdrop-blur-2xl transition-all duration-300 ${
        scrolled
          ? 'border-teal-400/25 shadow-[0_18px_42px_-12px_rgba(2,6,23,0.75)]'
          : 'border-teal-400/15 shadow-[0_12px_32px_-12px_rgba(2,6,23,0.58)]'
      }`}
    >
      {/* Top Luminous Specular Bevel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-teal-300/60 to-amber-300/40"
      />

      {/* Subtle Ambient Color Glow inside Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/3 top-0 h-full w-64 bg-teal-400/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-1/4 top-0 h-full w-48 bg-amber-400/10 blur-2xl"
      />

      <div className="relative mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* 3D Animated Brand Emblem + Live Location Pill */}
        <div className="flex items-center gap-3">
          <Link to="/" className="perspective-1200 group flex items-center gap-2.5">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-teal-500 to-brand-800 text-slate-950 shadow-[0_0_24px_-4px_rgba(20,184,166,0.7)] ring-1 ring-white/35 transition-all duration-300 group-hover:[transform:rotateY(18deg)_rotateX(12deg)_scale(1.08)] group-hover:shadow-[0_0_28px_-2px_rgba(251,191,36,0.75)]">
              <span className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-tr from-transparent via-white/30 to-white/45 opacity-60" />
              <Wrench className="relative h-5 w-5 text-white drop-shadow transition-transform duration-300 group-hover:rotate-[-14deg]" />
            </div>
            <div className="transition-transform duration-300 group-hover:translate-x-0.5">
              <span className="text-lg font-extrabold tracking-tight text-white">
                Seva
                <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-teal-300 bg-clip-text text-transparent">
                  Setu
                </span>
              </span>
              <p className="-mt-1 flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-200/75">
                <MapPin className="h-2.5 w-2.5 text-amber-400" /> India
              </p>
            </div>
          </Link>

          {user && (
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              title="Change live or custom service location"
              className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[11px] font-bold text-slate-100 transition hover:border-amber-300/50 hover:bg-white/15 lg:inline-flex"
            >
              {locationMode === 'detecting' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
              ) : (
                <span
                  className={`h-2 w-2 rounded-full ${
                    locationMode === 'live'
                      ? 'animate-pulse bg-emerald-400'
                      : locationMode === 'custom'
                      ? 'bg-amber-400'
                      : 'bg-slate-400'
                  }`}
                />
              )}
              <span className="max-w-[120px] truncate">
                {locationMode === 'detecting'
                  ? 'Locating...'
                  : activeLocality && activeLocality !== 'All'
                  ? activeLocality
                  : 'Set Location'}
              </span>
              <ChevronDown className="h-3 w-3 text-teal-200/80" />
            </button>
          )}
        </div>

        {/* Floating Midnight Glass Nav Rail (Desktop) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-2xl border border-white/15 bg-white/[0.06] p-1 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_8px_20px_-8px_rgba(0,0,0,0.5)] backdrop-blur-md md:flex"
        >
          {navLinks.map((link) => {
            const active = link.match(location.pathname);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`relative rounded-xl px-4 py-1.5 text-sm font-bold transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 shadow-[0_6px_18px_-4px_rgba(251,191,36,0.65)] ring-1 ring-white/40'
                    : 'text-slate-200 hover:-translate-y-0.5 hover:bg-white/15 hover:text-white hover:shadow-sm'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {user ? (
            <>
              {/* 3D Animated Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="group relative rounded-xl border border-white/15 bg-white/[0.08] p-2 text-teal-100 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)] transition duration-200 hover:-translate-y-0.5 hover:border-amber-300/45 hover:bg-white/15 hover:text-amber-300 active:translate-y-0"
                  aria-label="Notifications"
                >
                  <Bell className="animate-bell-wiggle h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-1 text-[10px] font-bold text-white shadow-md ring-2 ring-[#062a29]">
                      <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-50" />
                      <span className="relative">{unreadCount > 9 ? '9+' : unreadCount}</span>
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="animate-fade-up absolute right-0 mt-3 w-80 overflow-hidden rounded-2xl border border-white/20 bg-[#071f21]/95 text-white shadow-2xl shadow-slate-950/70 backdrop-blur-2xl sm:w-96">
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                      <span className="text-sm font-bold text-white">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => dispatch(markAllNotificationsRead())}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-white/10 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-8 text-center text-xs text-slate-400">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => handleNotifClick(n)}
                            className={`w-full px-4 py-3 text-left transition hover:bg-white/10 ${
                              !n.isRead ? 'bg-teal-500/15' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-white">{n.title}</p>
                              {!n.isRead && (
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-300">{n.message}</p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {new Date(n.createdAt).toLocaleString('en-IN')}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 3D Profile Chip & Logout (Desktop) */}
              <div className="hidden items-center gap-2 md:flex">
                <Link
                  to="/profile"
                  className="shine-on-hover inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-3 py-1.5 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-teal-300/45 hover:bg-white/15"
                >
                  {user.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={user.name}
                      className="h-6 w-6 rounded-full object-cover ring-2 ring-amber-300/50"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-teal-500 text-xs font-extrabold text-slate-950 shadow-sm">
                      {user.name?.[0]?.toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                  <span className="rounded-md border border-amber-300/30 bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-white/15 bg-white/[0.08] p-2 text-slate-300 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-rose-400/40 hover:bg-rose-500/20 hover:text-rose-300"
                  title="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/login"
                className="rounded-xl border border-white/20 bg-white/[0.08] px-4 py-2 text-sm font-semibold text-white transition duration-200 hover:-translate-y-0.5 hover:border-teal-300/50 hover:bg-white/15"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="shine-on-hover inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 shadow-[0_8px_22px_-6px_rgba(251,191,36,0.7)] ring-1 ring-white/40 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-6px_rgba(251,191,36,0.85)] active:translate-y-0"
              >
                <Sparkles className="h-3.5 w-3.5" /> Sign up
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-xl border border-white/20 bg-white/10 p-2 text-white shadow-sm transition hover:bg-white/20 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Live Animated Scroll Progress Bar along Bottom Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] w-full overflow-hidden bg-white/10"
      >
        <div
          className="nav-progress-bar h-full transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Animated Midnight Glass Mobile Drawer */}
      {mobileOpen && (
        <div className="animate-fade-up mx-3 mt-2 overflow-hidden rounded-2xl border border-white/20 bg-[#062022]/95 p-3 shadow-2xl shadow-slate-950/70 backdrop-blur-2xl md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => {
              const active = link.match(location.pathname);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                    active
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-teal-100 hover:bg-white/10"
                >
                  <User className="h-4 w-4 text-amber-300" /> My Profile ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2.5 text-center text-sm font-extrabold text-slate-950"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
