import React from 'react';

/**
 * Floating sticky stacked "book-page" card sheet inspired by Razorpay's layered scroll deck.
 * First page stays fixed behind; pages 2+ float cleanly with side margins and rounded corners
 * over the fixed hero with cascading sticky top offsets so each stacked edge stays visible.
 */
export default function StackPage({
  id,
  index = 1,
  total = 5,
  className = '',
  children,
}) {
  const zIndex = 10 + index * 10;
  // Cascading sticky top offsets (px) so stacked sheet edges peek cleanly like physical tabs
  const stickyTopPx = 76 + Math.min(index - 1, 4) * 12;

  return (
    <div className="px-3 sm:px-6 lg:px-10">
      <section
        id={id}
        data-stack-page={index}
        style={{ zIndex, '--stack-top': `${stickyTopPx}px` }}
        className={`stack-sheet relative mx-auto mb-10 flex w-full max-w-[1300px] flex-col justify-center rounded-[1.75rem] border border-white/40 shadow-[0_24px_60px_-15px_rgba(2,6,23,0.45)] sm:mb-16 sm:rounded-[2.5rem] md:sticky md:top-[var(--stack-top)] ${className}`}
      >
        {/* Subtle physical page-edge pill on stacked sheets */}
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto mt-3.5 hidden h-1 w-14 rounded-full bg-current opacity-15 md:block"
        />

        {/* Content wrapper */}
        <div className="relative flex flex-1 flex-col justify-center">{children}</div>

        {/* Subtle chapter page badge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 right-5 hidden rounded-full border border-current/20 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-widest opacity-45 lg:block"
        >
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </div>
      </section>
    </div>
  );
}
