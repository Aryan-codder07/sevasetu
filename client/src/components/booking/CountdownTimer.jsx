import React, { useState, useEffect } from 'react';
import { Timer } from 'lucide-react';

export default function CountdownTimer({ deadline, onExpire }) {
  const getRemaining = () => Math.max(0, new Date(deadline).getTime() - Date.now());
  const [remaining, setRemaining] = useState(getRemaining);

  useEffect(() => {
    const id = setInterval(() => {
      const next = getRemaining();
      setRemaining(next);
      if (next === 0) {
        clearInterval(id);
        onExpire?.();
      }
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline]);

  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);

  if (remaining === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700">
        <Timer className="h-3.5 w-3.5" /> Window Expired
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
        remaining < 60000 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
      }`}
    >
      <Timer className="h-3.5 w-3.5" />
      {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')} left
    </span>
  );
}
