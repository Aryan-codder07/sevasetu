// ============================================================
// 404 Not Found Page (pages/NotFoundPage.jsx)
// Galat URL open hone par clean fallback screen dikhata hai.
// ============================================================

import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Search, MapPinOff } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <MapPinOff className="h-8 w-8" />
      </div>
      <p className="mt-5 text-sm font-extrabold uppercase tracking-widest text-brand-700">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The link you opened doesn&apos;t exist or may have moved. Head back home or explore verified
        home services across India.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="btn-primary">
          <Home className="h-4 w-4" /> Back to Home
        </Link>
        <Link to="/services" className="btn-secondary">
          <Search className="h-4 w-4" /> Browse Services
        </Link>
      </div>
    </div>
  );
}
