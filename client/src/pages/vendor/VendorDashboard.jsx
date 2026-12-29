// ============================================================
// Vendor Dashboard (pages/vendor/VendorDashboard.jsx)
// Available ON/OFF & Emergency 30m ON/OFF toggles, 90% earnings KPIs,
// pending 5-min bookings, KYC form & Add/Edit/Delete service CRUD.
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Briefcase,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Plus,
  Pencil,
  Trash2,
  ShieldAlert,
  Clock,
  MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { fetchMyBookings } from '../../store/slices/bookingSlice';
import { setUser } from '../../store/slices/authSlice';
import StatCard from '../../components/common/StatCard';
import DashboardBanner from '../../components/common/DashboardBanner';
import RevealOnScroll from '../../components/common/RevealOnScroll';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import KycForm from '../../components/vendor/KycForm';
import CountdownTimer from '../../components/booking/CountdownTimer';
import {
  SERVICE_CATEGORIES,
  INDIA_CITIES,
  DEHRADUN_LOCALITIES,
  formatINR,
} from '../../constants/dehradun';

const emptyServiceForm = {
  title: '',
  category: 'Plumbing',
  description: '',
  price: 499,
  duration: 60,
  localities: ['All India'],
  isActive: true,
};

export default function VendorDashboard() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items: bookings } = useSelector((state) => state.bookings);

  const [tab, setTab] = useState('bookings');
  const [services, setServices] = useState([]);
  const [earnings, setEarnings] = useState({
    grossRevenue: 0,
    platformCommission: 0,
    netEarnings: 0,
    onlineEarnings: 0,
    codEarnings: 0,
    completedJobs: 0,
  });

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState(emptyServiceForm);
  const [imageFile, setImageFile] = useState(null);
  const [savingService, setSavingService] = useState(false);

  const isApproved = user?.vendorProfile?.kycStatus === 'approved';

  const loadVendorData = useCallback(async () => {
    try {
      const [svcRes, earnRes] = await Promise.all([
        api.get('/services/vendor/mine'),
        api.get('/bookings/vendor/earnings'),
      ]);
      setServices(svcRes.data.services || []);
      setEarnings(earnRes.data.earnings || {});
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    dispatch(fetchMyBookings());
    loadVendorData();
  }, [dispatch, loadVendorData]);

  const handleStatusUpdate = async (bookingId, status, reason = '') => {
    try {
      const { data } = await api.put(`/bookings/${bookingId}/status`, { status, reason });
      toast.success(data.message);
      dispatch(fetchMyBookings());
      loadVendorData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openAddService = () => {
    setEditingService(null);
    setServiceForm(emptyServiceForm);
    setImageFile(null);
    setServiceModalOpen(true);
  };

  const openEditService = (svc) => {
    setEditingService(svc);
    setServiceForm({
      title: svc.title,
      category: svc.category,
      description: svc.description,
      price: svc.price,
      duration: svc.duration,
      localities: svc.localities || ['Rajpur Road'],
      isActive: svc.isActive,
    });
    setImageFile(null);
    setServiceModalOpen(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!serviceForm.localities.length) {
      toast.error('Select at least one service city or locality.');
      return;
    }

    const fd = new FormData();
    fd.append('title', serviceForm.title);
    fd.append('category', serviceForm.category);
    fd.append('description', serviceForm.description);
    fd.append('price', String(serviceForm.price));
    fd.append('duration', String(serviceForm.duration));
    fd.append('localities', JSON.stringify(serviceForm.localities));
    fd.append('isActive', String(serviceForm.isActive));
    if (imageFile) fd.append('image', imageFile);

    setSavingService(true);
    try {
      if (editingService) {
        await api.put(`/services/${editingService._id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Service updated!');
      } else {
        await api.post('/services', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Service published!');
      }
      setServiceModalOpen(false);
      loadVendorData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (id) => {
    if (!window.confirm('Delete this service permanently?')) return;
    try {
      await api.delete(`/services/${id}`);
      toast.success('Service deleted.');
      loadVendorData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleLocality = (loc) => {
    setServiceForm((prev) => ({
      ...prev,
      localities: prev.localities.includes(loc)
        ? prev.localities.filter((l) => l !== loc)
        : [...prev.localities, loc],
    }));
  };

  const pendingRequests = bookings.filter((b) => b.status === 'Pending');
  const isAvailable = user?.vendorProfile?.isAvailable !== false;
  const isEmergencyAvailable = user?.vendorProfile?.isEmergencyAvailable !== false;

  const handleToggleAvailability = async (field, nextVal) => {
    try {
      const { data } = await api.put('/users/availability', { [field]: nextVal });
      if (data.user) dispatch(setUser(data.user));
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="subtle-dots-bg min-h-[85vh] bg-slate-50 pb-14">
      <DashboardBanner
        badge="Vendor Command Center"
        icon={Briefcase}
        badgeSlot={<StatusBadge status={user?.vendorProfile?.kycStatus || 'not_submitted'} />}
        title={user?.vendorProfile?.businessName || user?.name || 'Vendor Dashboard'}
        subtitle="Manage services, respond to 5-min booking requests, share live GPS & track your 90% payout."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleAvailability('isAvailable', !isAvailable)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                isAvailable
                  ? 'border-emerald-300/60 bg-emerald-500/20 text-emerald-100'
                  : 'border-white/20 bg-white/10 text-slate-300'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${isAvailable ? 'bg-emerald-400' : 'bg-slate-400'}`} />
              {isAvailable ? 'Available: ON' : 'Available: OFF'}
            </button>
            <button
              type="button"
              onClick={() =>
                handleToggleAvailability('isEmergencyAvailable', !isEmergencyAvailable)
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                isEmergencyAvailable
                  ? 'border-orange-300/60 bg-orange-500/25 text-orange-100'
                  : 'border-white/20 bg-white/10 text-slate-300'
              }`}
            >
              {isEmergencyAvailable ? 'Emergency 30m: ON' : 'Emergency 30m: OFF'}
            </button>
            {isApproved && (
              <button
                type="button"
                onClick={openAddService}
                className="shine-on-hover inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-[0_8px_22px_-6px_rgba(251,191,36,0.75)] transition hover:-translate-y-0.5"
              >
                <Plus className="h-4 w-4" /> Add Service
              </button>
            )}
          </div>
        }
      />

      <div className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* 3D Animated Earnings KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <RevealOnScroll delay={0}>
            <StatCard
              label="Net Earnings (90%)"
              value={formatINR(earnings.netEarnings)}
              subtitle={`Platform fee (10%): ${formatINR(earnings.platformCommission)}`}
              icon={IndianRupee}
              accent="emerald"
            />
          </RevealOnScroll>
          <RevealOnScroll delay={60}>
            <StatCard
              label="Pending Requests"
              value={pendingRequests.length}
              subtitle="5-min accept countdown"
              icon={Clock}
              accent="amber"
            />
          </RevealOnScroll>
          <RevealOnScroll delay={120}>
            <StatCard
              label="Completed Jobs"
              value={earnings.completedJobs || 0}
              icon={CheckCircle2}
              accent="brand"
            />
          </RevealOnScroll>
          <RevealOnScroll delay={180}>
            <StatCard
              label="Listed Services"
              value={services.length}
              icon={Briefcase}
              accent="sky"
            />
          </RevealOnScroll>
        </div>

        {/* KYC Warning Banner */}
        {!isApproved && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-sm font-bold text-amber-900">
                  KYC Approval Pending Before You Go Live
                </p>
                <p className="text-xs text-amber-800">
                  Submit your ID & address proof documents. Admin approval unlocks adding services and
                  accepting bookings.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab('kyc')}
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-amber-700"
            >
              Open KYC Form
            </button>
          </div>
        )}

        {/* Floating Midnight-Glass Tab Bar */}
        <div
          style={{
            background:
              'linear-gradient(120deg, rgba(6,34,36,0.94) 0%, rgba(15,23,42,0.94) 100%)',
          }}
          className="mt-8 inline-flex flex-wrap gap-1.5 rounded-2xl border border-teal-400/20 p-1.5 shadow-xl backdrop-blur-xl"
        >
          {[
            { id: 'bookings', label: `Bookings (${bookings.length})` },
            { id: 'services', label: `My Services (${services.length})` },
            { id: 'earnings', label: 'Earnings Breakdown' },
            { id: 'kyc', label: 'KYC Verification' },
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

      {/* BOOKINGS TAB */}
      {tab === 'bookings' && (
        <div className="mt-6 space-y-4">
          {bookings.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              No bookings received yet. Make sure your KYC is approved and services are active.
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b._id}
                className="card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">
                      #{b.bookingNumber}
                    </span>
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.paymentStatus} />
                    {b.status === 'Pending' && (
                      <CountdownTimer
                        deadline={b.acceptDeadline}
                        onExpire={() => dispatch(fetchMyBookings())}
                      />
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900">
                    {b.serviceId?.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Customer: <strong>{b.customerId?.name}</strong> ({b.customerId?.phone}) •{' '}
                    {b.date} • {b.slot}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.address}, {b.locality}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="mr-2 text-right">
                    <p className="text-base font-extrabold text-emerald-700">
                      {formatINR(b.vendorPayoutAmount)}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Your 90% (Gross {formatINR(b.totalAmount)})
                    </p>
                  </div>

                  {b.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(b._id, 'Accepted')}
                        className="btn-primary py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleStatusUpdate(b._id, 'Cancelled', 'Rejected by vendor')
                        }
                        className="btn-danger py-2 text-xs"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  <Link to={`/bookings/${b._id}`} className="btn-secondary py-2 text-xs">
                    <MessageSquare className="h-3.5 w-3.5" /> Manage / Live GPS / Chat
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SERVICES TAB */}
      {tab === 'services' && (
        <div className="mt-6">
          {services.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">No services added yet.</p>
              {isApproved && (
                <button type="button" onClick={openAddService} className="btn-primary mt-4">
                  <Plus className="h-4 w-4" /> Create Your First Service
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((svc) => (
                <div key={svc._id} className="card flex flex-col overflow-hidden">
                  {svc.image && (
                    <img src={svc.image} alt={svc.title} className="h-40 w-full object-cover" />
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700">
                        {svc.category}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          svc.isActive ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        {svc.isActive ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">{svc.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{svc.description}</p>
                    <p className="mt-3 text-lg font-extrabold text-brand-700">
                      {formatINR(svc.price)}{' '}
                      <span className="text-xs font-medium text-slate-400">
                        / {svc.duration} min
                      </span>
                    </p>
                    <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditService(svc)}
                        className="btn-secondary flex-1 py-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(svc._id)}
                        className="btn-danger py-1.5 px-3 text-xs"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EARNINGS TAB */}
      {tab === 'earnings' && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Gross Completed Volume</p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatINR(earnings.grossRevenue)}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Online Payouts (Razorpay)
            </p>
            <p className="mt-2 text-2xl font-extrabold text-brand-700">
              {formatINR(earnings.onlineEarnings)}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">COD Collected (90%)</p>
            <p className="mt-2 text-2xl font-extrabold text-emerald-700">
              {formatINR(earnings.codEarnings)}
            </p>
          </div>
        </div>
      )}

      {/* KYC TAB */}
      {tab === 'kyc' && (
        <div className="mt-6">
          <KycForm user={user} onSubmitted={(updated) => dispatch(setUser(updated))} />
        </div>
      )}

      {/* Add/Edit Service Modal */}
      <Modal
        isOpen={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        title={editingService ? 'Edit Service' : 'Add New Service'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveService} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Service Title</label>
              <input
                type="text"
                value={serviceForm.title}
                onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                placeholder="e.g., Tap & Pipe Leakage Repair"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Category</label>
              <select
                value={serviceForm.category}
                onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                className="input-field"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Price (₹)</label>
              <input
                type="number"
                min={50}
                value={serviceForm.price}
                onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Duration (Minutes)</label>
              <input
                type="number"
                min={15}
                max={720}
                value={serviceForm.duration}
                onChange={(e) => setServiceForm({ ...serviceForm, duration: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={3}
              value={serviceForm.description}
              onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
              className="input-field"
              required
              minLength={10}
            />
          </div>

          <div>
            <label className="label-text">Service Cities / Localities Covered (All India)</label>
            <div className="flex flex-wrap gap-2">
              {['All India', ...INDIA_CITIES.slice(0, 16), ...DEHRADUN_LOCALITIES.slice(0, 6)]
                .filter((v, i, arr) => arr.indexOf(v) === i)
                .map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => toggleLocality(loc)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    serviceForm.localities.includes(loc)
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-slate-200 text-slate-600 hover:border-brand-400'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label-text">Service Image (Cloudinary Upload, Optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="input-field"
            />
          </div>

          {editingService && (
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={serviceForm.isActive}
                onChange={(e) => setServiceForm({ ...serviceForm, isActive: e.target.checked })}
                className="rounded border-slate-300 text-brand-700"
              />
              Service is active and visible to customers
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setServiceModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={savingService} className="btn-primary">
              {savingService ? 'Saving...' : editingService ? 'Update Service' : 'Publish Service'}
            </button>
          </div>
        </form>
      </Modal>
      </div>
    </div>
  );
}
