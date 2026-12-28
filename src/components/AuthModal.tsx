import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiRequest, setSessionToken } from '../services/api';
import type { AuthUser, Course, PublicGroup } from '../types/campus';

interface AuthModalProps {
  open: boolean;
  courses: Course[];
  groups?: PublicGroup[];
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
  onOpenPortal?: (portal: 'admin' | 'teacher' | 'student') => void;
}

type AuthMode = 'login' | 'register' | 'setup' | 'forgot' | 'reset';

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  courses,
  groups = [],
  onClose,
  onAuthenticated,
  onOpenPortal,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [requiresSetup, setRequiresSetup] = useState(false);

  // Login / Forgot / Reset state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Student Registration state (no visible Email field)
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('+998 ');
  const [regCourseId, setRegCourseId] = useState('');
  const [regGroupId, setRegGroupId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regCreatedUser, setRegCreatedUser] = useState<AuthUser | null>(null);

  // First-time Admin & Demo Setup state
  const [setupEmail, setSetupEmail] = useState('admin@campus.uz');
  const [setupPassword, setSetupPassword] = useState('');
  const [includeDemoStaffAndStudent, setIncludeDemoStaffAndStudent] = useState(true);
  const [provisionedCreds, setProvisionedCreds] = useState<
    { role: string; email: string; password: string }[]
  >([]);
  const [pendingAuthUser, setPendingAuthUser] = useState<AuthUser | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showSetupPwd, setShowSetupPwd] = useState(false);
  const [showResetPwd, setShowResetPwd] = useState(false);

  useEffect(() => {
    if (!open) {
      setError(null);
      setInfo(null);
      setPassword('');
      setCode('');
      setNewPassword('');
      setRegPassword('');
      setRegConfirmPassword('');
      setRegCreatedUser(null);
      setSetupPassword('');
      setShowLoginPwd(false);
      setShowRegPwd(false);
      setShowSetupPwd(false);
      setShowResetPwd(false);
      setProvisionedCreds([]);
      setPendingAuthUser(null);
      setMode('login');
      return;
    }
    setError(null);
    setInfo(null);
    apiRequest<{ requiresSetup: boolean }>('/api/auth/setup-status')
      .then((res) => setRequiresSetup(Boolean(res.requiresSetup)))
      .catch(() => setRequiresSetup(false));
  }, [open]);

  useEffect(() => {
    if (open && courses.length > 0 && (!regCourseId || !courses.some((c) => c.id === regCourseId))) {
      setRegCourseId(courses[0].id);
    }
  }, [open, courses, regCourseId]);

  const regCourseGroups = groups.filter((g) => g.courseId === regCourseId);
  useEffect(() => {
    if (regCourseGroups.length > 0 && !regCourseGroups.some((g) => g.id === regGroupId)) {
      setRegGroupId(regCourseGroups[0].id);
    } else if (regCourseGroups.length === 0 && regGroupId) {
      setRegGroupId('');
    }
  }, [regCourseId, regCourseGroups, regGroupId]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (data.token) setSessionToken(data.token);
      onAuthenticated(data.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kirishda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regFullName.trim().length < 3) {
      setError('Iltimos, ism va familiyangizni to‘liq kiriting.');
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
    if (regPassword !== regConfirmPassword) {
      setError('Parol va parolni tasdiqlash bir xil bo‘lishi kerak.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: regFullName.trim(),
          phone: regPhone.trim(),
          courseId: regCourseId || courses[0]?.id || '',
          groupId: regGroupId || undefined,
          password: regPassword,
        }),
      });
      if (data.token) setSessionToken(data.token);
      setRegCreatedUser(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ro'yxatdan o'tishda xatolik.");
    } finally {
      setLoading(false);
    }
  };

  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiRequest<{
        user: AuthUser;
        token?: string;
        provisionedCredentials?: { role: string; email: string; password: string }[];
      }>('/api/auth/setup-demo', {
        method: 'POST',
        body: JSON.stringify({
          adminEmail: setupEmail,
          adminPassword: setupPassword,
          includeDemoStaffAndStudent,
        }),
      });
      if (data.token) setSessionToken(data.token);
      setRequiresSetup(false);
      if (data.provisionedCredentials && data.provisionedCredentials.length > 0) {
        setProvisionedCreds(data.provisionedCredentials);
        setPendingAuthUser(data.user);
        setInfo(
          "Boshqaruv hisobi sozlandi. Quyidagi bir martalik sinov ma'lumotlarini saqlab oling.",
        );
      } else {
        onAuthenticated(data.user);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sozlashda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setInfo(data.message);
      setMode('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code, newPassword }),
      });
      setInfo(data.message);
      setMode('login');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-xs">
      <div className="my-auto w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {mode === 'login' && 'CAMPUS AYTI ACADEMY kabinetiga kirish'}
              {mode === 'register' && 'Talaba sifatida ro‘yxatdan o‘tish'}
              {mode === 'setup' && 'Boshqaruv hisobini dastlabki sozlash'}
              {mode === 'forgot' && 'Parolni tiklash'}
              {mode === 'reset' && 'Yangi parol o‘rnatish'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {mode === 'login' && "Administrator, o‘qituvchi yoki talaba hisobingiz bilan kiring"}
              {mode === 'register' && "Shaxsiy talaba kabineti va Coding Lab-ga darhol kiring"}
              {mode === 'setup' && "Administrator email va parolini birinchi marta belgilang"}
              {mode === 'forgot' && "Ro‘yxatdan o‘tgan email manzilingizni kiriting"}
              {mode === 'reset' && "Tasdiqlash kodi va yangi parolni kiriting"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-[#050B18] p-1 border border-slate-200 dark:border-[#1677FF]/25">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Kirish
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#1677FF] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Talaba hisobi ochish
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs sm:text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 rounded-lg border border-blue-300 dark:border-[#00E5FF]/40 bg-blue-50 dark:bg-[#050B18] p-3 text-xs sm:text-sm text-blue-800 dark:text-[#00E5FF]">
            {info}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email manzil
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ism@campus.uz"
                  className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Parol
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showLoginPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2.5 pl-9 pr-10 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPwd((v) => !v)}
                  aria-label={showLoginPwd ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-[#00E5FF]"
                >
                  {showLoginPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="font-medium text-[#1677FF] dark:text-[#00E5FF] hover:underline"
              >
                Parolni unutdingizmi?
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-medium text-slate-600 dark:text-slate-300 hover:underline"
              >
                Yangi talaba hisobi →
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50 transition-colors"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Tekshirilmoqda...' : 'Tizimga kirish'}
            </button>

            {onOpenPortal && (
              <div className="border-t border-slate-200 dark:border-[#1677FF]/25 pt-3.5">
                <p className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Maxsus portal sahifasi orqali kirish:
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'admin', label: 'Admin' },
                      { id: 'teacher', label: 'O‘qituvchi' },
                      { id: 'student', label: 'O‘quvchi' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPortal(p.id);
                      }}
                      className="rounded-lg border border-slate-200 dark:border-[#1677FF]/35 bg-slate-50 dark:bg-[#050B18] py-1.5 text-[11px] font-semibold text-slate-700 dark:text-[#00E5FF] hover:border-[#00E5FF] transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {requiresSetup && (
              <div className="border-t border-slate-200 dark:border-[#1677FF]/25 pt-4">
                <button
                  type="button"
                  onClick={() => switchMode('setup')}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#1677FF]/50 bg-[#1677FF]/5 px-3 py-2.5 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:bg-[#1677FF]/10 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Boshqaruv va taqdimot hisobini birinchi marta sozlash
                </button>
              </div>
            )}
          </form>
        )}

        {mode === 'register' && (
          regCreatedUser ? (
            <div className="mt-5 rounded-2xl border border-[#00E5FF]/40 bg-[#050B18] p-5 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00E5FF]/50 bg-[#00E5FF]/15">
                <Check className="h-6 w-6 text-[#00E5FF]" />
              </div>
              <h3 className="font-display text-base font-bold text-white">
                Ro‘yxatdan o‘tish muvaffaqiyatli!
              </h3>
              <p className="text-xs leading-relaxed text-slate-300">
                Arizangiz muvaffaqiyatli yuborildi! CAMPUS AYTI ACADEMY jamoasi tez orada siz bilan bog‘lanadi.
              </p>
              <div className="rounded-xl border border-[#1677FF]/35 bg-[#071329] p-3 text-left text-xs space-y-1">
                <p className="text-slate-400">Keyingi kirishlar uchun ichki login identifikatoringiz:</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#00E5FF] break-all">
                    {regCreatedUser.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('reg-login', regCreatedUser.email)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#1677FF]/40 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-[#00E5FF]"
                  >
                    {copiedKey === 'reg-login' ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" /> Nusxalandi
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Nusxalash
                      </>
                    )}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAuthenticated(regCreatedUser);
                  onClose();
                }}
                className="w-full rounded-xl bg-gradient-to-r from-[#1677FF] to-[#00B4FF] py-2.5 text-sm font-semibold text-white hover:brightness-110 transition-all"
              >
                Talaba kabinetiga kirish
              </button>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ism va familiya *
                </label>
                <div className="relative mt-1">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Masalan: Jasurbek Alimov"
                    className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Telefon raqami *
                </label>
                <div className="relative mt-1">
                  <Phone className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className={`grid gap-3 ${regCourseGroups.length > 0 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kurs tanlash *
                  </label>
                  <select
                    value={regCourseId}
                    onChange={(e) => setRegCourseId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.duration})
                      </option>
                    ))}
                  </select>
                </div>

                {regCourseGroups.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Guruh
                    </label>
                    <div className="relative mt-1">
                      <Users className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                      <select
                        value={regGroupId}
                        onChange={(e) => setRegGroupId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-8 pr-2.5 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                      >
                        {regCourseGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Parol *
                  </label>
                  <div className="relative mt-1">
                    <input
                      type={showRegPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Kamida 6 ta belgi"
                      className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-3 pr-9 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPwd((v) => !v)}
                      aria-label={showRegPwd ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                      className="absolute right-2 top-2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-[#00E5FF]"
                    >
                      {showRegPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Parolni tasdiqlash *
                  </label>
                  <div className="relative mt-1">
                    <input
                      type={showRegPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Parolni qayta kiriting"
                      className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 px-3 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#1677FF] via-[#00A8FF] to-[#7C3AED] py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Yaratilmoqda...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Ro‘yxatdan o‘tish va kirish
                  </>
                )}
              </button>
            </form>
          )
        )}

        {mode === 'setup' && (
          <div className="mt-5 space-y-4">
            {provisionedCreds.length > 0 && pendingAuthUser ? (
              <div className="space-y-3">
                <div className="space-y-2">
                  {provisionedCreds.map((cred) => (
                    <div
                      key={cred.role}
                      className="rounded-xl border border-slate-200 dark:border-[#1677FF]/35 bg-slate-50 dark:bg-[#050B18] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                          {cred.role}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(cred.role, `${cred.email} / ${cred.password}`)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-[#00E5FF]"
                        >
                          {copiedKey === cred.role ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" /> Nusxalandi
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Nusxalash
                            </>
                          )}
                        </button>
                      </div>
                      <p className="mt-1 font-mono text-slate-800 dark:text-slate-200">
                        Email: {cred.email}
                      </p>
                      <p className="font-mono text-slate-800 dark:text-slate-200">
                        Parol: {cred.password}
                      </p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onAuthenticated(pendingAuthUser);
                    onClose();
                  }}
                  className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                >
                  Administrator kabinetiga o‘tish
                </button>
              </div>
            ) : (
              <form onSubmit={handleInitialSetup} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Administrator email manzili
                  </label>
                  <input
                    type="email"
                    required
                    value={setupEmail}
                    onChange={(e) => setSetupEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Administrator uchun yangi parol
                  </label>
                  <div className="relative mt-1">
                    <input
                      type={showSetupPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Kamida 6 ta belgi"
                      className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-3 pr-10 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSetupPwd((v) => !v)}
                      aria-label={showSetupPwd ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                      className="absolute right-2.5 top-2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-[#00E5FF]"
                    >
                      {showSetupPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={includeDemoStaffAndStudent}
                    onChange={(e) => setIncludeDemoStaffAndStudent(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    O‘qituvchi va Talaba sinov hisoblari uchun bir martalik tasodifiy parollar ham yaratish
                  </span>
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/35 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 rounded-lg bg-[#1677FF] py-2.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50 transition-colors"
                  >
                    {loading ? 'Saqlanmoqda...' : 'Saqlash va kirish'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Ro‘yxatdan o‘tgan email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ism@campus.uz"
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              {loading ? 'Yuborilmoqda...' : 'Tiklash kodini olish'}
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Kirish oynasiga qaytish
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tasdiqlash kodi
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6 xonali kod"
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2.5 font-mono text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Yangi parol
              </label>
              <div className="relative mt-1">
                <input
                  type={showResetPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kamida 6 ta belgi"
                  className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2.5 pl-3 pr-10 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowResetPwd((v) => !v)}
                  aria-label={showResetPwd ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-[#00E5FF]"
                >
                  {showResetPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {loading ? 'Saqlanmoqda...' : 'Parolni yangilash'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
