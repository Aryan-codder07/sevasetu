// ============================================================
// Video Consultation Modal (components/booking/VideoConsultModal.jsx)
// Jitsi Meet embedded room with live 5:00 countdown timer.
// Timer khatam hote hi "Book Vendor Now?" popup dikhata hai.
// ============================================================

import React, { useEffect, useState } from 'react';
import { Video, X, Clock, ExternalLink, CalendarCheck } from 'lucide-react';

export default function VideoConsultModal({ roomUrl, vendorName, onClose, onBookNow }) {
  const [secondsLeft, setSecondsLeft] = useState(300); // 5 minutes free

  useEffect(() => {
    if (!roomUrl) return undefined;
    setSecondsLeft(300);
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [roomUrl]);

  if (!roomUrl) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const finished = secondsLeft === 0;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-teal-400/30 bg-[#061e20] text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Video className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold">Free 5-Min Video Consultation</h3>
              <p className="text-[11px] text-teal-200/80">
                With {vendorName || 'Service Provider'} (Jitsi Meet)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-extrabold ${
                finished
                  ? 'bg-rose-500/25 text-rose-200'
                  : secondsLeft <= 60
                  ? 'bg-amber-500/25 text-amber-200'
                  : 'bg-emerald-500/20 text-emerald-200'
              }`}
            >
              <Clock className="h-3.5 w-3.5" /> {mins}:{secs}
            </span>
            <a
              href={roomUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold hover:bg-white/20"
            >
              New Tab <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/10 p-1.5 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {finished ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <CalendarCheck className="h-12 w-12 text-amber-300" />
            <h4 className="mt-4 text-2xl font-extrabold">Your 5-Min Free Call Ended!</h4>
            <p className="mt-1.5 max-w-md text-sm text-slate-300">
              Ready to schedule {vendorName || 'this service provider'} at your doorstep?
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {onBookNow && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBookNow();
                  }}
                  className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-6 py-2.5 text-sm font-extrabold text-slate-950"
                >
                  Book Vendor Now
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/20 px-5 py-2.5 text-sm font-bold text-white"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <iframe
            title="SevaSetu Free Video Consultation"
            src={`${roomUrl}#config.prejoinPageEnabled=false`}
            allow="camera; microphone; fullscreen; display-capture"
            className="h-[65vh] w-full border-0 bg-slate-900"
          />
        )}
      </div>
    </div>
  );
}
