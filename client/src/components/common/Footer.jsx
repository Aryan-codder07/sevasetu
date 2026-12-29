// ============================================================
// Footer Component (components/common/Footer.jsx)
// Bottom navigation, All-India cities, trust info & creator credit (Aryan Saini).
// ============================================================

import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Wrench, Phone, Mail, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="relative z-[70] border-t border-slate-800 bg-slate-900 text-slate-300 shadow-[0_-20px_50px_-15px_rgba(2,6,23,0.4)]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Wrench className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold text-white">SevaSetu</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            India&apos;s trusted real-time platform connecting households with KYC-verified
            plumbers, electricians, cleaners, salons, and tutors across every major city.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Popular Services</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            {['Plumbing', 'Electrical', 'Cleaning', 'Salon', 'Tutor'].map((cat) => (
              <li key={cat}>
                <Link to={`/services?category=${encodeURIComponent(cat)}`} className="hover:text-white">
                  {cat} Services
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Top Cities</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            {['Delhi', 'Mumbai', 'Bengaluru', 'Jaipur', 'Dehradun'].map((loc) => (
              <li key={loc}>
                <Link
                  to={`/services?locality=${encodeURIComponent(loc)}`}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  <MapPin className="h-3.5 w-3.5 text-brand-400" /> {loc}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Contact & Trust</h4>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
            <li className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> 100% Admin KYC Verified Vendors
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-brand-400" /> support@sevasetu.in
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-brand-400" /> +91 1800 102 7382 (All India)
            </li>
            <li>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 font-semibold text-amber-300 hover:text-amber-200 hover:underline"
              >
                Contact Support Page →
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 px-4 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} SevaSetu India. Built with MERN Stack, Socket.io &amp; Razorpay.
        <span className="mx-2 text-slate-600">|</span>
        Designed &amp; Developed by{' '}
        <span className="font-bold text-amber-300">Aryan Saini</span>
      </div>
    </footer>
  );
}
