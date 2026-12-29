// ============================================================
// Vendor KYC Upload Form (components/vendor/KycForm.jsx)
// Vendor apna ID proof & address proof (ImageKit CDN) submit karta hai;
// Admin approve karne ke baad hi vendor services publish kar sakta hai.
// ============================================================

import React, { useState } from 'react';
import { Upload, ShieldCheck, AlertCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { INDIA_CITIES, DEHRADUN_LOCALITIES } from '../../constants/dehradun';
import StatusBadge from '../common/StatusBadge';

export default function KycForm({ user, onSubmitted }) {
  const vp = user?.vendorProfile || {};
  const [businessName, setBusinessName] = useState(vp.businessName || user?.name || '');
  const [idType, setIdType] = useState(vp.idType || 'Aadhaar');
  const [idNumber, setIdNumber] = useState('');
  const [experienceYears, setExperienceYears] = useState(vp.experienceYears || 2);
  const [bio, setBio] = useState(vp.bio || '');
  const [serviceAreas, setServiceAreas] = useState(vp.serviceAreas || [user?.locality || 'Rajpur Road']);
  const [idFile, setIdFile] = useState(null);
  const [addressFile, setAddressFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleArea = (loc) => {
    setServiceAreas((prev) =>
      prev.includes(loc) ? prev.filter((a) => a !== loc) : [...prev, loc]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!idNumber.trim()) {
      toast.error('Please enter your ID number.');
      return;
    }
    if (!idFile && !vp.idDocumentUrl) {
      toast.error('Please upload your ID proof document.');
      return;
    }

    const fd = new FormData();
    fd.append('businessName', businessName);
    fd.append('idType', idType);
    fd.append('idNumber', idNumber.trim());
    fd.append('experienceYears', String(experienceYears));
    fd.append('bio', bio);
    fd.append('serviceAreas', JSON.stringify(serviceAreas));
    if (idFile) fd.append('idDocument', idFile);
    if (addressFile) fd.append('addressProof', addressFile);

    setSubmitting(true);
    try {
      const { data } = await api.post('/users/kyc', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(data.message);
      onSubmitted?.(data.user);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-brand-700" /> Vendor KYC Verification
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Admin approval is required before you can list services or accept bookings.
          </p>
        </div>
        <StatusBadge status={vp.kycStatus || 'not_submitted'} />
      </div>

      {vp.kycStatus === 'approved' && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <ShieldCheck className="h-5 w-5 shrink-0" />
          <p>
            Your KYC is <strong>approved</strong>! ID: {vp.idType} ({vp.idNumberMasked}). You are
            live on SevaSetu India.
          </p>
        </div>
      )}

      {vp.kycStatus === 'pending' && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <Clock className="h-5 w-5 shrink-0" />
          <p>
            Your KYC documents were submitted on{' '}
            {new Date(vp.kycSubmittedAt).toLocaleDateString('en-IN')} and are currently under Admin
            review.
          </p>
        </div>
      )}

      {vp.kycStatus === 'rejected' && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">KYC Rejected</p>
            <p className="text-xs">{vp.kycRejectionReason || 'Please upload clear documents.'}</p>
          </div>
        </div>
      )}

      {vp.kycStatus !== 'approved' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Business / Display Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Experience (Years)</label>
              <input
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">ID Document Type</label>
              <select
                value={idType}
                onChange={(e) => setIdType(e.target.value)}
                className="input-field"
              >
                <option value="Aadhaar">Aadhaar Card</option>
                <option value="PAN">PAN Card</option>
                <option value="Driving License">Driving License</option>
                <option value="Voter ID">Voter ID</option>
              </select>
            </div>
            <div>
              <label className="label-text">ID Number (stored masked for privacy)</label>
              <input
                type="text"
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                placeholder="e.g., 1234 5678 9012"
                className="input-field"
                required
              />
            </div>
          </div>

          <div>
            <label className="label-text">Short Bio / Expertise</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell customers across India about your services & certifications..."
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Service Cities / Areas (All India)</label>
            <div className="flex flex-wrap gap-2">
              {['All India', ...INDIA_CITIES.slice(0, 15), ...DEHRADUN_LOCALITIES.slice(0, 6)]
                .filter((v, i, arr) => arr.indexOf(v) === i)
                .map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => toggleArea(loc)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    serviceAreas.includes(loc)
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-brand-400'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Upload ID Proof (JPG/PNG/PDF, max 5MB)</label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center transition hover:border-brand-500">
                <Upload className="h-6 w-6 text-brand-700" />
                <span className="mt-2 text-xs font-semibold text-slate-700">
                  {idFile ? idFile.name : 'Choose ID document'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
            <div>
              <label className="label-text">Upload Address Proof (Optional)</label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center transition hover:border-brand-500">
                <Upload className="h-6 w-6 text-slate-500" />
                <span className="mt-2 text-xs font-semibold text-slate-700">
                  {addressFile ? addressFile.name : 'Choose address proof'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => setAddressFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Uploading to Cloudinary...' : 'Submit KYC for Admin Approval'}
          </button>
        </form>
      )}
    </div>
  );
}
