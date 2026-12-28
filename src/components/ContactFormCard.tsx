import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MessageSquare,
  Phone,
  Send,
  Tag,
  User,
} from 'lucide-react';
import { apiRequest } from '../services/api';

const TELEGRAM_USERNAME = 'Nursaid_inno';
const TELEGRAM_BASE_URL = `https://t.me/${TELEGRAM_USERNAME}`;

const SUBJECT_OPTIONS = [
  "Kurslar bo'yicha maslahat",
  "Qabul va dars jadvali",
  "O'qituvchilar va dastur",
  "Hamkorlik / Boshqa murojaat",
];

function formatUzPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  let local = digits;
  if (local.startsWith('998')) {
    local = local.slice(3);
  }
  local = local.slice(0, 9);

  const p1 = local.slice(0, 2);
  const p2 = local.slice(2, 5);
  const p3 = local.slice(5, 7);
  const p4 = local.slice(7, 9);

  let formatted = '+998';
  if (p1) formatted += ` ${p1}`;
  if (p2) formatted += ` ${p2}`;
  if (p3) formatted += ` ${p3}`;
  if (p4) formatted += ` ${p4}`;
  return formatted;
}

function getUzLocalDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('998') ? digits.slice(3) : digits;
}

function buildTelegramMessage(params: {
  fullName: string;
  phone: string;
  subject: string;
  message: string;
}): string {
  return [
    '🎓 CAMPUS AYTI ACADEMY — YANGI MUROJAAT',
    '',
    `👤 Ism-familiya: ${params.fullName}`,
    `📱 Telefon: ${params.phone}`,
    `📌 Mavzu: ${params.subject}`,
    '',
    '💬 Xabar:',
    params.message,
  ].join('\n');
}

interface PreparedTelegramSubmission {
  url: string;
  text: string;
  savedId?: string;
}

export const ContactFormCard: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998');
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [prepared, setPrepared] = useState<PreparedTelegramSubmission | null>(null);

  const handlePhoneChange = (value: string) => {
    setPhone(formatUzPhoneInput(value));
    if (error) setError(null);
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanName = fullName.trim();
    const localDigits = getUzLocalDigits(phone);
    const cleanMsg = message.trim();

    if (cleanName.length < 3) {
      setError("Iltimos, ism-familiyangizni to'liq kiriting (kamida 3 ta belgi).");
      return;
    }
    if (localDigits.length !== 9) {
      setError("Iltimos, telefon raqamingizni +998 formatida to'liq kiriting (9 ta raqam).");
      return;
    }
    if (cleanMsg.length < 10) {
      setError("Xabar matni kamida 10 ta belgidan iborat bo'lishi kerak.");
      return;
    }

    const normalizedPhone = formatUzPhoneInput(phone);
    const telegramText = buildTelegramMessage({
      fullName: cleanName,
      phone: normalizedPhone,
      subject,
      message: cleanMsg,
    });
    const telegramUrl = `${TELEGRAM_BASE_URL}?text=${encodeURIComponent(telegramText)}`;

    setError(null);
    setSubmitting(true);
    setCopied(false);
    setPrepared({ url: telegramUrl, text: telegramText });

    // Open @Nursaid_inno personal chat synchronously during the submit gesture
    try {
      window.open(telegramUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // Fallback link is always shown in the confirmation card below
    }

    setFullName('');
    setPhone('+998');
    setSubject(SUBJECT_OPTIONS[0]);
    setMessage('');

    // Save inquiry to Admin Panel Murojaatlar in background (non-blocking, no Telegram bot)
    apiRequest<{ contactMessage: { id: string } }>('/api/contact-messages', {
      method: 'POST',
      body: JSON.stringify({
        fullName: cleanName,
        phone: normalizedPhone,
        subject,
        message: cleanMsg,
      }),
    })
      .then((res) => {
        if (res?.contactMessage?.id) {
          setPrepared((prev) =>
            prev && prev.url === telegramUrl ? { ...prev, savedId: res.contactMessage.id } : prev,
          );
        }
      })
      .catch(() => {
        // Keep Telegram redirect flow working even if background save fails or is duplicate
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/30 bg-white dark:bg-[#071329]/95 p-5 sm:p-6 shadow-lg dark:shadow-[#00E5FF]/5 cyber-glow-border">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1677FF] dark:text-[#00E5FF]">
            Tezkor murojaat formasi
          </p>
          <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            Bizga xabar qoldiring
          </h3>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] text-[#1677FF] dark:text-[#00E5FF]">
          <MessageSquare className="h-5 w-5" />
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/40 p-3 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {prepared ? (
        <div className="mt-5 rounded-xl border border-emerald-200 dark:border-[#00E5FF]/35 bg-emerald-50/70 dark:bg-[#050B18] p-5 sm:p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-300/60 dark:border-[#00E5FF]/40 bg-white dark:bg-[#071329]">
            <CheckCircle2 className="h-7 w-7 text-emerald-600 dark:text-[#00E5FF]" />
          </div>
          <h4 className="mt-3 font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Xabaringiz Telegram uchun tayyorlandi!
          </h4>
          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
              @{TELEGRAM_USERNAME}
            </span>{' '}
            shaxsiy Telegram chati tayyor xabar matni bilan ochildi. Telegramda{' '}
            <strong>«Yuborish»</strong> tugmasini bosib murojaatingizni jo‘nating.
          </p>

          <a
            href={prepared.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1677FF] to-[#0099FF] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#1677FF]/25 hover:from-[#00E5FF] hover:to-[#1677FF] hover:text-[#050B18] transition-all"
          >
            <Send className="h-4 w-4" />
            Telegramda @{TELEGRAM_USERNAME} ga yuborish
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Agar Telegram avtomatik ochilmasa, yuqoridagi tugmani yoki{' '}
            <a
              href={TELEGRAM_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#1677FF] dark:text-[#00E5FF] underline underline-offset-2"
            >
              t.me/{TELEGRAM_USERNAME}
            </a>{' '}
            havolasini bosing.
          </p>

          <div className="mt-3 rounded-lg border border-slate-200 dark:border-[#1677FF]/25 bg-white/80 dark:bg-[#071329] p-3 text-left">
            <div className="flex items-center justify-between gap-2 pb-1.5">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Tayyorlangan xabar matni
              </span>
              <button
                type="button"
                onClick={() => handleCopyText(prepared.text)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-[#1677FF]/40 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Nusxalandi' : 'Nusxalash'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {prepared.text}
            </pre>
          </div>

          {prepared.savedId && (
            <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
              Murojaat raqami:{' '}
              <span className="font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                {prepared.savedId}
              </span>
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setPrepared(null);
              setCopied(false);
            }}
            className="mt-4 inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-[#1677FF]/45 px-5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00E5FF] hover:text-[#1677FF] dark:hover:text-[#00E5FF] transition-colors"
          >
            Yana xabar yuborish
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-full-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Ism-familiya <span className="text-red-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#00E5FF]/70" />
                <input
                  id="contact-full-name"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Masalan: Sardor Aliyev"
                  className="w-full rounded-xl border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#00E5FF] focus:ring-2 focus:ring-[#00E5FF]/20 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-phone"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Telefon raqam <span className="text-red-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#00E5FF]/70" />
                <input
                  id="contact-phone"
                  type="tel"
                  inputMode="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  onFocus={() => {
                    if (!phone.startsWith('+998')) setPhone('+998');
                  }}
                  placeholder="+998 90 123 45 67"
                  className="w-full rounded-xl border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2.5 pl-9 pr-3 font-mono text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#00E5FF] focus:ring-2 focus:ring-[#00E5FF]/20 focus:outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Mavzu
            </label>
            <div className="relative mt-1.5">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#00E5FF]/70" />
              <select
                id="contact-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:ring-2 focus:ring-[#00E5FF]/20 focus:outline-none transition-colors"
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
            <label
              htmlFor="contact-message"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Xabar matni <span className="text-red-500">*</span>
            </label>
            <textarea
              id="contact-message"
              rows={4}
              required
              minLength={10}
              maxLength={1000}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Savol yoki murojaatingizni batafsil yozing..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#00E5FF] focus:ring-2 focus:ring-[#00E5FF]/20 focus:outline-none transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1677FF] to-[#0099FF] py-3 text-sm font-semibold text-white shadow-md shadow-[#1677FF]/25 hover:from-[#00E5FF] hover:to-[#1677FF] hover:text-[#050B18] disabled:cursor-not-allowed disabled:opacity-60 transition-all"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Tayyorlanmoqda...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Xabarni yuborish
              </>
            )}
          </button>

          <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
            Xabar{' '}
            <a
              href={TELEGRAM_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
            >
              @{TELEGRAM_USERNAME}
            </a>{' '}
            shaxsiy Telegram chatida tayyor holda ochiladi — Yuborish tugmasini bosib jo‘natasiz.
          </p>
        </form>
      )}
    </div>
  );
};
