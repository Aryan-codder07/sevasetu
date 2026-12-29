// ============================================================
// Home Page (pages/HomePage.jsx)
// Landing page: fixed hero search + stacked floating book chapters,
// WOW Quick Launch cards (AI Estimator, AMC Plans, Seva Coins), categories & contact desk.
// ============================================================

import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  ShieldCheck,
  Clock,
  CreditCard,
  MessageCircle,
  Navigation,
  Sparkles,
  Wrench,
  Zap,
  Scissors,
  BookOpen,
  Wind,
  Hammer,
  Paintbrush,
  Tag,
  ArrowRight,
  Star,
  CheckCircle2,
  Radio,
  Phone,
  Mail,
  Send,
  Copy,
  Check,
  RotateCcw,
  Crown,
  Coins,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import ServiceCard from '../components/common/ServiceCard';
import TiltCard from '../components/common/TiltCard';
import RevealOnScroll from '../components/common/RevealOnScroll';
import AnimatedCounter from '../components/common/AnimatedCounter';
import StackPage from '../components/common/StackPage';
import PhoneLock3D from '../components/common/PhoneLock3D';
import { SERVICE_CATEGORIES, INDIA_CITIES, CATEGORY_IMAGES } from '../constants/dehradun';

const CATEGORY_ICONS = {
  Plumbing: Wrench,
  Electrical: Zap,
  Cleaning: Sparkles,
  Salon: Scissors,
  Tutor: BookOpen,
  'AC & Appliance': Wind,
  Carpentry: Hammer,
  Painting: Paintbrush,
};

const CATEGORY_ACCENTS = {
  Plumbing: 'from-sky-500 to-cyan-600',
  Electrical: 'from-amber-400 to-orange-500',
  Cleaning: 'from-emerald-500 to-teal-600',
  Salon: 'from-pink-500 to-rose-500',
  Tutor: 'from-indigo-500 to-violet-600',
  'AC & Appliance': 'from-blue-500 to-indigo-600',
  Carpentry: 'from-amber-600 to-stone-700',
  Painting: 'from-fuchsia-500 to-purple-600',
};

const PAGE_LABELS = [
  { id: 'page-hero', label: 'Home' },
  { id: 'page-categories', label: 'Categories' },
  { id: 'page-steps', label: 'How It Works' },
  { id: 'page-services', label: 'Services' },
  { id: 'page-trust', label: 'Why Us' },
  { id: 'page-contact', label: 'Contact' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const stackContainerRef = useRef(null);
  const [search, setSearch] = useState('');
  const [locality, setLocality] = useState('');
  const [featured, setFeatured] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [activePage, setActivePage] = useState(0);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Booking Assistance Needed',
    message: '',
  });
  const [contactTopic, setContactTopic] = useState('Booking Help');
  const [copiedContact, setCopiedContact] = useState('');
  const [sendingContact, setSendingContact] = useState(false);
  const [contactTicket, setContactTicket] = useState('');

  const handleCopyContact = async (key, val, label) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedContact(key);
      toast.success(`${label} copied!`);
      setTimeout(() => setCopiedContact(''), 1800);
    } catch {
      toast.error('Could not copy.');
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSendingContact(true);
    try {
      const { data } = await api.post('/contact', contactForm);
      toast.success(data.message);
      setContactTicket(data.ticketId || 'RECEIVED');
      setContactForm({
        name: '',
        email: '',
        phone: '',
        subject: 'Booking Assistance Needed',
        message: '',
      });
      setContactTopic('Booking Help');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSendingContact(false);
    }
  };

  useEffect(() => {
    api
      .get('/services', { params: { limit: 8 } })
      .then((res) => setFeatured(res.data.services || []))
      .catch(() => {});
    api
      .get('/coupons/active')
      .then((res) => setCoupons(res.data.coupons || []))
      .catch(() => {});
  }, []);

  // Razorpay-style 60fps depth scale + dim effect as the next book page slides over the current one
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = null;

    const updateStackDepth = () => {
      const container = stackContainerRef.current;
      if (!container) return;

      const hero = container.querySelector('[data-fixed-hero]');
      const sheets = Array.from(container.querySelectorAll('[data-stack-page]'));
      const isDesktop = window.innerWidth >= 768;

      let currentActive = 0;

      // Gently dim/scale fixed hero as the first floating card slides up over it
      if (hero && sheets[0]) {
        const firstRect = sheets[0].getBoundingClientRect();
        if (firstRect.top < window.innerHeight * 0.85) {
          currentActive = 1;
        }
        if (isDesktop && !prefersReduced) {
          const heroOverlap = Math.max(
            0,
            Math.min(1, (window.innerHeight - firstRect.top) / (window.innerHeight * 0.9))
          );
          hero.style.filter = `brightness(${(1 - heroOverlap * 0.35).toFixed(3)})`;
          hero.style.transform = `scale(${(1 - heroOverlap * 0.03).toFixed(4)})`;
        } else {
          hero.style.filter = '';
          hero.style.transform = '';
        }
      }

      sheets.forEach((sheet, idx) => {
        const nextSheet = sheets[idx + 1];
        const rect = sheet.getBoundingClientRect();
        const sheetNum = Number(sheet.getAttribute('data-stack-page')) || idx + 1;

        if (rect.top <= 200) {
          currentActive = sheetNum;
        }

        if (!isDesktop || prefersReduced || !nextSheet) {
          sheet.style.transform = '';
          sheet.style.filter = '';
          return;
        }

        const nextRect = nextSheet.getBoundingClientRect();
        const overlap = Math.max(
          0,
          Math.min(1, (window.innerHeight - nextRect.top) / (window.innerHeight * 0.85))
        );

        if (overlap > 0.001) {
          const scale = 1 - overlap * 0.045;
          const brightness = 1 - overlap * 0.16;
          sheet.style.transform = `scale(${scale.toFixed(4)})`;
          sheet.style.transformOrigin = 'center top';
          sheet.style.filter = `brightness(${brightness.toFixed(3)})`;
        } else {
          sheet.style.transform = 'scale(1)';
          sheet.style.filter = 'brightness(1)';
        }
      });

      setActivePage(currentActive);
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateStackDepth);
    };

    updateStackDepth();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const jumpToPage = (idx) => {
    if (idx === 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(PAGE_LABELS[idx].id);
    if (!target) return;
    const isDesktop = window.innerWidth >= 768;
    if (isDesktop) {
      const container = stackContainerRef.current;
      const hero = container?.querySelector('[data-fixed-hero]');
      const sheets = Array.from(container?.querySelectorAll('[data-stack-page]') || []);
      let offset = (hero?.offsetHeight || window.innerHeight) + 24;
      for (let i = 0; i < idx - 1; i += 1) {
        offset += (sheets[i]?.offsetHeight || 0) + 64;
      }
      window.scrollTo({ top: Math.max(0, offset), behavior: 'smooth' });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleHeroMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 14;
    setParallax({ x, y });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (locality) params.set('locality', locality);
    navigate(`/services?${params.toString()}`);
  };

  return (
    <div ref={stackContainerRef} className="relative overflow-x-clip bg-slate-950">
      {/* Floating Right-Side Book Page Indicator Rail (Desktop) */}
      <nav
        aria-label="Page sections"
        className="fixed right-4 top-1/2 z-[80] hidden -translate-y-1/2 flex-col gap-2.5 rounded-full border border-white/25 bg-slate-950/60 p-2 shadow-xl backdrop-blur-md lg:flex"
      >
        {PAGE_LABELS.map((p, idx) => {
          const isActive = activePage === idx;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => jumpToPage(idx)}
              title={p.label}
              aria-label={`Jump to ${p.label}`}
              className="group relative flex items-center justify-center"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'h-6 w-2 bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]'
                    : 'h-2 w-2 bg-white/45 group-hover:bg-white'
                }`}
              />
              <span className="pointer-events-none absolute right-5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                {String(idx + 1).padStart(2, '0')} · {p.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* PAGE 01: FIXED CINEMATIC 3D HERO (stays pinned behind floating pages 02-05) */}
      <section
        id="page-hero"
        data-fixed-hero="true"
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
        className="relative z-0 flex min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden bg-slate-950 text-white md:sticky md:top-16"
        style={{ transformOrigin: 'center top', willChange: 'transform, filter' }}
      >
          {/* Background Photo with Ken Burns */}
          <img
            src="/images/hero-dehradun.jpg"
            alt="Dehradun hills luxury home interior"
            className="animate-ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/90 via-brand-950/80 to-slate-950/50" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40" />
          <div className="hero-bg-grid pointer-events-none absolute inset-0 opacity-55" />

          {/* Aurora Glow Orbs */}
          <div className="animate-aurora pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-amber-400/20 blur-3xl" />
          <div className="animate-aurora pointer-events-none absolute -bottom-28 left-1/4 h-[380px] w-[380px] rounded-full bg-teal-400/20 blur-3xl" />

          <div className="relative mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
            {/* Left Copy */}
            <div className="animate-fade-up lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Live Across 45+ Major Indian Cities
              </span>

              <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Trusted Home Services in{' '}
                <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-teal-300 bg-clip-text text-[1.18em] text-transparent">
                  India
                </span>
                ,
                <br />
                Reimagined in Real Time.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200/90 sm:text-lg">
                Book KYC-verified plumbers, electricians, cleaners, salons &amp; tutors across
                Delhi, Mumbai, Bengaluru, Jaipur, Dehradun &amp; more — complete with live map
                tracking, instant chat &amp; Razorpay checkout.
              </p>

              {/* Floating Glass Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-8 grid gap-2 rounded-2xl border border-white/30 bg-white/95 p-2 shadow-2xl shadow-slate-950/40 backdrop-blur-xl sm:grid-cols-12"
              >
                <div className="relative sm:col-span-5">
                  <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Plumber, AC repair, facial..."
                    className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <div className="relative border-t border-slate-200/70 sm:col-span-4 sm:border-l sm:border-t-0">
                  <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-700" />
                  <select
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3 text-sm font-medium text-slate-900 focus:outline-none"
                  >
                    <option value="">All India Cities</option>
                    {INDIA_CITIES.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="btn-primary shine-on-hover w-full py-3 text-sm font-bold sm:col-span-3"
                >
                  Explore Now
                </button>
              </form>

              {coupons.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-teal-200">
                    <Tag className="h-3.5 w-3.5 text-amber-300" /> Live Offers:
                  </span>
                  {coupons.slice(0, 3).map((c) => (
                    <Link
                      key={c._id}
                      to="/services"
                      className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-2.5 py-1 font-mono font-bold text-amber-200 backdrop-blur transition hover:scale-105 hover:bg-amber-400/25"
                    >
                      {c.code}{' '}
                      <span className="font-sans font-normal text-white/85">
                        (
                        {c.discountType === 'flat'
                          ? `₹${c.discountValue} off`
                          : `${c.discountValue}% off`}
                        )
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Right 3D Parallax Floating Glass Showcase */}
            <div className="perspective-1200 relative hidden h-[410px] lg:col-span-5 lg:block">
              <div
                style={{
                  transform: `rotateY(${(parallax.x * 0.45).toFixed(2)}deg) rotateX(${(
                    -parallax.y * 0.45
                  ).toFixed(2)}deg)`,
                  transition: 'transform 0.2s ease-out',
                }}
                className="preserve-3d relative h-full w-full"
              >
                <div className="animate-float-slow glass-dark absolute right-2 top-8 w-80 overflow-hidden rounded-3xl p-3">
                  <div className="relative h-44 overflow-hidden rounded-2xl">
                    <img
                      src="/images/cat-electrical.jpg"
                      alt="Smart home electrical service"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                      <ShieldCheck className="h-3 w-3" /> KYC Verified
                    </span>
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> 4.9
                    </span>
                  </div>
                  <div className="mt-3 px-1">
                    <p className="text-sm font-bold text-white">Rawat Electrical Works</p>
                    <p className="text-xs text-teal-200/90">Clement Town • Arriving in 18 min</p>
                    <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                        <Radio className="h-3.5 w-3.5 animate-pulse" /> Live GPS Active
                      </span>
                      <span className="font-extrabold text-amber-300">₹349</span>
                    </div>
                  </div>
                </div>

                <div className="animate-float-delayed glass-dark absolute bottom-6 left-0 flex w-64 items-center gap-3 rounded-2xl p-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-lg">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">Slot Locked Safely</p>
                    <p className="text-[11px] text-slate-300">10:00 AM • Zero double-booking</p>
                  </div>
                </div>

                <div className="animate-float-mini glass-dark absolute left-10 top-0 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white">
                  <Clock className="h-4 w-4 text-amber-400" /> 5-Min Vendor Guarantee
                </div>
              </div>
            </div>
          </div>

          {/* Scrolling Localities Marquee glued to bottom of Fixed Hero */}
          <div className="relative overflow-hidden border-t border-white/10 bg-slate-950/60 py-3 backdrop-blur-md">
            <div className="animate-marquee items-center gap-8">
              {[...INDIA_CITIES, ...INDIA_CITIES].map((loc, idx) => (
                <Link
                  key={`${loc}-${idx}`}
                  to={`/services?locality=${encodeURIComponent(loc)}`}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-100/80 transition hover:text-amber-300"
                >
                  <MapPin className="h-3.5 w-3.5 text-amber-400" /> {loc}
                </Link>
              ))}
            </div>
          </div>
      </section>

      {/* FLOATING STACKED PAGES WRAPPER (leaves crisp margins showing the fixed hero behind) */}
      <div className="relative z-10 pb-8 pt-6 sm:pt-10">

      {/* PAGE 02: KPI TRUST STATS + 3D CATEGORIES */}
      <StackPage
        id="page-categories"
        index={1}
        total={6}
        className="subtle-dots-bg bg-white text-slate-900"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {/* Animated KPI Stats */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { num: 45, suffix: '+', label: 'Indian Cities', desc: 'Pan-India coverage' },
              { num: 5, suffix: ' min', label: 'Accept Guarantee', desc: 'Auto-cancel if missed' },
              { num: 100, suffix: '%', label: 'Admin KYC Verified', desc: 'Trusted local pros' },
              { num: 90, suffix: '%', label: 'Vendor Payout', desc: 'Fair 10% platform fee' },
            ].map((stat, i) => (
              <RevealOnScroll key={stat.label} delay={i * 70}>
                <TiltCard maxTilt={6} className="rounded-2xl">
                  <div className="card shine-on-hover border-slate-200 bg-white p-5 text-center shadow-sm transition hover:border-brand-300 hover:shadow-lg">
                    <p className="bg-gradient-to-r from-brand-700 to-teal-500 bg-clip-text text-3xl font-extrabold text-transparent">
                      <AnimatedCounter target={stat.num} suffix={stat.suffix} />
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">{stat.label}</p>
                    <p className="text-[11px] text-slate-500">{stat.desc}</p>
                  </div>
                </TiltCard>
              </RevealOnScroll>
            ))}
          </div>

          {/* WOW Features Quick Launch Cards (AI Price Estimator, AMC Plans, Seva Coins) */}
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <Link
              to="/ai-estimator"
              className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#062a29] via-brand-900 to-slate-900 p-5 text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-extrabold">AI Price Estimator</h3>
              <p className="mt-1 text-xs text-teal-100/80">
                Upload a photo of your repair issue &amp; get instant INR estimate powered by Gemini Vision.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 group-hover:translate-x-1 transition">
                Try AI Estimator <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/plans"
              className="group relative overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-5 text-slate-900 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white shadow">
                <Crown className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-extrabold">Monthly AMC Plans</h3>
              <p className="mt-1 text-xs text-slate-600">
                Basic ₹999 • Premium ₹1,999 • Family ₹2,999. Redeem credits for ₹0 bookings!
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 group-hover:translate-x-1 transition">
                View Care Plans <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/wallet"
              className="group relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 text-slate-900 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow">
                <Coins className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-extrabold">Seva Coins &amp; Referrals</h3>
              <p className="mt-1 text-xs text-slate-600">
                Earn +50 coins per booking &amp; +100 per referral. Redeem up to 20% off checkout!
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 group-hover:translate-x-1 transition">
                Open My Wallet <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>

          {/* 3D Interactive Categories */}
          <div className="mt-12">
            <RevealOnScroll>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-brand-700">
                    Chapter 02 · Explore Services
                  </span>
                  <h2 className="mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                    Browse by Category
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Hover cards for 3D depth — every pro is verified by SevaSetu Admin.
                  </p>
                </div>
                <Link
                  to="/services"
                  className="hidden items-center gap-1 text-sm font-semibold text-brand-700 hover:underline sm:inline-flex"
                >
                  View all <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </RevealOnScroll>

            <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
              {SERVICE_CATEGORIES.map((cat, idx) => {
                const Icon = CATEGORY_ICONS[cat] || Wrench;
                const accent = CATEGORY_ACCENTS[cat] || 'from-brand-500 to-brand-700';
                const img = CATEGORY_IMAGES[cat];
                return (
                  <RevealOnScroll key={cat} delay={idx * 40} direction="scale">
                    <TiltCard maxTilt={12} scale={1.05} className="rounded-2xl">
                      <Link
                        to={`/services?category=${encodeURIComponent(cat)}`}
                        className="group relative flex h-32 flex-col items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 text-center shadow-sm transition hover:border-brand-400 hover:shadow-xl"
                      >
                        {img && (
                          <>
                            <img
                              src={img}
                              alt={cat}
                              className="absolute inset-0 h-full w-full object-cover opacity-20 transition duration-500 group-hover:scale-110 group-hover:opacity-35"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-white/60" />
                          </>
                        )}
                        <div
                          className={`relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-md transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lg`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="relative mt-2.5 text-xs font-extrabold text-slate-800">
                          {cat}
                        </span>
                      </Link>
                    </TiltCard>
                  </RevealOnScroll>
                );
              })}
            </div>
          </div>
        </div>
      </StackPage>

      {/* PAGE 03: WARM EDITORIAL PHOTO SHOWCASE (100% solid opaque surface) */}
      <StackPage
        id="page-steps"
        index={2}
        total={6}
        className="overflow-hidden bg-gradient-to-br from-amber-50 via-orange-50 to-teal-50 text-slate-900"
      >
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
          <RevealOnScroll direction="left" className="lg:col-span-5">
            <div className="perspective-1200 relative mx-auto max-w-md">
              <TiltCard maxTilt={7} className="rounded-3xl">
                <div className="overflow-hidden rounded-3xl border border-white/80 shadow-2xl">
                  <img
                    src="/images/cat-cleaning.jpg"
                    alt="Spotless cleaned Dehradun apartment"
                    className="h-80 w-full object-cover sm:h-96"
                  />
                </div>
              </TiltCard>
              <div className="animate-float-mini glass-light absolute -bottom-6 -right-4 hidden w-56 rounded-2xl p-3 sm:block">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/images/cat-electrical.jpg"
                    alt="Electrical service"
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">Instant PDF Invoice</p>
                    <p className="text-[11px] text-slate-500">Razorpay & COD supported</p>
                  </div>
                </div>
              </div>
            </div>
          </RevealOnScroll>

          <div className="lg:col-span-7">
            <RevealOnScroll>
              <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">
                Chapter 03 · Effortless Flow
              </span>
              <h2 className="mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                Book a Verified Pro in 3 Simple Steps
              </h2>
            </RevealOnScroll>

            <div className="mt-7 space-y-4">
              {[
                {
                  step: '01',
                  title: 'Pick Service, Locality & Locked Time Slot',
                  desc: 'Atomic MongoDB slot locking guarantees zero double-bookings across India.',
                },
                {
                  step: '02',
                  title: 'Pay Online (Razorpay) or Choose COD + DOON50',
                  desc: 'Instant discount coupons, HMAC-verified checkout, and automatic refund safety.',
                },
                {
                  step: '03',
                  title: 'Live Map Tracking, Chat & PDF Invoice',
                  desc: 'Track vendor GPS on OpenStreetMap/Google Maps, chat in real time, then rate 1–5 stars.',
                },
              ].map((item, i) => (
                <RevealOnScroll key={item.step} delay={i * 90}>
                  <TiltCard maxTilt={4} scale={1.01} className="rounded-2xl">
                    <div className="card flex items-start gap-4 border-white/90 bg-white/90 p-5 shadow-md transition hover:border-brand-300 hover:shadow-lg">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-teal-500 text-sm font-extrabold text-white shadow">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                      </div>
                    </div>
                  </TiltCard>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </div>
      </StackPage>

      {/* PAGE 04: FEATURED SERVICES DECK (100% solid opaque surface) */}
      <StackPage
        id="page-services"
        index={3}
        total={6}
        className="overflow-hidden bg-gradient-to-br from-slate-50 via-white to-brand-50 text-slate-900"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <RevealOnScroll>
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-brand-700">
                  Chapter 04 · Top Rated
                </span>
                <h2 className="mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                  Featured Services Across India
                </h2>
              </div>
              <Link
                to="/services"
                className="inline-flex items-center gap-1 rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white shadow transition hover:bg-brand-800"
              >
                Explore all <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </RevealOnScroll>

          {featured.length === 0 ? (
            <div className="card mt-6 p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No services published yet. Register as a vendor to publish your first service!
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <Link to="/register?role=vendor" className="btn-primary">
                  Become a Vendor
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((service, i) => (
                <RevealOnScroll key={service._id} delay={(i % 4) * 65}>
                  <ServiceCard service={service} />
                </RevealOnScroll>
              ))}
            </div>
          )}
        </div>
      </StackPage>

      {/* PAGE 05: OBSIDIAN 3D TRUST & VENDOR CTA */}
      <StackPage
        id="page-trust"
        index={4}
        total={6}
        className="overflow-hidden bg-slate-950 text-white"
      >
        <img
          src="/images/hero-dehradun.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950/95 via-brand-950/80 to-slate-950/95" />
        <div className="animate-aurora pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="animate-aurora pointer-events-none absolute -bottom-16 -left-16 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl" />

        <div className="relative mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <span className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
            Chapter 05 · Built for Trust
          </span>
          <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl lg:text-5xl">
            Speed, Safety & Real-Time Control
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
            Complete full-stack architecture crafted for Indian households and local vendors.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Admin KYC Verified',
                desc: 'Every vendor submits ID & address proof verified by Admin before going live.',
              },
              {
                icon: Clock,
                title: 'Atomic Slot Locking',
                desc: 'Zero double-booking. Vendors confirm within a strict 5-minute acceptance window.',
              },
              {
                icon: Navigation,
                title: 'Live Tracking & Chat',
                desc: 'Track vendor GPS on OpenStreetMap/Google Maps and chat live via Socket.io.',
              },
              {
                icon: CreditCard,
                title: 'Razorpay, COD & Invoice',
                desc: 'UPI, Card, NetBanking or COD with instant PDF invoice & auto-refund logic.',
              },
            ].map((f) => (
              <TiltCard key={f.title} maxTilt={8} className="rounded-2xl">
                <div className="h-full rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md transition hover:border-amber-300/45 hover:bg-white/15">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                    <f.icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{f.desc}</p>
                </div>
              </TiltCard>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-md">
            <div className="flex items-center gap-2.5 text-sm font-medium text-teal-100">
              <MessageCircle className="h-5 w-5 text-amber-300" />
              Skilled plumber, electrician, cleaner or beautician in India? Grow your business
              online with SevaSetu.
            </div>
            <Link
              to="/register?role=vendor"
              className="shine-on-hover inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:-translate-y-0.5 hover:shadow-amber-400/30"
            >
              Join as a Vendor <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </StackPage>

      {/* PAGE 06: CONTACT SUPPORT DESK (closing book sheet with bold 3D PhoneLock hero) */}
      <StackPage
        id="page-contact"
        index={5}
        total={6}
        className="overflow-hidden bg-gradient-to-br from-[#041315] via-[#062a29] to-[#0f172a] text-white"
      >
        <div className="animate-aurora pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="animate-aurora pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="hero-bg-grid pointer-events-none absolute inset-0 opacity-40" />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left: Bold 3D Phone + Lock Visual & Contact Info */}
          <div className="lg:col-span-5">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
              Chapter 06 · Get In Touch
            </span>
            <h2 className="mt-1 text-3xl font-extrabold text-white sm:text-4xl">
              Need Help Anywhere in India? Let&apos;s Talk.
            </h2>

            {/* Full Vibrant 3D Phone + Lock Showcase */}
            <div className="my-4 flex justify-center lg:justify-start lg:pl-6">
              <PhoneLock3D variant="hero" />
            </div>

            <div className="space-y-2.5">
              {[
                {
                  key: 'address',
                  icon: MapPin,
                  label: 'Head Office',
                  value: 'Rajpur Road, Near Jakhan Chowk, Dehradun 248001',
                  copyVal: 'SevaSetu HQ, Rajpur Road, Near Jakhan Chowk, Dehradun 248001',
                  accent: 'from-brand-500 to-teal-400',
                },
                {
                  key: 'phone',
                  icon: Phone,
                  label: 'Phone Support',
                  value: '+91 135 274 0000 (Mon–Sun, 8 AM – 9 PM)',
                  copyVal: '+911352740000',
                  accent: 'from-amber-400 to-orange-500',
                },
                {
                  key: 'email',
                  icon: Mail,
                  label: 'Email',
                  value: 'support@sevasetu.in',
                  copyVal: 'support@sevasetu.in',
                  accent: 'from-sky-400 to-indigo-500',
                },
              ].map((item) => (
                <TiltCard key={item.key} maxTilt={6} scale={1.01} className="rounded-2xl">
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-md transition hover:border-amber-300/40 hover:bg-white/15">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={`shrink-0 rounded-xl bg-gradient-to-br ${item.accent} p-2 text-slate-950 shadow`}>
                        <item.icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-teal-200/80">
                          {item.label}
                        </p>
                        <p className="truncate text-xs font-bold text-white">{item.value}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyContact(item.key, item.copyVal, item.label)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                        copiedContact === item.key
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/20 bg-white/10 text-white hover:border-amber-300/50 hover:text-amber-300'
                      }`}
                    >
                      {copiedContact === item.key ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedContact === item.key ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </TiltCard>
              ))}
            </div>

            <Link
              to="/contact"
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-amber-200 backdrop-blur transition hover:bg-white/20"
            >
              Open Full Contact Page (Interactive Hubs Map & FAQs) <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Right Live MongoDB Interactive Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-8">
              {contactTicket ? (
                <div className="animate-fade-up flex flex-col items-center py-8 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-lg">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                    Ticket Created Successfully!
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Saved in SevaSetu support desk — we reply within 24 hours.
                  </p>
                  <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed border-brand-400 bg-brand-50 px-4 py-2 font-mono text-xs font-extrabold text-brand-800">
                    Ref: {contactTicket}
                    <button
                      type="button"
                      onClick={() => handleCopyContact('ticket', contactTicket, 'Reference ID')}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setContactTicket('')}
                    className="btn-primary mt-5 py-2 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Send Another Message
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">Send a Message</h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Pick a quick topic to auto-fill your subject line.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                      Instant Ticket
                    </span>
                  </div>

                  {/* Quick Topic Chips */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {[
                      { label: 'Booking Help', subj: 'Booking Assistance Needed' },
                      { label: 'Vendor KYC', subj: 'Vendor KYC Verification Query' },
                      { label: 'Refund / Pay', subj: 'Razorpay Payment or Refund Query' },
                      { label: 'Partnership', subj: 'Pan-India Business Partnership' },
                      { label: 'Feedback', subj: 'Platform Feedback & Suggestion' },
                    ].map((t) => (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() => {
                          setContactTopic(t.label);
                          setContactForm((prev) => ({ ...prev, subject: t.subj }));
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          contactTopic === t.label
                            ? 'bg-gradient-to-r from-brand-700 to-teal-600 text-white shadow'
                            : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-400 hover:bg-brand-50'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleContactSubmit} className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="label-text">Full Name</label>
                        <input
                          type="text"
                          value={contactForm.name}
                          onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                          placeholder="Your name"
                          className="input-field"
                          required
                          minLength={2}
                        />
                      </div>
                      <div>
                        <label className="label-text">Phone (Optional)</label>
                        <input
                          type="tel"
                          value={contactForm.phone}
                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                          placeholder="9876543210"
                          className="input-field"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="label-text">Email Address</label>
                        <input
                          type="email"
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          placeholder="you@example.com"
                          className="input-field"
                          required
                        />
                      </div>
                      <div>
                        <label className="label-text">Subject</label>
                        <input
                          type="text"
                          value={contactForm.subject}
                          onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                          placeholder="Booking help / Vendor KYC"
                          className="input-field"
                          required
                          minLength={3}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="label-text mb-0">Message</label>
                        <span className="font-mono text-[10px] font-semibold text-slate-400">
                          {contactForm.message.length} / 2000
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        maxLength={2000}
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        placeholder="Write your question or feedback..."
                        className="input-field"
                        required
                        minLength={10}
                      />
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-amber-400 transition-all duration-200"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(contactForm.message.length ? 3 : 0, (contactForm.message.length / 2000) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={sendingContact}
                      className="btn-primary shine-on-hover w-full py-3 sm:w-auto sm:px-8"
                    >
                      <Send className="h-4 w-4" />
                      {sendingContact ? 'Sending...' : 'Send Message'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </StackPage>
      </div>
    </div>
  );
}
