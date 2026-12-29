// ============================================================
// Forgot Password Page (pages/ForgotPasswordPage.jsx)
// Step 1: Send 6-digit OTP to registered Gmail | Step 2: Verify OTP & set new password.
// ============================================================

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Mail, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 = send OTP, 2 = verify & reset
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devPreviewUrl, setDevPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      setDevPreviewUrl(data.devPreviewUrl || '');
      setStep(2);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email,
        otp,
        newPassword,
      });
      toast.success(data.message);
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-slate-950 px-4 py-12">
      <img
        src="/images/hero-dehradun.jpg"
        alt="Dehradun twilight hills"
        className="animate-ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950/85 via-brand-950/75 to-slate-950/85" />
      <div className="animate-fade-up glass-light relative w-full max-w-md rounded-3xl p-6 sm:p-8">
        <Link
          to="/login"
          className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to login
        </Link>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          {step === 1 ? <Mail className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
        </div>
        <h1 className="mt-3 text-xl font-extrabold text-slate-900">
          {step === 1 ? 'Forgot Password?' : 'Enter OTP & New Password'}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {step === 1
            ? 'We will send a 6-digit OTP to your registered email address.'
            : `Enter the 6-digit OTP sent to ${email} (valid for 10 minutes).`}
        </p>

        {step === 1 ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
            <div>
              <label className="label-text">Registered Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Sending OTP...' : 'Send Email OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            {devPreviewUrl && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-bold">Dev Mode — Ethereal Test Email Sent</p>
                <a
                  href={devPreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block font-semibold text-brand-700 underline"
                >
                  Open OTP Email Preview →
                </a>
              </div>
            )}
            <div>
              <label className="label-text">6-Digit OTP</label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                maxLength={6}
                className="input-field text-center font-mono text-lg tracking-widest"
                required
              />
            </div>
            <div>
              <label className="label-text">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                minLength={6}
                className="input-field"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:underline"
            >
              Resend OTP / change email
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
