import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Phone,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { apiRequest, setSessionToken } from '../services/api';
import type { AuthUser, Course } from '../types/campus';

interface AuthModalProps {
  open: boolean;
  courses: Course[];
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
  onOpenPortal?: (portal: 'admin' | 'teacher' | 'student') => void;
}

type AuthMode = 'login' | 'register' | 'setup' | 'forgot' | 'reset';

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  courses,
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

  // Student Registration state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('+998 ');
  const [regCourseId, setRegCourseId] = useState('');
  const [regPassword, setRegPassword] = useState('');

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
    if (regPhone.replace(/\D/g, '').length < 9) {
      setError("Iltimos, to‘g‘ri telefon raqamini kiriting (kamida 9 ta raqam).");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: regFullName,
          email: regEmail,
          phone: regPhone,
          courseId: regCourseId || courses[0]?.id || '',
          password: regPassword,
        }),
      });
      if (data.token) setSessionToken(data.token);
      onAuthenticated(data.user);
      onClose();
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
          <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                To‘liq ism-familiya
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
                placeholder="Masalan: Jasurbek Alimov"
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="talaba@campus.uz"
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Telefon raqam
                </label>
                <div className="relative mt-1">
                  <Phone className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-8 pr-2.5 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Yo‘nalish (kurs)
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

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Parol
              </label>
              <div className="relative mt-1">
                <input
                  type={showRegPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Kamida 6 ta belgi"
                  className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] py-2 pl-3 pr-10 text-sm text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPwd((v) => !v)}
                  aria-label={showRegPwd ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                  className="absolute right-2.5 top-2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-[#00E5FF]"
                >
                  {showRegPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50 transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? 'Yaratilmoqda...' : 'Ro‘yxatdan o‘tish va kirish'}
            </button>
          </form>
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
