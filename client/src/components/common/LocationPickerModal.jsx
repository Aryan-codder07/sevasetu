// ============================================================
// Location Picker Modal (components/common/LocationPickerModal.jsx)
// Live GPS detection + OpenStreetMap India autocomplete + custom city input.
// ============================================================

import React, { useMemo, useState, useEffect } from 'react';
import {
  MapPin,
  LocateFixed,
  Loader2,
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  Globe2,
} from 'lucide-react';
import { useLocationContext } from '../../context/LocationContext';
import { INDIA_CITIES, DEHRADUN_LOCALITIES } from '../../constants/dehradun';

export default function LocationPickerModal() {
  const {
    locality,
    mode,
    areaLabel,
    errorMessage,
    pickerOpen,
    setPickerOpen,
    detectLiveLocation,
    setCustomLocality,
  } = useLocationContext();

  const [query, setQuery] = useState('');
  const [liveSuggestions, setLiveSuggestions] = useState([]);
  const [searchingOsm, setSearchingOsm] = useState(false);

  // Live OpenStreetMap India autocomplete when user types 3+ characters
  useEffect(() => {
    if (!pickerOpen) return undefined;
    const q = query.trim();
    if (q.length < 3) {
      setLiveSuggestions([]);
      setSearchingOsm(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearchingOsm(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=6&q=${encodeURIComponent(
            q
          )}`,
          { signal: controller.signal, headers: { Accept: 'application/json' } }
        );
        if (!res.ok) return;
        const rows = await res.json();
        const names = [];
        const seen = new Set();
        for (const r of rows) {
          const first = String(r.name || r.display_name?.split(',')[0] || '').trim();
          const state = r.display_name?.split(',').slice(-2, -1)[0]?.trim() || '';
          const key = first.toLowerCase();
          if (first && !seen.has(key)) {
            seen.add(key);
            names.push({ name: first, subtitle: state });
          }
        }
        setLiveSuggestions(names);
      } catch {
        // ignore abort/offline errors
      } finally {
        setSearchingOsm(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, pickerOpen]);

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = [...INDIA_CITIES, ...DEHRADUN_LOCALITIES];
    const unique = Array.from(new Set(pool));
    if (!q) return INDIA_CITIES;
    return unique.filter((loc) => loc.toLowerCase().includes(q));
  }, [query]);

  if (!pickerOpen) return null;

  const handleSelect = (loc) => {
    setCustomLocality(loc);
    setPickerOpen(false);
    setQuery('');
    setLiveSuggestions([]);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const clean = query.trim();
    if (clean) handleSelect(clean);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Choose service location"
      onClick={() => setPickerOpen(false)}
    >
      <div
        style={{
          background:
            'linear-gradient(155deg, rgba(6,34,36,0.98) 0%, rgba(12,24,38,0.98) 100%)',
        }}
        className="animate-fade-up relative w-full max-w-lg overflow-hidden rounded-3xl border border-teal-400/25 text-white shadow-[0_30px_80px_-20px_rgba(2,6,23,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              <MapPin className="h-3 w-3 text-amber-400" /> All India Service Network
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-white">Select Your City / Locality</h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Use live GPS detection or search any city, town, or locality across India.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(false)}
            className="rounded-xl border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
            aria-label="Close location picker"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Live GPS Detection Button */}
          <button
            type="button"
            onClick={() => detectLiveLocation({ openPickerOnFailure: false })}
            disabled={mode === 'detecting'}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 disabled:opacity-70"
          >
            {mode === 'detecting' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Detecting Live Location...
              </>
            ) : (
              <>
                <LocateFixed className="h-4 w-4" /> Use My Live GPS Location
              </>
            )}
          </button>

          {/* Status Feedback Banner */}
          {mode === 'live' && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <p className="font-bold">Live location detected: {areaLabel || locality}</p>
                <p className="text-[11px] text-emerald-200/80">
                  Showing services available in <strong>{locality}</strong>.
                </p>
              </div>
            </div>
          )}

          {(mode === 'denied' || mode === 'error' || mode === 'out_of_area') && errorMessage && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p>{errorMessage}</p>
            </div>
          )}

          {/* Custom City / Locality Search */}
          <form onSubmit={handleCustomSubmit}>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-teal-200/85">
              Or Type Any Indian City / Locality
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Delhi, Mumbai, Bengaluru, Jaipur, Dehradun..."
                  className="w-full rounded-xl border border-white/15 bg-white/10 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-400 outline-none transition focus:border-amber-300/60 focus:bg-white/15"
                />
              </div>
              {query.trim().length >= 2 && (
                <button
                  type="submit"
                  className="shrink-0 rounded-xl border border-teal-300/40 bg-teal-500/25 px-3.5 text-xs font-bold text-white transition hover:bg-teal-500/40"
                >
                  Set
                </button>
              )}
            </div>
          </form>

          {/* Live India Autocomplete Results */}
          {(searchingOsm || liveSuggestions.length > 0) && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-2">
              <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-teal-200/75">
                {searchingOsm ? 'Searching India...' : 'Live India Matches'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {liveSuggestions.map((s) => (
                  <button
                    key={`${s.name}-${s.subtitle}`}
                    type="button"
                    onClick={() => handleSelect(s.name)}
                    className="inline-flex items-center gap-1 rounded-lg border border-teal-300/30 bg-teal-500/15 px-2.5 py-1 text-[11px] font-semibold text-teal-100 transition hover:bg-teal-500/30"
                  >
                    <MapPin className="h-3 w-3 text-amber-300" />
                    {s.name}
                    {s.subtitle && <span className="text-[10px] text-teal-200/70">({s.subtitle})</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* All India Option */}
          <button
            type="button"
            onClick={() => handleSelect('All')}
            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
              locality === 'All' && mode === 'custom'
                ? 'border-teal-300/70 bg-teal-500/25 text-white'
                : 'border-white/15 bg-white/5 text-slate-200 hover:border-teal-400/40 hover:bg-white/10'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-teal-300" /> All India
            </span>
            <span className="text-[10px] uppercase tracking-wider text-teal-200/80">
              Show Everything
            </span>
          </button>

          {/* Popular Indian Cities Chips Grid */}
          <div className="max-h-52 overflow-y-auto pr-1">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {query.trim() ? 'Matching Cities & Localities' : 'Popular Indian Cities'}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filteredCities.map((loc) => {
                const active = locality.toLowerCase() === loc.toLowerCase();
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => handleSelect(loc)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? 'border-amber-300 bg-amber-400/20 text-amber-200 shadow-sm'
                        : 'border-white/10 bg-white/5 text-slate-200 hover:border-teal-300/40 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {loc}
                  </button>
                );
              })}
            </div>
            {filteredCities.length === 0 && query.trim() && (
              <div className="py-4 text-center">
                <p className="text-xs text-slate-400">Not in preset list — use your custom city:</p>
                <button
                  type="button"
                  onClick={() => handleSelect(query.trim())}
                  className="mt-2 rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
                >
                  Set &ldquo;{query.trim()}&rdquo;
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
