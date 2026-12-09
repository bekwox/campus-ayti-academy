import React, { useState } from 'react';
import { CheckCircle2, Mail, MessageSquare, Phone, Send, User } from 'lucide-react';
import { apiRequest } from '../services/api';

const SUBJECT_OPTIONS = [
  "Kurslar bo'yicha maslahat",
  "Qabul va dars jadvali",
  "O'qituvchilar va dastur",
  "Hamkorlik / Boshqa murojaat",
];

export const ContactFormCard: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanName = fullName.trim();
    const digits = phone.replace(/\D/g, '');
    const cleanMsg = message.trim();

    if (cleanName.length < 3) {
      setError("Iltimos, ism-familiyangizni kiriting (kamida 3 ta belgi).");
      return;
    }
    if (digits.length < 9) {
      setError("Iltimos, to'g'ri telefon raqamingizni kiriting (kamida 9 ta raqam).");
      return;
    }
    if (cleanMsg.length < 10) {
      setError("Xabar matni kamida 10 ta belgidan iborat bo'lishi kerak.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ contactMessage: { id: string } }>('/api/contact-messages', {
        method: 'POST',
        body: JSON.stringify({
          fullName: cleanName,
          phone: phone.trim(),
          email: email.trim() || undefined,
          subject,
          message: cleanMsg,
        }),
      });
      setSubmittedId(res.contactMessage.id);
      setFullName('');
      setPhone('+998 ');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xabar yuborishda xatolik yuz berdi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/30 bg-white dark:bg-[#071329]/90 p-5 sm:p-6 cyber-glow-border">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
            Tezkor murojaat formasi
          </p>
          <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
            Bizga xabar qoldiring
          </h3>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] text-[#1677FF] dark:text-[#00E5FF]">
          <MessageSquare className="h-4 w-4" />
        </span>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {submittedId ? (
        <div className="mt-4 rounded-xl border border-emerald-200 dark:border-[#00E5FF]/35 bg-emerald-50/70 dark:bg-[#050B18] p-5 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-[#00E5FF]" />
          <h4 className="mt-2.5 font-display text-base font-bold text-slate-900 dark:text-white">
            Xabaringiz muvaffaqiyatli saqlandi!
          </h4>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
            Murojaat raqami: <span className="font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF]">{submittedId}</span>. Administratorlarimiz tez orada bog‘lanishadi.
          </p>
          <button
            type="button"
            onClick={() => setSubmittedId(null)}
            className="mt-4 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
          >
            Yana xabar yuborish
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Ism-familiya *
              </label>
              <div className="relative mt-1">
                <User className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  required
                  minLength={3}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ismingiz"
                  className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-8 pr-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Telefon raqam *
              </label>
              <div className="relative mt-1">
                <Phone className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 93 263 34 56"
                  className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-8 pr-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email (ixtiyoriy)
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ism@example.uz"
                  className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-8 pr-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Mavzu
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Xabar matni *
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Savol yoki murojaatingizni batafsil yozing..."
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1677FF] py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50 transition-colors"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Yuborilmoqda...' : 'Xabarni yuborish'}
          </button>
        </form>
      )}
    </div>
  );
};
