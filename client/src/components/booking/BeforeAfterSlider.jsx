// ============================================================
// Before / After Comparison Slider (components/booking/BeforeAfterSlider.jsx)
// Interactive drag slider jisse customer vendor ki BEFORE aur AFTER
// proof photos ko ek saath compare kar sakta hai.
// ============================================================

import React, { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

export default function BeforeAfterSlider({ beforeUrl, afterUrl }) {
  const [pos, setPos] = useState(50);

  if (!beforeUrl && !afterUrl) return null;

  if (!beforeUrl || !afterUrl) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {beforeUrl && (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <p className="bg-slate-800 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Before Work
            </p>
            <img src={beforeUrl} alt="Before work" className="h-56 w-full object-cover" />
          </div>
        )}
        {afterUrl && (
          <div className="overflow-hidden rounded-xl border border-emerald-200">
            <p className="bg-emerald-700 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              After Work
            </p>
            <img src={afterUrl} alt="After work" className="h-56 w-full object-cover" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 select-none sm:h-72">
        {/* After image (bottom full) */}
        <img
          src={afterUrl}
          alt="After work"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <span className="absolute right-3 top-3 rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow">
          After
        </span>

        {/* Before image clipped */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src={beforeUrl}
            alt="Before work"
            className="pointer-events-none h-full w-full object-cover"
          />
          <span className="absolute left-3 top-3 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow">
            Before
          </span>
        </div>

        {/* Divider handle */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-lg"
          style={{ left: `${pos}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-brand-700 text-white shadow-xl">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        <input
          type="range"
          min="0"
          max="100"
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Compare before and after photos"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <p className="text-center text-[11px] font-medium text-slate-500">
        Drag the slider left or right to compare Before &amp; After proof photos.
      </p>
    </div>
  );
}
