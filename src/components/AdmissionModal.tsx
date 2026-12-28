import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Languages,
  Loader2,
  MessageSquare,
  Palette,
  Phone,
  Search,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { Course, PublicGroup } from '../types/campus';

interface AdmissionModalProps {
  open: boolean;
  courses: Course[];
  groups?: PublicGroup[];
  initialCourseId?: string;
  onClose: () => void;
}

interface StatusItem {
  id: string;
  fullName: string;
  courseTitle: string;
  preferredSchedule: string;
  status: 'Kutilmoqda' | "Ko'rib chiqilmoqda" | 'Tasdiqlangan' | 'Rad etilgan';
  reviewNote: string;
  createdAt: string;
}

function getCourseCardIcon(course: Course) {
  const key = `${course.id} ${course.slug} ${course.category} ${course.title}`.toLowerCase();
  if (key.includes('robo')) return <Bot className="h-4 w-4 shrink-0" />;
  if (key.includes('ai') || key.includes('intellekt')) return <Cpu className="h-4 w-4 shrink-0" />;
  if (key.includes('grafik') || key.includes('dizayn')) return <Palette className="h-4 w-4 shrink-0" />;
  if (key.includes('english') || key.includes('ingliz')) return <Languages className="h-4 w-4 shrink-0" />;
  return <Code2 className="h-4 w-4 shrink-0" />;
}

export const AdmissionModal: React.FC<AdmissionModalProps> = ({
  open,
  courses,
  groups = [],
  initialCourseId,
  onClose,
}) => {
  const [tab, setTab] = useState<'apply' | 'status'>('apply');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [age, setAge] = useState('');
  const [courseId, setCourseId] = useState(initialCourseId || courses[0]?.id || '');
  const [groupId, setGroupId] = useState('');
  const [preferredSchedule, setPreferredSchedule] = useState('Ertalabki (08:00 – 12:00)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [checkQuery, setCheckQuery] = useState('');
  const [statusItems, setStatusItems] = useState<StatusItem[] | null>(null);
  const [checking, setChecking] = useState(false);

  const courseGroups = useMemo(
    () => groups.filter((g) => g.courseId === courseId),
    [groups, courseId],
  );

  useEffect(() => {
    if (!open) {
      setError(null);
      setSubmittedId(null);
      setTab('apply');
      return;
    }
    setError(null);
    if (initialCourseId) {
      setCourseId(initialCourseId);
    } else if (courses.length > 0 && !courses.some((c) => c.id === courseId)) {
      setCourseId(courses[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialCourseId, courses]);

  useEffect(() => {
    if (courseGroups.length > 0 && !courseGroups.some((g) => g.id === groupId)) {
      setGroupId(courseGroups[0].id);
    } else if (courseGroups.length === 0 && groupId) {
      setGroupId('');
    }
  }, [courseGroups, groupId]);

  if (!open) return null;

  const selectedCourse = courses.find((c) => c.id === courseId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const effectiveCourseId = courseId || courses[0]?.id || '';
    if (!effectiveCourseId) {
      setError('Iltimos, kursni tanlang.');
      return;
    }
    if (fullName.trim().length < 3) {
      setError('Iltimos, ism va familiyangizni to‘liq kiriting.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setError('Iltimos, to‘g‘ri telefon raqamini kiriting (kamida 9 ta raqam).');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const data = await apiRequest<{ application: { id: string } }>('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          age: age ? Number(age) : undefined,
          courseId: effectiveCourseId,
          groupId: groupId || undefined,
          preferredSchedule,
          notes: notes.trim(),
        }),
      });
      setSubmittedId(data.application.id);
      setCheckQuery(phone.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ariza yuborishda xatolik.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setChecking(true);
    try {
      const data = await apiRequest<{ applications: StatusItem[] }>(
        `/api/applications/status?query=${encodeURIComponent(checkQuery.trim())}`,
      );
      setStatusItems(data.applications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tekshirishda xatolik.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#020612]/80 p-3 sm:p-4 backdrop-blur-md">
      <div className="relative my-6 w-full max-w-2xl overflow-hidden rounded-3xl border border-[#1677FF]/40 bg-[#050E22] p-5 sm:p-7 text-white shadow-[0_28px_80px_-20px_rgba(22,119,255,0.45),0_0_40px_-14px_rgba(124,58,237,0.32)]">
        {/* Subtle top gradient hairline */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#1677FF] via-[#00E5FF] to-[#8B5CF6]" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#00E5FF]">
              <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
              CAMPUS AYTI ACADEMY · Ro‘yxatdan o‘tish
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Kursga yozilish
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-300">
              Email shart emas — telefon raqamingiz va kursni tanlang, jamoamiz tez orada bog‘lanadi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:border-[#00E5FF]/50 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[#1677FF]/25 bg-[#030916] p-1">
          <button
            type="button"
            onClick={() => {
              setTab('apply');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
              tab === 'apply'
                ? 'bg-gradient-to-r from-[#1677FF] to-[#00B4FF] text-white shadow-[0_0_18px_-4px_rgba(0,229,255,0.6)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Ariza topshirish
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('status');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
              tab === 'status'
                ? 'bg-gradient-to-r from-[#1677FF] to-[#00B4FF] text-white shadow-[0_0_18px_-4px_rgba(0,229,255,0.6)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Ariza holatini tekshirish
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/50 p-3 text-xs sm:text-sm text-red-200">
            {error}
          </div>
        )}

        {tab === 'apply' ? (
          submittedId ? (
            <div className="mt-6 rounded-2xl border border-[#00E5FF]/40 bg-[#030916]/90 p-7 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1677FF]/25 via-[#00E5FF]/20 to-[#7C3AED]/25 border border-[#00E5FF]/50 shadow-[0_0_28px_-6px_rgba(0,229,255,0.55)]">
                <CheckCircle2 className="h-8 w-8 text-[#00E5FF]" />
              </div>
              <h3 className="mt-4 font-display text-lg sm:text-xl font-extrabold text-white">
                Arizangiz muvaffaqiyatli yuborildi!
              </h3>
              <p className="mt-2 mx-auto max-w-md text-sm leading-relaxed text-slate-300">
                Arizangiz muvaffaqiyatli yuborildi! CAMPUS AYTI ACADEMY jamoasi tez orada siz bilan bog‘lanadi.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#1677FF]/35 bg-[#071329] px-4 py-2 text-xs text-slate-300">
                <span>Ariza raqamingiz:</span>
                <span className="font-mono font-bold text-[#00E5FF]">{submittedId}</span>
              </div>
              {selectedCourse && (
                <p className="mt-2 text-xs text-slate-400">
                  Tanlangan kurs: <span className="font-semibold text-slate-200">{selectedCourse.title}</span>
                </p>
              )}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setTab('status')}
                  className="rounded-xl bg-gradient-to-r from-[#1677FF] to-[#00B4FF] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 transition-all"
                >
                  Holatni tekshirish
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedId(null);
                    setFullName('');
                    setAge('');
                    setNotes('');
                    onClose();
                  }}
                  className="rounded-xl border border-[#1677FF]/40 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-[#00E5FF]/60 transition-colors"
                >
                  Yopish
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {/* Name & Phone */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-200">
                    Ism va familiya *
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#00E5FF]/80" />
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Masalan: Jasurbek Alimov"
                      className="w-full rounded-xl border border-[#1677FF]/35 bg-[#030916] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/20 transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-200">
                    Telefon raqami *
                  </label>
                  <div className="relative mt-1.5">
                    <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#00E5FF]/80" />
                    <input
                      type="tel"
                      required
                      minLength={7}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+998 93 263 34 56"
                      className="w-full rounded-xl border border-[#1677FF]/35 bg-[#030916] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/20 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Professional Course Selection Cards */}
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2">
                  Kurs tanlang *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52 overflow-y-auto pr-1">
                  {courses.map((c) => {
                    const active = c.id === courseId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCourseId(c.id)}
                        className={`group relative flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                          active
                            ? 'border-[#00E5FF] bg-gradient-to-br from-[#0A2248] to-[#17123B] shadow-[0_0_20px_-8px_rgba(0,229,255,0.6)]'
                            : 'border-[#1677FF]/25 bg-[#030916] hover:border-[#1677FF]/60 hover:bg-[#071329]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                            active
                              ? 'border-[#00E5FF]/60 bg-[#00E5FF]/15 text-[#00E5FF]'
                              : 'border-[#1677FF]/30 bg-[#071329] text-slate-300 group-hover:text-[#00E5FF]'
                          }`}
                        >
                          {getCourseCardIcon(c)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-white">
                              {c.title}
                            </span>
                            {active && (
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#00E5FF] text-[#040B1A]">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-400">
                            <span>{c.duration}</span>
                            {c.priceLabel && (
                              <>
                                <span>·</span>
                                <span className="font-semibold text-[#00E5FF]/90">
                                  {c.priceLabel}
                                </span>
                              </>
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Group (when available) + Schedule + Age */}
              <div className={`grid gap-4 ${courseGroups.length > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                {courseGroups.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-200">
                      Guruh (mavjud)
                    </label>
                    <div className="relative mt-1.5">
                      <Users className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#A78BFA]" />
                      <select
                        value={groupId}
                        onChange={(e) => setGroupId(e.target.value)}
                        className="w-full rounded-xl border border-[#1677FF]/35 bg-[#030916] py-2.5 pl-9 pr-3 text-xs sm:text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                      >
                        {courseGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-200">
                    Qulay dars vaqti
                  </label>
                  <div className="relative mt-1.5">
                    <Clock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                    <select
                      value={preferredSchedule}
                      onChange={(e) => setPreferredSchedule(e.target.value)}
                      className="w-full rounded-xl border border-[#1677FF]/35 bg-[#030916] py-2.5 pl-9 pr-3 text-xs sm:text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                    >
                      <option>Ertalabki (08:00 – 12:00)</option>
                      <option>Tushki (13:00 – 16:00)</option>
                      <option>Kechki (16:00 – 19:00)</option>
                      <option>Dam olish kunlari</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200">
                    Yoshingiz (ixtiyoriy)
                  </label>
                  <div className="relative mt-1.5">
                    <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                    <input
                      type="number"
                      min={6}
                      max={90}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Masalan: 17"
                      className="w-full rounded-xl border border-[#1677FF]/35 bg-[#030916] py-2.5 pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Qo‘shimcha xabar (ixtiyoriy)
                </label>
                <div className="relative mt-1.5">
                  <MessageSquare className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Savollaringiz yoki maqsadlaringiz..."
                    className="w-full rounded-xl border border-[#1677FF]/35 bg-[#030916] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1677FF] via-[#00A8FF] to-[#7C3AED] py-3 text-sm font-bold text-white shadow-[0_0_28px_-6px_rgba(22,119,255,0.8)] hover:brightness-110 disabled:opacity-60 transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Yuborilmoqda...
                  </>
                ) : (
                  'Arizani yuborish'
                )}
              </button>
            </form>
          )
        ) : (
          <div className="mt-5 space-y-4">
            <form onSubmit={handleCheckStatus} className="flex flex-wrap sm:flex-nowrap gap-2">
              <div className="relative min-w-0 flex-1">
                <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#00E5FF]/80" />
                <input
                  type="tel"
                  required
                  value={checkQuery}
                  onChange={(e) => setCheckQuery(e.target.value)}
                  placeholder="Telefon raqamingiz (+998...)"
                  className="w-full rounded-xl border border-[#1677FF]/35 bg-[#030916] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={checking}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1677FF] to-[#00B4FF] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 transition-all w-full sm:w-auto"
              >
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Tekshirish
              </button>
            </form>

            {statusItems && statusItems.length === 0 && (
              <p className="rounded-xl border border-[#1677FF]/25 bg-[#030916] p-4 text-center text-sm text-slate-400">
                Ushbu telefon raqami bo‘yicha arizalar topilmadi.
              </p>
            )}

            {statusItems && statusItems.length > 0 && (
              <div className="space-y-3">
                {statusItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#1677FF]/30 bg-[#030916] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{item.courseTitle}</span>
                      <span
                        className={`text-xs font-semibold ${
                          item.status === 'Tasdiqlangan'
                            ? 'text-emerald-400'
                            : item.status === 'Rad etilgan'
                              ? 'text-red-400'
                              : item.status === "Ko'rib chiqilmoqda"
                                ? 'text-[#00E5FF]'
                                : 'text-amber-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {item.fullName} · {item.preferredSchedule} · {item.createdAt.slice(0, 10)}
                    </p>
                    {item.reviewNote && (
                      <p className="mt-2 text-xs text-slate-300">Izoh: {item.reviewNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
