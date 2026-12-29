import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="h-9 w-9 animate-spin text-brand-700" />
        <p className="text-sm font-medium">{label}</p>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-600">
      <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
      <span>{label}</span>
    </div>
  );
}
