import React from 'react';
import { Star } from 'lucide-react';

export default function RatingStars({ rating = 0, size = 'sm', interactive = false, onChange }) {
  const sizeClass = size === 'lg' ? 'h-7 w-7' : size === 'md' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((value) => {
        const filled = value <= Math.round(rating);
        return (
          <button
            key={value}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange?.(value)}
            className={`${interactive ? 'cursor-pointer transition hover:scale-110' : 'cursor-default'}`}
            aria-label={`${value} star`}
          >
            <Star
              className={`${sizeClass} ${
                filled ? 'fill-amber-400 text-amber-400' : 'fill-slate-100 text-slate-300'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
