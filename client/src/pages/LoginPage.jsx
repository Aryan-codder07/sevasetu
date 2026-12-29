// ============================================================
// Login Page (pages/LoginPage.jsx)
// Customer, Vendor & Admin login portal:
// Tab 1: Password Login | Tab 2: Passwordless Gmail OTP Login.
// ============================================================

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LogIn,
  Wrench,
  Mail,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { loginUser, verifyLoginOtp, clearAuthError } from '../store/slices/authSlice';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error, user } = useSelector((state) => state.auth);

  // 'password' | 'otp'
  const [mode, setMode] = useState('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Gmail OTP Login state
  const [otpStep, setOtpStep] = useState('request'); // 'request' | 'verify'
  const [otp, setOtp] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [otpInfo, setOtpInfo] = useState(null); // { message, maskedTarget, devPreviewUrl }
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (user) {
      const fallback =
        user.role === 'admin'
          ? '/admin/dashboard'
          : user.role === 'vendor'
          ? '/vendor/dashboard'
          : '/customer/dashboard';
      navigate(location.state?.from?.pathname || fallback, { replace: true });
    }
  }, [user, navigate, location.state]);

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setOtpError('');
    dispatch(clearAuthError());
    if (nextMode === 'otp') {
      setOtpStep('request');
      setOtp('');
      setOtpInfo(null);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ identifier, password }));
    if (loginUser.fulfilled.match(res)) {
      toast.success(`Welcome back, ${res.payload.user.name}!`);
    }
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setOtpError('');
    dispatch(clearAuthError());
    const cleanEmail = identifier.trim();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setOtpError('Please enter your valid registered Gmail address.');
      return;
    }

    setSendingOtp(true);
    try {
      const { data } = await api.post('/auth/login-otp/send', {
        identifier: cleanEmail,
      });
      setOtpInfo(data);
      setOtpStep('verify');
      setOtp('');
      setCooldown(30);
      toast.success('Login OTP sent to your registered Gmail!');
    } catch (err) {
      setOtpError(getErrorMessage(err));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setOtpError('');
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setOtpError('Please enter the 6-digit OTP.');
      return;
    }

    const res = await dispatch(
      verifyLoginOtp({
        identifier: identifier.trim(),
        otp: cleanOtp,
      })
    );
    if (verifyLoginOtp.fulfilled.match(res)) {
      toast.success(`Welcome back, ${res.payload.user.name}!`);
    }
  };

  const activeError = otpError || error;

  return (
    <div className="relative flex min-h-[82vh] items-center justify-center overflow-hidden bg-slate-950 px-4 py-12">
      <img
        src="/images/hero-dehradun.jpg"
        alt="Dehradun twilight hills"
        className="animate-ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950/85 via-brand-950/75 to-slate-950/85" />
      <div className="animate-aurora pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
      <div className="animate-aurora pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />

      <div className="animate-fade-up glass-light relative w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-700 to-teal-500 text-white shadow-lg">
            <Wrench className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Log in to SevaSetu</h1>
          <p className="mt-1 text-sm text-slate-500">Customer, Vendor &amp; Admin portal</p>
        </div>

        {/* Mode Switcher: Password vs Gmail OTP */}
        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/80 p-1">
          <button
            type="button"
            onClick={() => handleModeSwitch('password')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              mode === 'password'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Password
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('otp')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              mode === 'otp'
                ? 'bg-white text-brand-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Gmail OTP
          </button>
        </div>

        {activeError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {activeError}
          </div>
        )}

        {mode === 'password' ? (
          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            <div>
              <label className="label-text">Email or Mobile Number</label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com or 9876543210"
                className="input-field"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="label-text mb-0">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field mt-1.5"
                required
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              <LogIn className="h-4 w-4" /> {loading ? 'Signing in...' : 'Log in'}
            </button>

            <p className="text-center text-xs text-slate-500">
              Forgot your password?{' '}
              <button
                type="button"
                onClick={() => handleModeSwitch('otp')}
                className="font-bold text-brand-700 hover:underline"
              >
                Log in directly with Gmail OTP
              </button>
            </p>
          </form>
        ) : otpStep === 'request' ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
            <div>
              <label className="label-text">
                Registered Gmail Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@gmail.com"
                className="input-field"
                required
              />
              <p className="mt-1.5 text-[11px] text-slate-500">
                We will email a 6-digit OTP to your Gmail from SevaSetu.
              </p>
            </div>

            <button type="submit" disabled={sendingOtp} className="btn-primary w-full py-2.5">
              <ShieldCheck className="h-4 w-4" />{' '}
              {sendingOtp ? 'Sending OTP...' : 'Send OTP to Gmail'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            <div className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-900">
              <p className="font-semibold">{otpInfo?.message}</p>
              {otpInfo?.maskedTarget && (
                <p className="mt-1 text-[11px] text-teal-700">
                  Gmail: <span className="font-bold">{otpInfo.maskedTarget}</span>
                </p>
              )}
            </div>

            {otpInfo?.devPreviewUrl && (
              <a
                href={otpInfo.devPreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="block rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-center text-xs font-bold text-sky-700 hover:bg-sky-100"
              >
                Open Dev OTP Email Preview ↗
              </a>
            )}

            <div>
              <label className="label-text">Enter 6-Digit OTP</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="• • • • • •"
                className="input-field text-center font-mono text-xl font-extrabold tracking-[0.5em]"
                autoFocus
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="btn-primary w-full py-2.5"
            >
              <LogIn className="h-4 w-4" /> {loading ? 'Verifying...' : 'Verify OTP & Log in'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setOtpStep('request');
                  setOtp('');
                  setOtpError('');
                  dispatch(clearAuthError());
                }}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Change account
              </button>

              <button
                type="button"
                disabled={cooldown > 0 || sendingOtp}
                onClick={() => handleSendOtp()}
                className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${sendingOtp ? 'animate-spin' : ''}`} />
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          New to SevaSetu?{' '}
          <Link to="/register" className="font-bold text-brand-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
