// ============================================================
// Booking Tracking & Proof Page (pages/BookingDetailPage.jsx)
// Live status timeline, OpenStreetMap/Google Maps vendor GPS ETA,
// Before/After proof photo upload + drag slider, Video Call, Chat, Invoice & Review.
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  FileDown,
  CreditCard,
  Star,
  Phone,
  CheckCircle2,
  XCircle,
  Camera,
  Upload,
  Video,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage, getInvoiceUrl } from '../services/api';
import { getSocket } from '../services/socket';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatusBadge from '../components/common/StatusBadge';
import BookingTimeline from '../components/booking/BookingTimeline';
import CountdownTimer from '../components/booking/CountdownTimer';
import LiveTrackingMap from '../components/booking/LiveTrackingMap';
import BeforeAfterSlider from '../components/booking/BeforeAfterSlider';
import VideoConsultModal from '../components/booking/VideoConsultModal';
import BookingChat from '../components/booking/BookingChat';
import ReviewModal from '../components/booking/ReviewModal';
import { formatINR } from '../constants/dehradun';

export default function BookingDetailPage() {
  const { id } = useParams();
  const { user } = useSelector((state) => state.auth);
  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [videoRoomUrl, setVideoRoomUrl] = useState('');

  const handleUploadProof = async (field, file) => {
    if (!file) return;
    setUploadingProof(true);
    try {
      const fd = new FormData();
      fd.append(field, file);
      const { data } = await api.post(`/bookings/${booking._id}/upload-proof`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBooking(data.booking);
      toast.success(
        `${field === 'beforeImage' ? 'Before' : 'After'} proof photo uploaded!`
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingProof(false);
    }
  };

  const handleStartVideoCall = async () => {
    try {
      const { data } = await api.post('/video/create-room', {
        bookingId: booking._id,
        vendorId: isCustomer ? booking.vendorId?._id : undefined,
      });
      setVideoRoomUrl(data.roomUrl);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const loadBooking = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
      setPayment(data.payment);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onStatus = (data) => {
      if (data.bookingId === id) {
        loadBooking();
      }
    };
    socket.on('booking_status_updated', onStatus);
    return () => socket.off('booking_status_updated', onStatus);
  }, [id, loadBooking]);

  const handleStatusChange = async (status, reason = '') => {
    setUpdating(true);
    try {
      const { data } = await api.put(`/bookings/${id}/status`, { status, reason });
      setBooking(data.booking);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  const handlePayNow = async () => {
    try {
      const { data: orderData } = await api.post('/payment/create-order', { bookingId: booking._id });
      if (!window.Razorpay) {
        toast.error('Razorpay script failed to load.');
        return;
      }
      const rzp = new window.Razorpay({
        key: orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: 'SevaSetu Dehradun',
        description: booking.serviceId?.title || 'Home Service',
        order_id: orderData.order.id,
        prefill: { name: user?.name, email: user?.email, contact: user?.phone },
        theme: { color: '#0f766e' },
        handler: async (response) => {
          try {
            await api.post('/payment/verify', { bookingId: booking._id, ...response });
            toast.success('Payment successful! Invoice is ready.');
            loadBooking();
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        },
      });
      rzp.on('payment.failed', async (resp) => {
        await api.post('/payment/failed', {
          bookingId: booking._id,
          razorpay_order_id: orderData.order.id,
          razorpay_payment_id: resp?.error?.metadata?.payment_id,
          reason: resp?.error?.description,
        });
        toast.error('Payment failed. Auto-refund checks triggered if charged.');
        loadBooking();
      });
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading booking details..." />;
  if (!booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-slate-800">Booking not found</p>
        <Link to="/" className="btn-primary mt-4">
          Go Home
        </Link>
      </div>
    );
  }

  const isCustomer = user?.role === 'customer';
  const isVendor = user?.role === 'vendor';
  const canCustomerCancel =
    isCustomer && ['Pending', 'Accepted', 'On-The-Way'].includes(booking.status);
  const canPayOnline =
    isCustomer &&
    booking.status !== 'Cancelled' &&
    ['pending', 'failed'].includes(booking.paymentStatus);

  const dashboardBack =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'vendor'
      ? '/vendor/dashboard'
      : '/customer/dashboard';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to={dashboardBack}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      {/* Top Header */}
      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-slate-500">
                #{booking.bookingNumber}
              </span>
              <StatusBadge status={booking.status} />
              <StatusBadge status={booking.paymentStatus} />
              {booking.status === 'Pending' && (
                <CountdownTimer deadline={booking.acceptDeadline} onExpire={loadBooking} />
              )}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              {booking.serviceId?.title}
            </h1>
            <div className="mt-2 flex flex-wrap gap-4 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-4 w-4 text-brand-600" /> {booking.date}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4 text-brand-600" /> {booking.slot}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-brand-600" /> {booking.address}, {booking.locality},
                Dehradun
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {booking.isEmergency && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1.5 text-[11px] font-extrabold text-orange-700">
                <Zap className="h-3.5 w-3.5" /> Urgent 30-Min (1.5×)
              </span>
            )}
            <button
              type="button"
              onClick={handleStartVideoCall}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              <Video className="h-4 w-4" /> 5-Min Video Call
            </button>
            {canPayOnline && (
              <button type="button" onClick={handlePayNow} className="btn-primary py-2 text-xs">
                <CreditCard className="h-4 w-4" /> Pay {formatINR(booking.totalAmount)}
              </button>
            )}
            <a
              href={getInvoiceUrl(booking._id)}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary py-2 text-xs"
            >
              <FileDown className="h-4 w-4" /> PDF Invoice
            </a>
            {isCustomer && booking.status === 'Completed' && !booking.reviewed && (
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-600"
              >
                <Star className="h-4 w-4" /> Write Review
              </button>
            )}
            {canCustomerCancel && (
              <button
                type="button"
                disabled={updating}
                onClick={() => handleStatusChange('Cancelled', 'Cancelled by customer')}
                className="btn-danger py-2 text-xs"
              >
                <XCircle className="h-4 w-4" /> Cancel Booking
              </button>
            )}
          </div>
        </div>

        {/* Status Timeline */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <BookingTimeline status={booking.status} />
        </div>

        {/* Vendor Controls */}
        {isVendor && !['Completed', 'Cancelled'].includes(booking.status) && (
          <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl bg-brand-50 p-4">
            <span className="mr-2 text-xs font-bold uppercase tracking-wide text-brand-900">
              Update Booking Status:
            </span>
            {booking.status === 'Pending' && (
              <>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusChange('Accepted')}
                  className="btn-primary py-2 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" /> Accept Booking
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusChange('Cancelled', 'Rejected by vendor')}
                  className="btn-danger py-2 text-xs"
                >
                  <XCircle className="h-4 w-4" /> Reject
                </button>
              </>
            )}
            {booking.status === 'Accepted' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => handleStatusChange('On-The-Way')}
                className="btn-primary py-2 text-xs"
              >
                Mark On-The-Way
              </button>
            )}
            {['Accepted', 'On-The-Way'].includes(booking.status) && (
              <button
                type="button"
                disabled={updating}
                onClick={() => handleStatusChange('In-Progress')}
                className="btn-primary py-2 text-xs"
              >
                Start Service (In-Progress)
              </button>
            )}
            {booking.status === 'In-Progress' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => handleStatusChange('Completed')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" /> Mark Completed
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Split: Map + Chat + Summary */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <LiveTrackingMap booking={booking} role={user?.role} />

          {/* Before / After Proof Photos (WOW Feature 4) */}
          {(booking.beforeImage ||
            booking.afterImage ||
            (isVendor && ['In-Progress', 'Accepted', 'On-The-Way'].includes(booking.status))) && (
            <div className="card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Camera className="h-4 w-4 text-brand-700" /> Before &amp; After Photo Proof
                </h3>
                {isVendor && (!booking.beforeImage || !booking.afterImage) ? (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                    Both photos mandatory to complete job
                  </span>
                ) : null}
              </div>

              {(booking.beforeImage || booking.afterImage) && (
                <BeforeAfterSlider beforeUrl={booking.beforeImage} afterUrl={booking.afterImage} />
              )}

              {isVendor && !['Completed', 'Cancelled'].includes(booking.status) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-700 transition hover:border-brand-600 hover:bg-brand-50">
                    <Upload className="h-4 w-4 text-brand-700" />
                    {uploadingProof
                      ? 'Uploading...'
                      : booking.beforeImage
                      ? 'Replace BEFORE Photo'
                      : 'Upload BEFORE Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingProof}
                      onChange={(e) => handleUploadProof('beforeImage', e.target.files?.[0])}
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 px-4 py-3 text-xs font-bold text-emerald-800 transition hover:border-emerald-600">
                    <Upload className="h-4 w-4 text-emerald-700" />
                    {uploadingProof
                      ? 'Uploading...'
                      : booking.afterImage
                      ? 'Replace AFTER Photo'
                      : 'Upload AFTER Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingProof}
                      onChange={(e) => handleUploadProof('afterImage', e.target.files?.[0])}
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Participants & Pricing */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="card p-5">
              <h3 className="text-sm font-bold text-slate-900">
                {isVendor ? 'Customer Details' : 'Service Provider'}
              </h3>
              {isVendor ? (
                <div className="mt-3 space-y-1 text-sm text-slate-600">
                  <p className="font-bold text-slate-900">{booking.customerId?.name}</p>
                  <p className="inline-flex items-center gap-1.5 text-xs">
                    <Phone className="h-3.5 w-3.5 text-brand-600" /> {booking.customerId?.phone}
                  </p>
                  <p className="text-xs">{booking.customerId?.email}</p>
                  {booking.notes && (
                    <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs italic">
                      Note: &ldquo;{booking.notes}&rdquo;
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-3 space-y-1 text-sm text-slate-600">
                  <p className="font-bold text-slate-900">
                    {booking.vendorId?.vendorProfile?.businessName || booking.vendorId?.name}
                  </p>
                  <p className="text-xs">{booking.vendorId?.name}</p>
                  <p className="inline-flex items-center gap-1.5 text-xs">
                    <Phone className="h-3.5 w-3.5 text-brand-600" /> {booking.vendorId?.phone}
                  </p>
                </div>
              )}
            </div>

            <div className="card p-5">
              <h3 className="text-sm font-bold text-slate-900">Payment Summary</h3>
              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Service Fee</span>
                  <span>{formatINR(booking.baseAmount)}</span>
                </div>
                {booking.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon ({booking.couponCode})</span>
                    <span>- {formatINR(booking.discountAmount)}</span>
                  </div>
                )}
                {booking.coinsDiscount > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Seva Coins ({booking.coinsUsed} coins)</span>
                    <span>- {formatINR(booking.coinsDiscount)}</span>
                  </div>
                )}
                {booking.planCreditApplied && (
                  <div className="flex justify-between text-emerald-700">
                    <span>AMC Plan Credit</span>
                    <span>FREE (₹0)</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900">
                  <span>Total ({booking.paymentMethod.toUpperCase()})</span>
                  <span className="text-brand-700">{formatINR(booking.totalAmount)}</span>
                </div>
                {(isVendor || user?.role === 'admin') && (
                  <div className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px]">
                    <p>Platform Commission (10%): {formatINR(booking.commissionAmount)}</p>
                    <p className="font-bold text-emerald-700">
                      Vendor Payout (90%): {formatINR(booking.vendorPayoutAmount)}
                    </p>
                  </div>
                )}
                {payment?.refundStatus === 'processed' && (
                  <p className="mt-2 rounded-lg bg-purple-50 p-2 font-semibold text-purple-700">
                    Refunded {formatINR(payment.refundAmount)} (ID: {payment.refundId})
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <BookingChat bookingId={booking._id} />
        </div>
      </div>

      <ReviewModal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        booking={booking}
        onSubmitted={() => loadBooking()}
      />

      <VideoConsultModal
        roomUrl={videoRoomUrl}
        vendorName={
          isCustomer
            ? booking.vendorId?.vendorProfile?.businessName || booking.vendorId?.name
            : booking.customerId?.name
        }
        onClose={() => setVideoRoomUrl('')}
      />
    </div>
  );
}
