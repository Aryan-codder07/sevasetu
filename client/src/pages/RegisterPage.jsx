// ============================================================
// Register Page (pages/RegisterPage.jsx)
// Customer/Vendor signup (admin role strictly blocked on backend)
// with All-India City/Locality autocomplete & optional Referral Code (+100 coins).
// ============================================================

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { UserPlus, User, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import { registerUser, clearAuthError } from '../store/slices/authSlice';
import { ALL_INDIA_SUGGESTIONS } from '../constants/dehradun';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loading, error, user } = useSelector((state) => state.auth);

  const [role, setRole] = useState(
    searchParams.get('role') === 'vendor' ? 'vendor' : 'customer'
  );
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    locality: 'Delhi',
    address: '',
    businessName: '',
    referralCode: '',
  });

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'vendor' ? '/vendor/dashboard' : '/customer/dashboard', {
        replace: true,
      });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(registerUser({ ...form, role }));
    if (registerUser.fulfilled.match(res)) {
      toast.success(res.payload.message || 'Account created!');
    }
  };

  return (
    <div className="relative flex min-h-[85vh] items-center justify-center overflow-hidden bg-slate-950 px-4 py-10">
      <img
        src="/images/hero-dehradun.jpg"
        alt="Dehradun twilight hills"
        className="animate-ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950/85 via-brand-950/75 to-slate-950/85" />
      <div className="animate-aurora pointer-events-none absolute -right-20 top-10 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />

      <div className="animate-fade-up glass-light relative w-full max-w-lg rounded-3xl p-6 sm:p-8">
        <h1 className="text-center text-2xl font-extrabold text-slate-900">
          Create your SevaSetu account
        </h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          Register with Email &amp; Phone to get started anywhere in India
        </p>

        {/* Role Selector */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition ${
              role === 'customer'
                ? 'border-brand-700 bg-brand-50 text-brand-800 ring-1 ring-brand-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <User className="h-4 w-4" /> Customer
          </button>
          <button
            type="button"
            onClick={() => setRole('vendor')}
            className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition ${
              role === 'vendor'
                ? 'border-brand-700 bg-brand-50 text-brand-800 ring-1 ring-brand-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Briefcase className="h-4 w-4" /> Service Vendor
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Rohit Sharma"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Mobile Number (10 digits)</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
                pattern="[6-9][0-9]{9}"
                className="input-field"
                required
              />
            </div>
          </div>

          {role === 'vendor' && (
            <div>
              <label className="label-text">Business / Service Name</label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="e.g., Doon Rapid Plumbing"
                className="input-field"
                required
              />
            </div>
          )}

          <div>
            <label className="label-text">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="input-field"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                minLength={6}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">City / Locality (All India)</label>
              <input
                type="text"
                list="india-cities-register"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                placeholder="e.g., Delhi, Mumbai, Dehradun..."
                className="input-field"
                required
              />
              <datalist id="india-cities-register">
                {ALL_INDIA_SUGGESTIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="label-text">Address (Optional)</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House/Flat no., Landmark, City, State"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Referral Code (Optional — Get 100 Seva Coins!)</label>
            <input
              type="text"
              value={form.referralCode}
              onChange={(e) =>
                setForm({ ...form, referralCode: e.target.value.toUpperCase() })
              }
              placeholder="e.g., AARAV102"
              className="input-field font-mono uppercase tracking-wider"
            />
          </div>

          {role === 'vendor' && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
              After registration, submit your KYC documents in the Vendor Dashboard. Admin approval
              is required before listing services.
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            <UserPlus className="h-4 w-4" />
            {loading
              ? 'Creating Account...'
              : role === 'vendor'
              ? 'Register as Vendor'
              : 'Create Customer Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-700 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
