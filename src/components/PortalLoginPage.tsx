import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { apiRequest, setSessionToken } from '../services/api';
import type { AuthUser, Course } from '../types/campus';

export type LoginPortal = 'admin' | 'teacher' | 'student';

interface PortalLoginPageProps {
  portal: LoginPortal;
  courses?: Course[];
  currentUser: AuthUser | null;
  onAuthenticated: (user: AuthUser) => void;
  onSwitchPortal: (nextPortal: LoginPortal) => void;
  onBackHome: () => void;
  onLogoutCurrentUser: () => Promise<void>;
  onGoOwnDashboard: (role: AuthUser['role']) => void;
}

interface AdminAuthStatus {
  requiresSetup: boolean;
  envManaged: boolean;
  emailLockedToEnv: boolean;
}

const PORTAL_META: Record<
  LoginPortal,
  {
    badge: string;
    title: string;
    subtitle: string;
    footerNote: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  admin: {
    badge: 'Admin Portal · Himoyalangan',
    title: 'Admin Panelga kirish',
    subtitle:
      'Boshqaruv paneliga faqat ruxsat berilgan administrator email va paroli orqali kirish mumkin.',
    footerNote:
      'Administrator autentifikatsiyasi serverda kriptografik xeshlash va imzolangan sessiya orqali tekshiriladi.',
    icon: ShieldCheck,
  },
  teacher: {
    badge: 'O‘qituvchilar Kabineti',
    title: 'O‘qituvchi sifatida kirish',
    subtitle:
      'Dars jadvali, guruhlar, o‘quvchilar ro‘yxati, davomat, uy vazifalari va onlayn testlarni boshqaring.',
    footerNote:
      'Har bir o‘qituvchi faqat o‘ziga biriktirilgan kurslar, guruhlar va o‘quvchilarni ko‘radi.',
    icon: BookOpen,
  },
  student: {
    badge: 'O‘quvchilar Kabineti',
    title: 'O‘quvchi sifatida kirish',
    subtitle:
      'Baholaringiz, davomat tarixi, dars jadvali, uy vazifalari, test natijalari va sertifikatlaringizni kuzating.',
    footerNote:
      'Har bir o‘quvchi shaxsiy akkaunti orqali faqat o‘z natijalari va o‘quv materiallarini ko‘radi.',
    icon: GraduationCap,
  },
};

export const PortalLoginPage: React.FC<PortalLoginPageProps> = ({
  portal,
  courses = [],
  currentUser,
  onAuthenticated,
  onSwitchPortal,
  onBackHome,
  onLogoutCurrentUser,
  onGoOwnDashboard,
}) => {
  const [statusLoading, setStatusLoading] = useState(portal === 'admin');
  const [adminStatus, setAdminStatus] = useState<AdminAuthStatus>({
    requiresSetup: false,
    envManaged: false,
    emailLockedToEnv: false,
  });

  // Student mode toggle: login vs register
  const [studentMode, setStudentMode] = useState<'login' | 'register'>('login');

  // Shared Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Admin first-run setup state (only shown if server has no claimed admin yet)
  const [setupFullName, setSetupFullName] = useState('CAMPUS Administrator');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);

  // Student registration state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('+998 ');
  const [regCourseId, setRegCourseId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setNotice(null);
    setPassword('');
    setShowPassword(false);
    setStudentMode('login');

    if (portal !== 'admin') {
      setStatusLoading(false);
      return;
    }

    let cancelled = false;
    setStatusLoading(true);
    apiRequest<AdminAuthStatus>('/api/auth/admin/status')
      .then((res) => {
        if (!cancelled) setAdminStatus(res);
      })
      .catch(() => {
        if (!cancelled) {
          setAdminStatus({ requiresSetup: false, envManaged: false, emailLockedToEnv: false });
        }
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [portal]);

  useEffect(() => {
    if (courses.length > 0 && (!regCourseId || !courses.some((c) => c.id === regCourseId))) {
      setRegCourseId(courses[0].id);
    }
  }, [courses, regCourseId]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Iltimos, email manzili va parolni kiriting.');
      return;
    }

    const endpoint =
      portal === 'admin'
        ? '/api/auth/admin/login'
        : portal === 'teacher'
          ? '/api/auth/teacher/login'
          : '/api/auth/student/login';

    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: AuthUser; token?: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      if (res.user.role !== portal) {
        setError('Email yoki parol noto‘g‘ri!');
        return;
      }
      if (res.token) setSessionToken(res.token);
      setPassword('');
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email yoki parol noto‘g‘ri!');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = setupEmail.trim();
    if (!trimmedEmail) {
      setError('Administrator email manzilini kiriting.');
      return;
    }
    if (setupPassword.length < 8) {
      setError("Xavfsizlik uchun parol kamida 8 ta belgidan iborat bo‘lishi kerak.");
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setError('Kiritilgan parollar bir-biriga mos emas.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/admin/setup', {
        method: 'POST',
        body: JSON.stringify({
          fullName: setupFullName.trim() || 'CAMPUS Administrator',
          adminEmail: trimmedEmail,
          adminPassword: setupPassword,
        }),
      });
      if (res.token) setSessionToken(res.token);
      setSetupPassword('');
      setSetupConfirmPassword('');
      onAuthenticated(res.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Administrator hisobini sozlashda xatolik yuz berdi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (regFullName.trim().length < 3) {
      setError('Ism-familiya kamida 3 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    if (regPhone.replace(/\D/g, '').length < 9) {
      setError('Iltimos, to‘g‘ri telefon raqamini kiriting (kamida 9 ta raqam).');
      return;
    }
    if (regPassword.length < 6) {
      setError('Parol kamida 6 ta belgidan iborat bo‘lishi kerak.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: regFullName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          courseId: regCourseId || courses[0]?.id || '',
          password: regPassword,
        }),
      });
      if (res.token) setSessionToken(res.token);
      setRegPassword('');
      onAuthenticated(res.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Ro‘yxatdan o‘tishda xatolik yuz berdi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const meta = PORTAL_META[portal];
  const PortalIcon = meta.icon;
  const wrongRoleLoggedIn = currentUser && currentUser.role !== portal;

  return (
    <div className="relative min-h-[calc(100vh-64px)] overflow-hidden bg-[#040B1A] px-4 py-8 sm:py-12 text-white cyber-grid-bg">
      {/* Ambient Cyber Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-28 left-1/5 h-96 w-96 rounded-full bg-[#1677FF]/25 blur-3xl animate-pulse" />
        <div className="absolute -bottom-24 right-1/5 h-80 w-80 rounded-full bg-[#00E5FF]/15 blur-3xl animate-pulse" />
      </div>

      <div className="relative mx-auto flex w-full max-w-md flex-col gap-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-xl border border-[#1677FF]/40 bg-[#071329]/80 px-3.5 py-2 text-xs font-semibold text-slate-200 backdrop-blur-md hover:border-[#00E5FF] hover:text-[#00E5FF] transition-all"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#00E5FF]" />
            Bosh sahifaga qaytish
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#00E5FF]/40 bg-[#071329]/85 px-3 py-1.5 text-[11px] font-semibold text-[#00E5FF] backdrop-blur-md shadow-[0_0_18px_rgba(0,229,255,0.18)]">
            <PortalIcon className="h-3.5 w-3.5" />
            {meta.badge}
          </span>
        </div>

        {/* Role Portal Switcher */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#1677FF]/35 bg-[#071329]/75 p-1.5 backdrop-blur-xl">
          {(
            [
              { id: 'admin', label: 'Admin', icon: ShieldCheck },
              { id: 'teacher', label: 'O‘qituvchi', icon: BookOpen },
              { id: 'student', label: 'O‘quvchi', icon: GraduationCap },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = portal === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSwitchPortal(item.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#1677FF] to-[#00B4FF] text-white shadow-[0_0_18px_rgba(22,119,255,0.45)]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-[#00E5FF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Premium Glassmorphism Login Card */}
        <div className="relative overflow-hidden rounded-3xl border border-[#00E5FF]/35 bg-[#071329]/80 p-6 sm:p-7 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,10,30,0.75),0_0_32px_rgba(22,119,255,0.2)]">
          {/* Top Electric Shimmer Line */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#00E5FF] to-transparent opacity-90" />

          {/* Official CAMPUS AYTI ACADEMY Logo Header */}
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/aistudio/photo_2026-06-20_16-53-33_6fe4b33c.jpg"
              alt="CAMPUS AYTI ACADEMY"
              className="h-12 w-12 shrink-0 rounded-2xl border border-[#00E5FF]/50 bg-white p-0.5 object-contain shadow-[0_0_24px_rgba(0,229,255,0.35)]"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-extrabold tracking-wide text-white">
                  CAMPUS
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#00E5FF]">
                  AYTI ACADEMY
                </span>
              </div>
              <h1 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-white leading-tight">
                {portal === 'admin' && adminStatus.requiresSetup
                  ? 'Administrator hisobini sozlash'
                  : portal === 'student' && studentMode === 'register'
                    ? 'Yangi o‘quvchi hisobi ochish'
                    : meta.title}
              </h1>
            </div>
          </div>

          <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-300">
            {portal === 'admin' && adminStatus.requiresSetup
              ? 'Tizim birinchi marta sozlanmoqda. Administrator email manzili va parolini kiriting.'
              : portal === 'student' && studentMode === 'register'
                ? 'Akademiyada o‘qish va shaxsiy o‘quv kabinetingizga darhol kirish uchun ro‘yxatdan o‘ting.'
                : meta.subtitle}
          </p>

          {/* Student Login / Register Switch */}
          {portal === 'student' && (
            <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-[#1677FF]/30 bg-[#040B1A]/80 p-1">
              <button
                type="button"
                onClick={() => {
                  setStudentMode('login');
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  studentMode === 'login'
                    ? 'bg-[#1677FF] text-white shadow-sm'
                    : 'text-slate-300 hover:text-[#00E5FF]'
                }`}
              >
                Kirish
              </button>
              <button
                type="button"
                onClick={() => {
                  setStudentMode('register');
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  studentMode === 'register'
                    ? 'bg-[#1677FF] text-white shadow-sm'
                    : 'text-slate-300 hover:text-[#00E5FF]'
                }`}
              >
                Ro‘yxatdan o‘tish
              </button>
            </div>
          )}

          {/* Logged-in under another role warning */}
          {wrongRoleLoggedIn && (
            <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-200 space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-semibold">
                    Hozir {currentUser.fullName} ({currentUser.role}) sifatida tizimga kirgansiz.
                  </p>
                  <p className="mt-0.5 opacity-90">
                    Boshqa bo‘limga kirish uchun avval joriy hisobdan chiqing yoki o‘z kabinetingizga qayting.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onGoOwnDashboard(currentUser.role)}
                  className="rounded-lg border border-amber-400/50 bg-[#040B1A]/80 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-[#00E5FF]"
                >
                  O‘z kabinetimga o‘tish
                </button>
                <button
                  type="button"
                  onClick={onLogoutCurrentUser}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-500"
                >
                  <LogOut className="h-3 w-3" />
                  Hisobdan chiqish
                </button>
              </div>
            </div>
          )}

          {/* Error & Notice alerts */}
          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/50 bg-red-950/50 p-3 text-xs sm:text-sm text-red-200 shadow-[0_0_16px_rgba(239,68,68,0.18)]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/50 bg-emerald-950/40 p-3 text-xs sm:text-sm text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{notice}</span>
            </div>
          )}

          {statusLoading ? (
            <div className="mt-6 space-y-3">
              <div className="h-11 animate-pulse rounded-xl bg-white/10" />
              <div className="h-11 animate-pulse rounded-xl bg-white/10" />
              <div className="h-12 animate-pulse rounded-xl bg-[#1677FF]/35" />
            </div>
          ) : portal === 'admin' && adminStatus.requiresSetup ? (
            <form onSubmit={handleAdminSetupSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Administrator F.I.O.
                </label>
                <div className="relative mt-1.5">
                  <UserCheck className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={setupFullName}
                    onChange={(e) => setSetupFullName(e.target.value)}
                    placeholder="Administrator ismi"
                    className="w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Administrator email manzili
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    placeholder="email@campus.uz"
                    className="w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Kuchli parol (kamida 8 ta belgi)
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                  <input
                    type={showSetupPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="Kamida 8 ta belgi"
                    className="w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 py-2.5 pl-9 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupPassword((v) => !v)}
                    aria-label={showSetupPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                    className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:text-[#00E5FF]"
                  >
                    {showSetupPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Parolni tasdiqlang
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                  <input
                    type={showSetupPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={setupConfirmPassword}
                    onChange={(e) => setSetupConfirmPassword(e.target.value)}
                    placeholder="Parolni qayta kiriting"
                    className="w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1677FF] to-[#00C8FF] py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(22,119,255,0.45)] hover:brightness-110 disabled:opacity-60 transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saqlanmoqda...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Admin hisobini yaratish va kirish
                  </>
                )}
              </button>
            </form>
          ) : portal === 'student' && studentMode === 'register' ? (
            <form onSubmit={handleStudentRegisterSubmit} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  To‘liq ism-familiya
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder="Masalan: Jasurbek Alimov"
                  className="mt-1.5 w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-200">Email</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="talaba@campus.uz"
                    className="mt-1.5 w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-200">
                    Telefon raqam
                  </label>
                  <div className="relative mt-1.5">
                    <Phone className="pointer-events-none absolute left-2.5 top-3 h-3.5 w-3.5 text-[#00E5FF]/80" />
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+998 90 123 45 67"
                      className="w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 py-2.5 pl-8 pr-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {courses.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-200">
                    Yo‘nalish (kurs)
                  </label>
                  <select
                    value={regCourseId}
                    onChange={(e) => setRegCourseId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 px-3 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.duration})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-200">Parol</label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Kamida 6 ta belgi"
                    className="w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 py-2.5 pl-9 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((v) => !v)}
                    aria-label={showRegPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                    className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:text-[#00E5FF]"
                  >
                    {showRegPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1677FF] to-[#00C8FF] py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(22,119,255,0.45)] hover:brightness-110 disabled:opacity-60 transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Yaratilmoqda...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Hisob yaratish va kirish
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Email manzil
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@campus.uz"
                    className="w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">Parol</label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#00E5FF]/80" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#1677FF]/45 bg-[#040B1A]/90 py-2.5 pl-9 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                    className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:text-[#00E5FF]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1677FF] to-[#00C8FF] py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(22,119,255,0.45)] hover:brightness-110 disabled:opacity-60 transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Tekshirilmoqda...
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    {portal === 'admin'
                      ? 'Admin Panelga kirish'
                      : portal === 'teacher'
                        ? 'O‘qituvchi kabinetiga kirish'
                        : 'O‘quvchi kabinetiga kirish'}
                  </>
                )}
              </button>
            </form>
          )}

          {/* Footer Security Info */}
          <div className="mt-5 border-t border-[#1677FF]/25 pt-4 text-[11px] leading-relaxed text-slate-400 space-y-1.5">
            <p className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
              <span>{meta.footerNote}</span>
            </p>
            {portal === 'teacher' && (
              <p className="text-slate-400">
                O‘qituvchi hisoblari Admin Panel orqali yaratiladi va paroli administrator tomonidan beriladi.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
