// ============================================================
// Seva Coins Wallet & Referral Page (pages/WalletPage.jsx)
// Coin balance (1 coin = ₹1), shareable referral code,
// claim friend's referral (+100 coins each) & transaction passbook.
// ============================================================

import React, { useEffect, useState } from 'react';
import {
  Coins,
  Gift,
  Copy,
  Check,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatDate } from '../constants/dehradun';

export default function WalletPage() {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refInput, setRefInput] = useState('');
  const [applying, setApplying] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadWallet = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/wallet');
      setWallet(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleCopy = () => {
    if (!wallet?.referralCode) return;
    navigator.clipboard.writeText(wallet.referralCode);
    setCopied(true);
    toast.success('Referral code copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApplyReferral = async (e) => {
    e.preventDefault();
    if (!refInput.trim()) return;
    setApplying(true);
    try {
      const { data } = await api.post('/referral/apply', { referralCode: refInput.trim() });
      toast.success(data.message);
      setRefInput('');
      await loadWallet();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading Seva Coins wallet..." />;

  return (
    <div className="min-h-[82vh] bg-slate-50 py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Hero Balance Card */}
        <div
          style={{
            background: 'linear-gradient(135deg, #041315 0%, #062a29 55%, #0f172a 100%)',
          }}
          className="relative overflow-hidden rounded-3xl border border-teal-400/20 p-6 text-white shadow-2xl sm:p-8"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                <Coins className="h-3.5 w-3.5 text-amber-300" /> Seva Coins Wallet
              </span>
              <h1 className="mt-3 text-4xl font-extrabold text-amber-300 sm:text-5xl">
                {wallet?.walletCoins || 0}{' '}
                <span className="text-lg font-semibold text-white">Coins</span>
              </h1>
              <p className="mt-1 text-xs text-teal-100/85">
                1 Seva Coin = ₹1 OFF • Use up to <strong>20%</strong> of your booking total at
                checkout!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="text-[10px] font-bold uppercase text-teal-200">Completed Booking</p>
                <p className="mt-0.5 text-lg font-extrabold text-emerald-300">+50 Coins</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="text-[10px] font-bold uppercase text-teal-200">Each Referral</p>
                <p className="mt-0.5 text-lg font-extrabold text-amber-300">+100 Coins</p>
              </div>
            </div>
          </div>
        </div>

        {/* Referral Section */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="card bg-white p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Gift className="h-5 w-5 text-amber-500" /> Your Referral Code
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Share your code with friends — both of you earn <strong>100 Seva Coins (₹100)</strong>!
            </p>
            <div className="mt-4 flex items-center gap-2">
              <div className="flex-1 rounded-xl border border-dashed border-brand-500 bg-brand-50 px-4 py-2.5 text-center font-mono text-lg font-extrabold tracking-widest text-brand-800">
                {wallet?.referralCode}
              </div>
              <button type="button" onClick={handleCopy} className="btn-primary px-4 py-2.5">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-3 text-xs font-semibold text-slate-500">
              Successful referrals: <strong className="text-slate-900">{wallet?.referralsCount || 0}</strong>
            </p>
          </div>

          <div className="card bg-white p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Sparkles className="h-5 w-5 text-brand-700" /> Apply a Friend&apos;s Code
            </h2>
            {wallet?.hasUsedReferral ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
                You have already redeemed a referral bonus on this account! Keep completing bookings
                to earn +50 Seva Coins every time.
              </div>
            ) : (
              <form onSubmit={handleApplyReferral} className="mt-4 space-y-3">
                <input
                  type="text"
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                  placeholder="Enter referral code (e.g. AARAV102)"
                  className="input-field font-mono uppercase tracking-wider"
                  required
                />
                <button type="submit" disabled={applying} className="btn-primary w-full py-2.5">
                  {applying ? 'Applying...' : 'Claim +100 Seva Coins'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Transaction History */}
        <div className="card mt-6 bg-white p-6">
          <h2 className="text-base font-extrabold text-slate-900">Coin Transaction History</h2>
          {!wallet?.transactions?.length ? (
            <p className="mt-6 text-center text-sm text-slate-500">
              No transactions yet. Complete a booking or invite a friend to earn coins!
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {wallet.transactions.map((tx) => {
                const isCredit = tx.type === 'credit';
                return (
                  <div key={tx._id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isCredit
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{tx.reason}</p>
                        <p className="text-[11px] text-slate-400">
                          {formatDate(tx.createdAt)} • Balance: {tx.balanceAfter} coins
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-extrabold ${
                        isCredit ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isCredit ? '+' : '-'}
                      {tx.amount}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
