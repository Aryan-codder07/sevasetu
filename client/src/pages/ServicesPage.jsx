// ============================================================
// Services Marketplace Page (pages/ServicesPage.jsx)
// All-India service search, category icon pills, price budget chips,
// post-login Live GPS / Custom Location filter bar & pagination.
// ============================================================

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  X,
  Wrench,
  Zap,
  Sparkles,
  Scissors,
  BookOpen,
  Wind,
  Hammer,
  Paintbrush,
  ShieldCheck,
  Tag,
  Star,
  LayoutGrid,
  LocateFixed,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { fetchServices } from '../store/slices/serviceSlice';
import { useLocationContext } from '../context/LocationContext';
import ServiceCard from '../components/common/ServiceCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import RevealOnScroll from '../components/common/RevealOnScroll';
import TiltCard from '../components/common/TiltCard';
import { SERVICE_CATEGORIES, ALL_INDIA_SUGGESTIONS } from '../constants/dehradun';

const CATEGORY_ICONS = {
  All: LayoutGrid,
  Plumbing: Wrench,
  Electrical: Zap,
  Cleaning: Sparkles,
  Salon: Scissors,
  Tutor: BookOpen,
  'AC & Appliance': Wind,
  Carpentry: Hammer,
  Painting: Paintbrush,
};

const PRICE_PRESETS = [
  { label: 'Any Price', value: '' },
  { label: 'Under ₹500', value: '500' },
  { label: 'Under ₹1,000', value: '1000' },
  { label: 'Under ₹2,000', value: '2000' },
];

export default function ServicesPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { items, pagination, loading } = useSelector((state) => state.services);
  const {
    isLocationEnabled,
    locality: savedLocality,
    mode: locationMode,
    areaLabel,
    distanceKm,
    errorMessage: locationError,
    detectLiveLocation,
    setCustomLocality,
    setPickerOpen,
  } = useLocationContext();

  const urlLocality = searchParams.get('locality');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [locality, setLocality] = useState(
    urlLocality || (isLocationEnabled ? savedLocality : 'All') || 'All'
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [page, setPage] = useState(1);

  // Sync locality after login when live GPS detects or user picks a custom location
  useEffect(() => {
    if (isLocationEnabled && !urlLocality && savedLocality && savedLocality !== locality) {
      setLocality(savedLocality);
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLocationEnabled, savedLocality, urlLocality]);

  useEffect(() => {
    const params = {
      ...(category && category !== 'All' ? { category } : {}),
      ...(locality && locality !== 'All' ? { locality } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(maxPrice ? { maxPrice } : {}),
      sort,
      page,
      limit: 12,
    };
    dispatch(fetchServices(params));
  }, [dispatch, category, locality, search, maxPrice, sort, page]);

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setLocality('All');
    setCustomLocality('All');
    setMaxPrice('');
    setSort('popular');
    setPage(1);
    setSearchParams({});
  };

  const hasActiveFilter =
    Boolean(search.trim()) || category !== 'All' || locality !== 'All' || Boolean(maxPrice);

  return (
    <div className="subtle-dots-bg min-h-[85vh] bg-slate-50">
      {/* 3D Cinematic Twilight Marketplace Banner */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <img
          src="/images/hero-dehradun.jpg"
          alt="SevaSetu India home services"
          className="animate-ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/90 via-brand-950/80 to-slate-950/70" />
        <div className="hero-bg-grid pointer-events-none absolute inset-0 opacity-45" />
        <div className="animate-aurora pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="animate-aurora pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="animate-fade-up lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200 backdrop-blur">
              <MapPin className="h-3.5 w-3.5 text-amber-400" /> All India 3D Service Marketplace
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Explore Verified{' '}
              <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-teal-300 bg-clip-text text-transparent">
                Home Services
              </span>
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-200/90">
              Showing <strong className="text-white">{pagination.total || 0}</strong> Admin
              KYC-verified listings across India with locked time slots &amp; instant PDF invoices.
            </p>

            {/* Quick Trust Pills */}
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-emerald-200 backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5" /> 100% KYC Verified Pros
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 text-amber-200 backdrop-blur">
                <Tag className="h-3.5 w-3.5" /> Use Code <strong className="font-mono">DOON50</strong>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-teal-100 backdrop-blur">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> Real Reviews
              </span>
            </div>
          </div>

          {/* Right Floating 3D Stacked Service Preview Cards (Desktop) */}
          <div className="perspective-1200 relative hidden h-56 lg:col-span-5 lg:block">
            <div className="preserve-3d relative h-full w-full">
              <div className="animate-float-delayed glass-dark absolute left-4 top-6 w-52 overflow-hidden rounded-2xl p-2 shadow-2xl">
                <img
                  src="/images/cat-cleaning.jpg"
                  alt="Deep cleaning"
                  className="h-28 w-full rounded-xl object-cover"
                />
                <div className="mt-2 flex items-center justify-between px-1 text-[11px]">
                  <span className="font-bold text-white">Deep Cleaning</span>
                  <span className="font-extrabold text-amber-300">₹1,299</span>
                </div>
              </div>

              <div className="animate-float-slow glass-dark absolute right-2 top-0 w-56 overflow-hidden rounded-2xl p-2 shadow-2xl">
                <img
                  src="/images/cat-electrical.jpg"
                  alt="Electrical works"
                  className="h-32 w-full rounded-xl object-cover"
                />
                <div className="mt-2 flex items-center justify-between px-1 text-[11px]">
                  <span className="font-bold text-white">Smart Electrical</span>
                  <span className="font-extrabold text-amber-300">₹349</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        {/* Elevated Floating Midnight-Glass Filter Capsule */}
        <div
          style={{
            background:
              'linear-gradient(120deg, rgba(6,34,36,0.94) 0%, rgba(15,23,42,0.94) 100%)',
          }}
          className="relative z-10 -mt-12 rounded-3xl border border-teal-400/20 p-4 shadow-[0_24px_55px_-16px_rgba(2,6,23,0.55)] backdrop-blur-2xl sm:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search plumber, wiring, deep clean..."
                className="input-field pl-10 font-medium shadow-sm"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="input-field font-medium shadow-sm"
              >
                <option value="All">All Categories</option>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative lg:col-span-3">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-700" />
              <select
                value={locality}
                onChange={(e) => {
                  const val = e.target.value;
                  setLocality(val);
                  setCustomLocality(val);
                  setPage(1);
                }}
                className="input-field pl-9 font-medium shadow-sm"
              >
                <option value="All">All India</option>
                {locality &&
                  locality !== 'All' &&
                  !ALL_INDIA_SUGGESTIONS.includes(locality) && (
                    <option value={locality}>{locality}</option>
                  )}
                {ALL_INDIA_SUGGESTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative lg:col-span-2">
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="input-field pl-9 font-medium shadow-sm"
              >
                <option value="popular">Popular</option>
                <option value="rating">Top Rated</option>
                <option value="price_asc">Price ↑</option>
                <option value="price_desc">Price ↓</option>
                <option value="newest">Newest</option>
              </select>
            </div>

            <div className="lg:col-span-1">
              <button
                type="button"
                onClick={clearFilters}
                title="Reset all filters"
                className="flex h-full w-full items-center justify-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs font-bold text-white transition hover:border-amber-300/50 hover:bg-amber-400/20 hover:text-amber-200"
              >
                <X className="h-4 w-4" />
                <span className="lg:hidden">Reset Filters</span>
              </button>
            </div>
          </div>

          {/* Quick Price Range Chips inside Filter Bar */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-teal-200/80">
                Budget:
              </span>
              {PRICE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setMaxPrice(p.value);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    maxPrice === p.value
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                      : 'border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[11px] font-bold text-amber-300 hover:underline"
              >
                Clear active filters
              </button>
            )}
          </div>

          {/* Live GPS & Custom Location Status Bar (visible after login) */}
          {isLocationEnabled && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {locationMode === 'detecting' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 font-semibold text-amber-200">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Detecting your live location...
                  </span>
                ) : locationMode === 'live' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-200">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                    Live Location: <strong className="text-white">{areaLabel || locality}</strong>
                    {distanceKm !== null && (
                      <span className="text-[10px] text-emerald-200/80">(~{distanceKm} km)</span>
                    )}
                  </span>
                ) : locationMode === 'custom' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-1 font-semibold text-teal-100">
                    <MapPin className="h-3.5 w-3.5 text-amber-300" />
                    Custom Location:{' '}
                    <strong className="text-white">
                      {locality === 'All' ? 'All India' : locality}
                    </strong>
                  </span>
                ) : (locationMode === 'denied' ||
                    locationMode === 'error' ||
                    locationMode === 'out_of_area') &&
                  locationError ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 font-semibold text-amber-100">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span>{locationError}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-semibold text-slate-300">
                    <MapPin className="h-3.5 w-3.5 text-teal-300" /> Showing services across India
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={locationMode === 'detecting'}
                  onClick={() => detectLiveLocation({ openPickerOnFailure: true })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-60"
                >
                  <LocateFixed className="h-3.5 w-3.5" /> Use Live Location
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3 py-1.5 text-[11px] font-bold text-amber-200 transition hover:bg-amber-400/25"
                >
                  <MapPin className="h-3.5 w-3.5" /> Custom Location
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive 3D Category Icon Pills */}
        <div className="mt-7 flex flex-wrap gap-2.5">
          {['All', ...SERVICE_CATEGORIES].map((cat) => {
            const Icon = CATEGORY_ICONS[cat] || Wrench;
            const active = category === cat;
            return (
              <TiltCard key={cat} maxTilt={8} scale={1.04} className="rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition duration-200 ${
                    active
                      ? 'bg-gradient-to-r from-brand-700 to-teal-600 text-white shadow-[0_8px_18px_-5px_rgba(15,118,110,0.65)] ring-1 ring-white/30'
                      : 'border border-slate-200/90 bg-white text-slate-700 shadow-sm hover:border-brand-400 hover:text-brand-800 hover:shadow-md'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-amber-300' : 'text-brand-600'}`} />
                  {cat}
                </button>
              </TiltCard>
            );
          })}
        </div>

        {/* Results */}
        {loading ? (
          <LoadingSpinner fullScreen label="Searching services across India..." />
        ) : items.length === 0 ? (
          <div className="card mt-8 bg-white p-14 text-center shadow-md">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <Search className="h-7 w-7" />
            </div>
            <p className="mt-4 text-lg font-extrabold text-slate-800">
              {locality !== 'All'
                ? `No services listed in ${locality} yet`
                : 'No matching services found'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {locality !== 'All'
                ? 'Switch to All India services or choose another city / locality.'
                : 'Try changing the category, city, budget, or search keyword.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button type="button" onClick={clearFilters} className="btn-primary">
                Show All India Services
              </button>
              {isLocationEnabled && (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="btn-secondary"
                >
                  <MapPin className="h-4 w-4" /> Change Location
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((service, i) => (
                <RevealOnScroll key={service._id} delay={(i % 4) * 60}>
                  <ServiceCard service={service} />
                </RevealOnScroll>
              ))}
            </div>

            {pagination.pages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-secondary py-2 text-xs"
                >
                  Previous
                </button>
                <span className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 shadow-sm">
                  Page {page} of {pagination.pages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-primary py-2 text-xs"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
