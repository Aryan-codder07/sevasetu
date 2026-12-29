import React from 'react';
import { Lock, ShieldCheck, PhoneCall, MessageSquare, Wifi, CheckCircle2 } from 'lucide-react';

/**
 * Pure-CSS 3D floating smartphone + glowing security lock animation for Contact visuals.
 * Hardware-accelerated, zero extra dependencies, respects prefers-reduced-motion.
 */
export default function PhoneLock3D({ variant = 'hero' }) {
  const isWatermark = variant === 'watermark';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${
        isWatermark
          ? 'relative flex h-[340px] w-[260px] items-center justify-center opacity-[0.14]'
          : 'relative flex h-[320px] w-[280px] items-center justify-center'
      }`}
    >
      {/* Glowing Radar Signal Rings */}
      <div className="absolute h-52 w-52 rounded-full border border-teal-400/50 animate-radar-ring" />
      <div className="absolute h-52 w-52 rounded-full border border-amber-400/45 animate-radar-ring-delayed" />
      <div
        className={`absolute h-56 w-56 rounded-full blur-3xl ${
          isWatermark ? 'bg-teal-500/30' : 'bg-gradient-to-tr from-teal-400/35 to-amber-400/30'
        }`}
      />

      {/* 3D Floating Glass Smartphone Body */}
      <div className="animate-phone-3d relative h-[268px] w-[144px] rounded-[2rem] border border-white/35 bg-gradient-to-b from-slate-900/95 via-[#07292a]/95 to-slate-950/95 p-2 shadow-[0_28px_60px_-14px_rgba(2,6,23,0.85),inset_0_1px_1px_rgba(255,255,255,0.3)] backdrop-blur-xl">
        {/* Side 3D metallic depth edge */}
        <div
          style={{ transform: 'translateZ(-10px) translateX(6px)' }}
          className="absolute inset-0 rounded-[2rem] border border-teal-300/20 bg-slate-950/80"
        />

        {/* Phone Screen */}
        <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[1.5rem] border border-white/10 bg-gradient-to-b from-[#062a2c] via-[#041719] to-slate-950 p-3">
          {/* Dynamic Island Notch */}
          <div className="flex w-full items-center justify-between text-[8px] font-semibold text-teal-200/80">
            <span>9:41</span>
            <span className="h-3 w-12 rounded-full bg-slate-950 ring-1 ring-white/10" />
            <Wifi className="h-2.5 w-2.5 text-teal-300" />
          </div>

          {/* Center Glowing 3D Lock Emblem */}
          <div className="animate-lock-float flex flex-col items-center">
            <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-300 to-teal-400 shadow-[0_0_28px_rgba(251,191,36,0.6)] ring-2 ring-white/50">
              <Lock className="h-7 w-7 text-slate-950" />
            </div>
            <p className="mt-2.5 text-[9px] font-extrabold uppercase tracking-widest text-amber-300">
              Encrypted
            </p>
            <p className="text-[8px] text-teal-100/75">24×7 Support Lock</p>
          </div>

          {/* Mini Simulated Support Status Pills inside screen */}
          <div className="w-full space-y-1.5">
            <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/10 px-2 py-1.5 text-[8px] font-semibold text-white backdrop-blur">
              <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-400" />
              <span className="truncate">TLS Secured Desk</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-400/15 px-2 py-1.5 text-[8px] font-semibold text-amber-100 backdrop-blur">
              <CheckCircle2 className="h-3 w-3 shrink-0 text-amber-300" />
              <span className="truncate">Instant Ticket ID</span>
            </div>
          </div>
        </div>

        {/* Floating Orbiting Call Badge */}
        <div
          style={{ transform: 'translateZ(36px)' }}
          className="animate-float-mini absolute -left-8 top-14 flex items-center gap-1.5 rounded-xl border border-white/25 bg-slate-900/90 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-xl backdrop-blur"
        >
          <PhoneCall className="h-3.5 w-3.5 text-emerald-400" /> Live Call
        </div>

        {/* Floating Orbiting Chat Badge */}
        <div
          style={{ transform: 'translateZ(42px)' }}
          className="animate-float-slow absolute -right-9 bottom-16 flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/95 px-2.5 py-1.5 text-[10px] font-extrabold text-slate-950 shadow-xl"
        >
          <MessageSquare className="h-3.5 w-3.5" /> 2h Reply
        </div>
      </div>
    </div>
  );
}
