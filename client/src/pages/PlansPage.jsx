// ============================================================
// AMC Subscription Plans Page (pages/PlansPage.jsx)
// Basic (₹999), Premium (₹1999), Family (₹2999) monthly plans,
// active credits progress bar & Razorpay / Demo instant activation.
// ============================================================

import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Crown, CheckCircle2, Sparkles, ShieldCheck, Zap, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatINR, formatDate } from '../constants/dehradun';

export default function PlansPage() {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/plans');
      setPlans(data.plans || []);
      if (user) {
        const my = await api.get('/plans/my');
        setActivePlan(my.data.activePlan || null);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  const handleSubscribe = async (plan, mode = 'razorpay') => {
    if (!user) {
      toast.error('Please log in to subscribe to a plan.');
      navigate('/login');
      return;
    }

    setBuyingId(`${plan._id}-${mode}`);
    try {
      const { data } = await api.post('/plans/subscribe', { planId: plan._id, mode });
      if (data.instantActivated) {
        toast.success(data.message);
        await loadData();
        return;
      }

      if (!window.Razorpay) {
        toast.error('Razorpay checkout unavailable — try Demo Activate button.');
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.order.amount,
        currency: data.order.currency,
        name: 'SevaSetu India AMC',
        description: `${plan.name} Monthly Plan`,
        order_id: data.order.id,
        prefill: { name: user.name, email: user.email, contact: user.phone },
        theme: { color: '#0f766e' },
        handler: async (resp) => {
          try {
            const verify = await api.post('/plans/verify', { planId: plan._id, ...resp });
            toast.success(verify.data.message);
            await loadData();
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <div className="min-h-[82vh] bg-slate-50 pb-16">
      {/* Banner */}
      <section className="relative overflow-hidden bg-slate-950 py-14 text-white">
        <div className="animate-aurora pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="animate-aurora pointer-events-none absolute -bottom-20 left-1/4 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-200">
            <Crown className="h-3.5 w-3.5 text-amber-300" /> SevaSetu AMC &amp; Care Plans
          </span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl">
            One Monthly Plan,{' '}
            <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-teal-300 bg-clip-text text-transparent">
              Zero Surprise Bills
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
            Save up to 45% on home cleaning, plumbing, electrical &amp; AC upkeep. Redeem 1 plan
            credit at checkout to make eligible bookings <strong>₹0</strong>!
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Active Subscription Card */}
        {activePlan && (
          <div className="-mt-8 mb-10 rounded-3xl border border-emerald-300 bg-gradient-to-r from-[#062a29] to-[#0f172a] p-6 text-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> My Active Plan
                </span>
                <h2 className="mt-2 text-2xl font-extrabold">{activePlan.planName} Plan</h2>
                <p className="mt-1 flex items-center gap-2 text-xs text-slate-300">
                  <Calendar className="h-3.5 w-3.5 text-amber-300" />
                  Valid until <strong>{formatDate(activePlan.expiryDate)}</strong>
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-6 py-4 text-center backdrop-blur">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-200">
                  Credits Left
                </p>
                <p className="mt-1 text-3xl font-extrabold text-amber-300">
                  {activePlan.remainingCredits}
                  <span className="text-base font-medium text-slate-300">
                    /{activePlan.totalCredits}
                  </span>
                </p>
              </div>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((activePlan.remainingCredits / Math.max(1, activePlan.totalCredits)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {loading ? (
          <LoadingSpinner fullScreen label="Loading AMC plans..." />
        ) : (
          <div className={`grid gap-6 md:grid-cols-3 ${activePlan ? '' : '-mt-8'}`}>
            {plans.map((plan) => {
              const isPopular = plan.slug === 'premium';
              return (
                <div
                  key={plan._id}
                  className={`relative flex flex-col justify-between rounded-3xl border p-6 shadow-lg transition hover:-translate-y-1 hover:shadow-2xl ${
                    isPopular
                      ? 'border-amber-400 bg-gradient-to-b from-[#072628] to-[#0f172a] text-white'
                      : 'border-slate-200 bg-white text-slate-900'
                  }`}
                >
                  {plan.badge && (
                    <span
                      className={`inline-flex w-fit items-center gap-1 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                        isPopular
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                          : 'bg-brand-50 text-brand-800'
                      }`}
                    >
                      <Sparkles className="h-3 w-3" /> {plan.badge}
                    </span>
                  )}

                  <div className="mt-4">
                    <h3 className="text-2xl font-extrabold">{plan.name}</h3>
                    <p
                      className={`mt-1 text-xs ${
                        isPopular ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {plan.description}
                    </p>

                    <div className="mt-5 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold">{formatINR(plan.price)}</span>
                      <span
                        className={`text-xs font-semibold ${
                          isPopular ? 'text-teal-200' : 'text-slate-500'
                        }`}
                      >
                        / month • {plan.credits} credits
                      </span>
                    </div>

                    <ul className="mt-6 space-y-2.5">
                      {plan.features?.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-xs font-medium">
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isPopular ? 'text-amber-300' : 'text-emerald-600'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 space-y-2">
                    <button
                      type="button"
                      disabled={Boolean(buyingId)}
                      onClick={() => handleSubscribe(plan, 'razorpay')}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-extrabold transition ${
                        isPopular
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:brightness-105'
                          : 'btn-primary'
                      }`}
                    >
                      <Zap className="h-4 w-4" />
                      {buyingId === `${plan._id}-razorpay`
                        ? 'Opening Razorpay...'
                        : 'Subscribe via Razorpay'}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(buyingId)}
                      onClick={() => handleSubscribe(plan, 'instant')}
                      className={`w-full rounded-xl border py-2 text-xs font-bold transition ${
                        isPopular
                          ? 'border-white/25 bg-white/10 text-teal-100 hover:bg-white/20'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {buyingId === `${plan._id}-instant`
                        ? 'Activating...'
                        : 'Instant Demo Activate (Dev)'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
