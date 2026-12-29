// ============================================================
// Booking Status Timeline (components/booking/BookingTimeline.jsx)
// Visual step tracker: Pending -> Accepted -> On-The-Way -> In-Progress -> Completed.
// ============================================================

import React from 'react';
import { Check, Clock, XCircle } from 'lucide-react';
import { BOOKING_FLOW } from '../../constants/dehradun';

export default function BookingTimeline({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
        <XCircle className="h-5 w-5 shrink-0" />
        <p className="text-sm font-semibold">This booking has been cancelled and the slot is released.</p>
      </div>
    );
  }

  const currentIdx = BOOKING_FLOW.indexOf(status);

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex min-w-[460px] items-center justify-between">
        {BOOKING_FLOW.map((step, idx) => {
          const isCompleted = idx < currentIdx || status === 'Completed';
          const isCurrent = idx === currentIdx && status !== 'Completed';

          return (
            <React.Fragment key={step}>
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                    isCompleted
                      ? 'border-brand-700 bg-brand-700 text-white'
                      : isCurrent
                      ? 'border-amber-500 bg-amber-50 text-amber-700 ring-4 ring-amber-100'
                      : 'border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  {isCompleted ? <Check className="h-4 w-4" /> : isCurrent ? <Clock className="h-4 w-4" /> : idx + 1}
                </div>
                <span
                  className={`mt-2 whitespace-nowrap text-[11px] font-semibold ${
                    isCompleted || isCurrent ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {step}
                </span>
              </div>
              {idx < BOOKING_FLOW.length - 1 && (
                <div
                  className={`mx-2 -mt-5 h-0.5 flex-1 rounded ${
                    idx < currentIdx ? 'bg-brand-700' : 'bg-slate-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
