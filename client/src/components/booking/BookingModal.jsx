// ============================================================
// Booking Modal (components/booking/BookingModal.jsx)
// Date & live locked time slot selector, coupon apply, Seva Coins (max 20%),
// AMC Plan ₹0 credit checkbox, Razorpay / COD checkout flow.
// ============================================================

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Tag, CreditCard, Banknote, Lock, CheckCircle2, Coins, Crown } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import api, { getErrorMessage } from '../../services/api';
import { ALL_INDIA_SUGGESTIONS, TIME_SLOTS, formatINR } from '../../constants/dehradun';

export default function BookingModal({ isOpen, onClose, service }) {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState(TIME_SLOTS.map((s) => ({ slot: s, available: true })));
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [locality, setLocality] = useState(
    service?.localities?.includes(user?.locality)
      ? user.locality
      : service?.localities?.[0] || ALL_INDIA_SUGGESTIONS[0]
  );
  const [address, setAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [couponInput, setCouponInput] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [useCoins, setUseCoins] = useState(false);
  const [activePlan, setActivePlan] = useState(null);
  const [usePlanCredit, setUsePlanCredit] = useState(false);

  const vendorId = service?.vendorId?._id || service?.vendorId;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    api
      .get('/coupons/active')
      .then((res) => {
        if (active) setAvailableCoupons(res.data.coupons || []);
      })
      .catch(() => {});
    if (user?.role === 'customer') {
      api
        .get('/wallet')
        .then((res) => {
          if (active) setWalletBalance(res.data.walletCoins || 0);
        })
        .catch(() => {});
      api
        .get('/plans/my')
        .then((res) => {
          const ap = res.data.activePlan;
          if (active && ap && ap.remainingCredits > 0) setActivePlan(ap);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [isOpen, user?.role]);

  useEffect(() => {
    if (!isOpen || !vendorId || !date) return;
    let active = true;
    const loadAvailability = async () => {
      setLoadingSlots(true);
      try {
        const { data } = await api.get('/bookings/availability', {
          params: { vendorId, date },
        });
        if (active) {
          setSlots(data.slots || []);
          const stillAvailable = (data.slots || []).find(
            (s) => s.slot === selectedSlot && s.available
          );
          if (!stillAvailable) setSelectedSlot('');
        }
      } catch {
        // leave default
      } finally {
        if (active) setLoadingSlots(false);
      }
    };
    loadAvailability();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, vendorId, date]);

  const handleApplyCoupon = async (overrideCode) => {
    const code = String(overrideCode ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setCouponInput(code);
    setValidatingCoupon(true);
    try {
      const { data } = await api.post('/coupons/validate', {
        code,
        orderAmount: service.price,
      });
      setAppliedCoupon(data.coupon);
      setDiscountAmount(data.discountAmount);
      toast.success(`Coupon ${data.coupon.code} applied! Saved ${formatINR(data.discountAmount)}`);
    } catch (err) {
      setAppliedCoupon(null);
      setDiscountAmount(0);
      toast.error(getErrorMessage(err));
    } finally {
      setValidatingCoupon(false);
    }
  };

  const launchRazorpay = async (booking) => {
    const { data: orderData } = await api.post('/payment/create-order', {
      bookingId: booking._id,
    });

    if (!window.Razorpay) {
      toast.error('Razorpay checkout failed to load. You can complete payment from booking details.');
      navigate(`/bookings/${booking._id}`);
      return;
    }

    const rzp = new window.Razorpay({
      key: orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: orderData.order.amount,
      currency: orderData.order.currency,
      name: 'SevaSetu India',
      description: service.title,
      order_id: orderData.order.id,
      prefill: {
        name: user?.name,
        email: user?.email,
        contact: user?.phone,
      },
      theme: { color: '#0f766e' },
      handler: async (response) => {
        try {
          await api.post('/payment/verify', {
            bookingId: booking._id,
            ...response,
          });
          toast.success('Payment verified! Invoice is ready.');
        } catch (err) {
          toast.error(getErrorMessage(err, 'Payment verification failed.'));
        }
        onClose();
        navigate(`/bookings/${booking._id}`);
      },
      modal: {
        ondismiss: async () => {
          toast('Payment skipped — you can retry or pay later from the booking page.');
          onClose();
          navigate(`/bookings/${booking._id}`);
        },
      },
    });

    rzp.on('payment.failed', async (resp) => {
      await api.post('/payment/failed', {
        bookingId: booking._id,
        razorpay_order_id: orderData.order.id,
        razorpay_payment_id: resp?.error?.metadata?.payment_id,
        reason: resp?.error?.description || 'Payment failed',
      });
      toast.error(`Payment failed: ${resp?.error?.description || 'Please retry'}`);
    });

    rzp.open();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      toast.error('Please select an available time slot.');
      return;
    }
    if (address.trim().length < 5) {
      toast.error('Please enter your complete service address.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        serviceId: service._id,
        date,
        slot: selectedSlot,
        locality,
        address: address.trim(),
        notes: notes.trim(),
        paymentMethod,
        couponCode: usePlanCredit ? undefined : appliedCoupon?.code || undefined,
        coinsToUse: !usePlanCredit && useCoins ? maxCoinsUsable : 0,
        usePlanCredit,
      });

      toast.success(
        usePlanCredit
          ? 'Booked using AMC Plan credit (₹0)!'
          : 'Slot locked & booking created!'
      );
      if (!usePlanCredit && paymentMethod === 'razorpay' && data.booking.totalAmount > 0) {
        try {
          await launchRazorpay(data.booking);
        } catch (err) {
          toast.error(
            getErrorMessage(err, 'Could not launch Razorpay checkout. Redirecting to booking...')
          );
          onClose();
          navigate(`/bookings/${data.booking._id}`);
        }
      } else {
        onClose();
        navigate(`/bookings/${data.booking._id}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const afterCoupon = Math.max(0, (service?.price || 0) - discountAmount);
  const maxCoinsUsable = Math.min(Math.floor(afterCoupon * 0.2), walletBalance);
  const appliedCoinDiscount = !usePlanCredit && useCoins ? maxCoinsUsable : 0;
  const finalTotal = usePlanCredit ? 0 : Math.max(1, afterCoupon - appliedCoinDiscount);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Book: ${service?.title}`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Date & Slot Locking */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-brand-700" /> Select Date
            </label>
            <input
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">City / Locality</label>
            <input
              type="text"
              list="booking-india-locations"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="Enter city or locality"
              className="input-field"
              required
            />
            <datalist id="booking-india-locations">
              {(service?.localities?.length ? service.localities : ALL_INDIA_SUGGESTIONS).map(
                (loc) => (
                  <option key={loc} value={loc} />
                )
              )}
            </datalist>
          </div>
        </div>

        <div>
          <label className="label-text flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-brand-700" /> Select Time Slot
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium normal-case text-slate-500">
              <Lock className="h-3 w-3 text-emerald-600" /> Double-booking protection active
            </span>
          </label>
          {loadingSlots ? (
            <p className="py-4 text-xs text-slate-500">Checking live slot availability...</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {slots.map(({ slot, available }) => {
                const selected = selectedSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSlot(slot)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      !available
                        ? 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through'
                        : selected
                        ? 'border-brand-700 bg-brand-700 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand-500 hover:bg-brand-50'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="label-text">House / Flat No. & Street Address</label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g., 14B, Lane 2, Near City Center, City, State"
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="label-text">Notes for Service Provider (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Kitchen sink pipe is leaking underneath"
            className="input-field"
          />
        </div>

        {/* Coupon Code */}
        <div>
          <label className="label-text flex items-center gap-1">
            <Tag className="h-3.5 w-3.5 text-brand-700" /> Apply Coupon Code (e.g., DOON50)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Enter coupon code"
              className="input-field flex-1 uppercase"
            />
            <button
              type="button"
              onClick={() => handleApplyCoupon()}
              disabled={validatingCoupon || !couponInput.trim()}
              className="btn-secondary"
            >
              {validatingCoupon ? 'Checking...' : 'Apply'}
            </button>
          </div>
          {availableCoupons.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">Available:</span>
              {availableCoupons.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => handleApplyCoupon(c.code)}
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold transition ${
                    appliedCoupon?.code === c.code
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                      : 'border-dashed border-brand-400 bg-brand-50/60 text-brand-800 hover:bg-brand-100'
                  }`}
                >
                  {c.code}{' '}
                  <span className="font-normal">
                    ({c.discountType === 'flat' ? `₹${c.discountValue} off` : `${c.discountValue}% off`})
                  </span>
                </button>
              ))}
            </div>
          )}
          {appliedCoupon && (
            <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> {appliedCoupon.code} applied — you save{' '}
              {formatINR(discountAmount)}!
            </p>
          )}
        </div>

        {/* Payment Method */}
        <div>
          <label className="label-text">Payment Method</label>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('razorpay')}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                paymentMethod === 'razorpay'
                  ? 'border-brand-700 bg-brand-50/70 ring-1 ring-brand-700'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <CreditCard className="h-5 w-5 text-brand-700" />
              <div>
                <p className="text-sm font-bold text-slate-900">Pay Online (Razorpay)</p>
                <p className="text-[11px] text-slate-500">UPI, Card, NetBanking</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('cod')}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                paymentMethod === 'cod'
                  ? 'border-brand-700 bg-brand-50/70 ring-1 ring-brand-700'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Banknote className="h-5 w-5 text-emerald-700" />
              <div>
                <p className="text-sm font-bold text-slate-900">Cash on Delivery (COD)</p>
                <p className="text-[11px] text-slate-500">Pay after service completion</p>
              </div>
            </button>
          </div>
        </div>

        {/* Active AMC Plan Credit & Seva Coins Redemption */}
        {(activePlan || maxCoinsUsable > 0) && (
          <div className="space-y-2.5 rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
            {activePlan && (
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Crown className="h-4 w-4 text-amber-500" />
                  Use {activePlan.planName} Plan Credit ({activePlan.remainingCredits} left)
                </span>
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                    ₹0 Booking
                  </span>
                  <input
                    type="checkbox"
                    checked={usePlanCredit}
                    onChange={(e) => setUsePlanCredit(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-600"
                  />
                </span>
              </label>
            )}
            {!usePlanCredit && maxCoinsUsable > 0 && (
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Coins className="h-4 w-4 text-amber-500" />
                  Use {maxCoinsUsable} Seva Coins (Balance: {walletBalance}, max 20%)
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-emerald-700">
                    - {formatINR(maxCoinsUsable)}
                  </span>
                  <input
                    type="checkbox"
                    checked={useCoins}
                    onChange={(e) => setUseCoins(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand-700"
                  />
                </span>
              </label>
            )}
          </div>
        )}

        {/* Price Breakdown */}
        <div className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Service Price</span>
            <span>{formatINR(service?.price)}</span>
          </div>
          {discountAmount > 0 && !usePlanCredit && (
            <div className="flex justify-between font-medium text-emerald-700">
              <span>Coupon Discount ({appliedCoupon?.code})</span>
              <span>- {formatINR(discountAmount)}</span>
            </div>
          )}
          {appliedCoinDiscount > 0 && (
            <div className="flex justify-between font-medium text-amber-700">
              <span>Seva Coins ({appliedCoinDiscount} coins)</span>
              <span>- {formatINR(appliedCoinDiscount)}</span>
            </div>
          )}
          {usePlanCredit && (
            <div className="flex justify-between font-medium text-emerald-700">
              <span>AMC Plan Credit ({activePlan?.planName})</span>
              <span>- {formatINR(service?.price)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
            <span>Total Payable</span>
            <span className="text-brand-700">{formatINR(finalTotal)}</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Vendor has 5 minutes to accept. Auto-refund applies if prepaid booking expires or is
            cancelled before service starts. Earn <strong>+50 Seva Coins</strong> on completion!
          </p>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
          {submitting
            ? 'Locking Slot & Creating Booking...'
            : usePlanCredit
            ? 'Confirm Free Booking (1 Plan Credit)'
            : paymentMethod === 'razorpay'
            ? `Confirm & Pay ${formatINR(finalTotal)}`
            : `Confirm COD Booking (${formatINR(finalTotal)})`}
        </button>
      </form>
    </Modal>
  );
}
