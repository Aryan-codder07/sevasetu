// ============================================================
// Service Card Component (components/common/ServiceCard.jsx)
// Reusable 3D service preview card: HD photo, price, rating, vendor & Book link.
// ============================================================

import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Star, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { CATEGORY_GRADIENTS, CATEGORY_IMAGES, formatINR } from '../../constants/dehradun';
import TiltCard from './TiltCard';

export default function ServiceCard({ service }) {
  const vendor = service.vendorId;
  const gradient = CATEGORY_GRADIENTS[service.category] || 'from-brand-500 to-brand-800';
  const displayImage = service.image || CATEGORY_IMAGES[service.category];

  return (
    <TiltCard maxTilt={7} scale={1.02} className="h-full rounded-2xl">
      <Link
        to={`/services/${service._id}`}
        className="card shine-on-hover group flex h-full flex-col overflow-hidden transition hover:border-brand-300 hover:shadow-xl"
      >
        <div className="relative h-44 w-full overflow-hidden">
          {displayImage ? (
            <>
              <img
                src={displayImage}
                alt={service.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/15" />
            </>
          ) : (
            <div
              className={`relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${gradient} p-4 text-center text-white`}
            >
              <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-xl" />
              <div className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-slate-950/20 blur-xl" />
              <span className="relative rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
                {service.category}
              </span>
              <p className="relative mt-2 line-clamp-2 text-base font-bold drop-shadow-sm">
                {service.title}
              </p>
            </div>
          )}

          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-800 shadow-sm backdrop-blur">
            {service.category}
          </span>
          {service.avgRating > 0 && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {service.avgRating.toFixed(1)}
            </span>
          )}
          <span className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-brand-700 opacity-0 shadow-md transition duration-300 group-hover:translate-x-0 group-hover:opacity-100">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="line-clamp-1 text-base font-bold text-slate-900 transition group-hover:text-brand-700">
            {service.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {service.description}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-brand-600" />
              {service.duration} mins
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-amber-500" />
              {service.localities?.[0]}
              {service.localities?.length > 1 ? ` +${service.localities.length - 1}` : ''}
            </span>
          </div>

          <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 mt-4">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-teal-500 text-xs font-bold text-white shadow-sm">
                {(vendor?.vendorProfile?.businessName || vendor?.name || 'V')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate text-xs font-semibold text-slate-700">
                  {vendor?.vendorProfile?.businessName || vendor?.name || 'Verified Vendor'}
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                </p>
                <p className="text-[11px] text-slate-400">{service.numReviews || 0} reviews</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-base font-extrabold text-brand-700">{formatINR(service.price)}</p>
            </div>
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}
