import React, { useEffect, useState } from 'react';

const SPLASH_SESSION_KEY = 'campus_pwa_splash_seen';

export const SplashScreen: React.FC = () => {
  const [phase, setPhase] = useState<'hidden' | 'visible' | 'fading'>('hidden');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1';
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen && !isStandalone) {
      return;
    }

    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage failures in private browsing mode
    }

    setPhase('visible');

    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, 680);

    const hideTimer = window.setTimeout(() => {
      setPhase('hidden');
    }, 1050);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === 'hidden') return null;

  return (
    <div
      role="status"
      aria-label="CAMPUS AYTI ACADEMY yuklanmoqda"
      onClick={() => setPhase('hidden')}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050B18] text-white transition-opacity duration-350 select-none ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 cyber-grid-bg opacity-65" />
      <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-[#1677FF]/20 blur-3xl" />
      <div className="pointer-events-none absolute h-52 w-52 rounded-full bg-[#00E5FF]/15 blur-2xl" />

      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-[#00E5FF]/50 bg-white p-1.5 shadow-[0_0_40px_rgba(0,229,255,0.35)]">
          <img
            src="/pwa-512x512.png"
            alt="CAMPUS AYTI ACADEMY"
            className="h-20 w-20 rounded-2xl object-contain"
          />
        </div>

        <h2 className="mt-6 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          CAMPUS{' '}
          <span className="bg-gradient-to-r from-[#38BDF8] via-[#00E5FF] to-[#1677FF] bg-clip-text text-transparent">
            AYTI ACADEMY
          </span>
        </h2>

        <p className="mt-2 max-w-xs text-xs sm:text-sm font-medium text-slate-300">
          Kelajak texnologiyalari shu yerdan boshlanadi
        </p>

        <div className="mt-7 h-1.5 w-44 overflow-hidden rounded-full bg-[#0D2144] border border-[#1677FF]/30">
          <div className="h-full w-full origin-left animate-[campusSplashBar_0.75s_ease-out_forwards] rounded-full bg-gradient-to-r from-[#1677FF] via-[#00E5FF] to-[#38BDF8]" />
        </div>
      </div>
    </div>
  );
};
