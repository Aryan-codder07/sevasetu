import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Dual-signature route transitions:
 * - Services & Auth pages → 3D Perspective Flip (animate-3d-flip-in)
 * - Contact, Home & Dashboards → Circle Iris Expand (animate-circle-iris-in)
 * Cleans up classes after animation so position:sticky decks (HomePage) never break.
 */
const pickTransitionClass = (pathname) => {
  if (
    pathname.startsWith('/services') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/forgot-password')
  ) {
    return 'animate-3d-flip-in';
  }
  return 'animate-circle-iris-in';
};

export default function PageTransition({ children }) {
  const location = useLocation();
  const contentRef = useRef(null);
  const isFirstMount = useRef(true);
  const [laserKey, setLaserKey] = useState(0);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return undefined;
    }

    window.scrollTo({ top: 0, behavior: 'auto' });

    const el = contentRef.current;
    const nextClass = pickTransitionClass(location.pathname);

    if (el) {
      el.classList.remove('animate-3d-flip-in', 'animate-circle-iris-in');
      // Force reflow so the selected transition replays cleanly on every route switch
      void el.offsetWidth;
      el.classList.add(nextClass);
    }

    setLaserKey((k) => k + 1);
    const timer = setTimeout(() => {
      if (el) el.classList.remove('animate-3d-flip-in', 'animate-circle-iris-in');
      setLaserKey(0);
    }, 760);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <>
      {laserKey > 0 && (
        <div
          key={`laser-${laserKey}`}
          aria-hidden="true"
          className="animate-route-laser pointer-events-none fixed left-0 top-16 z-[100] h-[3px] w-full bg-gradient-to-r from-teal-400 via-amber-400 to-teal-300 shadow-[0_0_12px_rgba(251,191,36,0.85)]"
        />
      )}

      <div ref={contentRef}>{children}</div>
    </>
  );
}
