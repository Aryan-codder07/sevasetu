import React from 'react';
import TiltCard from './TiltCard';

const ACCENTS = {
  brand: {
    icon: 'from-brand-600 to-teal-500 shadow-brand-700/30',
    bar: 'from-brand-600 to-teal-400',
    glow: 'hover:border-brand-300',
  },
  amber: {
    icon: 'from-amber-400 to-orange-500 shadow-amber-500/30',
    bar: 'from-amber-400 to-orange-400',
    glow: 'hover:border-amber-300',
  },
  sky: {
    icon: 'from-sky-500 to-indigo-500 shadow-sky-500/30',
    bar: 'from-sky-500 to-indigo-400',
    glow: 'hover:border-sky-300',
  },
  emerald: {
    icon: 'from-emerald-500 to-teal-500 shadow-emerald-500/30',
    bar: 'from-emerald-500 to-teal-400',
    glow: 'hover:border-emerald-300',
  },
  rose: {
    icon: 'from-rose-500 to-pink-600 shadow-rose-500/30',
    bar: 'from-rose-500 to-pink-400',
    glow: 'hover:border-rose-300',
  },
  violet: {
    icon: 'from-violet-500 to-purple-600 shadow-violet-500/30',
    bar: 'from-violet-500 to-purple-400',
    glow: 'hover:border-violet-300',
  },
};

export default function StatCard({ label, value, subtitle, icon: Icon, accent = 'brand' }) {
  const style = ACCENTS[accent] || ACCENTS.brand;

  return (
    <TiltCard maxTilt={7} scale={1.02} className="h-full rounded-2xl">
      <div
        className={`card shine-on-hover group relative flex h-full flex-col justify-between overflow-hidden bg-white p-5 shadow-md transition duration-200 hover:shadow-xl ${style.glow}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {label}
            </p>
            <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {value}
            </p>
            {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {Icon && (
            <div
              className={`shrink-0 rounded-xl bg-gradient-to-br p-3 text-white shadow-lg transition duration-300 group-hover:-translate-y-0.5 group-hover:scale-105 ${style.icon}`}
            >
              <Icon className="h-5 w-5" />
            </div>
          )}
        </div>
        {/* Animated gradient bottom accent bar */}
        <div
          aria-hidden="true"
          className={`absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r opacity-75 transition-opacity group-hover:opacity-100 ${style.bar}`}
        />
      </div>
    </TiltCard>
  );
}
