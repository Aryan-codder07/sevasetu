import React from 'react';

export default function DashboardBanner({ badge, title, subtitle, icon: Icon, badgeSlot, actions }) {
  return (
    <section
      style={{
        background:
          'linear-gradient(120deg, #041315 0%, #072f2e 48%, #0f172a 100%)',
      }}
      className="relative overflow-hidden text-white"
    >
      <img
        src="/images/hero-dehradun.jpg"
        alt=""
        aria-hidden="true"
        className="animate-ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
      />
      <div className="hero-bg-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="animate-aurora pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="animate-aurora pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />

      <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <div className="animate-fade-up flex items-start gap-4">
          {Icon && (
            <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-300 to-teal-400 text-slate-950 shadow-[0_0_28px_-4px_rgba(251,191,36,0.65)] ring-2 ring-white/30 sm:flex">
              <Icon className="h-7 w-7" />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {badge && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-200 backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  {badge}
                </span>
              )}
              {badgeSlot}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
            {subtitle && (
              <p className="mt-1 max-w-2xl text-xs text-teal-100/85 sm:text-sm">{subtitle}</p>
            )}
          </div>
        </div>
        {actions && <div className="animate-fade-up flex flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  );
}
