// ============================================================
// Admin Dashboard (pages/admin/AdminDashboard.jsx)
// Revenue charts (Recharts), Vendor KYC Approve/Reject queue,
// Users management, Coupons CRUD, Bookings & Support Inquiries tabs.
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Calendar,
  IndianRupee,
  ShieldCheck,
  Tag,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Trash2,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import StatCard from '../../components/common/StatCard';
import DashboardBanner from '../../components/common/DashboardBanner';
import RevealOnScroll from '../../components/common/RevealOnScroll';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { formatINR, formatDate } from '../../constants/dehradun';

const PIE_COLORS = ['#0f766e', '#f59e0b', '#0284c7', '#6366f1', '#10b981', '#e11d48'];

export default function AdminDashboard() {
  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const [couponModal, setCouponModal] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'flat',
    discountValue: 50,
    minOrderAmount: 299,
    maxDiscount: '',
    expiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    usageLimit: 100,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, vRes, uRes, bRes, cRes, mRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/vendors/kyc'),
        api.get('/admin/users'),
        api.get('/admin/bookings'),
        api.get('/admin/coupons'),
        api.get('/contact'),
      ]);
      setAnalytics(aRes.data);
      setVendors(vRes.data.vendors || []);
      setUsers(uRes.data.users || []);
      setBookings(bRes.data.bookings || []);
      setCoupons(cRes.data.coupons || []);
      setInquiries(mRes.data.messages || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleKycAction = async (vendorId, action) => {
    let reason = '';
    if (action === 'reject') {
      reason = window.prompt('Enter rejection reason (shown to vendor):', 'Documents unclear') || '';
    }
    try {
      const { data } = await api.put(`/admin/vendors/${vendorId}/kyc`, { action, reason });
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggleUser = async (userId) => {
    try {
      const { data } = await api.put(`/admin/users/${userId}/toggle-active`);
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/coupons', couponForm);
      toast.success(data.message);
      setCouponModal(false);
      setCouponForm({
        ...couponForm,
        code: '',
        description: '',
      });
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggleCoupon = async (id) => {
    try {
      const { data } = await api.put(`/admin/coupons/${id}/toggle`);
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteCoupon = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      const { data } = await api.delete(`/admin/coupons/${id}`);
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggleInquiry = async (id) => {
    try {
      const { data } = await api.put(`/contact/${id}/status`);
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading && !analytics) return <LoadingSpinner fullScreen label="Loading Admin Panel..." />;

  const summary = analytics?.summary || {};
  const charts = analytics?.charts || {};

  return (
    <div className="subtle-dots-bg min-h-[85vh] bg-slate-50 pb-14">
      <DashboardBanner
        badge="Admin Control Center"
        icon={ShieldCheck}
        title="Platform Operations & Analytics"
        subtitle="Real-time KPIs, Vendor KYC Approvals, Users, Bookings & Coupons (10% Commission Model)"
        actions={
          <button
            type="button"
            onClick={() => setCouponModal(true)}
            className="shine-on-hover inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-[0_8px_22px_-6px_rgba(251,191,36,0.75)] transition hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" /> New Coupon
          </button>
        }
      />

      <div className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* 3D Animated KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <RevealOnScroll delay={0}>
            <StatCard
              label="Total Users"
              value={summary.totalUsers || 0}
              subtitle={`${summary.totalCustomers || 0} customers • ${summary.totalVendors || 0} vendors`}
              icon={Users}
              accent="brand"
            />
          </RevealOnScroll>
          <RevealOnScroll delay={60}>
            <StatCard
              label="Total Bookings"
              value={summary.totalBookings || 0}
              subtitle={`${summary.totalServices || 0} listed services`}
              icon={Calendar}
              accent="sky"
            />
          </RevealOnScroll>
          <RevealOnScroll delay={120}>
            <StatCard
              label="Total Revenue (GMV)"
              value={formatINR(summary.totalGMV)}
              subtitle={`10% Admin Commission: ${formatINR(summary.totalCommission)}`}
              icon={IndianRupee}
              accent="emerald"
            />
          </RevealOnScroll>
          <RevealOnScroll delay={180}>
            <StatCard
              label="Pending Vendor KYC"
              value={summary.pendingKycVendors || 0}
              subtitle={`${summary.approvedVendors || 0} approved vendors`}
              icon={ShieldCheck}
              accent="amber"
            />
          </RevealOnScroll>
        </div>

        {/* Floating Midnight-Glass Navigation Tabs */}
        <div
          style={{
            background:
              'linear-gradient(120deg, rgba(6,34,36,0.94) 0%, rgba(15,23,42,0.94) 100%)',
          }}
          className="mt-8 inline-flex flex-wrap gap-1.5 rounded-2xl border border-teal-400/20 p-1.5 shadow-xl backdrop-blur-xl"
        >
          {[
            { id: 'analytics', label: 'Analytics & Charts' },
            { id: 'kyc', label: `Vendor KYC (${summary.pendingKycVendors || 0} pending)` },
            { id: 'users', label: `Users (${users.length})` },
            { id: 'bookings', label: `Bookings (${bookings.length})` },
            { id: 'coupons', label: `Coupons (${coupons.length})` },
            {
              id: 'inquiries',
              label: `Inquiries (${inquiries.filter((i) => i.status === 'open').length} open)`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === t.id
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 shadow-md'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

      {/* ANALYTICS TAB (FR23) */}
      {tab === 'analytics' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-4 text-sm font-bold text-slate-900">
              Revenue & Admin Commission Trend
            </h3>
            {charts.monthlyTrend?.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={charts.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="GMV (₹)"
                    stroke="#0f766e"
                    fill="#99f6e4"
                  />
                  <Area
                    type="monotone"
                    dataKey="commission"
                    name="Commission (₹)"
                    stroke="#f59e0b"
                    fill="#fde68a"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-xs text-slate-400">
                Revenue chart will populate as bookings are created.
              </p>
            )}
          </div>

          <div className="card p-5">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Booking Status Breakdown</h3>
            {charts.statusBreakdown?.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={charts.statusBreakdown}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {charts.statusBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-xs text-slate-400">No bookings data yet.</p>
            )}
          </div>

          <div className="card p-5 lg:col-span-2">
            <h3 className="mb-4 text-sm font-bold text-slate-900">Bookings by Category</h3>
            {charts.categoryBreakdown?.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={charts.categoryBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="bookings" name="Bookings" fill="#0f766e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-12 text-center text-xs text-slate-400">No category data yet.</p>
            )}
          </div>
        </div>
      )}

      {/* VENDOR KYC TAB (FR22) */}
      {tab === 'kyc' && (
        <div className="mt-6 space-y-4">
          {vendors.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">No vendors found.</div>
          ) : (
            vendors.map((v) => {
              const vp = v.vendorProfile || {};
              return (
                <div
                  key={v._id}
                  className="card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {vp.businessName || v.name}
                      </h3>
                      <StatusBadge status={vp.kycStatus || 'not_submitted'} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {v.name} • {v.email} • {v.phone} • {v.locality}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      ID: {vp.idType || 'N/A'} ({vp.idNumberMasked || 'Not submitted'})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                      {vp.idDocumentUrl && (
                        <a
                          href={vp.idDocumentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-brand-700 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> View ID Document
                        </a>
                      )}
                      {vp.addressProofUrl && (
                        <a
                          href={vp.addressProofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-brand-700 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> View Address Proof
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {vp.kycStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => handleKycAction(v._id, 'approve')}
                        className="btn-primary py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve KYC
                      </button>
                    )}
                    {vp.kycStatus !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => handleKycAction(v._id, 'reject')}
                        className="btn-danger py-2 text-xs"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* USERS TAB */}
      {tab === 'users' && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Locality</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{u.email}</div>
                    <div>{u.phone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{u.locality}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-bold ${
                        u.isActive ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleToggleUser(u._id)}
                        className="btn-secondary py-1 px-3 text-xs"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* BOOKINGS TAB */}
      {tab === 'bookings' && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Booking #</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Customer / Vendor</th>
                <th className="px-4 py-3">Slot</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total / Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-700">
                    {b.bookingNumber}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-900">
                    {b.serviceId?.title}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>C: {b.customerId?.name}</div>
                    <div>V: {b.vendorId?.vendorProfile?.businessName || b.vendorId?.name}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{b.date}</div>
                    <div>{b.slot}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    <div className="font-bold text-slate-900">{formatINR(b.totalAmount)}</div>
                    <div className="text-emerald-700">Fee: {formatINR(b.commissionAmount)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* COUPONS TAB (FR24) */}
      {tab === 'coupons' && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <div key={c._id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1 font-mono text-sm font-extrabold text-brand-800">
                  <Tag className="h-4 w-4" /> {c.code}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Disabled'}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600">{c.description}</p>
              <div className="mt-3 space-y-1 text-xs text-slate-500">
                <p>
                  Discount:{' '}
                  <strong className="text-slate-900">
                    {c.discountType === 'flat'
                      ? formatINR(c.discountValue)
                      : `${c.discountValue}%`}
                  </strong>
                  {c.maxDiscount ? ` (max ${formatINR(c.maxDiscount)})` : ''}
                </p>
                <p>Min Order: {formatINR(c.minOrderAmount)}</p>
                <p>
                  Usage: {c.usedCount} / {c.usageLimit}
                </p>
                <p>Expires: {formatDate(c.expiryDate)}</p>
              </div>
              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(c._id)}
                  className="btn-secondary flex-1 py-1.5 text-xs"
                >
                  {c.isActive ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCoupon(c._id)}
                  className="btn-danger px-3 py-1.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* INQUIRIES TAB (Contact Support Messages) */}
      {tab === 'inquiries' && (
        <div className="mt-6 space-y-4">
          {inquiries.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              No contact support inquiries received yet.
            </div>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq._id}
                className="card flex flex-col justify-between gap-4 border-l-4 border-l-brand-600 bg-white p-5 shadow-sm lg:flex-row lg:items-start"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{inq.subject}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        inq.status === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    {inq.name} • {inq.email}
                    {inq.phone ? ` • ${inq.phone}` : ''} • {formatDate(inq.createdAt)}
                  </p>
                  <p className="mt-2.5 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    {inq.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleInquiry(inq._id)}
                  className={
                    inq.status === 'resolved'
                      ? 'btn-secondary shrink-0 py-2 text-xs'
                      : 'btn-primary shrink-0 py-2 text-xs'
                  }
                >
                  {inq.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create Coupon Modal */}
      <Modal
        isOpen={couponModal}
        onClose={() => setCouponModal(false)}
        title="Create Coupon Code"
      >
        <form onSubmit={handleCreateCoupon} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Code (e.g., DOON50)</label>
              <input
                type="text"
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                }
                placeholder="DOON50"
                className="input-field uppercase"
                required
              />
            </div>
            <div>
              <label className="label-text">Type</label>
              <select
                value={couponForm.discountType}
                onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                className="input-field"
              >
                <option value="flat">Flat ₹ Off</option>
                <option value="percent">Percentage % Off</option>
              </select>
            </div>
            <div>
              <label className="label-text">Discount Value</label>
              <input
                type="number"
                min={1}
                value={couponForm.discountValue}
                onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Min Order (₹)</label>
              <input
                type="number"
                min={0}
                value={couponForm.minOrderAmount}
                onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Expiry Date</label>
              <input
                type="date"
                value={couponForm.expiryDate}
                onChange={(e) => setCouponForm({ ...couponForm, expiryDate: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Usage Limit</label>
              <input
                type="number"
                min={1}
                value={couponForm.usageLimit}
                onChange={(e) => setCouponForm({ ...couponForm, usageLimit: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-text">Description</label>
            <input
              type="text"
              value={couponForm.description}
              onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
              placeholder="Flat ₹50 off for SevaSetu India users"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCouponModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Coupon
            </button>
          </div>
        </form>
      </Modal>
      </div>
    </div>
  );
}
