// ============================================================
// AI Price Estimator Page (pages/AiEstimatorPage.jsx)
// Upload repair photo -> Google Gemini Vision API (gemini-3-flash-preview)
// returns INR price range, time, urgency, parts & direct Book Now link.
// ============================================================

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Upload,
  Clock,
  AlertTriangle,
  Wrench,
  ArrowRight,
  IndianRupee,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { SERVICE_CATEGORIES, formatINR } from '../constants/dehradun';

export default function AiEstimatorPage() {
  const [category, setCategory] = useState('Plumbing');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
  };

  const handleEstimate = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please upload a clear photo of the repair issue.');
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('category', category);
      if (notes.trim()) fd.append('notes', notes.trim());

      const { data } = await api.post('/ai/estimate', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data.estimate);
      toast.success('AI price estimate ready!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-slate-50 pb-16">
      <section className="relative overflow-hidden bg-slate-950 py-14 text-white">
        <div className="animate-aurora pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="animate-aurora pointer-events-none absolute -bottom-20 left-1/4 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/35 bg-teal-500/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-teal-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Gemini Vision AI Estimator
          </span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl">
            Instant Repair{' '}
            <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-teal-300 bg-clip-text text-transparent">
              Price Estimator
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
            Upload a photo of your broken tap, switchboard, AC unit, or wall damage and get an
            instant INR repair estimate, required parts, and time breakdown.
          </p>
        </div>
      </section>

      <div className="mx-auto -mt-8 grid max-w-5xl gap-6 px-4 sm:px-6 lg:grid-cols-12">
        <form onSubmit={handleEstimate} className="card space-y-4 bg-white p-6 shadow-xl lg:col-span-6">
          <div>
            <label className="label-text">Upload Issue Photo</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/50 p-6 text-center transition hover:border-brand-600 hover:bg-brand-50">
              {preview ? (
                <img
                  src={preview}
                  alt="Issue preview"
                  className="max-h-48 w-full rounded-xl object-contain"
                />
              ) : (
                <>
                  <Upload className="h-8 w-8 text-brand-700" />
                  <p className="mt-2 text-sm font-bold text-slate-800">
                    Click to choose a photo (JPG/PNG/WebP)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">Max 5 MB</p>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          </div>

          <div>
            <label className="label-text">Service Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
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
            <label className="label-text">Short Description (Optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Kitchen tap leaking continuously since morning..."
              className="input-field"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            <Sparkles className="h-4 w-4" />
            {loading ? 'Analyzing Photo...' : 'Estimate Repair Cost'}
          </button>
        </form>

        <div className="lg:col-span-6">
          {!result ? (
            <div className="card flex h-full flex-col items-center justify-center bg-white p-10 text-center shadow-lg">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
                <IndianRupee className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-slate-800">
                Your AI Estimate Will Appear Here
              </h2>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Upload a photo on the left and we&apos;ll identify the issue, estimate price in INR,
                time needed, and link a verified pro.
              </p>
            </div>
          ) : (
            <div className="card space-y-5 border border-teal-200 bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-700">
                    {result.provider === 'gemini' ? 'Gemini Vision Live' : 'Smart AI Estimate'}
                  </span>
                  <h2 className="mt-2 text-xl font-extrabold text-slate-900">{result.problem}</h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                    result.urgency === 'High' || result.urgency === 'Critical'
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <AlertTriangle className="mr-1 inline h-3 w-3" />
                  {result.urgency}
                </span>
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-[#062a29] to-[#0f172a] p-5 text-white">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-200">
                  Estimated Repair Range
                </p>
                <p className="mt-1 text-3xl font-extrabold text-amber-300">
                  {formatINR(result.estimatedPriceMin)} – {formatINR(result.estimatedPriceMax)}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-emerald-400" /> Estimated Time:{' '}
                  <strong>{result.time}</strong>
                </p>
              </div>

              {result.partsNeeded?.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Wrench className="h-3.5 w-3.5 text-brand-700" /> Likely Parts Needed
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {result.partsNeeded.map((p) => (
                      <span
                        key={p}
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <Link
                to={
                  result.matchedService
                    ? `/services/${result.matchedService._id}`
                    : `/services?category=${encodeURIComponent(result.category)}`
                }
                className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-extrabold"
              >
                Book This Service Now <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
