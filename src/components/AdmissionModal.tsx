import React, { useEffect, useState } from 'react';
import { CheckCircle2, Search, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { Course } from '../types/campus';

interface AdmissionModalProps {
  open: boolean;
  courses: Course[];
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

export const AdmissionModal: React.FC<AdmissionModalProps> = ({
  open,
  courses,
  initialCourseId,
  onClose,
}) => {
  const [tab, setTab] = useState<'apply' | 'status'>('apply');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [age, setAge] = useState('');
  const [email, setEmail] = useState('');
  const [courseId, setCourseId] = useState(initialCourseId || courses[0]?.id || '');
  const [preferredSchedule, setPreferredSchedule] = useState('Ertalabki (09:00 – 12:00)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [checkQuery, setCheckQuery] = useState('');
  const [statusItems, setStatusItems] = useState<StatusItem[] | null>(null);
  const [checking, setChecking] = useState(false);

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

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const effectiveCourseId = courseId || courses[0]?.id || '';
    if (!effectiveCourseId) {
      setError("Iltimos, kursni tanlang.");
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setError("Iltimos, to‘g‘ri telefon raqamini kiriting (kamida 9 ta raqam).");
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
          email: email.trim() || undefined,
          courseId: effectiveCourseId,
          preferredSchedule,
          notes: notes.trim(),
        }),
      });
      setSubmittedId(data.application.id);
      setCheckQuery(phone.trim() || email.trim());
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
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="my-8 w-full max-w-xl rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329] p-6 shadow-2xl cyber-glow-border">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
              CAMPUS AYTI ACADEMY · Kursga ro‘yxatdan o‘tish
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
              Kursga yozilish formasi
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Ma’lumotlaringizni qoldiring — qabul bo‘limimiz tez orada bog‘lanadi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#050B18] dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex gap-1 rounded-lg bg-slate-100 dark:bg-[#050B18] p-1 border border-transparent dark:border-[#1677FF]/25">
          <button
            type="button"
            onClick={() => {
              setTab('apply');
              setError(null);
            }}
            className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'apply'
                ? 'bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
            className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'status'
                ? 'bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Ariza holatini tekshirish
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {tab === 'apply' ? (
          submittedId ? (
            <div className="mt-6 rounded-xl border border-emerald-200 dark:border-[#00E5FF]/40 bg-emerald-50/70 dark:bg-[#050B18]/90 p-6 text-center">
              <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600 dark:text-[#00E5FF]" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                Arizangiz muvaffaqiyatli yuborildi!
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Ariza raqamingiz: <span className="font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF]">{submittedId}</span>. Administratorlarimiz arizangizni ko‘rib chiqib, telefon raqamingiz orqali bog‘lanishadi.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setTab('status')}
                  className="rounded-lg bg-[#1677FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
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
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Yopish
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    To‘liq ism-familiya *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Masalan: Jasur Aliyev"
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Telefon raqam *
                  </label>
                  <input
                    type="tel"
                    required
                    minLength={7}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+998 93 263 34 56"
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Tanlangan kurs *
                  </label>
                  <select
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Yoshingiz *
                  </label>
                  <input
                    type="number"
                    required
                    min={6}
                    max={90}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Masalan: 17"
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Qulay dars vaqti *
                  </label>
                  <select
                    value={preferredSchedule}
                    onChange={(e) => setPreferredSchedule(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  >
                    <option>Ertalabki (09:00 – 12:00)</option>
                    <option>Tushki (14:00 – 17:00)</option>
                    <option>Kechki (18:30 – 21:00)</option>
                    <option>Dam olish kunlari</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Email manzil (ixtiyoriy)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ism@example.uz"
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Qo‘shimcha xabar
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Savollaringiz, maqsadlaringiz yoki boshlang'ich tayyorgarlik darajangiz..."
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Yuborilmoqda...' : 'Arizani yuborish'}
              </button>
            </form>
          )
        ) : (
          <div className="mt-5 space-y-4">
            <form onSubmit={handleCheckStatus} className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="text"
                required
                value={checkQuery}
                onChange={(e) => setCheckQuery(e.target.value)}
                placeholder="Telefon raqam (+998...) yoki email kiriting"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={checking}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors w-full sm:w-auto"
              >
                <Search className="h-4 w-4" />
                Tekshirish
              </button>
            </form>

            {statusItems && statusItems.length === 0 && (
              <p className="rounded-lg border border-slate-200 dark:border-[#1677FF]/25 p-4 text-center text-sm text-slate-600 dark:text-slate-400">
                Ushbu ma’lumot bo‘yicha arizalar topilmadi.
              </p>
            )}

            {statusItems && statusItems.length > 0 && (
              <div className="space-y-3">
                {statusItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {item.courseTitle}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          item.status === 'Tasdiqlangan'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.status === 'Rad etilgan'
                              ? 'text-red-600 dark:text-red-400'
                              : item.status === "Ko'rib chiqilmoqda"
                                ? 'text-[#1677FF] dark:text-[#00E5FF]'
                                : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.fullName} · {item.preferredSchedule} · {item.createdAt.slice(0, 10)}
                    </p>
                    {item.reviewNote && (
                      <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
                        Izoh: {item.reviewNote}
                      </p>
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
