// ============================================================
// Profile Page (pages/ProfilePage.jsx)
// Update name, phone, All-India city/locality, address & avatar photo (ImageKit).
// ============================================================

import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Camera, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { setUser } from '../store/slices/authSlice';
import { ALL_INDIA_SUGGESTIONS } from '../constants/dehradun';
import StatusBadge from '../components/common/StatusBadge';

export default function ProfilePage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [locality, setLocality] = useState(user?.locality || 'Rajpur Road');
  const [businessName, setBusinessName] = useState(user?.vendorProfile?.businessName || '');
  const [bio, setBio] = useState(user?.vendorProfile?.bio || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('name', name);
    fd.append('phone', phone);
    fd.append('address', address);
    fd.append('locality', locality);
    if (user?.role === 'vendor') {
      fd.append('businessName', businessName);
      fd.append('bio', bio);
    }
    if (avatarFile) fd.append('profileImage', avatarFile);

    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      dispatch(setUser(data.user));
      setAvatarFile(null);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-6">
          <div className="relative">
            {user?.profileImage ? (
              <img
                src={user.profileImage}
                alt={user.name}
                className="h-20 w-20 rounded-2xl object-cover shadow-sm"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-100 text-2xl font-extrabold text-brand-800">
                {user?.name?.[0]?.toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-2 -right-2 cursor-pointer rounded-xl bg-brand-700 p-1.5 text-white shadow hover:bg-brand-800">
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{user?.name}</h1>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold uppercase text-slate-700">
                {user?.role}
              </span>
              {user?.role === 'vendor' && (
                <StatusBadge status={user?.vendorProfile?.kycStatus || 'not_submitted'} />
              )}
            </div>
            {avatarFile && (
              <p className="mt-1 text-xs font-semibold text-brand-700">
                Selected: {avatarFile.name} (click Save to upload)
              </p>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Mobile Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">City / Locality (All India)</label>
              <input
                type="text"
                list="india-cities-profile"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g., Delhi, Mumbai, Jaipur, Dehradun..."
                className="input-field"
                required
              />
              <datalist id="india-cities-profile">
                {ALL_INDIA_SUGGESTIONS.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </div>
            {user?.role === 'vendor' && (
              <div>
                <label className="label-text">Business Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="input-field"
                />
              </div>
            )}
          </div>

          <div>
            <label className="label-text">Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-field"
            />
          </div>

          {user?.role === 'vendor' && (
            <div>
              <label className="label-text">Vendor Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="input-field"
              />
            </div>
          )}

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
