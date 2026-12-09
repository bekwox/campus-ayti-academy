import React, { useId } from 'react';
import type { Course } from '../types/campus';

export const UkFlagBadge: React.FC<{ className?: string }> = ({ className = 'h-6 w-9' }) => {
  const clipId = useId();
  return (
    <svg viewBox="0 0 60 36" className={`rounded shadow-xs shrink-0 ${className}`} aria-hidden="true">
      <clipPath id={clipId}>
        <rect width="60" height="36" rx="3" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect width="60" height="36" fill="#012169" />
        <path d="M0,0 L60,36 M60,0 L0,36" stroke="#FFFFFF" strokeWidth="7" />
        <path d="M0,0 L60,36 M60,0 L0,36" stroke="#C8102E" strokeWidth="3.2" />
        <path d="M30,0 V36 M0,18 H60" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M30,0 V36 M0,18 H60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
};

export const PosterTileIllustration: React.FC<{
  kind: 'robotics' | 'ai' | 'design' | 'coding';
}> = ({ kind }) => {
  const gradId = useId();
  if (kind === 'robotics') {
    const robGradId = `rob-${gradId}`;
    return (
      <svg viewBox="0 0 100 72" className="h-14 w-20" aria-hidden="true">
        <defs>
          <linearGradient id={robGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#BAE6FD" />
          </linearGradient>
        </defs>
        <line x1="50" y1="6" x2="50" y2="14" stroke="#0284C7" strokeWidth="2.5" />
        <circle cx="50" cy="5" r="3" fill="#00E5FF" />
        <rect x="30" y="13" width="40" height="26" rx="10" fill={`url(#${robGradId})`} stroke="#38BDF8" strokeWidth="2" />
        <rect x="36" y="20" width="28" height="12" rx="5" fill="#071329" />
        <circle cx="43" cy="26" r="3" fill="#00E5FF" />
        <circle cx="57" cy="26" r="3" fill="#00E5FF" />
        <rect x="34" y="42" width="32" height="22" rx="8" fill={`url(#${robGradId})`} stroke="#38BDF8" strokeWidth="2" />
        <circle cx="50" cy="53" r="5" fill="#1677FF" />
        <rect x="22" y="44" width="9" height="16" rx="4" fill="#38BDF8" />
        <rect x="69" y="44" width="9" height="16" rx="4" fill="#38BDF8" />
      </svg>
    );
  }
  if (kind === 'ai') {
    const aiGradId = `ai-${gradId}`;
    return (
      <svg viewBox="0 0 100 72" className="h-14 w-20" aria-hidden="true">
        <defs>
          <radialGradient id={aiGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#1677FF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="10" y="6" width="80" height="60" rx="12" fill="#1D4ED8" />
        <circle cx="50" cy="36" r="26" fill={`url(#${aiGradId})`} opacity="0.45" />
        <path
          d="M50 14 L55 31 L72 36 L55 41 L50 58 L45 41 L28 36 L45 31 Z"
          fill="#E0F2FE"
        />
        <path
          d="M72 15 L74 21 L80 23 L74 25 L72 31 L70 25 L64 23 L70 21 Z"
          fill="#00E5FF"
        />
        <circle cx="30" cy="21" r="2.2" fill="#93C5FD" />
      </svg>
    );
  }
  if (kind === 'design') {
    return (
      <svg viewBox="0 0 100 72" className="h-14 w-20" aria-hidden="true">
        <rect x="16" y="14" width="66" height="44" rx="7" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
        <rect x="28" y="20" width="48" height="32" rx="4" fill="#0EA5E9" opacity="0.25" />
        <circle cx="48" cy="36" r="9" fill="#38BDF8" opacity="0.85" />
        <path d="M54 44 L76 16 L81 20 L59 48 Z" fill="#FACC15" />
        <circle cx="22" cy="25" r="2" fill="#38BDF8" />
        <circle cx="22" cy="33" r="2" fill="#38BDF8" />
        <circle cx="22" cy="41" r="2" fill="#38BDF8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 72" className="h-14 w-20" aria-hidden="true">
      <rect x="14" y="12" width="72" height="48" rx="8" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="2" />
      <rect x="14" y="12" width="72" height="12" rx="6" fill="#2563EB" />
      <circle cx="23" cy="18" r="2" fill="#F87171" />
      <circle cx="30" cy="18" r="2" fill="#FACC15" />
      <circle cx="37" cy="18" r="2" fill="#4ADE80" />
      <text
        x="50"
        y="46"
        textAnchor="middle"
        fill="#00E5FF"
        fontSize="20"
        fontWeight="700"
        fontFamily="monospace"
      >
        &lt;/&gt;
      </text>
    </svg>
  );
};

export const CyberCourseArtwork: React.FC<{ course: Course }> = ({ course }) => {
  const key = `${course.id} ${course.slug} ${course.category} ${course.title}`.toLowerCase();

  if (key.includes('robo')) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#061838] via-[#082454] to-[#040B1A]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(0,229,255,0.32),transparent_65%)]" />
        <svg viewBox="0 0 220 140" className="relative h-full w-full p-3" aria-hidden="true">
          <rect x="82" y="16" width="56" height="44" rx="16" fill="#0B2447" stroke="#00E5FF" strokeWidth="2.5" />
          <line x1="110" y1="6" x2="110" y2="16" stroke="#00E5FF" strokeWidth="2.5" />
          <circle cx="110" cy="6" r="4" fill="#38BDF8" />
          <rect x="92" y="28" width="36" height="18" rx="7" fill="#040B1A" stroke="#1677FF" strokeWidth="1.5" />
          <circle cx="102" cy="37" r="4" fill="#00E5FF" />
          <circle cx="118" cy="37" r="4" fill="#00E5FF" />
          <rect x="74" y="66" width="72" height="54" rx="14" fill="#0B2447" stroke="#38BDF8" strokeWidth="2.5" />
          <circle cx="110" cy="92" r="11" fill="#040B1A" stroke="#00E5FF" strokeWidth="2" />
          <circle cx="110" cy="92" r="5" fill="#00E5FF" />
          <rect x="50" y="72" width="18" height="40" rx="8" fill="#1677FF" opacity="0.85" />
          <rect x="152" y="72" width="18" height="40" rx="8" fill="#1677FF" opacity="0.85" />
        </svg>
      </div>
    );
  }

  if (key.includes('ai') || key.includes('intellekt')) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#061838] via-[#0B2A63] to-[#040B1A]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(0,229,255,0.45),transparent_62%)]" />
        <svg viewBox="0 0 220 140" className="relative h-full w-full p-3" aria-hidden="true">
          <g stroke="#00E5FF" strokeWidth="2" fill="none">
            <path d="M110 24 C82 24 64 42 64 66 C64 88 80 106 104 108 L104 32" />
            <path d="M110 24 C138 24 156 42 156 66 C156 88 140 106 116 108 L116 32" />
            <path d="M74 54 Q92 48 104 58" />
            <path d="M72 78 Q90 72 104 82" />
            <path d="M146 54 Q128 48 116 58" />
            <path d="M148 78 Q130 72 116 82" />
            <line x1="34" y1="68" x2="64" y2="68" stroke="#1677FF" />
            <line x1="156" y1="68" x2="186" y2="68" stroke="#1677FF" />
          </g>
          <circle cx="88" cy="54" r="3.5" fill="#FFFFFF" />
          <circle cx="132" cy="54" r="3.5" fill="#FFFFFF" />
          <circle cx="86" cy="80" r="3.5" fill="#00E5FF" />
          <circle cx="134" cy="80" r="3.5" fill="#00E5FF" />
          <circle cx="34" cy="68" r="3" fill="#00E5FF" />
          <circle cx="186" cy="68" r="3" fill="#00E5FF" />
        </svg>
      </div>
    );
  }

  if (key.includes('grafik') || key.includes('dizayn')) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#0A1638] via-[#1B255E] to-[#071329]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_55%_45%,rgba(56,189,248,0.35),transparent_65%)]" />
        <svg viewBox="0 0 220 140" className="relative h-full w-full p-3" aria-hidden="true">
          <rect x="44" y="22" width="128" height="92" rx="12" fill="#071329" stroke="#38BDF8" strokeWidth="2.5" />
          <rect x="54" y="32" width="108" height="72" rx="6" fill="#0B224B" />
          <circle cx="96" cy="68" r="22" fill="#1677FF" opacity="0.65" />
          <circle cx="118" cy="62" r="16" fill="#00E5FF" opacity="0.7" />
          <path d="M126 88 L174 26 L183 33 L135 95 Z" fill="#FACC15" />
          <polygon points="126,88 135,95 121,100" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  if (key.includes('english') || key.includes('ingliz')) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#071B3E] via-[#0B2A5E] to-[#040B1A]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.28),transparent_65%)]" />
        <div className="relative flex flex-col items-center gap-2">
          <UkFlagBadge className="h-20 w-32 border border-[#00E5FF]/50 shadow-[0_0_24px_rgba(0,229,255,0.35)]" />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#00E5FF]">
            SPEAKING · IT ENGLISH
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#061636] via-[#0A2250] to-[#040B1A]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(22,119,255,0.45),transparent_65%)]" />
      <svg viewBox="0 0 220 140" className="relative h-full w-full p-3" aria-hidden="true">
        <rect x="38" y="20" width="144" height="98" rx="12" fill="#071329" stroke="#00E5FF" strokeWidth="2.5" />
        <rect x="38" y="20" width="144" height="22" rx="10" fill="#0E2954" />
        <circle cx="54" cy="31" r="3.5" fill="#F87171" />
        <circle cx="67" cy="31" r="3.5" fill="#FACC15" />
        <circle cx="80" cy="31" r="3.5" fill="#4ADE80" />
        <text
          x="110"
          y="85"
          textAnchor="middle"
          fill="#00E5FF"
          fontSize="36"
          fontWeight="800"
          fontFamily="monospace"
        >
          &lt;/&gt;
        </text>
      </svg>
    </div>
  );
};
