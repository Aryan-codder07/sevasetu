// ============================================================
// Customer Dashboard (pages/customer/CustomerDashboard.jsx)
// Customer bookings list, status filters, Payment History & PDF invoices.
// ============================================================

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  FileDown,
  MessageSquare,
  Star,
  Plus,
  CreditCard,
} from 'lucide-react';
import { fetchMyBookings } from '../../store/slices/bookingSlice';
import StatCard from '../../components/common/StatCard';
import DashboardBanner from '../../components/common/DashboardBanner';
import RevealOnScroll from '../../components/common/RevealOnScroll';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import CountdownTimer from '../../components/booking/CountdownTimer';
import ReviewModal from '../../components/booking/ReviewModal';
import api, { getInvoiceUrl } from '../../services/api';
import { formatINR, formatDate } from '../../constants/dehradun';

export default function CustomerDashboard() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items: bookings, loading } = useSelector((state) => state.bookings);
  const [section, setSection] = useState('bookings');
  const [filter, setFilter] = useState('All');
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [reviewBooking, setReviewBooking] = useState(null);

  useEffect(() => {
    dispatch(fetchMyBookings());
  }, [dispatch]);

  useEffect(() => {
    if (section !== 'payments') return;
    let active = true;
    setLoadingPayments(true);
    api
      .get('/payment/my')
      .then((res) => {
        if (active) setPayments(res.data.payments || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingPayments(false);
      });
    return () => {
      active = false;
    };
  }, [section]);

  const filtered = filter === 'All' ? bookings : bookings.filter((b) => b.status === filter);
  const activeCount = bookings.filter((b) =>
    ['Pending', 'Accepted', 'On-The-Way', 'In-Progress'].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;
  const totalSpent = bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  return (
    <div className="subtle-dots-bg min-h-[85vh] bg-slate-50 pb-14">
      <DashboardBanner
        badge="Customer Portal"
        icon={Calendar}
        title={`Welcome, ${user?.name?.split(' ')[0] || 'Guest'}`}
        subtitle="Track live bookings, download PDF invoices, chat with vendors & leave reviews."
        actions={
          <Link
            to="/services"
            className="shine-on-hover inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-[0_8px_22px_-6px_rgba(251,191,36,0.75)] transition hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" /> Book New Service
          </Link>
        }
      />

      <div className="relative z-10 mx-auto -mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* 3D Animated KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <RevealOnScroll delay={0}>
            <StatCard label="Total Bookings" value={bookings.length} icon={Calendar} accent="brand" />
          </RevealOnScroll>
          <RevealOnScroll delay={60}>
            <StatCard label="Active Now" value={activeCount} icon={Clock} accent="amber" />
          </RevealOnScroll>
          <RevealOnScroll delay={120}>
            <StatCard label="Completed" value={completedCount} icon={CheckCircle2} accent="emerald" />
          </RevealOnScroll>
          <RevealOnScroll delay={180}>
            <StatCard
              label="Total Spent"
              value={formatINR(totalSpent)}
              subtitle="Excl. cancelled bookings"
              icon={XCircle}
              accent="sky"
            />
          </RevealOnScroll>
        </div>

        {/* Floating Midnight-Glass Primary Tab Bar */}
        <div
          style={{
            background:
              'linear-gradient(120deg, rgba(6,34,36,0.94) 0%, rgba(15,23,42,0.94) 100%)',
          }}
          className="mt-8 inline-flex flex-wrap gap-1.5 rounded-2xl border border-teal-400/20 p-1.5 shadow-xl backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={() => setSection('bookings')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition ${
              section === 'bookings'
                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 shadow-md'
                : 'text-slate-200 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Calendar className="h-4 w-4" /> My Bookings ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('payments')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition ${
              section === 'payments'
                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 shadow-md'
                : 'text-slate-200 hover:bg-white/10 hover:text-white'
            }`}
          >
            <CreditCard className="h-4 w-4" /> Payment History & Invoices
          </button>
        </div>

      {section === 'payments' ? (
        loadingPayments ? (
          <LoadingSpinner label="Loading payment history..." />
        ) : payments.length === 0 ? (
          <div className="card mt-6 p-10 text-center">
            <CreditCard className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-700">No payments recorded yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Completed Razorpay and COD transactions will appear here with downloadable invoices.
            </p>
          </div>
        ) : (
          <div className="card mt-6 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Invoice / Booking</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-slate-800">
                        {p.invoiceNumber || 'Pending'}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {p.bookingId?.bookingNumber || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-900">
                      {p.bookingId?.serviceId?.title || 'Home Service'}
                      {p.refundStatus === 'processed' && (
                        <p className="mt-0.5 text-[11px] font-medium text-purple-700">
                          Refunded {formatINR(p.refundAmount)} (ID: {p.refundId})
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs uppercase text-slate-600">
                      {p.paymentChannel || p.method}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDate(p.paidAt || p.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-extrabold text-brand-700">
                      {formatINR(p.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.bookingId?._id && (
                        <a
                          href={getInvoiceUrl(p.bookingId._id)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary inline-flex py-1.5 px-3 text-xs"
                        >
                          <FileDown className="h-3.5 w-3.5" /> PDF
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <>
          {/* Booking Filter Pills */}
          <div className="mt-5 flex flex-wrap gap-2">
            {['All', 'Pending', 'Accepted', 'On-The-Way', 'In-Progress', 'Completed', 'Cancelled'].map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilter(status)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    filter === status
                      ? 'bg-brand-700 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-400'
                  }`}
                >
                  {status}
                </button>
              )
            )}
          </div>

          {loading ? (
            <LoadingSpinner label="Loading your bookings..." />
          ) : filtered.length === 0 ? (
            <div className="card mt-6 p-10 text-center">
              <p className="text-sm font-bold text-slate-700">No bookings in this view.</p>
              <Link to="/services" className="btn-primary mt-4">
                Explore Services Across India
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-4">
              {filtered.map((b, i) => (
                <RevealOnScroll key={b._id} delay={(i % 5) * 40}>
                  <div className="card group flex flex-col justify-between gap-4 border-l-4 border-l-brand-600 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg sm:flex-row sm:items-center">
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
                      {b.serviceId?.title || 'Home Service'}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {b.vendorId?.vendorProfile?.businessName || b.vendorId?.name} • {b.date} •{' '}
                      {b.slot} • {b.locality}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <span className="mr-2 text-base font-extrabold text-brand-700">
                      {formatINR(b.totalAmount)}
                    </span>
                    <Link to={`/bookings/${b._id}`} className="btn-primary py-2 text-xs">
                      <MessageSquare className="h-3.5 w-3.5" /> Track & Chat
                    </Link>
                    <a
                      href={getInvoiceUrl(b._id)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary py-2 text-xs"
                      title="Download PDF Invoice"
                    >
                      <FileDown className="h-3.5 w-3.5" /> Invoice
                    </a>
                    {b.status === 'Completed' && !b.reviewed && (
                      <button
                        type="button"
                        onClick={() => setReviewBooking(b)}
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600"
                      >
                        <Star className="h-3.5 w-3.5" /> Rate
                      </button>
                    )}
                  </div>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          )}
        </>
      )}

      <ReviewModal
        isOpen={Boolean(reviewBooking)}
        onClose={() => setReviewBooking(null)}
        booking={reviewBooking}
        onSubmitted={() => dispatch(fetchMyBookings())}
      />
      </div>
    </div>
  );
}
