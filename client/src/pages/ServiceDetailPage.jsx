// ============================================================
// Service Detail Page (pages/ServiceDetailPage.jsx)
// Full service info, vendor card, customer reviews + 4 action buttons:
// Book Time Slot, Urgent 30-Min (1.5x), Free 5-Min Video Call & Smart Match.
// ============================================================

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  MapPin,
  Clock,
  ShieldCheck,
  ArrowLeft,
  Calendar,
  Award,
  CheckCircle2,
  Lock,
  Zap,
  Video,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { fetchServiceById, clearCurrentService } from '../store/slices/serviceSlice';
import LoadingSpinner from '../components/common/LoadingSpinner';
import RatingStars from '../components/common/RatingStars';
import BookingModal from '../components/booking/BookingModal';
import VideoConsultModal from '../components/booking/VideoConsultModal';
import { CATEGORY_GRADIENTS, CATEGORY_IMAGES, formatINR, formatDate } from '../constants/dehradun';

export default function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { current: service, reviews, loading, error } = useSelector((state) => state.services);
  const { user } = useSelector((state) => state.auth);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [urgentLoading, setUrgentLoading] = useState(false);
  const [matching, setMatching] = useState(false);
  const [matchResult, setMatchResult] = useState(null);
  const [videoRoomUrl, setVideoRoomUrl] = useState('');
  const [videoLoading, setVideoLoading] = useState(false);

  const handleEmergencyBooking = async () => {
    if (!user) {
      toast('Please log in as a Customer for Urgent 30-Min booking.');
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      toast.error('Only customer accounts can request emergency bookings.');
      return;
    }
    setUrgentLoading(true);
    try {
      const { data } = await api.post('/bookings/emergency', {
        serviceId: service._id,
        locality: user.locality || service.localities?.[0] || 'India',
        address: user.address || 'Urgent Doorstep Service',
        paymentMethod: 'cod',
      });
      toast.success(data.message);
      navigate(`/bookings/${data.booking._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUrgentLoading(false);
    }
  };

  const handleSmartMatch = async () => {
    if (!user) {
      toast('Please log in to use Smart Vendor Auto-Match.');
      navigate('/login');
      return;
    }
    setMatching(true);
    try {
      const { data } = await api.post('/bookings/match-vendor', {
        category: service.category,
        locality: user.locality || '',
      });
      setMatchResult(data.bestMatch);
      toast.success(`Best match found: ${data.bestMatch.businessName} (Score ${data.bestMatch.score})`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setMatching(false);
    }
  };

  const handleVideoCall = async () => {
    if (!user) {
      toast('Please log in to start a free 5-min video call.');
      navigate('/login');
      return;
    }
    setVideoLoading(true);
    try {
      const { data } = await api.post('/video/create-room', {
        vendorId: service.vendorId?._id || service.vendorId,
      });
      setVideoRoomUrl(data.roomUrl);
      toast.success('Free 5-min Jitsi consultation room ready!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setVideoLoading(false);
    }
  };

  useEffect(() => {
    dispatch(fetchServiceById(id));
    return () => dispatch(clearCurrentService());
  }, [dispatch, id]);

  const handleBookClick = () => {
    if (!user) {
      toast('Please log in as a Customer to book this service.');
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      toast.error('Only customer accounts can book services.');
      return;
    }
    setBookingOpen(true);
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading service details..." />;
  if (error || !service) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-slate-800">{error || 'Service not found'}</p>
        <Link to="/services" className="btn-primary mt-4">
          Back to Services
        </Link>
      </div>
    );
  }

  const vendor = service.vendorId;
  const gradient = CATEGORY_GRADIENTS[service.category] || 'from-brand-600 to-brand-900';
  const displayImage = service.image || CATEGORY_IMAGES[service.category];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/services"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Services
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Main Details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card overflow-hidden">
            {displayImage ? (
              <div className="relative">
                <img
                  src={displayImage}
                  alt={service.title}
                  className="h-72 w-full object-cover sm:h-96"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
              </div>
            ) : (
              <div
                className={`flex h-64 flex-col items-center justify-center bg-gradient-to-br ${gradient} p-6 text-center text-white sm:h-80`}
              >
                <span className="rounded-full bg-white/20 px-4 py-1 text-xs font-bold uppercase tracking-wider">
                  {service.category}
                </span>
                <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">{service.title}</h1>
              </div>
            )}

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                  {service.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> KYC Verified Vendor
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-brand-600" /> {service.duration} mins
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {service.title}
              </h1>

              <div className="mt-2 flex items-center gap-2">
                <RatingStars rating={service.avgRating || 0} size="sm" />
                <span className="text-sm font-bold text-slate-800">
                  {(service.avgRating || 0).toFixed(1)}
                </span>
                <span className="text-xs text-slate-500">({service.numReviews || 0} reviews)</span>
              </div>

              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {service.description}
              </p>

              <div className="mt-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Available Cities / Localities
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {service.localities?.map((loc) => (
                    <span
                      key={loc}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                    >
                      <MapPin className="h-3 w-3 text-brand-600" /> {loc}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Vendor Card */}
          <div className="card p-6">
            <h2 className="text-base font-bold text-slate-900">About the Service Provider</h2>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-xl font-extrabold text-brand-800">
                {(vendor?.vendorProfile?.businessName || vendor?.name || 'V')[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="flex items-center gap-1.5 text-lg font-bold text-slate-900">
                  {vendor?.vendorProfile?.businessName || vendor?.name}
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                </p>
                <p className="text-xs text-slate-500">
                  {vendor?.name} • Based in {vendor?.locality}, India
                </p>
                <div className="mt-1.5 flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-amber-500" />{' '}
                    {vendor?.vendorProfile?.experienceYears || 0}+ yrs exp
                  </span>
                  <span>{vendor?.vendorProfile?.completedJobs || 0} completed jobs</span>
                </div>
              </div>
            </div>
            {vendor?.vendorProfile?.bio && (
              <p className="mt-3 text-sm text-slate-600">{vendor.vendorProfile.bio}</p>
            )}
          </div>

          {/* Reviews */}
          <div className="card p-6">
            <h2 className="text-base font-bold text-slate-900">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No reviews yet. Be the first to review after completing a booking!
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {reviews.map((r) => (
                  <div key={r._id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {r.customerId?.name || 'Customer'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {r.customerId?.locality || 'India'} • {formatDate(r.createdAt)}
                        </p>
                      </div>
                      <RatingStars rating={r.rating} size="sm" />
                    </div>
                    {r.comment && <p className="mt-2 text-sm text-slate-600">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Booking Panel */}
        <div className="lg:col-span-1">
          <div className="card sticky top-24 p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Standard Service Fee
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-brand-700">
                {formatINR(service.price)}
              </span>
              <span className="text-xs text-slate-500">/ {service.duration} min visit</span>
            </div>

            <ul className="mt-5 space-y-2.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> Upfront transparent
                pricing — apply <strong className="text-slate-900">DOON50</strong> at checkout
              </li>
              <li className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-emerald-600" /> Slot locking prevents
                double bookings
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-amber-600" /> 5-min vendor acceptance
                guarantee
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-700" /> Live tracking, chat &
                instant PDF invoice
              </li>
            </ul>

            <button
              type="button"
              onClick={handleBookClick}
              className="btn-primary mt-6 w-full py-3 text-base"
            >
              <Calendar className="h-5 w-5" /> Book Time Slot
            </button>

            <button
              type="button"
              disabled={urgentLoading}
              onClick={handleEmergencyBooking}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-105 disabled:opacity-60"
            >
              <Zap className="h-4 w-4" />
              {urgentLoading
                ? 'Alerting Top 3 Vendors...'
                : `URGENT 30-Min (${formatINR(Math.round(service.price * 1.5))})`}
            </button>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={videoLoading}
                onClick={handleVideoCall}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100"
              >
                <Video className="h-3.5 w-3.5" />
                {videoLoading ? 'Starting...' : 'Free 5-Min Call'}
              </button>
              <button
                type="button"
                disabled={matching}
                onClick={handleSmartMatch}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {matching ? 'Scoring...' : 'Smart Match'}
              </button>
            </div>

            {matchResult && (
              <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
                <p className="font-extrabold">Best Match: {matchResult.businessName}</p>
                <p className="mt-0.5 text-[11px] text-teal-800">
                  Score: <strong>{matchResult.score}</strong> • {matchResult.distanceKm} km away •{' '}
                  {matchResult.rating.toFixed(1)}★ • {matchResult.totalJobs} jobs
                </p>
              </div>
            )}

            <p className="mt-2.5 text-center text-[11px] text-slate-400">
              Free cancellation &amp; auto-refund before service starts.
            </p>
          </div>
        </div>
      </div>

      <BookingModal
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        service={service}
      />

      <VideoConsultModal
        roomUrl={videoRoomUrl}
        vendorName={vendor?.vendorProfile?.businessName || vendor?.name}
        onClose={() => setVideoRoomUrl('')}
        onBookNow={handleBookClick}
      />
    </div>
  );
}
