import React from 'react';
import { motion } from 'motion/react';
import {
  Clock,
  Compass,
  Cpu,
  Lightbulb,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type { LeadershipMember } from '../types/campus';
import { sanitizeUrl } from '../utils/sanitize';

interface LeadershipSectionProps {
  members: LeadershipMember[];
}

function getFocusIcon(label: string, idx: number) {
  const lower = label.toLowerCase();
  if (lower.includes('ai') || lower.includes('intellekt')) {
    return <Cpu className="h-4 w-4 shrink-0 text-[#00E5FF]" />;
  }
  if (lower.includes('innovat') || lower.includes('ta’lim') || lower.includes("ta'lim")) {
    return <Lightbulb className="h-4 w-4 shrink-0 text-[#A78BFA]" />;
  }
  if (lower.includes('yosh') || lower.includes('yo‘nalt') || lower.includes("yo'nalt")) {
    return <Compass className="h-4 w-4 shrink-0 text-[#38BDF8]" />;
  }
  const fallbacks = [
    <Lightbulb key="a" className="h-4 w-4 shrink-0 text-[#A78BFA]" />,
    <Cpu key="b" className="h-4 w-4 shrink-0 text-[#00E5FF]" />,
    <Compass key="c" className="h-4 w-4 shrink-0 text-[#38BDF8]" />,
  ];
  return fallbacks[idx % fallbacks.length];
}

export const LeadershipSection: React.FC<LeadershipSectionProps> = ({ members }) => {
  if (!Array.isArray(members) || members.length === 0) return null;

  return (
    <section
      id="rahbariyat"
      className="relative overflow-hidden border-y border-[#1677FF]/25 bg-[#040B1A] text-white"
    >
      {/* Subtle electric blue & violet ambient atmosphere */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-28 left-1/4 h-80 w-80 rounded-full bg-[#1677FF]/18 blur-3xl" />
        <div className="absolute -bottom-28 right-1/4 h-80 w-80 rounded-full bg-[#7C3AED]/16 blur-3xl" />
        <div className="absolute inset-0 cyber-grid-bg opacity-45" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-16 lg:py-22">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#00E5FF]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#A78BFA]" />
            Akademiya yetakchilari
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Rahbariyatimiz
          </h2>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-300">
            CAMPUS AYTI ACADEMY rivojlanishi va yoshlarning zamonaviy IT ta’limini yo‘lga qo‘yish ortidagi rahbariyat vakillari.
          </p>
        </motion.div>

        <div
          className={`mt-12 grid gap-7 ${
            members.length === 1
              ? 'mx-auto max-w-xl grid-cols-1'
              : members.length === 2
                ? 'mx-auto max-w-5xl grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {members.map((member, index) => {
            const safePhoto = sanitizeUrl(member.photoUrl, '');
            const safeTelegramUrl = sanitizeUrl(member.telegramUrl, '');
            const hasRole = Boolean(member.role && member.role.trim());
            const hasDesc = Boolean(member.description && member.description.trim());
            const hasAreas = Array.isArray(member.focusAreas) && member.focusAreas.length > 0;
            const hasHours = Boolean(member.workingHours && member.workingHours.trim());
            const hasTelegram = Boolean(safeTelegramUrl);
            const hasExtraDetails = hasRole || hasDesc || hasAreas || hasHours || hasTelegram;

            return (
              <motion.article
                key={member.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.55, delay: Math.min(index * 0.1, 0.3), ease: 'easeOut' }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-[#1677FF]/30 bg-[#071329]/80 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#00E5FF]/65 hover:shadow-[0_24px_60px_-18px_rgba(22,119,255,0.45),0_0_32px_-12px_rgba(124,58,237,0.38)]"
              >
                {/* Top gradient accent hairline */}
                <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] bg-gradient-to-r from-[#1677FF] via-[#00E5FF] to-[#8B5CF6] opacity-80 transition-opacity duration-300 group-hover:opacity-100" />

                {/* Large, natural portrait frame (no cropping faces, no AI alterations) */}
                <div className="relative aspect-[4/4] sm:aspect-[5/4] w-full overflow-hidden bg-[#030712]">
                  {safePhoto ? (
                    <img
                      src={safePhoto}
                      alt={member.fullName}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#071329] via-[#0C1D42] to-[#1E1B4B]">
                      <UserRound className="h-20 w-20 text-[#00E5FF]/60" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071329] via-[#071329]/15 to-transparent" />
                </div>

                {/* Member details */}
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                      {member.fullName}
                    </h3>

                    {hasRole && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold bg-gradient-to-r from-[#38BDF8] via-[#00E5FF] to-[#A78BFA] bg-clip-text text-transparent">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                        <span>{member.role}</span>
                      </p>
                    )}

                    {hasDesc && (
                      <p className="mt-4 text-sm leading-relaxed text-slate-300">
                        {member.description}
                      </p>
                    )}

                    {hasAreas && (
                      <ul className="mt-5 space-y-2.5 border-t border-[#1677FF]/20 pt-4">
                        {member.focusAreas.map((area, areaIdx) => (
                          <li
                            key={`${member.id}-area-${areaIdx}`}
                            className="flex items-center gap-3 rounded-xl border border-[#1677FF]/20 bg-[#050B18]/75 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-200 transition-colors duration-200 group-hover:border-[#00E5FF]/35"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B1C3D] border border-[#1677FF]/30">
                              {getFocusIcon(area, areaIdx)}
                            </span>
                            <span>{area}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {(hasHours || hasTelegram) && (
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1677FF]/25 pt-4">
                      {hasHours && (
                        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#A78BFA]/35 bg-[#1E1B4B]/60 text-[#A78BFA]">
                            <Clock className="h-4 w-4" />
                          </span>
                          <span className="flex flex-col leading-tight">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Ish vaqti
                            </span>
                            <span className="font-mono font-semibold text-white">
                              {member.workingHours}
                            </span>
                          </span>
                        </div>
                      )}

                      {hasTelegram && (
                        <a
                          href={safeTelegramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#1677FF] via-[#009DFF] to-[#7C3AED] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-[0_0_24px_-6px_rgba(22,119,255,0.75)] transition-all duration-200 hover:scale-[1.03] hover:brightness-110 active:scale-[0.99] whitespace-nowrap"
                        >
                          <Send className="h-4 w-4 shrink-0" />
                          <span>{member.telegramHandle?.trim() || 'Telegram'}</span>
                        </a>
                      )}
                    </div>
                  )}

                  {!hasExtraDetails && (
                    <div className="mt-4 h-px w-16 bg-gradient-to-r from-[#1677FF] via-[#00E5FF] to-[#8B5CF6] opacity-70" />
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
