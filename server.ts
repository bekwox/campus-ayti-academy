import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

type UserRole = 'admin' | 'teacher' | 'student';
type ProjectCategory =
  | 'HTML'
  | 'CSS'
  | 'JavaScript'
  | 'AI'
  | 'Robotics'
  | 'Graphic Design';

interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  studentId?: string;
  teacherId?: string;
  resetCode?: string;
  resetExpiresAt?: number;
  resetAttempts?: number;
  tokenVersion?: number;
  createdAt: string;
}

interface CourseRecord {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: "Boshlang'ich" | "O'rta" | 'Professional';
  duration: string;
  priceLabel: string;
  description: string;
  curriculum: string[];
  outcomes: string[];
  teacherId: string;
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
}

interface TeacherRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  bio: string;
  experienceYears: number;
  avatarUrl: string;
  technologies?: string[];
  status?: 'Faol' | 'Nofaol';
  assignedCourseIds?: string[];
  createdAt: string;
}

interface GroupRecord {
  id: string;
  name: string;
  courseId: string;
  teacherId: string;
  scheduleSummary: string;
  room: string;
  startDate: string;
  capacity: number;
  status?: 'Faol' | 'Yakunlangan' | 'Rejada';
  createdAt: string;
}

interface StudentRecord {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string;
  birthDate: string;
  courseId: string;
  groupId: string;
  avatarUrl: string;
  progressPercent: number;
  completedModules?: number[];
  completedMaterialIds?: string[];
  status: 'Faol' | 'Bitirgan' | "Ta'tilda";
  accountStatus?: 'Faol' | 'Muzlatilgan';
  createdAt: string;
}

interface ScheduleRecord {
  id: string;
  groupId: string;
  dayOfWeek: 'Dushanba' | 'Seshanba' | 'Chorshanba' | 'Payshanba' | 'Juma' | 'Shanba';
  startTime: string;
  endTime: string;
  room: string;
  topic: string;
}

interface GradeRecord {
  id: string;
  studentId: string;
  groupId: string;
  courseId: string;
  teacherId: string;
  title: string;
  score: number;
  maxScore: number;
  date: string;
  comment: string;
}

interface AttendanceRecord {
  id: string;
  studentId: string;
  groupId: string;
  date: string;
  status: 'Kelgan' | 'Kelmagan' | 'Kechikkan';
  note?: string;
  recordedBy: string;
}

interface AssignmentRecord {
  id: string;
  groupId: string;
  teacherId: string;
  title: string;
  description: string;
  dueDate: string;
  maxScore: number;
  attachmentUrl?: string;
  createdAt: string;
}

interface AssignmentSubmissionRecord {
  id: string;
  assignmentId: string;
  studentId: string;
  groupId: string;
  contentText: string;
  projectUrl?: string;
  attachmentUrl?: string;
  status: 'Topshirildi' | 'Baholandi' | 'Qayta ishlash';
  score?: number;
  feedback?: string;
  submittedAt: string;
  gradedAt?: string;
}

interface MaterialRecord {
  id: string;
  groupId: string;
  courseId: string;
  teacherId: string;
  title: string;
  type: 'Hujjat' | 'Video' | 'Taqdimot' | 'Kod';
  url: string;
  description: string;
  durationLabel?: string;
  createdAt: string;
}

interface TestQuestionRecord {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  points: number;
  explanation?: string;
}

interface OnlineTestRecord {
  id: string;
  groupId: string;
  courseId: string;
  teacherId: string;
  title: string;
  description: string;
  durationMinutes: number;
  passingScorePercent: number;
  maxAttempts: number;
  status: 'Faol' | 'Yopiq';
  questions: TestQuestionRecord[];
  createdAt: string;
}

interface TestAttemptRecord {
  id: string;
  testId: string;
  studentId: string;
  groupId: string;
  answers: number[];
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  durationSeconds: number;
  submittedAt: string;
}

interface StudentProjectRecord {
  id: string;
  studentId: string;
  title: string;
  description: string;
  category: ProjectCategory;
  imageUrl: string;
  demoUrl?: string;
  htmlCode?: string;
  cssCode?: string;
  jsCode?: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CertificateRecord {
  id: string;
  certificateCode: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  issuedAt: string;
  approvedBy: string;
  status: 'Faol' | 'Bekor qilingan';
}

interface PaymentTransactionRecord {
  id: string;
  amount: number;
  date: string;
  method: 'Naqd' | 'Karta / Click / Payme' | "Bank o'tkazmasi";
  note?: string;
}

interface PaymentRecord {
  id: string;
  studentId: string;
  courseId: string;
  amountDue: number;
  amountPaid: number;
  status: "To'langan" | 'Qisman' | 'Kutilmoqda';
  dueDate: string;
  notes?: string;
  history: PaymentTransactionRecord[];
  updatedAt: string;
}

interface ActivityLogRecord {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
}

interface NewsRecord {
  id: string;
  title: string;
  summary: string;
  contentHtml: string;
  coverImage: string;
  publishedAt: string;
  scheduledFor?: string;
  author: string;
  category: string;
  status: 'published' | 'draft';
  updatedAt: string;
}

interface ApplicationRecord {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  age?: number;
  birthDate?: string;
  courseId: string;
  groupId?: string;
  preferredSchedule: string;
  notes: string;
  status: 'Kutilmoqda' | "Ko'rib chiqilmoqda" | 'Tasdiqlangan' | 'Rad etilgan';
  reviewedAt?: string;
  reviewNote?: string;
  createdAt: string;
}

interface ContactMessageRecord {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: 'Yangi' | "Ko'rib chiqilmoqda" | "Ko'rib chiqilgan" | 'Javob berildi' | 'Javob berilgan';
  createdAt: string;
}

interface NotificationRecord {
  id: string;
  targetRole: UserRole | 'all';
  targetUserId?: string;
  senderUserId?: string;
  senderName?: string;
  groupId?: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  isReadBy: string[];
  createdAt: string;
}

interface MediaRecord {
  id: string;
  fileName: string;
  url: string;
  mimeType: string;
  kind: 'image' | 'video' | 'document';
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

interface SettingsRecord {
  heroTitle: string;
  heroSubtitle: string;
  heroBadge: string;
  aboutText: string;
  logoUrl?: string;
  systemBanner?: string;
  phone: string;
  phone2: string;
  telegramUrl: string;
  email: string;
  workingHours: string;
  address: string;
  locationReference: string;
  locationVerified: boolean;
  lat: number | null;
  lng: number | null;
}

interface LeadershipMemberRecord {
  id: string;
  fullName: string;
  role: string;
  description: string;
  focusAreas: string[];
  photoUrl: string;
  workingHours?: string;
  telegramHandle?: string;
  telegramUrl?: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface CampusDatabase {
  demoSetup: {
    initialized: boolean;
    initializedAt?: string;
  };
  users: UserRecord[];
  courses: CourseRecord[];
  teachers: TeacherRecord[];
  leadership: LeadershipMemberRecord[];
  groups: GroupRecord[];
  students: StudentRecord[];
  schedules: ScheduleRecord[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  assignments: AssignmentRecord[];
  submissions: AssignmentSubmissionRecord[];
  materials: MaterialRecord[];
  tests: OnlineTestRecord[];
  testAttempts: TestAttemptRecord[];
  projects: StudentProjectRecord[];
  certificates: CertificateRecord[];
  payments: PaymentRecord[];
  activities: ActivityLogRecord[];
  news: NewsRecord[];
  applications: ApplicationRecord[];
  contactMessages: ContactMessageRecord[];
  notifications: NotificationRecord[];
  media: MediaRecord[];
  settings: SettingsRecord;
}

function createDefaultLeadership(now = new Date().toISOString()): LeadershipMemberRecord[] {
  return [
    {
      id: 'lead-nursaid',
      fullName: 'Nasirdinov Nursaid',
      role: 'CAMPUS AYTI ACADEMY asoschisi',
      description:
        "Campus IT Akademiyasi asoschisi. 60 ga yaqin o‘quvchining ta’lim olishi va sun’iy intellekt vositalari bilan ishlash yo‘nalishining rivojlanishiga rahbarlik qiladi.",
      focusAreas: [
        "Innovatsion ta’limga e’tibor",
        'AI vositalari bilan ishlash',
        "Yoshlarni IT sohasiga yo‘naltirish",
      ],
      photoUrl: '/assets/aistudio/______________2026-12-27_212156_9867ff9b.png',
      workingHours: '',
      telegramHandle: '@Nursaid_inno',
      telegramUrl: 'https://t.me/Nursaid_inno',
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function formatUzDateTime(iso: string): { date: string; time: string } {
  const dt = new Date(iso);
  const safeDate = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const date = new Intl.DateTimeFormat('uz-UZ', {
    timeZone: 'Asia/Tashkent',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(safeDate);
  const time = new Intl.DateTimeFormat('uz-UZ', {
    timeZone: 'Asia/Tashkent',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(safeDate);
  return { date, time };
}

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const BASE_DIR =
  typeof import.meta !== 'undefined' && typeof import.meta.dirname === 'string'
    ? import.meta.dirname
    : process.cwd();

function resolveBundledDbFile(): string {
  const candidates = [
    path.resolve(process.cwd(), 'data', 'campus-db.json'),
    path.resolve(BASE_DIR, 'data', 'campus-db.json'),
    path.resolve(BASE_DIR, '..', 'data', 'campus-db.json'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

const BUNDLED_DB_FILE = resolveBundledDbFile();
const DATA_DIR = IS_VERCEL
  ? path.join('/tmp', 'campus-ayti-data')
  : path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = IS_VERCEL
  ? path.join('/tmp', 'campus-ayti-uploads')
  : path.resolve(process.cwd(), 'uploads');
const DB_FILE = path.join(DATA_DIR, 'campus-db.json');

function ensureDirSafe(dirPath: string): boolean {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    return true;
  } catch (err) {
    console.error(`Directory creation failed for ${dirPath}:`, err);
    return false;
  }
}

let dbStorageWritable = ensureDirSafe(DATA_DIR);
ensureDirSafe(UPLOADS_DIR);
let dbLoadSource: 'disk' | 'bundled' | 'memory-fallback' = 'disk';

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = getSessionSecret();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signSession(payload: { uid: string; role: UserRole; tv?: number; exp: number }): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySession(
  token: string | undefined,
): { uid: string; role: UserRole; tv?: number; exp: number } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      uid: string;
      role: UserRole;
      tv?: number;
      exp: number;
    };
    if (!parsed.uid || !parsed.role || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function generateInitialSecret(): string {
  return crypto.randomBytes(12).toString('base64url');
}

function getConfiguredAdminEnv(): { email: string | null; password: string | null } {
  const rawEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const rawPassword = process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || '';
  return {
    email: rawEmail && EMAIL_REGEX.test(rawEmail) ? rawEmail : null,
    password: rawPassword.length >= 6 ? rawPassword : null,
  };
}

function verifyTimingSafeSecret(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function isAdminEmailAllowed(email: string): boolean {
  const envAdmin = getConfiguredAdminEnv();
  if (!envAdmin.email) return true;
  return email.trim().toLowerCase() === envAdmin.email;
}

function ensureConfiguredAdminUser(email: string): UserRecord {
  const cleanEmail = email.trim().toLowerCase();
  let adminUser = db.users.find((u) => u.role === 'admin');
  if (adminUser) {
    adminUser.email = cleanEmail;
  } else {
    adminUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      email: cleanEmail,
      passwordHash: hashPassword(generateInitialSecret()),
      role: 'admin',
      fullName: 'CAMPUS Administrator',
      phone: db.settings.phone,
      createdAt: new Date().toISOString(),
    };
    db.users.unshift(adminUser);
  }
  return adminUser;
}

function getClientIp(req: express.Request): string {
  return String(req.ip || req.socket?.remoteAddress || 'unknown');
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(rawVal);
    } catch {
      out[k] = rawVal;
    }
  }
  return out;
}

function sanitizeSafeUrl(raw: unknown, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 600);
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // Reject invalid or unsafe URL schemes (e.g., javascript:, data:, vbscript:)
  }
  return fallback;
}

const SERVER_ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'a',
]);

function sanitizeServerHtml(html: string): string {
  const withoutDangerousBlocks = String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|svg|math|form|input|textarea|select|button|meta|link)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg|math|form|input|textarea|select|button|meta|link)\b[^>]*\/?>/gi, '');

  return withoutDangerousBlocks.replace(/<\/?([a-zA-Z0-9]+)(\s[^>]*)?\/?>/g, (full, rawTag: string, rawAttrs = '') => {
    const tag = rawTag.toLowerCase();
    if (!SERVER_ALLOWED_TAGS.has(tag)) {
      return '';
    }
    const isClosing = full.startsWith('</');
    if (isClosing) {
      return tag === 'br' ? '' : `</${tag}>`;
    }
    if (tag === 'br') return '<br />';
    if (tag === 'a') {
      const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const rawHref = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? '') : '';
      const safeHref = sanitizeSafeUrl(rawHref, '');
      if (!safeHref) return '<a>';
      const escapedHref = safeHref.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `<a href="${escapedHref}" rel="noopener noreferrer" target="_blank">`;
    }
    return `<${tag}>`;
  });
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function magicBytesMatch(mimeType: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  switch (mimeType) {
    case 'image/jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'image/png':
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case 'image/gif':
      return buf.subarray(0, 4).toString('ascii') === 'GIF8';
    case 'image/webp':
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'application/pdf':
      return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    case 'video/mp4':
      return buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp';
    case 'video/webm':
      return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    case 'text/plain': {
      const sample = buf.subarray(0, 4096).toString('utf8');
      return !sample.includes('\u0000') && !/<(script|svg|html|iframe|object|embed)\b/i.test(sample);
    }
    default:
      return false;
  }
}

function createInitialDatabase(): CampusDatabase {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  const teachers: TeacherRecord[] = [
    {
      id: 'tch-ml-dev',
      fullName: 'Javlonbek Abdullayev',
      email: 'javlonbek.abdullayev@campus.uz',
      phone: '+998 90 412 78 90',
      specialization: "Sun'iy intellekt va Software Development",
      bio: '4 yillik tajribaga ega ML muhandis. Python, JavaScript (JS), SQL, Django arxitekturasi va kompyuter ko‘rish tizimlari bo‘yicha mentor.',
      experienceYears: 4,
      avatarUrl: '/assets/aistudio/______________2026-12-27_231756_06594223.png',
      technologies: ['Python', 'JavaScript (JS)', 'SQL', 'Django', 'Computer Vision'],
      assignedCourseIds: ['crs-ai', 'crs-prog'],
      createdAt: now,
    },
    {
      id: 'tch-fe-ux',
      fullName: 'Mamatisaqova Ruxshona',
      email: 'ruhshona@campus.uz',
      phone: '+998 90 615 24 03',
      specialization: 'Frontend dasturchi va UX/UI dizayner',
      bio: '3 yillik tajribaga ega mutaxassis. Frontend dasturlash, grafik dizayn va robototexnika yo‘nalishlari bo‘yicha mentor.',
      experienceYears: 3,
      avatarUrl: '/assets/aistudio/photo_2026-12-28_09-28-55_e0c5bbd2.jpg',
      technologies: ['Frontend', 'UX/UI Design', 'Graphic Design', 'Robotics'],
      assignedCourseIds: ['crs-prog', 'crs-graphic', 'crs-robo', 'crs-english'],
      createdAt: now,
    },
  ];

  const courses: CourseRecord[] = [
    {
      id: 'crs-prog',
      slug: 'dasturlash',
      title: 'Dasturlash',
      category: 'Dasturlash',
      level: "Boshlang'ich",
      duration: '7 oy',
      priceLabel: "350 000 so'm / oy",
      description:
        "Algoritmlar, web sayt yaratish, Python va JavaScript/TypeScript tillarida zamonaviy veb hamda backend tizimlarni noldan professional darajagacha o'rganish.",
      curriculum: [
        'HTML5, CSS3, Tailwind CSS va moslashuvchan web sayt yaratish',
        'JavaScript, TypeScript va React bilan interaktiv frontend',
        'Python, Node.js, REST API va maʼlumotlar bazalari (SQL/NoSQL)',
        'Git, algoritmlar, loyihani serverga joylash (Deploy)',
      ],
      outcomes: [
        'Mustaqil ravishda Full-Stack veb-sayt va ilovalar yaratish',
        'Texnik suhbat va real jamoaviy loyihalarga tayyor portfolio',
        'Dasturlash mantig‘i va toza kod arxitekturasi ko‘nikmalari',
      ],
      teacherId: 'tch-ml-dev',
      imageUrl: '/src/assets/images/hero_campus_academy_1796650444502.jpg',
      isActive: true,
      createdAt: now,
    },
    {
      id: 'crs-robo',
      slug: 'robototexnika',
      title: 'Robototexnika',
      category: 'Muhandislik',
      level: "Boshlang'ich",
      duration: '6 oy',
      priceLabel: "350 000 so'm / oy",
      description:
        'Elektronika asoslari, mikrokontrollerlar (Arduino, ESP32), sensorlar va aqlli avtomatlashtirilgan robototexnika qurilmalarini loyihalash hamda dasturlash.',
      curriculum: [
        'Elektr zanjirlari, sxemotexnika va payvandlash asoslari',
        'Arduino va ESP32 mikrokontrollerlarini C++ tilida dasturlash',
        'Ultrasonik, harorat, harakat datchiklari va motor drayverlari',
        'Aqlli uy (IoT) va avtonom harakatlanuvchi robot loyihalari',
      ],
      outcomes: [
        'Noldan ishlaydigan robot va IoT qurilmalarni yig‘ish',
        'Mikrokontrollerlar uchun C++ kod yozish va sozlash',
        'Respublika va xalqaro robototexnika musobaqalariga tayyorgarlik',
      ],
      teacherId: 'tch-fe-ux',
      imageUrl: '/src/assets/images/course_cybersecurity_1796650444749.jpg',
      isActive: true,
      createdAt: now,
    },
    {
      id: 'crs-ai',
      slug: 'suniy-intellekt',
      title: 'Sun’iy intellekt',
      category: "Sun'iy intellekt",
      level: 'Professional',
      duration: '8 oy',
      priceLabel: "350 000 so'm / oy",
      description:
        "Python ma'lumotlar tahlili, Machine Learning, chuqur neyron tarmoqlar va zamonaviy katta til modellari (LLM) asosida intellektual tizimlar yaratish.",
      curriculum: [
        'Python, NumPy, Pandas va maʼlumotlarni vizuallashtirish',
        'Klassik Machine Learning va bashoratlash modellari',
        'PyTorch bilan neyron tarmoqlar va Computer Vision',
        'LLM, RAG tizimlari va AI chatbot/agentlar ishlab chiqish',
      ],
      outcomes: [
        'Real maʼlumotlar asosida ML va neyron tarmoqlarni oʻqitish',
        'Zamonaviy AI API va agentlarni biznes tizimlariga integratsiya qilish',
        'Portfolio uchun 4 ta amaliy sunʼiy intellekt loyihasi',
      ],
      teacherId: 'tch-ml-dev',
      imageUrl: '/src/assets/images/course_ai_engineering_1796650444366.jpg',
      isActive: true,
      createdAt: now,
    },
    {
      id: 'crs-graphic',
      slug: 'grafik-dizayn',
      title: 'Grafik dizayn',
      category: 'Dizayn',
      level: "Boshlang'ich",
      duration: '5 oy',
      priceLabel: "350 000 so'm / oy",
      description:
        'Adobe Photoshop, Illustrator, CorelDRAW va Figma dasturlarida brending, logotip, SMM dizayn, poligrafiya hamda zamonaviy web dizayn yaratish.',
      curriculum: [
        'Kompozitsiya, rang nazariyasi, tipografika va vizual iyerarxiya',
        'Adobe Photoshop: retush, kollaj va SMM posterlar yaratish',
        'Adobe Illustrator: vektor grafika, logotip va brendbuk',
        'Figma va web dizayn: interfeys maketlari hamda prototiplar',
      ],
      outcomes: [
        'Kompaniyalar uchun to‘liq brending va vizual uslub yaratish',
        'Reklama bannerlari, qadoq va ijtimoiy tarmoq dizaynlari tayyorlash',
        'Behance va frilans birjalarida tayyor professional portfolio',
      ],
      teacherId: 'tch-fe-ux',
      imageUrl: '/src/assets/images/course_web_design_1796650444110.jpg',
      isActive: true,
      createdAt: now,
    },
    {
      id: 'crs-english',
      slug: 'intensive-ingliz-tili',
      title: 'Intensive ingliz tili',
      category: 'Tillar',
      level: "Boshlang'ich",
      duration: '6 oy',
      priceLabel: "350 000 so'm / oy",
      description:
        'IT sohasida erkin muloqot, texnik hujjatlarni o‘qish, suhbatlardan o‘tish va tezlashtirilgan Speaking, Grammar hamda Listening ko‘nikmalarini rivojlantirish.',
      curriculum: [
        'Tezkor grammatika va kundalik muloqot (General English)',
        'IT va dasturlash terminologiyasi, texnik hujjatlar bilan ishlash',
        'Har kungi Speaking Club va talaffuz amaliyoti',
        'Xalqaro ish suhbatlari va IELTS strategiyalari',
      ],
      outcomes: [
        'Ingliz tilida erkin so‘zlashish va texnik hujjatlarni tushunish',
        'Xalqaro IT kompaniyalarda suhbatdan muvaffaqiyatli o‘tish',
        'Yuqori darajadagi tinglab tushunish va yozma muloqot mahorati',
      ],
      teacherId: 'tch-fe-ux',
      imageUrl: '/src/assets/images/news_tech_summit_1796650444856.jpg',
      isActive: true,
      createdAt: now,
    },
  ];

  const groups: GroupRecord[] = [
    {
      id: 'grp-ai-101',
      name: 'AI-2026-A',
      courseId: 'crs-ai',
      teacherId: 'tch-ml-dev',
      scheduleSummary: 'Du / Chor / Ju · 18:30–20:30',
      room: 'A-301 Laboratoriya',
      startDate: today,
      capacity: 18,
      status: 'Faol',
      createdAt: now,
    },
    {
      id: 'grp-web-102',
      name: 'DEV-2026-B',
      courseId: 'crs-prog',
      teacherId: 'tch-fe-ux',
      scheduleSummary: 'Se / Pay / Sha · 15:00–17:00',
      room: 'B-204 Studiya',
      startDate: today,
      capacity: 20,
      status: 'Faol',
      createdAt: now,
    },
  ];

  const students: StudentRecord[] = [
    {
      id: 'stu-1',
      studentCode: 'CMP-2026-001',
      fullName: 'Azizbek Qodirov',
      email: 'azizbek@campus.uz',
      phone: '+998 90 777 12 34',
      birthDate: '2004-05-14',
      courseId: 'crs-ai',
      groupId: 'grp-ai-101',
      avatarUrl: '',
      progressPercent: 78,
      status: 'Faol',
      accountStatus: 'Faol',
      createdAt: now,
    },
    {
      id: 'stu-2',
      studentCode: 'CMP-2026-002',
      fullName: 'Madina Alimova',
      email: 'madina@campus.uz',
      phone: '+998 93 411 22 09',
      birthDate: '2005-09-21',
      courseId: 'crs-prog',
      groupId: 'grp-web-102',
      avatarUrl: '',
      progressPercent: 85,
      status: 'Faol',
      accountStatus: 'Faol',
      createdAt: now,
    },
  ];

  const schedules: ScheduleRecord[] = [
    {
      id: 'sch-1',
      groupId: 'grp-ai-101',
      dayOfWeek: 'Dushanba',
      startTime: '18:30',
      endTime: '20:30',
      room: 'A-301 Laboratoriya',
      topic: 'Neyron tarmoqlar va Gradient Descent amaliyoti',
    },
    {
      id: 'sch-2',
      groupId: 'grp-ai-101',
      dayOfWeek: 'Chorshanba',
      startTime: '18:30',
      endTime: '20:30',
      room: 'A-301 Laboratoriya',
      topic: 'PyTorch Tensorlar va Autograd mexanizmi',
    },
    {
      id: 'sch-3',
      groupId: 'grp-ai-101',
      dayOfWeek: 'Juma',
      startTime: '18:30',
      endTime: '20:30',
      room: 'A-301 Laboratoriya',
      topic: 'RAG arxitekturasi va vektorli qidiruv loyihasi',
    },
    {
      id: 'sch-4',
      groupId: 'grp-web-102',
      dayOfWeek: 'Seshanba',
      startTime: '15:00',
      endTime: '17:00',
      room: 'B-204 Studiya',
      topic: 'TypeScript Generics va React Hooks arxitekturasi',
    },
    {
      id: 'sch-5',
      groupId: 'grp-web-102',
      dayOfWeek: 'Payshanba',
      startTime: '15:00',
      endTime: '17:00',
      room: 'B-204 Studiya',
      topic: 'REST API integratsiya va autentifikatsiya',
    },
  ];

  const grades: GradeRecord[] = [
    {
      id: 'grd-1',
      studentId: 'stu-1',
      groupId: 'grp-ai-101',
      courseId: 'crs-ai',
      teacherId: 'tch-ml-dev',
      title: '1-modul: Python va NumPy nazorat ishi',
      score: 92,
      maxScore: 100,
      date: today,
      comment: "Matritsa operatsiyalari aniq va optimal bajarilgan.",
    },
    {
      id: 'grd-2',
      studentId: 'stu-2',
      groupId: 'grp-web-102',
      courseId: 'crs-prog',
      teacherId: 'tch-fe-ux',
      title: '1-modul: Responsive UI va TypeScript',
      score: 95,
      maxScore: 100,
      date: today,
      comment: "Komponentlar tuzilishi toza va qulay.",
    },
  ];

  const attendance: AttendanceRecord[] = [
    {
      id: 'att-1',
      studentId: 'stu-1',
      groupId: 'grp-ai-101',
      date: today,
      status: 'Kelgan',
      recordedBy: 'tch-ml-dev',
    },
    {
      id: 'att-2',
      studentId: 'stu-2',
      groupId: 'grp-web-102',
      date: today,
      status: 'Kelgan',
      recordedBy: 'tch-fe-ux',
    },
  ];

  const assignments: AssignmentRecord[] = [
    {
      id: 'asg-1',
      groupId: 'grp-ai-101',
      teacherId: 'tch-ml-dev',
      title: 'Chiziqli regressiya modelini noldan yozish',
      description:
        "NumPy kutubxonasi yordamida gradient tushish algoritmini amalga oshiring va xatolik grafigini chiqaring.",
      dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      maxScore: 100,
      createdAt: now,
    },
    {
      id: 'asg-2',
      groupId: 'grp-web-102',
      teacherId: 'tch-fe-ux',
      title: 'React + TypeScript vazifalar boshqaruvchisi',
      description: "To'liq CRUD va filtrlar bilan jihozlangan responsive interfeys yarating.",
      dueDate: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
      maxScore: 100,
      createdAt: now,
    },
  ];

  const materials: MaterialRecord[] = [
    {
      id: 'mat-1',
      groupId: 'grp-ai-101',
      courseId: 'crs-ai',
      teacherId: 'tch-ml-dev',
      title: 'PyTorch asoslari: 1-dars taqdimoti',
      type: 'Taqdimot',
      url: '#pytorch-guide',
      description: "Tensorlar, GPU tezlashtirish va avtomatik differensiallash bo'yicha qo'llanma.",
      createdAt: now,
    },
    {
      id: 'mat-2',
      groupId: 'grp-ai-101',
      courseId: 'crs-ai',
      teacherId: 'tch-ml-dev',
      title: 'Video dars: Neyron tarmoqlar arxitekturasi',
      type: 'Video',
      url: '#video-neural-net',
      durationLabel: '28 daqiqa',
      description: 'Backpropagation va aktivatsiya funksiyalari amaliy video darsi.',
      createdAt: now,
    },
    {
      id: 'mat-3',
      groupId: 'grp-web-102',
      courseId: 'crs-prog',
      teacherId: 'tch-fe-ux',
      title: 'TypeScript va Zamonaviy React arxitekturasi',
      type: 'Hujjat',
      url: '#ts-react-guide',
      description: "Tip xavfsizligi, custom hooklar va API integratsiya namunalari.",
      createdAt: now,
    },
    {
      id: 'mat-4',
      groupId: 'grp-web-102',
      courseId: 'crs-prog',
      teacherId: 'tch-fe-ux',
      title: 'Video dars: HTML/CSS Flexbox & Grid amaliyoti',
      type: 'Video',
      url: '#video-flexbox-grid',
      durationLabel: '34 daqiqa',
      description: 'Zamonaviy moslashuvchan web sayt sahifalarini yig‘ish video darsi.',
      createdAt: now,
    },
  ];

  const tests: OnlineTestRecord[] = [
    {
      id: 'tst-ai-1',
      groupId: 'grp-ai-101',
      courseId: 'crs-ai',
      teacherId: 'tch-ml-dev',
      title: '1-modul nazorat testi: Python & NumPy asoslari',
      description: 'Vektorizatsiya, matritsa o‘lchamlari va Gradient Descent bo‘yicha qisqa onlayn imtihon.',
      durationMinutes: 10,
      passingScorePercent: 60,
      maxAttempts: 2,
      status: 'Faol',
      questions: [
        {
          id: 'q-ai-1',
          prompt: 'NumPy kutubxonasida massiv o‘lchamini (qator va ustunlar sonini) ko‘rish uchun qaysi xususiyat ishlatiladi?',
          options: ['arr.length', 'arr.shape', 'arr.count()', 'arr.bounds'],
          correctIndex: 1,
          points: 25,
          explanation: 'NumPy ndarray obyektining o‘lchamlarini tuple ko‘rinishida .shape xususiyati qaytaradi.',
        },
        {
          id: 'q-ai-2',
          prompt: 'Neyron tarmoqlarda chiziqli bo‘lmaganlikni kiritish uchun qaysi funksiya qo‘llaniladi?',
          options: ['Aktivatsiya funksiyasi (masalan ReLU)', 'print() funksiyasi', 'CSV parser', 'HTTP router'],
          correctIndex: 0,
          points: 25,
          explanation: 'ReLU, Sigmoid yoki Tanh kabi aktivatsiya funksiyalari tarmoqqa murakkab bog‘liqliklarni o‘rganish imkonini beradi.',
        },
        {
          id: 'q-ai-3',
          prompt: 'Modelni o‘qitishda xatolik funksiyasi (Loss) minimumini topish algoritmi qaysi?',
          options: ['Bubble Sort', 'Gradient Descent', 'Binary Search', 'DFS'],
          correctIndex: 1,
          points: 25,
          explanation: 'Gradient Descent parametrlar bo‘yicha gradientga qarshi yo‘nalishda qadam tashlab Loss qiymatini kamaytiradi.',
        },
        {
          id: 'q-ai-4',
          prompt: 'Overfitting (ortiqcha moslashish) nimani anglatadi?',
          options: [
            "Model mashg'ulot ma'lumotlarini yodlab olib, yangi test ma'lumotlarda yomon ishlashi",
            'GPU xotirasi to‘lib qolishi',
            "Ma'lumotlar bazasiga ulanish uzilishi",
            'Kod sintaksisi xatosi',
          ],
          correctIndex: 0,
          points: 25,
          explanation: 'Overfitting holatida model train setda yuqori natija ko‘rsatsa-da, umumlashtirish qobiliyatini yo‘qotadi.',
        },
      ],
      createdAt: now,
    },
    {
      id: 'tst-web-1',
      groupId: 'grp-web-102',
      courseId: 'crs-prog',
      teacherId: 'tch-fe-ux',
      title: '1-modul imtihoni: TypeScript va React asoslari',
      description: 'Komponentlar, state boshqaruvi va TypeScript tiplari bo‘yicha amaliy test.',
      durationMinutes: 10,
      passingScorePercent: 60,
      maxAttempts: 2,
      status: 'Faol',
      questions: [
        {
          id: 'q-web-1',
          prompt: 'React’da yon ta’sirlarni (API so‘rov, timer) boshqarish uchun qaysi hook ishlatiladi?',
          options: ['useMemo', 'useEffect', 'useId', 'useRef'],
          correctIndex: 1,
          points: 25,
          explanation: 'useEffect komponent renderidan keyin API chaqiruvlari va obunalarni bajarish uchun mo‘ljallangan.',
        },
        {
          id: 'q-web-2',
          prompt: 'TypeScript’da obyekt shaklini tavsiflash uchun odatda qaysi kalit so‘z ishlatiladi?',
          options: ['interface / type', 'className', 'module', 'export default'],
          correctIndex: 0,
          points: 25,
          explanation: 'interface va type kalit so‘zlari obyekt maydonlari va tiplarini qatʼiy belgilaydi.',
        },
        {
          id: 'q-web-3',
          prompt: 'CSS Grid’da 3 ta teng kenglikdagi ustun yaratish qoidasi qaysi?',
          options: [
            'grid-template-columns: repeat(3, 1fr)',
            'flex-direction: column-3',
            'display: block-3',
            'grid-rows: 3px',
          ],
          correctIndex: 0,
          points: 25,
          explanation: 'repeat(3, 1fr) mavjud kenglikni 3 ta teng qismga ajratadi.',
        },
        {
          id: 'q-web-4',
          prompt: 'HTTP 401 status kodi nimani bildiradi?',
          options: [
            'Muvaffaqiyatli yaratildi',
            'Foydalanuvchi autentifikatsiyadan o‘tmagan',
            'Server ichki xatosi',
            'Sahifa boshqa manzilga ko‘chirildi',
          ],
          correctIndex: 1,
          points: 25,
          explanation: '401 Unauthorized — so‘rov uchun haqiqiy autentifikatsiya talab qilinishini bildiradi.',
        },
      ],
      createdAt: now,
    },
  ];

  const projects: StudentProjectRecord[] = [
    {
      id: 'prj-1',
      studentId: 'stu-2',
      title: 'Cyber Portfolio Veb-Sahifasi',
      description: 'HTML, CSS va JavaScript yordamida yaratilgan interaktiv zamonaviy shaxsiy portfolio loyihasi.',
      category: 'JavaScript',
      imageUrl: '/src/assets/images/course_web_design_1796650444110.jpg',
      demoUrl: '#coding-lab-demo',
      htmlCode:
        '<div class="hero"><h1>Madina · Frontend Portfolio</h1><p>CAMPUS AYTI ACADEMY talabasi</p><button id="btn">Loyihani ko\'rish</button><p id="out"></p></div>',
      cssCode:
        'body{margin:0;min-height:100vh;display:grid;place-items:center;background:#050B18;color:#fff;font-family:sans-serif}.hero{padding:28px;border-radius:16px;border:1px solid #00E5FF;background:#071329;text-align:center}button{margin-top:12px;padding:10px 18px;border:0;border-radius:8px;background:#1677FF;color:#fff;font-weight:600;cursor:pointer}',
      jsCode:
        'document.getElementById("btn").addEventListener("click",()=>{document.getElementById("out").textContent="Interactive JS muvaffaqiyatli ishladi!"});',
      isPublic: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prj-2',
      studentId: 'stu-1',
      title: 'AI Tasvir Tasniflovchi Prototip',
      description: "PyTorch va neyron tarmoqlar asosida tasvirlardagi obyektlarni aniqlash o'quv loyihasi.",
      category: 'AI',
      imageUrl: '/src/assets/images/course_ai_engineering_1796650444366.jpg',
      isPublic: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const payments: PaymentRecord[] = [
    {
      id: 'pay-1',
      studentId: 'stu-1',
      courseId: 'crs-ai',
      amountDue: 2200000,
      amountPaid: 2200000,
      status: "To'langan",
      dueDate: today,
      notes: '1-oylik to‘lov to‘liq amalga oshirildi',
      history: [
        {
          id: 'tx-1',
          amount: 2200000,
          date: today,
          method: 'Karta / Click / Payme',
          note: 'Oylik to‘lov',
        },
      ],
      updatedAt: now,
    },
    {
      id: 'pay-2',
      studentId: 'stu-2',
      courseId: 'crs-prog',
      amountDue: 1600000,
      amountPaid: 800000,
      status: 'Qisman',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      notes: 'Oldindan 50% to‘lov qabul qilindi',
      history: [
        {
          id: 'tx-2',
          amount: 800000,
          date: today,
          method: 'Naqd',
          note: 'Boshlang‘ich to‘lov',
        },
      ],
      updatedAt: now,
    },
  ];

  const activities: ActivityLogRecord[] = [
    {
      id: 'act-1',
      actor: 'CAMPUS Tizimi',
      action: 'Platforma maʼlumotlari yuklandi',
      target: 'CAMPUS AYTI ACADEMY Ekotizimi',
      createdAt: now,
    },
  ];

  const news: NewsRecord[] = [
    {
      id: 'news-1',
      title: "CAMPUS akademiyasida yangi Sun'iy Intellekt laboratoriyasi ochildi",
      summary:
        "Talabalar zamonaviy hisoblash klasterlarida real LLM va kompyuter ko'rish modellarini o'qitish imkoniyatiga ega bo'lishdi.",
      contentHtml:
        '<p>CAMPUS IT akademiyasi talabalari uchun zamonaviy sun\'iy intellekt laboratoriyasi foydalanishga topshirildi.</p><h3>Laboratoriya imkoniyatlari</h3><ul><li>Amaliy PyTorch va TensorFlow mashg\'ulotlari</li><li>O\'zbek tilidagi LLM va RAG tizimlarini testlash</li><li>Haftalik mentorlik va ochiq seminarlar</li></ul><p>Yangi o\'quv mavsumida barcha AI yo\'nalishi tinglovchilari ushbu laboratoriyadan bepul foydalanishadi.</p>',
      coverImage: '/src/assets/images/news_tech_summit_1796650444856.jpg',
      publishedAt: today,
      author: 'CAMPUS Tahririyati',
      category: 'Akademiya',
      status: 'published',
      updatedAt: now,
    },
    {
      id: 'news-2',
      title: '2026-yilgi qabul: Dasturlash va Grafik dizayn yoʻnalishlariga roʻyxatga olish boshlandi',
      summary:
        'Amaliy loyihalar asosida intensiv dasturlarga arizalar qabul qilinmoqda. Guruhlar 18 nafargacha talaba bilan cheklangan.',
      contentHtml:
        '<p>Yangi guruhlarga qabul jarayoni rasman ochildi. Har bir yo\'nalish bo\'yicha darslar amaliyotchi Senior muhandislar tomonidan olib boriladi.</p><p>Ro\'yxatdan o\'tish uchun saytning Qabul bo\'limidan ariza yuboring — administratorlar 24 soat ichida siz bilan bog\'lanishadi.</p>',
      coverImage: '/src/assets/images/course_web_design_1796650444110.jpg',
      publishedAt: today,
      author: 'Qabul komissiyasi',
      category: 'Qabul',
      status: 'published',
      updatedAt: now,
    },
    {
      id: 'news-3',
      title: 'Robototexnika va Arduino boʻyicha ochiq master-klass',
      summary:
        'Kelayotgan shanba kuni mikrokontrollerlar va sensorlar bilan ishlash boʻyicha amaliy ochiq dars boʻlib oʻtadi.',
      contentHtml:
        '<p>Robototexnika yo\'nalishiga qiziquvchi barcha yoshlar uchun ochiq amaliy mashg\'ulot tashkil etilmoqda.</p><p>Ishtirokchilar real laboratoriya muhitida datchiklar va motorlarni boshqarishni o\'rganadilar.</p>',
      coverImage: '/src/assets/images/course_cybersecurity_1796650444749.jpg',
      publishedAt: today,
      author: 'Javlonbek Abdullayev',
      category: 'Tadbirlar',
      status: 'published',
      updatedAt: now,
    },
  ];

  const notifications: NotificationRecord[] = [
    {
      id: 'ntf-1',
      targetRole: 'student',
      title: 'Yangi uy vazifasi joylandi',
      message: "O'qituvchi tomonidan yangi amaliy topshiriq e'lon qilindi. Muddatni kabinetingizdan tekshiring.",
      type: 'info',
      isReadBy: [],
      createdAt: now,
    },
    {
      id: 'ntf-2',
      targetRole: 'all',
      title: 'CAMPUS Coding Lab ishga tushdi',
      message: "Endi kabinetingizda HTML, CSS va JavaScript kodlarini to'g'ridan-to'g'ri yozib sinashingiz mumkin.",
      type: 'success',
      isReadBy: [],
      createdAt: now,
    },
  ];

  const users: UserRecord[] = [
    {
      id: 'usr-admin',
      email: 'admin@campus.uz',
      passwordHash: hashPassword(process.env.ADMIN_SEED_PASSWORD || generateInitialSecret()),
      role: 'admin',
      fullName: 'CAMPUS Administrator',
      phone: '+998 93 263 34 56',
      createdAt: now,
    },
    {
      id: 'usr-stu-1',
      email: 'azizbek@campus.uz',
      passwordHash: hashPassword(process.env.STUDENT_SEED_PASSWORD || generateInitialSecret()),
      role: 'student',
      fullName: 'Azizbek Qodirov',
      phone: '+998 90 777 12 34',
      studentId: 'stu-1',
      createdAt: now,
    },
    {
      id: 'usr-stu-2',
      email: 'madina@campus.uz',
      passwordHash: hashPassword(process.env.STUDENT_SEED_PASSWORD || generateInitialSecret()),
      role: 'student',
      fullName: 'Madina Alimova',
      phone: '+998 93 411 22 09',
      studentId: 'stu-2',
      createdAt: now,
    },
  ];

  const settings: SettingsRecord = {
    heroTitle: 'CAMPUS AYTI ACADEMY',
    heroSubtitle:
      "Sun'iy intellekt, dasturlash, web sayt yaratish, web dizayn va zamonaviy IT texnologiyalarini biz bilan o‘rganing.",
    heroBadge: 'Kelajak texnologiyalari shu yerdan boshlanadi.',
    aboutText:
      "CAMPUS AYTI ACADEMY — zamonaviy texnologiyalar va xalqaro IT ta'lim standartlarini birlashtirgan akademiya. Har bir tinglovchi amaliyotchi mentorlar rahbarligida real loyihalar yaratadi va shaxsiy AI yordamchisi ko‘magida rivojlanadi.",
    logoUrl: '/assets/aistudio/photo_2026-06-20_16-53-33_6fe4b33c.jpg',
    systemBanner: '',
    phone: '+998 93 263 34 56',
    phone2: '+998 93 038 25 24',
    telegramUrl: 'https://t.me/campus_AYTI_academy',
    email: 'info@campus.uz',
    workingHours: 'Dushanba – Shanba · 08:00 – 19:00',
    address: 'IT Center Oltinko‘l, Oltinko‘l tumani, Andijon viloyati, O‘zbekiston.',
    locationReference: 'IT Center Oltinko‘l, Oltinko‘l tumani, Andijon viloyati, O‘zbekiston.',
    locationVerified: false,
    lat: null,
    lng: null,
  };

  return {
    demoSetup: { initialized: false },
    users,
    courses,
    teachers,
    leadership: createDefaultLeadership(now),
    groups,
    students,
    schedules,
    grades,
    attendance,
    assignments,
    submissions: [],
    materials,
    tests,
    testAttempts: [],
    projects,
    certificates: [],
    payments,
    activities,
    news,
    applications: [],
    contactMessages: [],
    notifications,
    media: [],
    settings,
  };
}

function loadDatabase(): CampusDatabase {
  const fresh = createInitialDatabase();
  let parsed: Partial<CampusDatabase> | null = null;

  try {
    if (!fs.existsSync(DB_FILE)) {
      if (IS_VERCEL && fs.existsSync(BUNDLED_DB_FILE)) {
        const rawBundled = fs.readFileSync(BUNDLED_DB_FILE, 'utf8');
        parsed = JSON.parse(rawBundled) as Partial<CampusDatabase>;
        dbLoadSource = 'bundled';
        if (dbStorageWritable) {
          try {
            fs.copyFileSync(BUNDLED_DB_FILE, DB_FILE);
          } catch (copyErr) {
            console.error('Could not copy bundled DB to /tmp (continuing in memory):', copyErr);
            dbStorageWritable = false;
          }
        }
      } else {
        dbLoadSource = dbStorageWritable ? 'disk' : 'memory-fallback';
        if (dbStorageWritable) {
          try {
            fs.writeFileSync(DB_FILE, JSON.stringify(fresh, null, 2), 'utf8');
          } catch (writeErr) {
            console.error('Could not write initial DB file (continuing in memory):', writeErr);
            dbStorageWritable = false;
            dbLoadSource = 'memory-fallback';
          }
        }
        return fresh;
      }
    } else {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      parsed = JSON.parse(raw) as Partial<CampusDatabase>;
      dbLoadSource = 'disk';
    }
  } catch (err) {
    console.error('Database file load failed, attempting bundled/memory fallback:', {
      dbFile: DB_FILE,
      bundledDbFile: BUNDLED_DB_FILE,
      error: err,
    });
    if (IS_VERCEL && fs.existsSync(BUNDLED_DB_FILE)) {
      try {
        const rawBundled = fs.readFileSync(BUNDLED_DB_FILE, 'utf8');
        parsed = JSON.parse(rawBundled) as Partial<CampusDatabase>;
        dbLoadSource = 'bundled';
      } catch (bundledErr) {
        console.error('Bundled DB fallback also failed:', bundledErr);
      }
    }
    if (!parsed) {
      dbLoadSource = 'memory-fallback';
      return fresh;
    }
  }

  const normalized: CampusDatabase = {
    users: Array.isArray(parsed.users) ? parsed.users : fresh.users,
    courses: Array.isArray(parsed.courses) ? parsed.courses : fresh.courses,
    teachers: Array.isArray(parsed.teachers) ? parsed.teachers : fresh.teachers,
    leadership: Array.isArray(parsed.leadership) ? parsed.leadership : createDefaultLeadership(),
    groups: Array.isArray(parsed.groups) ? parsed.groups : fresh.groups,
    students: Array.isArray(parsed.students) ? parsed.students : fresh.students,
    schedules: Array.isArray(parsed.schedules) ? parsed.schedules : fresh.schedules,
    grades: Array.isArray(parsed.grades) ? parsed.grades : fresh.grades,
    attendance: Array.isArray(parsed.attendance) ? parsed.attendance : fresh.attendance,
    assignments: Array.isArray(parsed.assignments) ? parsed.assignments : fresh.assignments,
    materials: Array.isArray(parsed.materials) ? parsed.materials : fresh.materials,
    news: Array.isArray(parsed.news) ? parsed.news : fresh.news,
    applications: Array.isArray(parsed.applications) ? parsed.applications : fresh.applications,
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : fresh.notifications,
    media: Array.isArray(parsed.media) ? parsed.media : [],
    settings:
      parsed.settings && typeof parsed.settings === 'object'
        ? { ...fresh.settings, ...parsed.settings }
        : fresh.settings,
    demoSetup: parsed.demoSetup || { initialized: false },
    submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    tests: Array.isArray(parsed.tests) ? parsed.tests : fresh.tests,
    testAttempts: Array.isArray(parsed.testAttempts) ? parsed.testAttempts : [],
    projects: Array.isArray(parsed.projects) ? parsed.projects : fresh.projects,
    certificates: Array.isArray(parsed.certificates) ? parsed.certificates : [],
    payments: Array.isArray(parsed.payments) ? parsed.payments : fresh.payments,
    activities: Array.isArray(parsed.activities) ? parsed.activities : fresh.activities,
    contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
  };

  normalized.students.forEach((s) => {
    if (!s.accountStatus) s.accountStatus = 'Faol';
    if (!Array.isArray(s.completedModules)) s.completedModules = [];
    if (!Array.isArray(s.completedMaterialIds)) s.completedMaterialIds = [];
  });
  normalized.groups.forEach((g) => {
    if (!g.status) g.status = 'Faol';
  });

  if (!normalized.settings.locationReference) {
    normalized.settings.locationReference = 'IT Center Oltinko‘l, Oltinko‘l tumani, Andijon viloyati, O‘zbekiston.';
  }
  if (!normalized.settings.address) {
    normalized.settings.address = 'IT Center Oltinko‘l, Oltinko‘l tumani, Andijon viloyati, O‘zbekiston.';
  }
  if (!normalized.settings.logoUrl || normalized.settings.logoUrl === '/icon.svg') {
    normalized.settings.logoUrl = '/assets/aistudio/photo_2026-06-20_16-53-33_6fe4b33c.jpg';
  }
  if (typeof normalized.settings.locationVerified !== 'boolean') {
    normalized.settings.locationVerified =
      typeof normalized.settings.lat === 'number' && typeof normalized.settings.lng === 'number';
  }
  if (!normalized.settings.phone || normalized.settings.phone === '+998 71 200 00 00') {
    normalized.settings.phone = '+998 93 263 34 56';
  }
  if (!normalized.settings.phone2) {
    normalized.settings.phone2 = '+998 93 038 25 24';
  }
  if (!normalized.settings.telegramUrl) {
    normalized.settings.telegramUrl = 'https://t.me/campus_AYTI_academy';
  }

  const hasLegacyCourses = normalized.courses.some(
    (c) => c.id === 'crs-web' || c.id === 'crs-cyber' || c.id === 'crs-android',
  );
  if (hasLegacyCourses) {
    normalized.courses = fresh.courses;
    normalized.groups.forEach((g) => {
      if (g.courseId === 'crs-web') g.courseId = 'crs-prog';
    });
    normalized.students.forEach((s) => {
      if (s.courseId === 'crs-web') s.courseId = 'crs-prog';
    });
    normalized.grades.forEach((g) => {
      if (g.courseId === 'crs-web') g.courseId = 'crs-prog';
    });
    normalized.materials.forEach((m) => {
      if (m.courseId === 'crs-web') m.courseId = 'crs-prog';
    });
  }

  return normalized;
}

const db: CampusDatabase = loadDatabase();
let saveQueue: Promise<void> = Promise.resolve();

function persistDatabase(): Promise<void> {
  if (!dbStorageWritable) {
    console.warn('Database persistence skipped (storage not writable); keeping changes in memory.');
    return Promise.resolve();
  }
  const snapshot = JSON.stringify(db, null, 2);
  const writePromise = saveQueue
    .catch(() => {})
    .then(async () => {
      await fsp.mkdir(DATA_DIR, { recursive: true });
      const tmp = `${DB_FILE}.tmp`;
      await fsp.writeFile(tmp, snapshot, 'utf8');
      await fsp.rename(tmp, DB_FILE);
    });
  saveQueue = writePromise.catch((err) => {
    console.error('Database persistence failed:', { dbFile: DB_FILE, error: err });
  });
  return writePromise;
}

function logActivity(actor: string, action: string, target: string) {
  db.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    actor: actor.slice(0, 80),
    action: action.slice(0, 120),
    target: target.slice(0, 140),
    createdAt: new Date().toISOString(),
  });
  if (db.activities.length > 80) {
    db.activities.length = 80;
  }
}

function computeStudentXp(studentId: string) {
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;
  const monthAgo = now - 30 * 86400000;

  let xp = 0;
  let weeklyXp = 0;
  let monthlyXp = 0;

  const studentGrades = db.grades.filter((g) => g.studentId === studentId);
  for (const g of studentGrades) {
    const pts = Math.round((g.maxScore > 0 ? g.score / g.maxScore : 0) * 50);
    xp += pts;
    const t = new Date(g.date).getTime();
    if (!Number.isNaN(t)) {
      if (t >= weekAgo) weeklyXp += pts;
      if (t >= monthAgo) monthlyXp += pts;
    }
  }

  const studentAtt = db.attendance.filter((a) => a.studentId === studentId);
  for (const a of studentAtt) {
    const pts = a.status === 'Kelgan' ? 20 : a.status === 'Kechikkan' ? 10 : 0;
    xp += pts;
    const t = new Date(a.date).getTime();
    if (!Number.isNaN(t)) {
      if (t >= weekAgo) weeklyXp += pts;
      if (t >= monthAgo) monthlyXp += pts;
    }
  }

  const studentSubs = db.submissions.filter((s) => s.studentId === studentId);
  for (const s of studentSubs) {
    const pts = s.status === 'Baholandi' ? 40 : 25;
    xp += pts;
    const t = new Date(s.submittedAt).getTime();
    if (!Number.isNaN(t)) {
      if (t >= weekAgo) weeklyXp += pts;
      if (t >= monthAgo) monthlyXp += pts;
    }
  }

  const studentProjects = db.projects.filter((p) => p.studentId === studentId);
  for (const p of studentProjects) {
    const pts = 60;
    xp += pts;
    const t = new Date(p.createdAt).getTime();
    if (!Number.isNaN(t)) {
      if (t >= weekAgo) weeklyXp += pts;
      if (t >= monthAgo) monthlyXp += pts;
    }
  }

  const studentCerts = db.certificates.filter(
    (c) => c.studentId === studentId && c.status === 'Faol',
  );
  xp += studentCerts.length * 150;

  const studentAttempts = (db.testAttempts || []).filter((t) => t.studentId === studentId);
  for (const ta of studentAttempts) {
    const pts = ta.passed ? 35 : 10;
    xp += pts;
    const t = new Date(ta.submittedAt).getTime();
    if (!Number.isNaN(t)) {
      if (t >= weekAgo) weeklyXp += pts;
      if (t >= monthAgo) monthlyXp += pts;
    }
  }

  const student = db.students.find((s) => s.id === studentId);
  if (student && student.progressPercent >= 50) {
    xp += Math.round(student.progressPercent / 2);
  }

  const level = Math.max(1, Math.floor(xp / 150) + 1);
  const nextLevelXp = level * 150;
  return { xp, weeklyXp, monthlyXp, level, nextLevelXp };
}

function computeGamificationForStudent(studentId: string) {
  const entries = db.students.map((stu) => {
    const stats = computeStudentXp(stu.id);
    const course = db.courses.find((c) => c.id === stu.courseId);
    return {
      studentId: stu.id,
      studentName: stu.fullName,
      studentCode: stu.studentCode,
      avatarUrl: stu.avatarUrl || '',
      courseTitle: course?.title || 'Kurs',
      xp: stats.xp,
      level: stats.level,
      weeklyXp: stats.weeklyXp,
      monthlyXp: stats.monthlyXp,
      rank: 0,
    };
  });

  const weeklyLeaderboard = [...entries]
    .sort((a, b) => b.weeklyXp - a.weeklyXp || b.xp - a.xp)
    .map((e, i) => ({ ...e, rank: i + 1 }))
    .slice(0, 10);

  const monthlyLeaderboard = [...entries]
    .sort((a, b) => b.monthlyXp - a.monthlyXp || b.xp - a.xp)
    .map((e, i) => ({ ...e, rank: i + 1 }))
    .slice(0, 10);

  const overallSorted = [...entries].sort((a, b) => b.xp - a.xp);
  const rank = overallSorted.findIndex((e) => e.studentId === studentId) + 1 || 1;
  const selfStats = computeStudentXp(studentId);

  const presentCount = db.attendance.filter(
    (a) => a.studentId === studentId && a.status === 'Kelgan',
  ).length;
  const subCount = db.submissions.filter((s) => s.studentId === studentId).length;
  const projCount = db.projects.filter((p) => p.studentId === studentId).length;
  const highGrades = db.grades.filter(
    (g) => g.studentId === studentId && g.maxScore > 0 && g.score / g.maxScore >= 0.9,
  ).length;
  const passedTestsCount = (db.testAttempts || []).filter(
    (t) => t.studentId === studentId && t.passed,
  ).length;
  const certCount = db.certificates.filter(
    (c) => c.studentId === studentId && c.status === 'Faol',
  ).length;

  const achievements = [
    {
      id: 'ach-att',
      title: 'Faol ishtirokchi',
      description: 'Darslarda muntazam qatnashish (kamida 1 ta "Kelgan" qayd)',
      xpReward: 20,
      unlocked: presentCount >= 1,
      progressLabel: `${presentCount} dars`,
    },
    {
      id: 'ach-grade',
      title: 'Aʼlochi muhandis',
      description: 'Nazorat ishida 90% dan yuqori natija olish',
      xpReward: 50,
      unlocked: highGrades >= 1,
      progressLabel: `${highGrades} ta 90%+ baho`,
    },
    {
      id: 'ach-sub',
      title: 'Vazifa ustasi',
      description: 'Kamida 1 ta uy vazifasini topshirish',
      xpReward: 40,
      unlocked: subCount >= 1,
      progressLabel: `${subCount} ta topshirilgan`,
    },
    {
      id: 'ach-test',
      title: 'Imtihon g‘olibi',
      description: 'Onlayn test imtihonidan muvaffaqiyatli o‘tish',
      xpReward: 35,
      unlocked: passedTestsCount >= 1,
      progressLabel: `${passedTestsCount} ta muvaffaqiyatli test`,
    },
    {
      id: 'ach-proj',
      title: 'Loyiha yaratuvchisi',
      description: 'Talabalar portfolioga kamida 1 ta loyiha joylash',
      xpReward: 60,
      unlocked: projCount >= 1,
      progressLabel: `${projCount} ta loyiha`,
    },
    {
      id: 'ach-cert',
      title: 'Sertifikat sohibi',
      description: 'CAMPUS AYTI ACADEMY rasmiy sertifikatini qo‘lga kiritish',
      xpReward: 150,
      unlocked: certCount >= 1,
      progressLabel: `${certCount} ta sertifikat`,
    },
  ];

  return {
    xp: selfStats.xp,
    level: selfStats.level,
    nextLevelXp: selfStats.nextLevelXp,
    rank,
    achievements,
    weeklyLeaderboard,
    monthlyLeaderboard,
  };
}

function toSafeUser(u: UserRecord) {
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    fullName: u.fullName,
    phone: u.phone || '',
    avatarUrl: u.avatarUrl || '',
    studentId: u.studentId,
    teacherId: u.teacherId,
  };
}

function getAuthenticatedUser(req: express.Request): UserRecord | null {
  const cookies = parseCookies(req.headers.cookie);
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const session = verifySession(bearer) || verifySession(cookies.campus_session);
  if (!session) return null;
  const found = db.users.find((u) => u.id === session.uid);
  if (!found || found.role !== session.role) return null;
  if ((session.tv ?? 0) !== (found.tokenVersion ?? 0)) return null;
  if (found.role === 'admin' && !isAdminEmailAllowed(found.email)) return null;
  return found;
}

function isHttpsRequest(req: express.Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: express.Request, res: express.Response, user: UserRecord) {
  const token = signSession({
    uid: user.id,
    role: user.role,
    tv: user.tokenVersion ?? 0,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  const maxAge = 7 * 24 * 60 * 60;
  const cookieAttrs = isHttpsRequest(req)
    ? `HttpOnly; Path=/; SameSite=None; Secure; Partitioned; Max-Age=${maxAge}`
    : `HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}`;
  res.setHeader('Set-Cookie', `campus_session=${encodeURIComponent(token)}; ${cookieAttrs}`);
  return token;
}

function isStudentAccountSuspended(user: UserRecord): boolean {
  if (user.role !== 'student' || !user.studentId) return false;
  const stu = db.students.find((s) => s.id === user.studentId);
  return stu?.accountStatus === 'Muzlatilgan';
}

function isTeacherAccountInactive(user: UserRecord): boolean {
  if (user.role !== 'teacher' || !user.teacherId) return false;
  const tch = db.teachers.find((t) => t.id === user.teacherId);
  return !tch || tch.status === 'Nofaol';
}

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Tizimga kirish talab qilinadi.' });
    return;
  }
  if (isStudentAccountSuspended(user)) {
    res.status(403).json({ error: 'Sizning talaba hisobingiz vaqtincha muzlatilgan.' });
    return;
  }
  if (isTeacherAccountInactive(user)) {
    res.status(403).json({ error: "O'qituvchi hisobingiz faol emas. Administrator bilan bog'laning." });
    return;
  }
  (req as express.Request & { authUser: UserRecord }).authUser = user;
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Tizimga kirish talab qilinadi.' });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: "Ushbu bo'limga kirish uchun ruxsat mavjud emas." });
      return;
    }
    if (isStudentAccountSuspended(user)) {
      res.status(403).json({ error: 'Sizning talaba hisobingiz vaqtincha muzlatilgan.' });
      return;
    }
    if (isTeacherAccountInactive(user)) {
      res.status(403).json({ error: "O'qituvchi hisobingiz faol emas. Administrator bilan bog'laning." });
      return;
    }
    (req as express.Request & { authUser: UserRecord }).authUser = user;
    next();
  };
}

let cachedAiKey = '';
let cachedAiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (cachedAiClient && cachedAiKey === apiKey) {
    return cachedAiClient;
  }
  cachedAiKey = apiKey;
  cachedAiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedAiClient;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('AI_REQUEST_TIMEOUT')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now > v.resetAt) rateBuckets.delete(k);
    }
  }
  const current = rateBuckets.get(key);
  if (!current || now > current.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= maxRequests) {
    return false;
  }
  current.count += 1;
  return true;
}

export async function createApp(options: { serveStatic?: boolean } = {}) {
  const app = express();
  app.set('trust proxy', 1);

  // Express 4 does not catch rejected promises from async handlers; wrap route registration.
  for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
    const original = app[method].bind(app);
    (app as unknown as Record<string, (...args: unknown[]) => unknown>)[method] = (
      pathArg: unknown,
      ...handlers: unknown[]
    ) => {
      const wrapped = handlers.map((h) => {
        if (typeof h !== 'function' || h.length === 4) return h;
        return (req: express.Request, res: express.Response, next: express.NextFunction) => {
          try {
            const result = (h as (...a: unknown[]) => unknown)(req, res, next);
            if (result && typeof (result as Promise<unknown>).catch === 'function') {
              (result as Promise<unknown>).catch(next);
            }
          } catch (err) {
            next(err);
          }
        };
      });
      return original(pathArg as string, ...(wrapped as express.RequestHandler[]));
    };
  }

  const jsonParser = express.json({ limit: '20mb' });
  app.use((req, res, next) => {
    const reqWithBody = req as express.Request & { _body?: boolean; body?: unknown };
    if (reqWithBody._body || (reqWithBody.body !== undefined && req.readableEnded)) {
      reqWithBody._body = true;
      next();
      return;
    }
    jsonParser(req, res, next);
  });

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', (req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const cookies = parseCookies(req.headers.cookie);
      const authHeader = req.headers.authorization;
      const hasBearer = Boolean(authHeader && authHeader.startsWith('Bearer '));
      if (cookies.campus_session && !hasBearer) {
        const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
        const rawOrigin = req.headers.origin ? String(req.headers.origin) : '';
        const originOrReferer = rawOrigin || String(req.headers.referer || '');
        const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
        if (rawOrigin) {
          let matchesHost = false;
          if (host) {
            try {
              matchesHost = new URL(rawOrigin).host === host;
            } catch {
              matchesHost = false;
            }
          }
          if (!matchesHost) {
            res.status(403).json({ error: "Xavfsizlik tekshiruvi: so'rov rad etildi." });
            return;
          }
        }
        let sameOrigin = false;
        if (originOrReferer && host) {
          try {
            sameOrigin = new URL(originOrReferer).host === host;
          } catch {
            sameOrigin = false;
          }
        }
        if (!isAjax && !sameOrigin) {
          res.status(403).json({ error: "Xavfsizlik tekshiruvi: so'rov rad etildi." });
          return;
        }
      }
    }
    next();
  });

  app.use(
    '/uploads',
    (req: express.Request, res: express.Response, next: express.NextFunction) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', 'sandbox');
      if (req.path.endsWith('.txt') || req.path.endsWith('.pdf')) {
        res.setHeader('Content-Disposition', 'attachment');
      }
      next();
    },
    express.static(UPLOADS_DIR, { fallthrough: false }),
    (_err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(404).json({ error: 'Fayl topilmadi.' });
    },
  );

  // Health check endpoint for monitoring & deployment verification
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      runtime: IS_VERCEL ? 'vercel-serverless' : 'node',
      dbSource: dbLoadSource,
      storageWritable: dbStorageWritable,
      counts: {
        courses: Array.isArray(db.courses) ? db.courses.length : 0,
        teachers: Array.isArray(db.teachers) ? db.teachers.length : 0,
        groups: Array.isArray(db.groups) ? db.groups.length : 0,
        students: Array.isArray(db.students) ? db.students.length : 0,
        news: Array.isArray(db.news) ? db.news.length : 0,
      },
    });
  });

  // Public bootstrap
  app.get('/api/public/bootstrap', (_req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const courses = Array.isArray(db.courses) ? db.courses : [];
    const teachers = Array.isArray(db.teachers) ? db.teachers : [];
    const news = Array.isArray(db.news) ? db.news : [];
    const media = Array.isArray(db.media) ? db.media : [];
    const projects = Array.isArray(db.projects) ? db.projects : [];
    const students = Array.isArray(db.students) ? db.students : [];
    const groups = Array.isArray(db.groups) ? db.groups : [];

    const publicTeachers = teachers.map((t) => ({
      id: t.id,
      fullName: t.fullName,
      specialization: t.specialization,
      bio: t.bio,
      experienceYears: t.experienceYears,
      avatarUrl: t.avatarUrl,
      technologies: Array.isArray(t.technologies) ? t.technologies : undefined,
    }));
    const publishedNews = news
      .filter((n) => n && n.status === 'published' && (!n.scheduledFor || n.scheduledFor <= today))
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));

    const publicProjects = projects
      .filter((p) => p && p.isPublic)
      .map((p) => {
        const stu = students.find((s) => s.id === p.studentId);
        const crs = stu ? courses.find((c) => c.id === stu.courseId) : null;
        return {
          ...p,
          studentName: stu?.fullName || 'Talaba',
          courseTitle: crs?.title || p.category,
        };
      });

    const activeCourses = courses.filter((c) => c && c.isActive);

    const leadership = (Array.isArray(db.leadership) ? db.leadership : createDefaultLeadership())
      .slice()
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

    const publicGroups = groups
      .filter((g) => g && (!g.status || g.status !== 'Yakunlangan'))
      .map((g) => ({
        id: g.id,
        name: g.name,
        courseId: g.courseId,
        scheduleSummary: g.scheduleSummary || '',
      }));

    res.json({
      courses: activeCourses,
      teachers: publicTeachers,
      groups: publicGroups,
      leadership,
      news: publishedNews,
      gallery: media.filter((m) => m && (m.kind === 'image' || m.kind === 'video')),
      projects: publicProjects,
      settings: db.settings || {},
      stats: {
        coursesCount: activeCourses.length,
        teachersCount: teachers.length,
        studentsCount: students.length,
        groupsCount: groups.length,
      },
    });
  });

  // Public certificate verification
  app.get('/api/certificates/verify/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const cert = db.certificates.find((c) => c.certificateCode.toUpperCase() === code);
    if (!cert) {
      res.status(404).json({ error: 'Bunday ID raqamli sertifikat topilmadi.' });
      return;
    }
    res.json({ certificate: cert });
  });

  // Public admission application
  app.post('/api/applications', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`app:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Juda ko'p ariza yuborildi. Birozdan so'ng qayta urinib ko'ring." });
      return;
    }

    const { fullName, phone, email, age, birthDate, courseId, groupId, preferredSchedule, notes } =
      req.body || {};
    const phoneDigits = typeof phone === 'string' ? phone.replace(/\D/g, '') : '';
    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 3 ||
      typeof phone !== 'string' ||
      phoneDigits.length < 9 ||
      typeof courseId !== 'string' ||
      !db.courses.some((c) => c.id === courseId)
    ) {
      res.status(400).json({ error: "Ism-familiya, kamida 9 ta raqamli telefon raqami va kursni to'g'ri kiriting." });
      return;
    }

    if (typeof email === 'string' && email.trim() && !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: "Email manzili noto'g'ri formatda." });
      return;
    }

    if (typeof groupId === 'string' && groupId.trim() && !db.groups.some((g) => g.id === groupId)) {
      res.status(400).json({ error: 'Tanlangan guruh topilmadi.' });
      return;
    }

    const parsedAge = age !== undefined && age !== '' ? Number(age) : undefined;
    if (parsedAge !== undefined && (!Number.isFinite(parsedAge) || parsedAge < 6 || parsedAge > 90)) {
      res.status(400).json({ error: "Yosh 6 dan 90 gacha bo'lishi kerak." });
      return;
    }

    const tenMinutesAgo = Date.now() - 10 * 60 * 1000;
    const duplicate = db.applications.find(
      (a) =>
        a.courseId === courseId &&
        a.status === 'Kutilmoqda' &&
        a.phone.replace(/\D/g, '') === phoneDigits &&
        new Date(a.createdAt).getTime() >= tenMinutesAgo,
    );
    if (duplicate) {
      res.status(409).json({
        error: "Ushbu telefon raqami bilan ushbu kursga yaqinda ariza yuborilgan. Holatini tekshirib ko'ring.",
      });
      return;
    }

    const now = new Date().toISOString();
    const record: ApplicationRecord = {
      id: `app-${crypto.randomUUID().slice(0, 8)}`,
      fullName: fullName.trim().slice(0, 120),
      phone: phone.trim().slice(0, 40),
      email:
        typeof email === 'string' && EMAIL_REGEX.test(email.trim())
          ? email.trim().toLowerCase().slice(0, 120)
          : undefined,
      age: parsedAge,
      birthDate: typeof birthDate === 'string' && birthDate ? birthDate.slice(0, 20) : undefined,
      courseId,
      groupId: typeof groupId === 'string' && groupId.trim() ? groupId.trim() : undefined,
      preferredSchedule: String(preferredSchedule || 'Kunduzgi').slice(0, 80),
      notes: String(notes || '').slice(0, 600),
      status: 'Kutilmoqda',
      createdAt: now,
    };
    db.applications.unshift(record);

    const course = db.courses.find((c) => c.id === courseId);
    const { date, time } = formatUzDateTime(now);
    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      targetRole: 'admin',
      title: 'Yangi ro‘yxatdan o‘tish (Yangi ariza)',
      message: `${record.fullName} · ${record.phone} · Kurs: "${course?.title || 'Kurs'}" · ${date} ${time} · Holat: Yangi`,
      type: 'info',
      isReadBy: [],
      createdAt: now,
    });
    logActivity(record.fullName, 'Yangi qabul arizasi yubordi', course?.title || 'Kurs');

    await persistDatabase();
    res.status(201).json({ application: record });
  });

  app.get('/api/applications/status', (req, res) => {
    const q = String(req.query.email || req.query.query || '').trim().toLowerCase();
    const digitsOnly = q.replace(/\D/g, '');
    if (!q || q.length < 4) {
      res.status(400).json({ error: 'Telefon raqam yoki email manzilini kiriting.' });
      return;
    }
    const items = db.applications
      .filter((a) => {
        const matchEmail = a.email && a.email.toLowerCase() === q;
        const appDigits = a.phone.replace(/\D/g, '');
        const matchPhone = digitsOnly.length >= 6 && appDigits.includes(digitsOnly);
        return Boolean(matchEmail || matchPhone);
      })
      .map((a) => ({
        id: a.id,
        fullName: a.fullName,
        courseTitle: db.courses.find((c) => c.id === a.courseId)?.title || 'Kurs',
        preferredSchedule: a.preferredSchedule,
        status: a.status,
        reviewNote: a.reviewNote || '',
        createdAt: a.createdAt,
        reviewedAt: a.reviewedAt || '',
      }));
    res.json({ applications: items });
  });

  // Public contact message submission
  app.post('/api/contact-messages', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`contact:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Juda ko'p xabar yuborildi. Birozdan so'ng qayta urinib ko'ring." });
      return;
    }

    const { fullName, phone, email, subject, message } = req.body || {};
    const phoneDigits = typeof phone === 'string' ? phone.replace(/\D/g, '') : '';
    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 3 ||
      typeof phone !== 'string' ||
      phoneDigits.length < 9 ||
      typeof message !== 'string' ||
      message.trim().length < 10
    ) {
      res.status(400).json({
        error: "Ism-familiya (kamida 3 ta belgi), telefon raqami (kamida 9 ta raqam) va xabar (kamida 10 ta belgi) ni to'liq kiriting.",
      });
      return;
    }

    if (typeof email === 'string' && email.trim() && !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: "Email manzili noto'g'ri formatda." });
      return;
    }

    const tenMinutesAgo = Date.now() - 10 * 60 * 1000;
    const duplicate = db.contactMessages.find(
      (m) =>
        m.phone.replace(/\D/g, '') === phoneDigits &&
        m.message.trim().toLowerCase() === message.trim().toLowerCase() &&
        new Date(m.createdAt).getTime() >= tenMinutesAgo,
    );
    if (duplicate) {
      res.status(409).json({ error: 'Ushbu xabaringiz allaqachon qabul qilingan.' });
      return;
    }

    const now = new Date().toISOString();
    const record: ContactMessageRecord = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      fullName: fullName.trim().slice(0, 120),
      phone: phone.trim().slice(0, 40),
      email:
        typeof email === 'string' && EMAIL_REGEX.test(email.trim())
          ? email.trim().toLowerCase().slice(0, 120)
          : undefined,
      subject:
        typeof subject === 'string' && subject.trim()
          ? subject.trim().slice(0, 120)
          : 'Umumiy murojaat',
      message: message.trim().slice(0, 1000),
      status: 'Yangi',
      createdAt: now,
    };

    db.contactMessages.unshift(record);
    const { date, time } = formatUzDateTime(now);
    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      targetRole: 'admin',
      title: 'Yangi murojaat keldi',
      message: `${record.fullName} (${record.phone}) · "${record.subject}" · ${date} ${time} · Holat: Yangi`,
      type: 'info',
      isReadBy: [],
      createdAt: now,
    });
    logActivity(record.fullName, 'Yangi murojaat yubordi', record.subject);

    await persistDatabase();
    res.status(201).json({ contactMessage: record });
  });

  // Auth & Professional Admin/Demo Setup (no hardcoded privileged credentials)
  app.get('/api/auth/setup-status', (_req, res) => {
    const envAdmin = getConfiguredAdminEnv();
    const envManaged = Boolean(envAdmin.email && envAdmin.password);
    res.json({
      requiresSetup: !envManaged && !db.demoSetup?.initialized,
      envManaged,
      emailLockedToEnv: Boolean(envAdmin.email),
    });
  });

  app.get('/api/auth/admin/status', (_req, res) => {
    const envAdmin = getConfiguredAdminEnv();
    const envManaged = Boolean(envAdmin.email && envAdmin.password);
    res.json({
      requiresSetup: !envManaged && !db.demoSetup?.initialized,
      envManaged,
      emailLockedToEnv: Boolean(envAdmin.email),
    });
  });

  app.post('/api/auth/admin/setup', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-setup:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Juda ko'p urinish. Birozdan so'ng qayta urinib ko'ring." });
      return;
    }

    const envAdmin = getConfiguredAdminEnv();
    if (envAdmin.email && envAdmin.password) {
      res.status(403).json({
        error: "Administrator hisobi server muhiti (ENV) orqali allaqachon sozlangan. Email va parol bilan kiring.",
      });
      return;
    }

    if (db.demoSetup?.initialized) {
      res.status(403).json({
        error: "Administrator hisobi allaqachon sozlangan. Tizimga email va parol orqali kiring.",
      });
      return;
    }

    const { adminEmail, adminPassword, fullName } = req.body || {};
    if (
      typeof adminEmail !== 'string' ||
      !EMAIL_REGEX.test(adminEmail.trim()) ||
      typeof adminPassword !== 'string' ||
      adminPassword.length < 8 ||
      adminPassword.length > 128
    ) {
      res.status(400).json({
        error: "To'g'ri administrator email manzili va kamida 8 belgidan iborat kuchli parol kiriting.",
      });
      return;
    }

    const cleanAdminEmail = adminEmail.trim().toLowerCase().slice(0, 120);
    if (!isAdminEmailAllowed(cleanAdminEmail)) {
      res.status(403).json({
        error: "Faqat serverda ruxsat berilgan administrator email manzili bilan sozlash mumkin.",
      });
      return;
    }

    const conflictUser = db.users.find(
      (u) => u.role !== 'admin' && u.email.toLowerCase() === cleanAdminEmail,
    );
    if (conflictUser) {
      res.status(409).json({
        error: "Ushbu email manzili boshqa foydalanuvchi hisobiga biriktirilgan.",
      });
      return;
    }

    const cleanFullName =
      typeof fullName === 'string' && fullName.trim().length >= 2
        ? fullName.trim().slice(0, 100)
        : 'CAMPUS Administrator';

    let adminUser = db.users.find((u) => u.role === 'admin');
    if (adminUser) {
      adminUser.email = cleanAdminEmail;
      adminUser.passwordHash = hashPassword(adminPassword);
      adminUser.fullName = cleanFullName;
      adminUser.tokenVersion = (adminUser.tokenVersion ?? 0) + 1;
    } else {
      adminUser = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        email: cleanAdminEmail,
        passwordHash: hashPassword(adminPassword),
        role: 'admin',
        fullName: cleanFullName,
        phone: db.settings.phone,
        tokenVersion: 1,
        createdAt: new Date().toISOString(),
      };
      db.users.unshift(adminUser);
    }

    db.demoSetup = {
      initialized: true,
      initializedAt: new Date().toISOString(),
    };
    logActivity(adminUser.fullName, 'Administrator hisobi birinchi marta xavfsiz sozlandi', adminUser.email);
    await persistDatabase();

    const token = setSessionCookie(req, res, adminUser);
    res.status(201).json({
      user: toSafeUser(adminUser),
      token,
    });
  });

  app.post('/api/auth/admin/login', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-login:${ip}`, 15, 10 * 60 * 1000)) {
      res.status(429).json({
        error: "Juda ko'p noto'g'ri kirish urinishi. Bir necha daqiqadan so'ng qayta urinib ko'ring.",
      });
      return;
    }

    const { email, password } = req.body || {};
    if (
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim()) ||
      typeof password !== 'string' ||
      !password
    ) {
      res.status(400).json({ error: "To'g'ri administrator email manzili va parolni kiriting." });
      return;
    }

    const cleanEmail = email.trim().toLowerCase().slice(0, 120);
    const envAdmin = getConfiguredAdminEnv();

    if (envAdmin.email && envAdmin.password) {
      if (cleanEmail !== envAdmin.email || !verifyTimingSafeSecret(password, envAdmin.password)) {
        res.status(401).json({ error: "Email yoki parol noto‘g‘ri!" });
        return;
      }
      const adminUser = ensureConfiguredAdminUser(envAdmin.email);
      await persistDatabase();
      const token = setSessionCookie(req, res, adminUser);
      res.json({ user: toSafeUser(adminUser), token });
      return;
    }

    if (!db.demoSetup?.initialized) {
      res.status(403).json({
        error: "Administrator hisobi hali sozlanmagan. Avval birinchi marta administrator email va parolini yarating.",
      });
      return;
    }

    if (!isAdminEmailAllowed(cleanEmail)) {
      res.status(401).json({
        error: "Email yoki parol noto‘g‘ri!",
      });
      return;
    }

    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || user.role !== 'admin' || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Email yoki parol noto‘g‘ri!" });
      return;
    }

    const token = setSessionCookie(req, res, user);
    res.json({ user: toSafeUser(user), token });
  });

  app.post('/api/auth/teacher/login', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`teacher-login:${ip}`, 20, 10 * 60 * 1000)) {
      res.status(429).json({
        error: "Juda ko'p urinish. Bir necha daqiqadan so'ng qayta urinib ko'ring.",
      });
      return;
    }
    const { email, password } = req.body || {};
    if (
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim()) ||
      typeof password !== 'string' ||
      !password
    ) {
      res.status(400).json({ error: "To'g'ri email manzili va parolni kiriting." });
      return;
    }
    const cleanEmail = email.trim().toLowerCase().slice(0, 120);
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Email yoki parol noto‘g‘ri!" });
      return;
    }
    if (user.role !== 'teacher') {
      res.status(403).json({
        error: "Ushbu hisob o‘qituvchi kabinetiga kirish huquqiga ega emas.",
      });
      return;
    }
    if (isTeacherAccountInactive(user)) {
      res.status(403).json({
        error: "O‘qituvchi hisobingiz faol emas. Administrator bilan bog‘laning.",
      });
      return;
    }
    const token = setSessionCookie(req, res, user);
    res.json({ user: toSafeUser(user), token });
  });

  app.post('/api/auth/student/login', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`student-login:${ip}`, 20, 10 * 60 * 1000)) {
      res.status(429).json({
        error: "Juda ko'p urinish. Bir necha daqiqadan so'ng qayta urinib ko'ring.",
      });
      return;
    }
    const { email, password } = req.body || {};
    if (
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim()) ||
      typeof password !== 'string' ||
      !password
    ) {
      res.status(400).json({ error: "To'g'ri email manzili va parolni kiriting." });
      return;
    }
    const cleanEmail = email.trim().toLowerCase().slice(0, 120);
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Email yoki parol noto‘g‘ri!" });
      return;
    }
    if (user.role !== 'student') {
      res.status(403).json({
        error: "Ushbu hisob o‘quvchi kabinetiga kirish huquqiga ega emas.",
      });
      return;
    }
    if (isStudentAccountSuspended(user)) {
      res.status(403).json({
        error: "Hisobingiz vaqtincha muzlatilgan. Administrator bilan bog‘laning.",
      });
      return;
    }
    const token = setSessionCookie(req, res, user);
    res.json({ user: toSafeUser(user), token });
  });

  app.patch('/api/auth/admin/credentials', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const envAdmin = getConfiguredAdminEnv();
    if (envAdmin.email && envAdmin.password) {
      res.status(400).json({
        error: "Administrator ma'lumotlari server muhiti (ENV) orqali boshqariladi. O'zgartirish uchun server sozlamalarini yangilang.",
      });
      return;
    }

    const { currentPassword, newEmail, newPassword, fullName } = req.body || {};
    if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, authUser.passwordHash)) {
      res.status(401).json({ error: "Joriy parol noto'g'ri." });
      return;
    }

    const nextEmail =
      typeof newEmail === 'string' && newEmail.trim().length > 0
        ? newEmail.trim().toLowerCase().slice(0, 120)
        : authUser.email;

    if (!EMAIL_REGEX.test(nextEmail)) {
      res.status(400).json({ error: "To'g'ri email manzilini kiriting." });
      return;
    }

    if (!isAdminEmailAllowed(nextEmail)) {
      res.status(403).json({
        error: "Administrator email manzili serverda belgilangan ruxsat etilgan emailga mos bo'lishi kerak.",
      });
      return;
    }

    const duplicate = db.users.find(
      (u) => u.id !== authUser.id && u.email.toLowerCase() === nextEmail,
    );
    if (duplicate) {
      res.status(409).json({ error: "Bu email manzili boshqa hisobda band qilingan." });
      return;
    }

    if (typeof newPassword === 'string' && newPassword.length > 0) {
      if (newPassword.length < 8 || newPassword.length > 128) {
        res.status(400).json({ error: "Yangi parol kamida 8 ta belgidan iborat bo'lishi kerak." });
        return;
      }
      authUser.passwordHash = hashPassword(newPassword);
    }

    if (typeof fullName === 'string' && fullName.trim().length >= 2) {
      authUser.fullName = fullName.trim().slice(0, 100);
    }

    authUser.email = nextEmail;
    authUser.tokenVersion = (authUser.tokenVersion ?? 0) + 1;
    logActivity(authUser.fullName, "Administrator kirish ma'lumotlarini yangiladi", authUser.email);
    await persistDatabase();

    const token = setSessionCookie(req, res, authUser);
    res.json({ user: toSafeUser(authUser), token });
  });

  app.post('/api/auth/setup-demo', async (req, res) => {
    const envAdmin = getConfiguredAdminEnv();
    if (envAdmin.email && envAdmin.password) {
      res.status(403).json({
        error: "Administrator hisobi server muhiti orqali sozlangan.",
      });
      return;
    }
    if (db.demoSetup?.initialized) {
      res.status(403).json({
        error: 'Taqdimot va boshqaruv hisobi allaqachon sozlangan. Tizimga parol orqali kiring.',
      });
      return;
    }

    const { adminEmail, adminPassword, includeDemoStaffAndStudent } = req.body || {};
    if (
      typeof adminEmail !== 'string' ||
      !EMAIL_REGEX.test(adminEmail.trim()) ||
      typeof adminPassword !== 'string' ||
      adminPassword.length < 6
    ) {
      res.status(400).json({
        error: "Administrator email manzili va kamida 6 belgidan iborat parolni kiriting.",
      });
      return;
    }

    const cleanAdminEmail = adminEmail.trim().toLowerCase().slice(0, 120);
    if (!isAdminEmailAllowed(cleanAdminEmail)) {
      res.status(403).json({
        error: "Faqat ruxsat berilgan administrator email manzili bilan sozlash mumkin.",
      });
      return;
    }

    let adminUser = db.users.find((u) => u.role === 'admin');
    if (adminUser) {
      adminUser.email = cleanAdminEmail;
      adminUser.passwordHash = hashPassword(adminPassword);
    } else {
      adminUser = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        email: cleanAdminEmail,
        passwordHash: hashPassword(adminPassword),
        role: 'admin',
        fullName: 'CAMPUS Administrator',
        phone: db.settings.phone,
        createdAt: new Date().toISOString(),
      };
      db.users.unshift(adminUser);
    }

    const provisionedCredentials: { role: string; email: string; password: string }[] = [];
    if (includeDemoStaffAndStudent) {
      const teacherUser = db.users.find((u) => u.role === 'teacher');
      if (teacherUser) {
        const pwd = `Tch-${crypto.randomBytes(4).toString('hex')}`;
        teacherUser.passwordHash = hashPassword(pwd);
        provisionedCredentials.push({
          role: "O'qituvchi",
          email: teacherUser.email,
          password: pwd,
        });
      }
      const studentUser = db.users.find((u) => u.role === 'student');
      if (studentUser) {
        const pwd = `Stu-${crypto.randomBytes(4).toString('hex')}`;
        studentUser.passwordHash = hashPassword(pwd);
        provisionedCredentials.push({
          role: 'Talaba',
          email: studentUser.email,
          password: pwd,
        });
      }
    }

    db.demoSetup = {
      initialized: true,
      initializedAt: new Date().toISOString(),
    };
    logActivity(adminUser.fullName, 'Boshqaruv va taqdimot hisoblarini sozladi', adminUser.email);
    await persistDatabase();

    const token = setSessionCookie(req, res, adminUser);
    res.json({
      user: toSafeUser(adminUser),
      token,
      provisionedCredentials,
    });
  });

  // Public Student Self-Registration
  app.post('/api/auth/register', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`reg:${ip}`, 12, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Juda ko'p urinish. Birozdan so'ng qayta urinib ko'ring." });
      return;
    }

    const { fullName, email, phone, courseId, groupId, password } = req.body || {};
    const phoneDigits = typeof phone === 'string' ? phone.replace(/\D/g, '') : '';
    const hasEmailInput = typeof email === 'string' && email.trim().length > 0;
    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 3 ||
      typeof password !== 'string' ||
      password.length < 6 ||
      (!hasEmailInput && phoneDigits.length < 9)
    ) {
      res.status(400).json({
        error: "Ism-familiya, to'g'ri telefon raqami (kamida 9 ta raqam) va kamida 6 belgili parol kiriting.",
      });
      return;
    }

    if (hasEmailInput && !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: "Email manzili noto'g'ri formatda." });
      return;
    }

    const cleanPhone = String(phone || '+998').trim().slice(0, 40);
    const cleanEmail = hasEmailInput
      ? email.trim().toLowerCase().slice(0, 120)
      : `talaba.${phoneDigits.slice(-12)}@campus.uz`;

    if (
      db.users.some((u) => u.email.toLowerCase() === cleanEmail) ||
      db.students.some((s) => s.email.toLowerCase() === cleanEmail)
    ) {
      res.status(409).json({
        error: hasEmailInput
          ? "Ushbu email bilan hisob allaqachon ro'yxatdan o'tgan."
          : "Ushbu telefon raqami bilan hisob allaqachon ro'yxatdan o'tgan.",
      });
      return;
    }

    if (
      !hasEmailInput &&
      phoneDigits.length >= 9 &&
      db.students.some((s) => s.phone.replace(/\D/g, '') === phoneDigits)
    ) {
      res.status(409).json({
        error: "Ushbu telefon raqami bilan hisob allaqachon ro'yxatdan o'tgan.",
      });
      return;
    }

    if (typeof courseId === 'string' && courseId.trim() && !db.courses.some((c) => c.id === courseId)) {
      res.status(400).json({ error: 'Tanlangan kurs topilmadi.' });
      return;
    }

    if (typeof groupId === 'string' && groupId.trim() && !db.groups.some((g) => g.id === groupId)) {
      res.status(400).json({ error: 'Tanlangan guruh topilmadi.' });
      return;
    }

    const targetCourse = db.courses.find((c) => c.id === courseId) || db.courses[0];
    const targetGroup =
      (typeof groupId === 'string' && groupId.trim()
        ? db.groups.find((g) => g.id === groupId.trim())
        : undefined) ||
      db.groups.find((g) => g.courseId === targetCourse?.id) ||
      db.groups[0];

    const now = new Date().toISOString();
    const studentId = `stu-${crypto.randomUUID().slice(0, 8)}`;
    const student: StudentRecord = {
      id: studentId,
      studentCode: `CMP-2026-${String(db.students.length + 1).padStart(3, '0')}`,
      fullName: fullName.trim().slice(0, 120),
      email: cleanEmail,
      phone: cleanPhone,
      birthDate: '2005-01-01',
      courseId: targetCourse?.id || '',
      groupId: targetGroup?.id || '',
      avatarUrl: '',
      progressPercent: 5,
      status: 'Faol',
      accountStatus: 'Faol',
      createdAt: now,
    };
    db.students.unshift(student);

    const user: UserRecord = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      email: cleanEmail,
      passwordHash: hashPassword(password),
      role: 'student',
      fullName: student.fullName,
      phone: student.phone,
      studentId,
      createdAt: now,
    };
    db.users.push(user);

    const { date, time } = formatUzDateTime(now);
    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      targetRole: 'admin',
      title: 'Yangi talaba ro‘yxatdan o‘tdi',
      message: `${student.fullName} · ${student.phone} · Kurs: "${targetCourse?.title || 'Kurs'}" · ${date} ${time} · Holat: Yangi`,
      type: 'success',
      isReadBy: [],
      createdAt: now,
    });
    logActivity(student.fullName, 'Yangi talaba hisobi yaratildi', targetCourse?.title || 'Kurs');

    await persistDatabase();
    const token = setSessionCookie(req, res, user);
    res.status(201).json({ user: toSafeUser(user), token });
  });

  app.post('/api/auth/login', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`login:${ip}`, 25, 10 * 60 * 1000)) {
      res.status(429).json({ error: "Juda ko'p kirish urinishi. Bir necha daqiqadan so'ng urinib ko'ring." });
      return;
    }
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email va parolni kiriting.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const envAdmin = getConfiguredAdminEnv();
    if (envAdmin.email && envAdmin.password && cleanEmail === envAdmin.email) {
      if (!verifyTimingSafeSecret(password, envAdmin.password)) {
        res.status(401).json({ error: "Email yoki parol noto'g'ri." });
        return;
      }
      const adminUser = ensureConfiguredAdminUser(envAdmin.email);
      await persistDatabase();
      const token = setSessionCookie(req, res, adminUser);
      res.json({ user: toSafeUser(adminUser), token });
      return;
    }

    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Email yoki parol noto'g'ri." });
      return;
    }
    if (user.role === 'admin' && (!isAdminEmailAllowed(user.email) || (envAdmin.email && envAdmin.password))) {
      res.status(401).json({ error: "Email yoki parol noto'g'ri." });
      return;
    }
    if (isStudentAccountSuspended(user)) {
      res.status(403).json({
        error: "Hisobingiz vaqtincha muzlatilgan. Administrator bilan bog'laning.",
      });
      return;
    }
    if (isTeacherAccountInactive(user)) {
      res.status(403).json({
        error: "O'qituvchi hisobingiz faol emas. Administrator bilan bog'laning.",
      });
      return;
    }
    const token = setSessionCookie(req, res, user);
    res.json({ user: toSafeUser(user), token });
  });

  app.post('/api/auth/logout', async (req, res) => {
    const user = getAuthenticatedUser(req);
    if (user) {
      user.tokenVersion = (user.tokenVersion ?? 0) + 1;
      await persistDatabase();
    }
    const clearAttrs = isHttpsRequest(req)
      ? 'HttpOnly; Path=/; SameSite=None; Secure; Partitioned; Max-Age=0'
      : 'HttpOnly; Path=/; SameSite=Lax; Max-Age=0';
    res.setHeader('Set-Cookie', `campus_session=; ${clearAttrs}`);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const user = getAuthenticatedUser(req);
    if (!user || isStudentAccountSuspended(user) || isTeacherAccountInactive(user)) {
      if (
        cookies.campus_session ||
        (user && (isStudentAccountSuspended(user) || isTeacherAccountInactive(user)))
      ) {
        const clearAttrs = isHttpsRequest(req)
          ? 'HttpOnly; Path=/; SameSite=None; Secure; Partitioned; Max-Age=0'
          : 'HttpOnly; Path=/; SameSite=Lax; Max-Age=0';
        res.setHeader('Set-Cookie', `campus_session=; ${clearAttrs}`);
      }
      res.json({ user: null });
      return;
    }
    const token = setSessionCookie(req, res, user);
    res.json({ user: toSafeUser(user), token });
  });

  app.post('/api/auth/forgot-password', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Juda ko'p so'rov. Birozdan so'ng urinib ko'ring." });
      return;
    }
    const { email } = req.body || {};
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: "To'g'ri email manzilini kiriting." });
      return;
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (user && user.role !== 'admin') {
      const code = String(crypto.randomInt(100000, 999999));
      user.resetCode = code;
      user.resetExpiresAt = Date.now() + 15 * 60 * 1000;
      user.resetAttempts = 0;
      await persistDatabase();
    }
    res.json({
      message:
        "Agar ushbu email ro'yxatdan o'tgan bo'lsa, parolni tiklash so'rovi qayd etildi. Parolni yangilash uchun akademiya administratori bilan bog'laning.",
    });
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`reset:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: "Juda ko'p urinish. Birozdan so'ng urinib ko'ring." });
      return;
    }
    const { email, code, newPassword } = req.body || {};
    if (
      typeof email !== 'string' ||
      typeof code !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 6
    ) {
      res.status(400).json({ error: "Email, tasdiqlash kodi va kamida 6 belgili yangi parolni kiriting." });
      return;
    }
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !user.resetCode || !user.resetExpiresAt || Date.now() > user.resetExpiresAt) {
      res.status(400).json({ error: "Tiklash kodi noto'g'ri yoki muddati tugagan." });
      return;
    }
    const expectedBuf = Buffer.from(user.resetCode, 'utf8');
    const providedBuf = Buffer.from(code.trim(), 'utf8');
    const matches =
      expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);
    if (!matches) {
      user.resetAttempts = (user.resetAttempts || 0) + 1;
      if (user.resetAttempts >= 5) {
        user.resetCode = undefined;
        user.resetExpiresAt = undefined;
        user.resetAttempts = 0;
      }
      await persistDatabase();
      res.status(400).json({ error: "Tiklash kodi noto'g'ri yoki muddati tugagan." });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    user.resetCode = undefined;
    user.resetExpiresAt = undefined;
    user.resetAttempts = undefined;
    await persistDatabase();
    res.json({ message: 'Parol muvaffaqiyatli yangilandi. Endi yangi parol bilan tizimga kiring.' });
  });

  // Notifications mark read
  app.post('/api/notifications/:id/read', requireAuth, async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const item = db.notifications.find((n) => n.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Bildirishnoma topilmadi.' });
      return;
    }
    const isVisible =
      item.targetRole === 'all' ||
      (item.targetRole === authUser.role && !item.targetUserId) ||
      item.targetUserId === authUser.id;
    if (!isVisible) {
      res.status(403).json({ error: "Ushbu bildirishnomaga kirish ruxsati yo'q." });
      return;
    }
    if (!item.isReadBy.includes(authUser.id)) {
      item.isReadBy.push(authUser.id);
      await persistDatabase();
    }
    res.json({ ok: true });
  });

  app.post('/api/notifications/read-all', requireAuth, async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    let changed = false;
    for (const item of db.notifications) {
      const isVisible =
        item.targetRole === 'all' ||
        (item.targetRole === authUser.role && !item.targetUserId) ||
        item.targetUserId === authUser.id;
      if (isVisible && !item.isReadBy.includes(authUser.id)) {
        item.isReadBy.push(authUser.id);
        changed = true;
      }
    }
    if (changed) await persistDatabase();
    res.json({ ok: true });
  });

  app.get('/api/ai/status', (_req, res) => {
    const client = getAiClient();
    res.json({
      configured: Boolean(client),
      message: client
        ? "CAMPUS AI o'quv yordamchisi faol."
        : "AI yordamchisi hozircha sozlanmagan: server muhitida GEMINI_API_KEY kiritilmagan.",
    });
  });

  // CAMPUS AI Assistant (tutor, error debugger, practice exercise generator)
  app.post('/api/ai/chat', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`ai:${ip}`, 30, 10 * 60 * 1000)) {
      res.status(429).json({
        error: "Juda ko'p so'rov yuborildi. Biroz kutib qayta urinib ko'ring.",
      });
      return;
    }

    const client = getAiClient();
    if (!client) {
      res.status(503).json({
        error:
          "AI xizmati sozlanmagan: server muhitida GEMINI_API_KEY kiritilmagan. Settings > Secrets yoki Vercel Environment Variables bo‘limida GEMINI_API_KEY ni sozlang.",
      });
      return;
    }

    const { message, history, mode, topic, codeContext } = req.body || {};
    if (typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Savol matnini kiriting.' });
      return;
    }
    const cleanMessage = message.trim().slice(0, 4000);
    const cleanCode =
      typeof codeContext === 'string' && codeContext.trim()
        ? codeContext.trim().slice(0, 6000)
        : '';

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-10)
          .filter(
            (h): h is { role?: string; text?: string } =>
              Boolean(h) && typeof h === 'object' && typeof h.text === 'string' && h.text.trim().length > 0,
          )
          .map((h) => ({
            role: h.role === 'model' ? 'model' : 'user',
            text: String(h.text).trim().slice(0, 2500),
          }))
      : [];

    const modeHint =
      mode === 'explain-error'
        ? "Talaba kodidagi xatolarni aniq toping, nima uchun xato yuz berganini sodda O'zbek tilida tushuntiring va to'g'rilangan kod misolini ```til ... ``` blokida bering."
        : mode === 'practice'
          ? "Talaba darajasiga mos 2-3 ta amaliy mashq yoki kichik kodlash topshirig'i yarating, kutilayotgan natija va bosqichma-bosqich maslahatlarni O'zbek tilida yozing."
          : "Savolga sodda, bosqichma-bosqich, amaliy kod misollari (```til ... ```) bilan O'zbek tilida javob bering.";

    const topicHint =
      typeof topic === 'string' && topic.trim()
        ? `Fokus yo'nalishi: ${topic.trim().slice(0, 60)}.`
        : '';

    const fullUserPrompt = cleanCode
      ? `${cleanMessage}\n\nKod matni:\n\`\`\`\n${cleanCode}\n\`\`\``
      : cleanMessage;

    const systemInstruction = [
      "Siz CAMPUS AYTI ACADEMY (IT Center Oltinko‘l, Andijon viloyati) rasmiy AI ustoz va o'quv yordamchisisiz.",
      "Yo'nalishlaringiz: HTML, CSS, JavaScript, TypeScript, Python, kod xatolarini topish va tushuntirish, Sun'iy intellekt, Robototexnika va Grafik dizayn.",
      topicHint,
      modeHint,
      "Har doim O'zbek tilida (lotin alifbosida), do'stona, sodda, tartibli (sarlavha, ro'yxat, kod bloklari bilan) javob bering.",
      "O'quvchiga tushunarli bo'lishi uchun bosqichma-bosqich tushuntiring.",
    ]
      .filter(Boolean)
      .join(' ');

    const interactionInput =
      safeHistory.length > 0
        ? [
            ...safeHistory.map((turn) =>
              turn.role === 'model'
                ? { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.text }] }
                : { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.text }] },
            ),
            { type: 'user_input' as const, content: [{ type: 'text' as const, text: fullUserPrompt }] },
          ]
        : fullUserPrompt;

    const callModel = () =>
      withTimeout(
        client.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: interactionInput,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        28000,
      );

    try {
      let interaction;
      try {
        interaction = await callModel();
      } catch (firstErr) {
        const firstMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        const isTransient =
          firstMsg.includes('503') ||
          firstMsg.includes('UNAVAILABLE') ||
          firstMsg.includes('429') ||
          firstMsg.includes('RESOURCE_EXHAUSTED');
        if (!isTransient) throw firstErr;
        await new Promise((resolve) => setTimeout(resolve, 600));
        interaction = await callModel();
      }

      const reply = (interaction.output_text || '').trim();
      if (!reply) {
        res.status(502).json({ error: "AI modelidan bo'sh javob qaytdi. Iltimos, qayta urinib ko'ring." });
        return;
      }
      res.json({ reply });
    } catch (err) {
      const status =
        err && typeof err === 'object' && 'status' in err ? Number((err as { status?: unknown }).status) : 0;
      const rawMsg = err instanceof Error ? err.message : String(err);
      console.error('[ai] Gemini request failed:', { status, code: rawMsg.slice(0, 120) });

      if (rawMsg === 'AI_REQUEST_TIMEOUT') {
        res.status(504).json({
          error: "AI javobi kutilganidan uzoq davom etdi. Qayta urinib ko‘ring.",
        });
        return;
      }
      if (
        status === 400 && rawMsg.includes('API_KEY') ||
        status === 401 ||
        status === 403 ||
        rawMsg.includes('API_KEY_INVALID') ||
        rawMsg.includes('PERMISSION_DENIED')
      ) {
        res.status(503).json({
          error:
            "GEMINI_API_KEY yaroqsiz yoki ruxsat etilmagan. Settings > Secrets yoki Vercel Environment Variables bo‘limidagi kalitni tekshiring.",
        });
        return;
      }
      if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            "AI so‘rovlar limiti vaqtincha tugadi yoki xizmat band. Biroz kutib qayta urinib ko‘ring.",
        });
        return;
      }
      if (status === 503 || rawMsg.includes('UNAVAILABLE')) {
        res.status(503).json({
          error:
            "AI xizmati hozir yuqori yuklama ostida. Bir necha soniyadan so‘ng qayta urinib ko‘ring.",
        });
        return;
      }
      res.status(502).json({
        error: "AI bilan bog‘lanishda xatolik yuz berdi. Birozdan so‘ng qayta urinib ko‘ring.",
      });
    }
  });

  // Student Panel API
  app.get('/api/student/dashboard', requireRole('student', 'admin'), (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const requestedStudentId =
      authUser.role === 'admin' && typeof req.query.studentId === 'string'
        ? req.query.studentId
        : authUser.studentId;

    const student = db.students.find((s) => s.id === requestedStudentId);
    if (!student) {
      res.status(404).json({ error: "Talaba profili topilmadi. Administrator bilan bog'laning." });
      return;
    }

    const course = db.courses.find((c) => c.id === student.courseId) || null;
    const group = db.groups.find((g) => g.id === student.groupId) || null;
    const teacherRaw = group ? db.teachers.find((t) => t.id === group.teacherId) : null;
    const teacher = teacherRaw
      ? {
          id: teacherRaw.id,
          fullName: teacherRaw.fullName,
          specialization: teacherRaw.specialization,
          bio: teacherRaw.bio,
          experienceYears: teacherRaw.experienceYears,
          avatarUrl: teacherRaw.avatarUrl,
        }
      : null;

    const schedules = student.groupId
      ? db.schedules.filter((s) => s.groupId === student.groupId)
      : [];
    const grades = db.grades.filter((g) => g.studentId === student.id);
    const attendance = db.attendance.filter((a) => a.studentId === student.id);
    const assignments = student.groupId
      ? db.assignments.filter((a) => a.groupId === student.groupId)
      : [];
    const submissions = db.submissions.filter((s) => s.studentId === student.id);
    const materials = db.materials.filter(
      (m) =>
        (Boolean(student.groupId) && m.groupId === student.groupId) ||
        (Boolean(student.courseId) && m.courseId === student.courseId),
    );
    const testAttempts = (db.testAttempts || []).filter((ta) => ta.studentId === student.id);
    const tests = (db.tests || [])
      .filter((t) => Boolean(student.groupId) && t.groupId === student.groupId)
      .map((t) => {
        const attemptsForTest = testAttempts.filter((a) => a.testId === t.id);
        const canRevealSolutions =
          t.status === 'Yopiq' || attemptsForTest.length >= t.maxAttempts;
        return {
          ...t,
          questions: t.questions.map((q) =>
            canRevealSolutions
              ? q
              : {
                  id: q.id,
                  prompt: q.prompt,
                  options: q.options,
                  points: q.points,
                },
          ),
        };
      });
    const projects = db.projects
      .filter((p) => p.studentId === student.id)
      .map((p) => ({
        ...p,
        studentName: student.fullName,
        courseTitle: course?.title || p.category,
      }));
    const certificates = db.certificates.filter((c) => c.studentId === student.id);
    const payments = db.payments.filter((p) => p.studentId === student.id);
    const gamification = computeGamificationForStudent(student.id);
    const notifications = db.notifications.filter(
      (n) =>
        n.targetRole === 'all' ||
        (n.targetRole === 'student' && !n.targetUserId) ||
        n.targetUserId === authUser.id ||
        n.senderUserId === authUser.id,
    );
    const today = new Date().toISOString().slice(0, 10);
    const news = db.news.filter(
      (n) => n.status === 'published' && (!n.scheduledFor || n.scheduledFor <= today),
    );

    res.json({
      student,
      course,
      group,
      teacher,
      schedules,
      grades,
      attendance,
      assignments,
      submissions,
      materials,
      tests,
      testAttempts,
      projects,
      certificates,
      payments,
      gamification,
      notifications,
      news,
    });
  });

  app.patch('/api/student/profile', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === authUser.studentId);
    if (!student) {
      res.status(404).json({ error: 'Talaba profili topilmadi.' });
      return;
    }
    const { fullName, phone, avatarUrl, birthDate } = req.body || {};
    if (typeof fullName === 'string' && fullName.trim().length >= 3) {
      student.fullName = fullName.trim().slice(0, 120);
      authUser.fullName = student.fullName;
    }
    if (typeof phone === 'string' && phone.trim().length >= 7) {
      student.phone = phone.trim().slice(0, 40);
      authUser.phone = student.phone;
    }
    if (typeof birthDate === 'string' && birthDate.trim()) {
      student.birthDate = birthDate.trim().slice(0, 20);
    }
    if (typeof avatarUrl === 'string') {
      student.avatarUrl = sanitizeSafeUrl(avatarUrl, '');
      authUser.avatarUrl = student.avatarUrl;
    }
    await persistDatabase();
    res.json({ student, user: toSafeUser(authUser) });
  });

  app.patch('/api/student/password', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { currentPassword, newPassword } = req.body || {};
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 6
    ) {
      res.status(400).json({ error: 'Joriy parol va kamida 6 belgili yangi parolni kiriting.' });
      return;
    }
    if (!verifyPassword(currentPassword, authUser.passwordHash)) {
      res.status(400).json({ error: "Joriy parol noto'g'ri kiritildi." });
      return;
    }
    authUser.passwordHash = hashPassword(newPassword);
    authUser.tokenVersion = (authUser.tokenVersion ?? 0) + 1;
    await persistDatabase();
    const token = setSessionCookie(req, res, authUser);
    res.json({ ok: true, token, message: 'Parol muvaffaqiyatli yangilandi.' });
  });

  app.post('/api/student/progress/toggle-module', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === authUser.studentId);
    if (!student) {
      res.status(404).json({ error: 'Talaba profili topilmadi.' });
      return;
    }
    const course = db.courses.find((c) => c.id === student.courseId);
    const moduleIndex = Number(req.body?.moduleIndex);
    if (
      !course ||
      !Number.isInteger(moduleIndex) ||
      moduleIndex < 0 ||
      moduleIndex >= course.curriculum.length
    ) {
      res.status(400).json({ error: "Modul indeksi noto'g'ri." });
      return;
    }
    const list = Array.isArray(student.completedModules) ? [...student.completedModules] : [];
    const existingIdx = list.indexOf(moduleIndex);
    if (existingIdx >= 0) {
      list.splice(existingIdx, 1);
    } else {
      list.push(moduleIndex);
    }
    student.completedModules = list.sort((a, b) => a - b);
    if (course.curriculum.length > 0) {
      student.progressPercent = Math.round(
        (student.completedModules.length / course.curriculum.length) * 100,
      );
    }
    await persistDatabase();
    res.json({ student });
  });

  app.post('/api/student/materials/:id/complete', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === authUser.studentId);
    if (!student) {
      res.status(404).json({ error: 'Talaba profili topilmadi.' });
      return;
    }
    const material = db.materials.find(
      (m) => m.id === req.params.id && (m.groupId === student.groupId || m.courseId === student.courseId),
    );
    if (!material) {
      res.status(404).json({ error: 'Material topilmadi.' });
      return;
    }
    const ids = Array.isArray(student.completedMaterialIds) ? [...student.completedMaterialIds] : [];
    if (!ids.includes(material.id)) {
      ids.push(material.id);
      student.completedMaterialIds = ids;
      await persistDatabase();
    }
    res.json({ completedMaterialIds: student.completedMaterialIds });
  });

  app.post('/api/student/tests/:id/submit', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === authUser.studentId);
    if (!student) {
      res.status(404).json({ error: 'Talaba profili topilmadi.' });
      return;
    }
    const test = (db.tests || []).find((t) => t.id === req.params.id && t.groupId === student.groupId);
    if (!test) {
      res.status(404).json({ error: 'Test topilmadi yoki sizning guruhingizga tegishli emas.' });
      return;
    }
    if (test.status !== 'Faol') {
      res.status(400).json({ error: 'Ushbu test hozir yopiq.' });
      return;
    }
    const previousAttempts = (db.testAttempts || []).filter(
      (a) => a.testId === test.id && a.studentId === student.id,
    );
    if (previousAttempts.length >= test.maxAttempts) {
      res.status(400).json({ error: `Maksimal urinishlar soni (${test.maxAttempts}) tugagan.` });
      return;
    }
    const { answers, durationSeconds } = req.body || {};
    if (!Array.isArray(answers) || answers.length !== test.questions.length) {
      res.status(400).json({ error: 'Barcha savollarga javob tanlang.' });
      return;
    }
    const normalizedAnswers = answers.map((a) => (Number.isInteger(a) ? Number(a) : -1));
    let score = 0;
    let maxScore = 0;
    test.questions.forEach((q, idx) => {
      const pts = Math.max(1, Number(q.points) || 10);
      maxScore += pts;
      if (normalizedAnswers[idx] === q.correctIndex) {
        score += pts;
      }
    });
    const percent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const passed = percent >= test.passingScorePercent;
    const now = new Date().toISOString();

    const attempt: TestAttemptRecord = {
      id: `attp-${crypto.randomUUID().slice(0, 8)}`,
      testId: test.id,
      studentId: student.id,
      groupId: student.groupId,
      answers: normalizedAnswers,
      score,
      maxScore,
      percent,
      passed,
      durationSeconds: Math.max(0, Math.round(Number(durationSeconds) || 0)),
      submittedAt: now,
    };
    db.testAttempts.unshift(attempt);

    db.grades.unshift({
      id: `grd-${crypto.randomUUID().slice(0, 8)}`,
      studentId: student.id,
      groupId: student.groupId,
      courseId: test.courseId,
      teacherId: test.teacherId,
      title: `Onlayn test: ${test.title}`,
      score,
      maxScore,
      date: now.slice(0, 10),
      comment: passed ? `Muvaffaqiyatli o'tdi (${percent}%)` : `Qayta tayyorlanish tavsiya etiladi (${percent}%)`,
    });

    const teacherUser = db.users.find((u) => u.teacherId === test.teacherId);
    if (teacherUser) {
      db.notifications.unshift({
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        targetRole: 'teacher',
        targetUserId: teacherUser.id,
        senderUserId: authUser.id,
        senderName: student.fullName,
        groupId: student.groupId,
        title: `Test topshirildi: ${student.fullName}`,
        message: `"${test.title}" — Natija: ${score}/${maxScore} (${percent}%)`,
        type: passed ? 'success' : 'warning',
        isReadBy: [],
        createdAt: now,
      });
    }
    logActivity(student.fullName, `Onlayn test topshirdi (${percent}%)`, test.title);
    await persistDatabase();

    const canRevealSolutions = previousAttempts.length + 1 >= test.maxAttempts;
    res.status(201).json({
      attempt,
      testWithSolutions: canRevealSolutions ? test : undefined,
    });
  });

  app.post('/api/student/message-teacher', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === authUser.studentId);
    if (!student) {
      res.status(404).json({ error: 'Talaba profili topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === student.groupId);
    const teacherUser = group ? db.users.find((u) => u.teacherId === group.teacherId) : null;
    if (!group || !teacherUser) {
      res.status(404).json({ error: "Guruh o'qituvchisi topilmadi." });
      return;
    }
    const { title, message } = req.body || {};
    if (typeof title !== 'string' || !title.trim() || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Xabar sarlavhasi va matnini kiriting.' });
      return;
    }
    const item: NotificationRecord = {
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      targetRole: 'teacher',
      targetUserId: teacherUser.id,
      senderUserId: authUser.id,
      senderName: student.fullName,
      groupId: group.id,
      title: `[Talabadan savol] ${title.trim().slice(0, 100)}`,
      message: `${student.fullName} (${group.name}): ${message.trim().slice(0, 500)}`,
      type: 'info',
      isReadBy: [],
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(item);
    await persistDatabase();
    res.status(201).json({ notification: item });
  });

  // Student Homework Submission
  app.post('/api/student/submissions', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === authUser.studentId);
    if (!student) {
      res.status(404).json({ error: 'Talaba profili topilmadi.' });
      return;
    }
    const { assignmentId, contentText, projectUrl, attachmentUrl } = req.body || {};
    const assignment = db.assignments.find(
      (a) => a.id === assignmentId && a.groupId === student.groupId,
    );
    if (!assignment) {
      res.status(404).json({ error: 'Topshiriq topilmadi yoki sizning guruhingizga tegishli emas.' });
      return;
    }
    if (!contentText && !projectUrl && !attachmentUrl) {
      res.status(400).json({ error: 'Javob matni, havola yoki fayl yuklang.' });
      return;
    }

    const safeProjectUrl = projectUrl ? sanitizeSafeUrl(projectUrl, '') : undefined;
    const safeAttachmentUrl = attachmentUrl ? sanitizeSafeUrl(attachmentUrl, '') : undefined;

    const now = new Date().toISOString();
    const existing = db.submissions.find(
      (s) => s.assignmentId === assignment.id && s.studentId === student.id,
    );
    if (existing) {
      existing.contentText = String(contentText || '').trim().slice(0, 2000);
      existing.projectUrl = safeProjectUrl;
      existing.attachmentUrl = safeAttachmentUrl;
      existing.status = 'Topshirildi';
      existing.submittedAt = now;
      await persistDatabase();
      res.json({ submission: existing });
      return;
    }

    const record: AssignmentSubmissionRecord = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      assignmentId: assignment.id,
      studentId: student.id,
      groupId: student.groupId,
      contentText: String(contentText || '').trim().slice(0, 2000),
      projectUrl: safeProjectUrl,
      attachmentUrl: safeAttachmentUrl,
      status: 'Topshirildi',
      submittedAt: now,
    };
    db.submissions.unshift(record);

    const teacherUser = db.users.find((u) => u.teacherId === assignment.teacherId);
    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      targetRole: 'teacher',
      targetUserId: teacherUser?.id,
      title: `Vazifa topshirildi: ${student.fullName}`,
      message: `"${assignment.title}" topshirig'i bo'yicha yangi javob keldi.`,
      type: 'info',
      isReadBy: [],
      createdAt: now,
    });
    logActivity(student.fullName, 'Uy vazifasini topshirdi', assignment.title);
    await persistDatabase();
    res.status(201).json({ submission: record });
  });

  // Student Projects Portfolio & Coding Lab Saves
  app.post('/api/student/projects', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === authUser.studentId);
    if (!student) {
      res.status(404).json({ error: 'Talaba profili topilmadi.' });
      return;
    }
    const { title, description, category, imageUrl, demoUrl, htmlCode, cssCode, jsCode, isPublic } =
      req.body || {};
    if (!title || !description) {
      res.status(400).json({ error: 'Loyiha nomi va tavsifini kiriting.' });
      return;
    }
    const validCategories: ProjectCategory[] = [
      'HTML',
      'CSS',
      'JavaScript',
      'AI',
      'Robotics',
      'Graphic Design',
    ];
    const safeCategory = validCategories.includes(category) ? category : 'JavaScript';
    const now = new Date().toISOString();
    const project: StudentProjectRecord = {
      id: `prj-${crypto.randomUUID().slice(0, 8)}`,
      studentId: student.id,
      title: String(title).trim().slice(0, 140),
      description: String(description).trim().slice(0, 800),
      category: safeCategory,
      imageUrl: sanitizeSafeUrl(
        imageUrl,
        '/src/assets/images/course_web_design_1796650444110.jpg',
      ),
      demoUrl: demoUrl ? sanitizeSafeUrl(demoUrl, '') || undefined : undefined,
      htmlCode: typeof htmlCode === 'string' ? htmlCode.slice(0, 20000) : undefined,
      cssCode: typeof cssCode === 'string' ? cssCode.slice(0, 20000) : undefined,
      jsCode: typeof jsCode === 'string' ? jsCode.slice(0, 20000) : undefined,
      isPublic: isPublic !== false,
      createdAt: now,
      updatedAt: now,
    };
    db.projects.unshift(project);
    logActivity(student.fullName, 'Yangi loyiha yaratdi', project.title);
    await persistDatabase();
    res.status(201).json({ project });
  });

  app.put('/api/student/projects/:id', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Loyiha topilmadi.' });
      return;
    }
    if (project.studentId !== authUser.studentId) {
      res.status(403).json({ error: 'Faqat o‘zingizning loyihangizni tahrirlashingiz mumkin.' });
      return;
    }
    const { title, description, category, imageUrl, demoUrl, htmlCode, cssCode, jsCode, isPublic } =
      req.body || {};
    const validCategories: ProjectCategory[] = [
      'HTML',
      'CSS',
      'JavaScript',
      'AI',
      'Robotics',
      'Graphic Design',
    ];
    if (typeof title === 'string' && title.trim()) project.title = title.trim().slice(0, 140);
    if (typeof description === 'string') project.description = description.trim().slice(0, 800);
    if (validCategories.includes(category)) project.category = category;
    if (typeof imageUrl === 'string') project.imageUrl = sanitizeSafeUrl(imageUrl, project.imageUrl);
    if (typeof demoUrl === 'string') project.demoUrl = sanitizeSafeUrl(demoUrl, '') || undefined;
    if (typeof htmlCode === 'string') project.htmlCode = htmlCode.slice(0, 20000);
    if (typeof cssCode === 'string') project.cssCode = cssCode.slice(0, 20000);
    if (typeof jsCode === 'string') project.jsCode = jsCode.slice(0, 20000);
    if (typeof isPublic === 'boolean') project.isPublic = isPublic;
    project.updatedAt = new Date().toISOString();
    await persistDatabase();
    res.json({ project });
  });

  app.delete('/api/student/projects/:id', requireRole('student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.projects.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Loyiha topilmadi.' });
      return;
    }
    if (db.projects[idx].studentId !== authUser.studentId) {
      res.status(403).json({ error: 'Faqat o‘zingizning loyihangizni o‘chirishingiz mumkin.' });
      return;
    }
    db.projects.splice(idx, 1);
    await persistDatabase();
    res.json({ ok: true });
  });

  // Teacher Panel API
  app.get('/api/teacher/dashboard', requireRole('teacher', 'admin'), (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const targetTeacherId =
      authUser.role === 'admin' && typeof req.query.teacherId === 'string'
        ? req.query.teacherId
        : authUser.teacherId;

    const teacher = db.teachers.find((t) => t.id === targetTeacherId);
    if (!teacher) {
      res.status(404).json({ error: "O'qituvchi profili topilmadi." });
      return;
    }

    const groups = db.groups.filter((g) => g.teacherId === teacher.id);
    const groupIds = new Set(groups.map((g) => g.id));
    const students = db.students.filter((s) => groupIds.has(s.groupId));
    const schedules = db.schedules.filter((s) => groupIds.has(s.groupId));
    const grades = db.grades.filter((g) => groupIds.has(g.groupId));
    const attendance = db.attendance.filter((a) => groupIds.has(a.groupId));
    const assignments = db.assignments.filter((a) => groupIds.has(a.groupId));
    const submissions = db.submissions.filter((s) => groupIds.has(s.groupId));
    const materials = db.materials.filter((m) => groupIds.has(m.groupId));
    const tests = (db.tests || []).filter((t) => groupIds.has(t.groupId));
    const testAttempts = (db.testAttempts || []).filter((a) => groupIds.has(a.groupId));
    const assignedCourseIdSet = new Set([
      ...(teacher.assignedCourseIds || []),
      ...groups.map((g) => g.courseId),
      ...db.courses.filter((c) => c.teacherId === teacher.id).map((c) => c.id),
    ]);
    const courses = db.courses.filter((c) => assignedCourseIdSet.has(c.id));
    const notifications = db.notifications.filter(
      (n) =>
        n.targetRole === 'all' ||
        (n.targetRole === 'teacher' && !n.targetUserId) ||
        n.targetUserId === authUser.id ||
        n.senderUserId === authUser.id,
    );

    res.json({
      teacher,
      groups,
      students,
      schedules,
      grades,
      attendance,
      assignments,
      submissions,
      materials,
      tests,
      testAttempts,
      courses,
      notifications,
    });
  });

  app.patch('/api/teacher/profile', requireRole('teacher'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const teacher = db.teachers.find((t) => t.id === authUser.teacherId);
    if (!teacher) {
      res.status(404).json({ error: "O'qituvchi profili topilmadi." });
      return;
    }
    const { fullName, phone, bio, avatarUrl } = req.body || {};
    if (typeof fullName === 'string' && fullName.trim().length >= 3) {
      teacher.fullName = fullName.trim().slice(0, 120);
      authUser.fullName = teacher.fullName;
    }
    if (typeof phone === 'string' && phone.trim().length >= 7) {
      teacher.phone = phone.trim().slice(0, 40);
      authUser.phone = teacher.phone;
    }
    if (typeof bio === 'string') teacher.bio = bio.trim().slice(0, 500);
    if (typeof avatarUrl === 'string') {
      teacher.avatarUrl = sanitizeSafeUrl(avatarUrl, '');
      authUser.avatarUrl = teacher.avatarUrl;
    }
    await persistDatabase();
    res.json({ teacher, user: toSafeUser(authUser) });
  });

  app.patch('/api/teacher/password', requireRole('teacher'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { currentPassword, newPassword } = req.body || {};
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 6
    ) {
      res.status(400).json({ error: 'Joriy parol va kamida 6 belgili yangi parolni kiriting.' });
      return;
    }
    if (!verifyPassword(currentPassword, authUser.passwordHash)) {
      res.status(400).json({ error: "Joriy parol noto'g'ri kiritildi." });
      return;
    }
    authUser.passwordHash = hashPassword(newPassword);
    authUser.tokenVersion = (authUser.tokenVersion ?? 0) + 1;
    await persistDatabase();
    const token = setSessionCookie(req, res, authUser);
    res.json({ ok: true, token, message: 'Parol muvaffaqiyatli yangilandi.' });
  });

  app.patch('/api/teacher/students/:id/progress', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Talaba topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === student.groupId);
    if (authUser.role === 'teacher' && (!group || group.teacherId !== authUser.teacherId)) {
      res.status(403).json({ error: 'Faqat o‘zingizning guruhingizdagi talaba progressini yangilay olasiz.' });
      return;
    }
    const pct = Number(req.body?.progressPercent);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      res.status(400).json({ error: "Progress 0 dan 100 gacha bo'lishi kerak." });
      return;
    }
    student.progressPercent = Math.round(pct);
    logActivity(authUser.fullName, `Progressni yangiladi (${student.progressPercent}%)`, student.fullName);
    await persistDatabase();
    res.json({ student });
  });

  app.post('/api/teacher/grades', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { studentId, groupId, title, score, maxScore, comment } = req.body || {};
    const group = db.groups.find((g) => g.id === groupId);
    const student = db.students.find((s) => s.id === studentId && s.groupId === groupId);
    if (!group || !student) {
      res.status(404).json({ error: 'Guruh yoki talaba topilmadi.' });
      return;
    }
    if (authUser.role === 'teacher' && group.teacherId !== authUser.teacherId) {
      res.status(403).json({ error: 'Faqat biriktirilgan guruhlarga baho qoʻyishingiz mumkin.' });
      return;
    }
    const numScore = Number(score);
    const numMax = Number(maxScore || 100);
    if (!title || Number.isNaN(numScore) || numScore < 0 || numScore > numMax) {
      res.status(400).json({ error: "Baho qiymati va mavzuni to'g'ri kiriting." });
      return;
    }
    const now = new Date().toISOString();
    const record: GradeRecord = {
      id: `grd-${crypto.randomUUID().slice(0, 8)}`,
      studentId: student.id,
      groupId: group.id,
      courseId: group.courseId,
      teacherId: group.teacherId,
      title: String(title).trim().slice(0, 140),
      score: numScore,
      maxScore: numMax,
      date: now.slice(0, 10),
      comment: String(comment || '').trim().slice(0, 300),
    };
    db.grades.unshift(record);

    const stuUser = db.users.find((u) => u.studentId === student.id);
    if (stuUser) {
      db.notifications.unshift({
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        targetRole: 'student',
        targetUserId: stuUser.id,
        senderUserId: authUser.id,
        senderName: authUser.fullName,
        groupId: group.id,
        title: `Yangi baho: ${record.score}/${record.maxScore}`,
        message: `"${record.title}" bo'yicha baho qo'yildi.`,
        type: 'success',
        isReadBy: [],
        createdAt: now,
      });
    }
    logActivity(authUser.fullName, `Baho qo'ydi (${record.score}/${record.maxScore})`, student.fullName);
    await persistDatabase();
    res.status(201).json({ grade: record });
  });

  app.put('/api/teacher/grades/:id', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const grade = db.grades.find((g) => g.id === req.params.id);
    if (!grade) {
      res.status(404).json({ error: 'Baho topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === grade.groupId);
    if (authUser.role === 'teacher' && (!group || group.teacherId !== authUser.teacherId)) {
      res.status(403).json({ error: 'Faqat o‘zingizning guruhingiz bahosini tahrirlay olasiz.' });
      return;
    }
    const { title, score, maxScore, comment } = req.body || {};
    const nextMax = maxScore !== undefined ? Number(maxScore) : grade.maxScore;
    const nextScore = score !== undefined ? Number(score) : grade.score;
    if (Number.isNaN(nextMax) || nextMax < 1 || Number.isNaN(nextScore) || nextScore < 0 || nextScore > nextMax) {
      res.status(400).json({ error: "Ball qiymati noto'g'ri." });
      return;
    }
    if (typeof title === 'string' && title.trim()) grade.title = title.trim().slice(0, 140);
    grade.score = nextScore;
    grade.maxScore = nextMax;
    if (typeof comment === 'string') grade.comment = comment.trim().slice(0, 300);
    await persistDatabase();
    res.json({ grade });
  });

  app.delete('/api/teacher/grades/:id', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.grades.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Baho topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === db.grades[idx].groupId);
    if (authUser.role === 'teacher' && (!group || group.teacherId !== authUser.teacherId)) {
      res.status(403).json({ error: 'Faqat o‘zingizning guruhingiz bahosini o‘chira olasiz.' });
      return;
    }
    db.grades.splice(idx, 1);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/teacher/submissions/:id/review', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const sub = db.submissions.find((s) => s.id === req.params.id);
    if (!sub) {
      res.status(404).json({ error: 'Topshiriq javobi topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === sub.groupId);
    if (!group) {
      res.status(404).json({ error: 'Guruh topilmadi.' });
      return;
    }
    if (authUser.role === 'teacher' && group.teacherId !== authUser.teacherId) {
      res.status(403).json({ error: 'Faqat o‘zingizning guruhlaringiz javoblarini tekshirishingiz mumkin.' });
      return;
    }

    const { status, score, feedback } = req.body || {};
    const assignment = db.assignments.find((a) => a.id === sub.assignmentId);
    const maxScore = assignment?.maxScore || 100;
    const parsedScore = score !== undefined && score !== '' ? Number(score) : undefined;
    if (parsedScore !== undefined && (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > maxScore)) {
      res.status(400).json({ error: `Ball 0 dan ${maxScore} gacha bo'lishi kerak.` });
      return;
    }

    const now = new Date().toISOString();
    sub.status = status === 'Qayta ishlash' ? 'Qayta ishlash' : 'Baholandi';
    sub.score = parsedScore;
    sub.feedback = String(feedback || '').trim().slice(0, 400);
    sub.gradedAt = now;

    if (sub.status === 'Baholandi' && typeof parsedScore === 'number') {
      db.grades.unshift({
        id: `grd-${crypto.randomUUID().slice(0, 8)}`,
        studentId: sub.studentId,
        groupId: sub.groupId,
        courseId: group.courseId,
        teacherId: group.teacherId,
        title: `Vazifa: ${assignment?.title || 'Amaliy ish'}`,
        score: parsedScore,
        maxScore,
        date: now.slice(0, 10),
        comment: sub.feedback || 'Uy vazifasi tekshirildi',
      });
    }

    const stuUser = db.users.find((u) => u.studentId === sub.studentId);
    if (stuUser) {
      db.notifications.unshift({
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        targetRole: 'student',
        targetUserId: stuUser.id,
        senderUserId: authUser.id,
        senderName: authUser.fullName,
        groupId: group.id,
        title: `Vazifangiz tekshirildi (${sub.status})`,
        message: `${assignment?.title || 'Topshiriq'}: ${typeof parsedScore === 'number' ? `${parsedScore}/${maxScore} ball. ` : ''}${sub.feedback || ''}`,
        type: sub.status === 'Qayta ishlash' ? 'warning' : 'success',
        isReadBy: [],
        createdAt: now,
      });
    }

    await persistDatabase();
    res.json({ submission: sub });
  });

  app.post('/api/teacher/attendance', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { studentId, groupId, date, status, note } = req.body || {};
    const group = db.groups.find((g) => g.id === groupId);
    const student = db.students.find((s) => s.id === studentId && s.groupId === groupId);
    if (!group || !student) {
      res.status(404).json({ error: 'Guruh yoki talaba topilmadi.' });
      return;
    }
    if (authUser.role === 'teacher' && group.teacherId !== authUser.teacherId) {
      res.status(403).json({ error: 'Faqat biriktirilgan guruhlarda davomat belgilashingiz mumkin.' });
      return;
    }
    const validStatus: AttendanceRecord['status'][] = ['Kelgan', 'Kelmagan', 'Kechikkan'];
    if (!validStatus.includes(status)) {
      res.status(400).json({ error: "Davomat holati noto'g'ri." });
      return;
    }
    const attDate = String(date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const existing = db.attendance.find(
      (a) => a.studentId === studentId && a.groupId === groupId && a.date === attDate,
    );
    if (existing) {
      existing.status = status;
      existing.note = String(note || '').slice(0, 200);
      existing.recordedBy = authUser.id;
      await persistDatabase();
      res.json({ attendance: existing });
      return;
    }
    const record: AttendanceRecord = {
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      studentId,
      groupId,
      date: attDate,
      status,
      note: String(note || '').slice(0, 200),
      recordedBy: authUser.id,
    };
    db.attendance.unshift(record);
    await persistDatabase();
    res.status(201).json({ attendance: record });
  });

  app.post('/api/teacher/attendance/bulk', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { groupId, date, status } = req.body || {};
    const group = db.groups.find((g) => g.id === groupId);
    if (!group) {
      res.status(404).json({ error: 'Guruh topilmadi.' });
      return;
    }
    if (authUser.role === 'teacher' && group.teacherId !== authUser.teacherId) {
      res.status(403).json({ error: 'Faqat biriktirilgan guruhlarda davomat belgilashingiz mumkin.' });
      return;
    }
    const validStatus: AttendanceRecord['status'][] = ['Kelgan', 'Kelmagan', 'Kechikkan'];
    if (!validStatus.includes(status)) {
      res.status(400).json({ error: "Davomat holati noto'g'ri." });
      return;
    }
    const attDate = String(date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const groupStudents = db.students.filter((s) => s.groupId === group.id);
    for (const stu of groupStudents) {
      const existing = db.attendance.find(
        (a) => a.studentId === stu.id && a.groupId === group.id && a.date === attDate,
      );
      if (existing) {
        existing.status = status;
        existing.recordedBy = authUser.id;
      } else {
        db.attendance.unshift({
          id: `att-${crypto.randomUUID().slice(0, 8)}`,
          studentId: stu.id,
          groupId: group.id,
          date: attDate,
          status,
          recordedBy: authUser.id,
        });
      }
    }
    await persistDatabase();
    res.json({ ok: true, count: groupStudents.length });
  });

  app.post('/api/teacher/assignments', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { groupId, title, description, dueDate, maxScore, attachmentUrl } = req.body || {};
    const group = db.groups.find((g) => g.id === groupId);
    if (!group) {
      res.status(404).json({ error: 'Guruh topilmadi.' });
      return;
    }
    if (authUser.role === 'teacher' && group.teacherId !== authUser.teacherId) {
      res.status(403).json({ error: 'Faqat biriktirilgan guruhlarga topshiriq berishingiz mumkin.' });
      return;
    }
    if (!title || !description || !dueDate) {
      res.status(400).json({ error: 'Sarlavha, tavsif va topshirish muddatini kiriting.' });
      return;
    }
    const now = new Date().toISOString();
    const record: AssignmentRecord = {
      id: `asg-${crypto.randomUUID().slice(0, 8)}`,
      groupId: group.id,
      teacherId: group.teacherId,
      title: String(title).trim().slice(0, 140),
      description: String(description).trim().slice(0, 1000),
      dueDate: String(dueDate).slice(0, 20),
      maxScore: Math.max(1, Number(maxScore || 100)),
      attachmentUrl: attachmentUrl ? sanitizeSafeUrl(attachmentUrl, '') || undefined : undefined,
      createdAt: now,
    };
    db.assignments.unshift(record);
    const groupStudents = db.students.filter((s) => s.groupId === group.id);
    for (const s of groupStudents) {
      const stuUser = db.users.find((u) => u.studentId === s.id);
      if (stuUser) {
        db.notifications.unshift({
          id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
          targetRole: 'student',
          targetUserId: stuUser.id,
          senderUserId: authUser.id,
          senderName: authUser.fullName,
          groupId: group.id,
          title: `${group.name} guruhida yangi topshiriq`,
          message: `${record.title} — Muddat: ${record.dueDate}`,
          type: 'info',
          isReadBy: [],
          createdAt: now,
        });
      }
    }
    logActivity(authUser.fullName, 'Yangi topshiriq joyladi', record.title);
    await persistDatabase();
    res.status(201).json({ assignment: record });
  });

  app.put('/api/teacher/assignments/:id', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const asg = db.assignments.find((a) => a.id === req.params.id);
    if (!asg) {
      res.status(404).json({ error: 'Topshiriq topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === asg.groupId);
    if (authUser.role === 'teacher' && (!group || group.teacherId !== authUser.teacherId)) {
      res.status(403).json({ error: 'Faqat o‘zingizning topshiriqlaringizni tahrirlay olasiz.' });
      return;
    }
    const { title, description, dueDate, maxScore } = req.body || {};
    if (typeof title === 'string' && title.trim()) asg.title = title.trim().slice(0, 140);
    if (typeof description === 'string' && description.trim()) {
      asg.description = description.trim().slice(0, 1000);
    }
    if (typeof dueDate === 'string' && dueDate.trim()) asg.dueDate = dueDate.slice(0, 20);
    if (maxScore !== undefined && Number(maxScore) >= 1) asg.maxScore = Number(maxScore);
    await persistDatabase();
    res.json({ assignment: asg });
  });

  app.delete('/api/teacher/assignments/:id', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.assignments.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Topshiriq topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === db.assignments[idx].groupId);
    if (authUser.role === 'teacher' && (!group || group.teacherId !== authUser.teacherId)) {
      res.status(403).json({ error: 'Faqat o‘zingizning topshiriqlaringizni o‘chira olasiz.' });
      return;
    }
    const [removed] = db.assignments.splice(idx, 1);
    db.submissions = db.submissions.filter((s) => s.assignmentId !== removed.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/teacher/materials', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { groupId, title, type, url, description, durationLabel } = req.body || {};
    const group = db.groups.find((g) => g.id === groupId);
    if (!group) {
      res.status(404).json({ error: 'Guruh topilmadi.' });
      return;
    }
    if (authUser.role === 'teacher' && group.teacherId !== authUser.teacherId) {
      res.status(403).json({ error: 'Faqat biriktirilgan guruhlarga material yuklashingiz mumkin.' });
      return;
    }
    if (!title || !url) {
      res.status(400).json({ error: "Material nomi va manzilini kiriting." });
      return;
    }
    const safeUrl = sanitizeSafeUrl(url, '');
    if (!safeUrl) {
      res.status(400).json({ error: "Material manzili http(s):// yoki / bilan boshlanishi kerak." });
      return;
    }
    const record: MaterialRecord = {
      id: `mat-${crypto.randomUUID().slice(0, 8)}`,
      groupId: group.id,
      courseId: group.courseId,
      teacherId: group.teacherId,
      title: String(title).trim().slice(0, 140),
      type: (['Hujjat', 'Video', 'Taqdimot', 'Kod'].includes(type) ? type : 'Hujjat') as MaterialRecord['type'],
      url: safeUrl,
      description: String(description || '').trim().slice(0, 500),
      durationLabel: durationLabel ? String(durationLabel).trim().slice(0, 40) : undefined,
      createdAt: new Date().toISOString(),
    };
    db.materials.unshift(record);
    await persistDatabase();
    res.status(201).json({ material: record });
  });

  app.delete('/api/teacher/materials/:id', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.materials.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Material topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === db.materials[idx].groupId);
    if (authUser.role === 'teacher' && (!group || group.teacherId !== authUser.teacherId)) {
      res.status(403).json({ error: 'Faqat o‘zingizning materiallaringizni o‘chira olasiz.' });
      return;
    }
    db.materials.splice(idx, 1);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/teacher/tests', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const {
      groupId,
      title,
      description,
      durationMinutes,
      passingScorePercent,
      maxAttempts,
      questions,
    } = req.body || {};
    const group = db.groups.find((g) => g.id === groupId);
    if (!group) {
      res.status(404).json({ error: 'Guruh topilmadi.' });
      return;
    }
    if (authUser.role === 'teacher' && group.teacherId !== authUser.teacherId) {
      res.status(403).json({ error: 'Faqat biriktirilgan guruhlarga test yarata olasiz.' });
      return;
    }
    if (typeof title !== 'string' || !title.trim() || !Array.isArray(questions) || questions.length === 0) {
      res.status(400).json({ error: 'Test sarlavhasi va kamida 1 ta savol kiriting.' });
      return;
    }
    const cleanQuestions: TestQuestionRecord[] = [];
    for (const q of questions.slice(0, 40)) {
      const prompt = typeof q?.prompt === 'string' ? q.prompt.trim().slice(0, 500) : '';
      const options = Array.isArray(q?.options)
        ? q.options.map((o: unknown) => String(o || '').trim().slice(0, 200)).filter(Boolean)
        : [];
      const correctIndex = Number(q?.correctIndex);
      if (!prompt || options.length < 2 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
        res.status(400).json({ error: "Har bir savolda matn, kamida 2 ta variant va to'g'ri javob indeksi bo'lishi kerak." });
        return;
      }
      cleanQuestions.push({
        id: `q-${crypto.randomUUID().slice(0, 8)}`,
        prompt,
        options,
        correctIndex,
        points: Math.max(1, Math.min(100, Number(q?.points) || 20)),
        explanation: typeof q?.explanation === 'string' ? q.explanation.trim().slice(0, 300) : undefined,
      });
    }
    const now = new Date().toISOString();
    const record: OnlineTestRecord = {
      id: `tst-${crypto.randomUUID().slice(0, 8)}`,
      groupId: group.id,
      courseId: group.courseId,
      teacherId: group.teacherId,
      title: title.trim().slice(0, 140),
      description: String(description || '').trim().slice(0, 500),
      durationMinutes: Math.max(1, Math.min(180, Number(durationMinutes) || 15)),
      passingScorePercent: Math.max(10, Math.min(100, Number(passingScorePercent) || 60)),
      maxAttempts: Math.max(1, Math.min(10, Number(maxAttempts) || 2)),
      status: 'Faol',
      questions: cleanQuestions,
      createdAt: now,
    };
    db.tests.unshift(record);
    const groupStudents = db.students.filter((s) => s.groupId === group.id);
    for (const s of groupStudents) {
      const stuUser = db.users.find((u) => u.studentId === s.id);
      if (stuUser) {
        db.notifications.unshift({
          id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
          targetRole: 'student',
          targetUserId: stuUser.id,
          senderUserId: authUser.id,
          senderName: authUser.fullName,
          groupId: group.id,
          title: `Yangi onlayn test: ${record.title}`,
          message: `${cleanQuestions.length} ta savol · ${record.durationMinutes} daqiqa`,
          type: 'info',
          isReadBy: [],
          createdAt: now,
        });
      }
    }
    logActivity(authUser.fullName, 'Yangi onlayn test yaratdi', record.title);
    await persistDatabase();
    res.status(201).json({ test: record });
  });

  app.patch('/api/teacher/tests/:id', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const test = (db.tests || []).find((t) => t.id === req.params.id);
    if (!test) {
      res.status(404).json({ error: 'Test topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === test.groupId);
    if (authUser.role === 'teacher' && (!group || group.teacherId !== authUser.teacherId)) {
      res.status(403).json({ error: 'Faqat o‘zingizning testingizni boshqara olasiz.' });
      return;
    }
    const { status } = req.body || {};
    if (status === 'Faol' || status === 'Yopiq') {
      test.status = status;
    }
    await persistDatabase();
    res.json({ test });
  });

  app.delete('/api/teacher/tests/:id', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = (db.tests || []).findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Test topilmadi.' });
      return;
    }
    const group = db.groups.find((g) => g.id === db.tests[idx].groupId);
    if (authUser.role === 'teacher' && (!group || group.teacherId !== authUser.teacherId)) {
      res.status(403).json({ error: 'Faqat o‘zingizning testingizni o‘chira olasiz.' });
      return;
    }
    const [removed] = db.tests.splice(idx, 1);
    db.testAttempts = (db.testAttempts || []).filter((a) => a.testId !== removed.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/teacher/announce', requireRole('teacher', 'admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { groupId, title, message, type } = req.body || {};
    const group = db.groups.find((g) => g.id === groupId);
    if (!group) {
      res.status(404).json({ error: 'Guruh topilmadi.' });
      return;
    }
    if (authUser.role === 'teacher' && group.teacherId !== authUser.teacherId) {
      res.status(403).json({ error: 'Faqat biriktirilgan guruh talabalariga xabar yubora olasiz.' });
      return;
    }
    if (!title || !message) {
      res.status(400).json({ error: 'Sarlavha va xabar matnini kiriting.' });
      return;
    }
    const now = new Date().toISOString();
    const safeType = type === 'success' || type === 'warning' ? type : 'info';
    const studentsInGroup = db.students.filter((s) => s.groupId === group.id);
    for (const s of studentsInGroup) {
      const userAccount = db.users.find((u) => u.studentId === s.id);
      if (userAccount) {
        db.notifications.unshift({
          id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
          targetRole: 'student',
          targetUserId: userAccount.id,
          senderUserId: authUser.id,
          senderName: authUser.fullName,
          groupId: group.id,
          title: `[${group.name}] ${String(title).trim().slice(0, 100)}`,
          message: `${authUser.fullName}: ${String(message).trim().slice(0, 400)}`,
          type: safeType,
          isReadBy: [],
          createdAt: now,
        });
      }
    }
    await persistDatabase();
    res.status(201).json({ ok: true, recipients: studentsInGroup.length });
  });

  // Media Upload (Admin, Teacher, Student)
  app.post('/api/media/upload', requireRole('admin', 'teacher', 'student'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { fileName, mimeType, dataBase64 } = req.body || {};
    if (typeof fileName !== 'string' || typeof mimeType !== 'string' || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'Fayl maʼlumotlari toʻliq emas.' });
      return;
    }
    const allowedMimes: Record<string, { ext: string; kind: MediaRecord['kind'] }> = {
      'image/jpeg': { ext: '.jpg', kind: 'image' },
      'image/png': { ext: '.png', kind: 'image' },
      'image/webp': { ext: '.webp', kind: 'image' },
      'image/gif': { ext: '.gif', kind: 'image' },
      'video/mp4': { ext: '.mp4', kind: 'video' },
      'video/webm': { ext: '.webm', kind: 'video' },
      'application/pdf': { ext: '.pdf', kind: 'document' },
      'text/plain': { ext: '.txt', kind: 'document' },
    };
    const meta = allowedMimes[mimeType];
    if (!meta) {
      res.status(400).json({
        error: 'Faqat JPG, PNG, WEBP, GIF, MP4, WEBM, PDF yoki TXT fayllar ruxsat etiladi.',
      });
      return;
    }
    const cleanB64 = (dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64).replace(/\s+/g, '');
    if (!cleanB64 || cleanB64.length % 4 === 1 || !/^[A-Za-z0-9+/]+=*$/.test(cleanB64)) {
      res.status(400).json({ error: "Fayl ma'lumotlari noto'g'ri formatda." });
      return;
    }
    const buf = Buffer.from(cleanB64, 'base64');
    if (buf.length === 0 || buf.length > 15 * 1024 * 1024) {
      res.status(400).json({ error: 'Fayl hajmi 15MB dan oshmasligi kerak.' });
      return;
    }
    if (!magicBytesMatch(mimeType, buf)) {
      res.status(400).json({ error: 'Fayl tarkibi tanlangan formatga mos kelmadi.' });
      return;
    }
    const safeBase =
      path
        .basename(fileName, path.extname(fileName))
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40) || 'asset';
    const storedName = `${safeBase}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}${meta.ext}`;
    await fsp.writeFile(path.join(UPLOADS_DIR, storedName), buf);

    const asset: MediaRecord = {
      id: `med-${crypto.randomUUID().slice(0, 8)}`,
      fileName: fileName.slice(0, 120),
      url: `/uploads/${storedName}`,
      mimeType,
      kind: meta.kind,
      sizeBytes: buf.length,
      uploadedBy: authUser.fullName,
      createdAt: new Date().toISOString(),
    };
    if (authUser.role !== 'student') {
      db.media.unshift(asset);
    }
    await persistDatabase();
    res.status(201).json({ asset });
  });

  app.delete('/api/admin/media/:id', requireRole('admin'), async (req, res) => {
    const idx = db.media.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Media fayl topilmadi.' });
      return;
    }
    const [removed] = db.media.splice(idx, 1);
    if (removed.url.startsWith('/uploads/')) {
      const targetPath = path.resolve(UPLOADS_DIR, path.basename(removed.url));
      if (targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        await fsp.unlink(targetPath).catch(() => {});
      }
    }
    await persistDatabase();
    res.json({ ok: true });
  });

  // Admin Panel API
  app.get('/api/admin/dashboard', requireRole('admin'), (_req, res) => {
    const students = db.students || [];
    const teachers = db.teachers || [];
    const courses = db.courses || [];
    const groups = db.groups || [];
    const schedules = db.schedules || [];
    const grades = db.grades || [];
    const attendance = db.attendance || [];
    const assignments = db.assignments || [];
    const submissions = db.submissions || [];
    const materials = db.materials || [];
    const projects = db.projects || [];
    const certificates = db.certificates || [];
    const payments = db.payments || [];
    const activities = db.activities || [];
    const news = db.news || [];
    const applications = db.applications || [];
    const contactMessages = db.contactMessages || [];
    const notifications = db.notifications || [];
    const media = db.media || [];

    const totalAttendance = attendance.length;
    const presentCount = attendance.filter(
      (a) => a.status === 'Kelgan' || a.status === 'Kechikkan',
    ).length;
    const attendanceRate = totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0;
    const avgScore =
      grades.length > 0
        ? Math.round(
            grades.reduce((acc, g) => acc + (g.maxScore > 0 ? (g.score / g.maxScore) * 100 : 0), 0) /
              grades.length,
          )
        : 0;

    const totalRevenueDue = payments.reduce((acc, p) => acc + (Number(p.amountDue) || 0), 0);
    const totalRevenuePaid = payments.reduce((acc, p) => acc + (Number(p.amountPaid) || 0), 0);
    const outstandingBalance = Math.max(0, totalRevenueDue - totalRevenuePaid);

    const courseDistribution = courses.map((c) => ({
      name: c.title,
      students: students.filter((s) => s.courseId === c.id).length,
      groups: groups.filter((g) => g.courseId === c.id).length,
    }));

    const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const newRegistrations30d =
      students.filter((s) => new Date(s.createdAt).getTime() >= thirtyDaysAgoMs).length +
      applications.filter((a) => new Date(a.createdAt).getTime() >= thirtyDaysAgoMs).length;

    const activeTeachers = teachers.filter((t) => (t.status || 'Faol') === 'Faol').length;

    const monthlyMap = new Map<
      string,
      { month: string; students: number; applications: number; revenuePaid: number; attendanceTotal: number; attendancePresent: number }
    >();
    const touchMonth = (ym: string) => {
      if (!/^\d{4}-\d{2}$/.test(ym)) return null;
      let item = monthlyMap.get(ym);
      if (!item) {
        item = {
          month: ym,
          students: 0,
          applications: 0,
          revenuePaid: 0,
          attendanceTotal: 0,
          attendancePresent: 0,
        };
        monthlyMap.set(ym, item);
      }
      return item;
    };

    for (const stu of students) {
      const m = touchMonth(String(stu.createdAt || '').slice(0, 7));
      if (m) m.students += 1;
    }
    for (const appItem of applications) {
      const m = touchMonth(String(appItem.createdAt || '').slice(0, 7));
      if (m) m.applications += 1;
    }
    for (const pay of payments) {
      for (const tx of pay.history || []) {
        const m = touchMonth(String(tx.date || '').slice(0, 7));
        if (m) m.revenuePaid += Number(tx.amount) || 0;
      }
    }
    for (const att of attendance) {
      const m = touchMonth(String(att.date || '').slice(0, 7));
      if (m) {
        m.attendanceTotal += 1;
        if (att.status === 'Kelgan' || att.status === 'Kechikkan') {
          m.attendancePresent += 1;
        }
      }
    }

    const monthlySummary = Array.from(monthlyMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12);

    res.json({
      students,
      teachers,
      leadership: (Array.isArray(db.leadership) ? db.leadership : [])
        .slice()
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
      courses,
      groups,
      schedules,
      grades,
      attendance,
      assignments,
      submissions,
      materials,
      projects,
      certificates,
      payments,
      activities,
      news,
      applications,
      contactMessages,
      notifications,
      media,
      settings: db.settings,
      analytics: {
        totalStudents: students.length,
        totalTeachers: teachers.length,
        activeTeachers,
        totalCourses: courses.filter((c) => c.isActive).length,
        totalGroups: groups.length,
        newRegistrations30d,
        pendingApplications: applications.filter(
          (a) => a.status === 'Kutilmoqda' || a.status === "Ko'rib chiqilmoqda",
        ).length,
        unreadContactMessages: contactMessages.filter((m) => m.status === 'Yangi').length,
        publishedNews: news.filter((n) => n.status === 'published').length,
        attendanceRate,
        averageGradePercent: avgScore,
        totalRevenueDue,
        totalRevenuePaid,
        outstandingBalance,
        certificatesCount: certificates.filter((c) => c.status === 'Faol').length,
        projectsCount: projects.length,
        courseDistribution,
        monthlySummary,
      },
    });
  });

  // Admin Students CRUD + Activate/Suspend + Password Reset
  app.post('/api/admin/students', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { fullName, email, phone, birthDate, courseId, groupId, password, avatarUrl, status } = req.body || {};
    if (!fullName || !email || !courseId || !groupId) {
      res.status(400).json({ error: 'Ism, email, kurs va guruh majburiy.' });
      return;
    }
    if (!db.courses.some((c) => c.id === courseId) || !db.groups.some((g) => g.id === groupId)) {
      res.status(400).json({ error: 'Tanlangan kurs yoki guruh topilmadi.' });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase().slice(0, 120);
    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({ error: "To'g'ri email manzilini kiriting." });
      return;
    }
    if (
      db.users.some((u) => u.email.toLowerCase() === cleanEmail) ||
      db.students.some((s) => s.email.toLowerCase() === cleanEmail)
    ) {
      res.status(409).json({ error: "Ushbu email bilan talaba yoki foydalanuvchi allaqachon mavjud." });
      return;
    }

    const now = new Date().toISOString();
    const id = `stu-${crypto.randomUUID().slice(0, 8)}`;
    const code = `CMP-2026-${String(db.students.length + 1).padStart(3, '0')}`;
    const safeAvatar = typeof avatarUrl === 'string' ? sanitizeSafeUrl(avatarUrl, '') : '';
    const student: StudentRecord = {
      id,
      studentCode: code,
      fullName: String(fullName).trim().slice(0, 120),
      email: cleanEmail,
      phone: String(phone || '').trim().slice(0, 40),
      birthDate: String(birthDate || '2004-01-01').slice(0, 20),
      courseId,
      groupId,
      avatarUrl: safeAvatar,
      progressPercent: 0,
      status: status === 'Bitirgan' || status === "Ta'tilda" ? status : 'Faol',
      accountStatus: 'Faol',
      createdAt: now,
    };
    db.students.unshift(student);

    const generatedPassword = String(password || `Stu-${crypto.randomBytes(4).toString('hex')}`);
    db.users.push({
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      email: cleanEmail,
      passwordHash: hashPassword(generatedPassword),
      role: 'student',
      fullName: student.fullName,
      phone: student.phone,
      avatarUrl: safeAvatar || undefined,
      studentId: student.id,
      createdAt: now,
    });
    logActivity(authUser.fullName, 'Yangi talaba yaratdi', student.fullName);
    await persistDatabase();
    res.status(201).json({ student, generatedPassword });
  });

  app.put('/api/admin/students/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Talaba topilmadi.' });
      return;
    }
    const {
      fullName,
      phone,
      birthDate,
      courseId,
      groupId,
      avatarUrl,
      progressPercent,
      status,
      accountStatus,
    } = req.body || {};
    if (typeof fullName === 'string' && fullName.trim()) student.fullName = fullName.trim().slice(0, 120);
    if (typeof phone === 'string') student.phone = phone.trim().slice(0, 40);
    if (typeof birthDate === 'string' && birthDate.trim()) student.birthDate = birthDate.trim().slice(0, 20);
    if (typeof courseId === 'string' && db.courses.some((c) => c.id === courseId)) student.courseId = courseId;
    if (typeof groupId === 'string' && db.groups.some((g) => g.id === groupId)) student.groupId = groupId;
    if (typeof avatarUrl === 'string') student.avatarUrl = sanitizeSafeUrl(avatarUrl, '');
    if (typeof progressPercent === 'number' && Number.isFinite(progressPercent)) {
      student.progressPercent = Math.max(0, Math.min(100, Math.round(progressPercent)));
    }
    if (status === 'Faol' || status === 'Bitirgan' || status === "Ta'tilda") student.status = status;
    if (accountStatus === 'Faol' || accountStatus === 'Muzlatilgan') {
      student.accountStatus = accountStatus;
    }

    const linkedUser = db.users.find((u) => u.studentId === student.id);
    if (linkedUser) {
      linkedUser.fullName = student.fullName;
      linkedUser.phone = student.phone;
      linkedUser.avatarUrl = student.avatarUrl || undefined;
    }
    logActivity(authUser.fullName, 'Talaba maʼlumotlarini yangiladi', student.fullName);
    await persistDatabase();
    res.json({ student });
  });

  app.post('/api/admin/students/:id/reset-password', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const student = db.students.find((s) => s.id === req.params.id);
    const linkedUser = student ? db.users.find((u) => u.studentId === student.id) : null;
    if (!student || !linkedUser) {
      res.status(404).json({ error: 'Talaba hisobi topilmadi.' });
      return;
    }
    const newPassword = `Stu-${crypto.randomBytes(4).toString('hex')}`;
    linkedUser.passwordHash = hashPassword(newPassword);
    linkedUser.tokenVersion = (linkedUser.tokenVersion ?? 0) + 1;
    linkedUser.resetCode = undefined;
    linkedUser.resetExpiresAt = undefined;
    logActivity(authUser.fullName, 'Talaba parolini yangiladi', student.fullName);
    await persistDatabase();
    res.json({ email: linkedUser.email, generatedPassword: newPassword });
  });

  app.delete('/api/admin/students/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.students.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Talaba topilmadi.' });
      return;
    }
    const [removed] = db.students.splice(idx, 1);
    const removedUserIds = new Set(db.users.filter((u) => u.studentId === removed.id).map((u) => u.id));
    db.users = db.users.filter((u) => u.studentId !== removed.id);
    db.grades = db.grades.filter((g) => g.studentId !== removed.id);
    db.attendance = db.attendance.filter((a) => a.studentId !== removed.id);
    db.submissions = db.submissions.filter((s) => s.studentId !== removed.id);
    db.testAttempts = (db.testAttempts || []).filter((t) => t.studentId !== removed.id);
    db.projects = db.projects.filter((p) => p.studentId !== removed.id);
    db.payments = db.payments.filter((p) => p.studentId !== removed.id);
    db.certificates = db.certificates.filter((c) => c.studentId !== removed.id);
    db.notifications = db.notifications.filter((n) => !n.targetUserId || !removedUserIds.has(n.targetUserId));
    logActivity(authUser.fullName, "Talabani o'chirdi", removed.fullName);
    await persistDatabase();
    res.json({ ok: true });
  });

  // Admin Teachers CRUD
  app.post('/api/admin/teachers', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const {
      fullName,
      email,
      phone,
      specialization,
      bio,
      experienceYears,
      password,
      assignedCourseIds,
      avatarUrl,
      technologies,
      status,
    } = req.body || {};
    if (!fullName || !email || !specialization) {
      res.status(400).json({ error: "Ism, email va mutaxassislik majburiy." });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase().slice(0, 120);
    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({ error: "To'g'ri email manzilini kiriting." });
      return;
    }
    if (
      db.users.some((u) => u.email.toLowerCase() === cleanEmail) ||
      db.teachers.some((t) => t.email.toLowerCase() === cleanEmail)
    ) {
      res.status(409).json({ error: "Ushbu email bilan o'qituvchi yoki foydalanuvchi allaqachon mavjud." });
      return;
    }

    const validCourseIds = Array.isArray(assignedCourseIds)
      ? Array.from(
          new Set(
            assignedCourseIds
              .filter((cid): cid is string => typeof cid === 'string')
              .filter((cid) => db.courses.some((c) => c.id === cid)),
          ),
        )
      : [];
    const validTechnologies = Array.isArray(technologies)
      ? technologies
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 10)
      : undefined;

    const now = new Date().toISOString();
    const safeAvatar = typeof avatarUrl === 'string' ? sanitizeSafeUrl(avatarUrl, '') : '';
    const teacher: TeacherRecord = {
      id: `tch-${crypto.randomUUID().slice(0, 8)}`,
      fullName: String(fullName).trim().slice(0, 120),
      email: cleanEmail,
      phone: String(phone || '').trim().slice(0, 40),
      specialization: String(specialization).trim().slice(0, 120),
      bio: String(bio || '').trim().slice(0, 500),
      experienceYears: Math.max(0, Number(experienceYears || 1)),
      avatarUrl: safeAvatar,
      technologies: validTechnologies,
      status: status === 'Nofaol' ? 'Nofaol' : 'Faol',
      assignedCourseIds: validCourseIds,
      createdAt: now,
    };
    db.teachers.unshift(teacher);

    const pwd = String(password || `Tch-${crypto.randomBytes(4).toString('hex')}`);
    db.users.push({
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      email: cleanEmail,
      passwordHash: hashPassword(pwd),
      role: 'teacher',
      fullName: teacher.fullName,
      phone: teacher.phone,
      avatarUrl: safeAvatar || undefined,
      teacherId: teacher.id,
      createdAt: now,
    });
    logActivity(authUser.fullName, "Yangi o'qituvchi qo'shdi", teacher.fullName);
    await persistDatabase();
    res.status(201).json({ teacher, generatedPassword: pwd });
  });

  app.put('/api/admin/teachers/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const teacher = db.teachers.find((t) => t.id === req.params.id);
    if (!teacher) {
      res.status(404).json({ error: "O'qituvchi topilmadi." });
      return;
    }
    const {
      fullName,
      phone,
      specialization,
      bio,
      experienceYears,
      assignedCourseIds,
      avatarUrl,
      technologies,
      status,
    } = req.body || {};
    if (typeof fullName === 'string' && fullName.trim()) teacher.fullName = fullName.trim().slice(0, 120);
    if (typeof phone === 'string') teacher.phone = phone.trim().slice(0, 40);
    if (typeof specialization === 'string' && specialization.trim()) {
      teacher.specialization = specialization.trim().slice(0, 120);
    }
    if (typeof bio === 'string') teacher.bio = bio.trim().slice(0, 500);
    if (typeof experienceYears === 'number' && Number.isFinite(experienceYears)) {
      teacher.experienceYears = Math.max(0, experienceYears);
    }
    if (typeof avatarUrl === 'string') teacher.avatarUrl = sanitizeSafeUrl(avatarUrl, '');
    if (Array.isArray(technologies)) {
      teacher.technologies = technologies
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 10);
    }
    if (status === 'Faol' || status === 'Nofaol') teacher.status = status;
    if (Array.isArray(assignedCourseIds)) {
      teacher.assignedCourseIds = Array.from(
        new Set(
          assignedCourseIds
            .filter((cid): cid is string => typeof cid === 'string')
            .filter((cid) => db.courses.some((c) => c.id === cid)),
        ),
      );
    }

    const linkedUser = db.users.find((u) => u.teacherId === teacher.id);
    if (linkedUser) {
      linkedUser.fullName = teacher.fullName;
      linkedUser.phone = teacher.phone;
      linkedUser.avatarUrl = teacher.avatarUrl || undefined;
    }
    logActivity(authUser.fullName, "O'qituvchi maʼlumotlarini yangiladi", teacher.fullName);
    await persistDatabase();
    res.json({ teacher });
  });

  app.post('/api/admin/teachers/:id/reset-password', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const teacher = db.teachers.find((t) => t.id === req.params.id);
    const linkedUser = teacher ? db.users.find((u) => u.teacherId === teacher.id) : null;
    if (!teacher || !linkedUser) {
      res.status(404).json({ error: "O'qituvchi hisobi topilmadi." });
      return;
    }
    const newPassword = `Tch-${crypto.randomBytes(4).toString('hex')}`;
    linkedUser.passwordHash = hashPassword(newPassword);
    linkedUser.tokenVersion = (linkedUser.tokenVersion ?? 0) + 1;
    linkedUser.resetCode = undefined;
    linkedUser.resetExpiresAt = undefined;
    logActivity(authUser.fullName, "O'qituvchi parolini yangiladi", teacher.fullName);
    await persistDatabase();
    res.json({ email: linkedUser.email, generatedPassword: newPassword });
  });

  app.delete('/api/admin/teachers/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.teachers.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "O'qituvchi topilmadi." });
      return;
    }
    const [removed] = db.teachers.splice(idx, 1);
    db.users = db.users.filter((u) => u.teacherId !== removed.id);
    for (const grp of db.groups) {
      if (grp.teacherId === removed.id) grp.teacherId = '';
    }
    for (const crs of db.courses) {
      if (crs.teacherId === removed.id) crs.teacherId = '';
    }
    logActivity(authUser.fullName, "O'qituvchini o'chirdi", removed.fullName);
    await persistDatabase();
    res.json({ ok: true });
  });

  // Admin Courses CRUD
  app.post('/api/admin/courses', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { title, category, level, duration, priceLabel, description, curriculum, outcomes, teacherId, imageUrl } =
      req.body || {};
    if (!title || !description || !duration) {
      res.status(400).json({ error: 'Kurs nomi, davomiyligi va tavsifi majburiy.' });
      return;
    }
    const course: CourseRecord = {
      id: `crs-${crypto.randomUUID().slice(0, 8)}`,
      slug: String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `kurs-${Date.now()}`,
      title: String(title).trim().slice(0, 120),
      category: String(category || 'IT').trim().slice(0, 60),
      level: (["Boshlang'ich", "O'rta", 'Professional'].includes(level) ? level : "O'rta") as CourseRecord['level'],
      duration: String(duration).trim().slice(0, 40),
      priceLabel: String(priceLabel || '').trim().slice(0, 60),
      description: String(description).trim().slice(0, 1000),
      curriculum: Array.isArray(curriculum) ? curriculum.map((x) => String(x).slice(0, 200)).slice(0, 12) : [],
      outcomes: Array.isArray(outcomes) ? outcomes.map((x) => String(x).slice(0, 200)).slice(0, 10) : [],
      teacherId: String(teacherId || db.teachers[0]?.id || ''),
      imageUrl: sanitizeSafeUrl(imageUrl, ''),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.courses.unshift(course);
    logActivity(authUser.fullName, 'Yangi kurs yaratdi', course.title);
    await persistDatabase();
    res.status(201).json({ course });
  });

  app.put('/api/admin/courses/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const course = db.courses.find((c) => c.id === req.params.id);
    if (!course) {
      res.status(404).json({ error: 'Kurs topilmadi.' });
      return;
    }
    const { title, category, level, duration, priceLabel, description, curriculum, outcomes, teacherId, imageUrl, isActive } =
      req.body || {};
    if (typeof title === 'string' && title.trim()) {
      course.title = title.trim().slice(0, 120);
      const nextSlug = course.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (nextSlug) course.slug = nextSlug;
    }
    if (typeof category === 'string') course.category = category.trim().slice(0, 60);
    if (level === "Boshlang'ich" || level === "O'rta" || level === 'Professional') course.level = level;
    if (typeof duration === 'string') course.duration = duration.trim().slice(0, 40);
    if (typeof priceLabel === 'string') course.priceLabel = priceLabel.trim().slice(0, 60);
    if (typeof description === 'string') course.description = description.trim().slice(0, 1000);
    if (Array.isArray(curriculum)) course.curriculum = curriculum.map((x) => String(x).slice(0, 200)).slice(0, 12);
    if (Array.isArray(outcomes)) course.outcomes = outcomes.map((x) => String(x).slice(0, 200)).slice(0, 10);
    if (typeof teacherId === 'string') course.teacherId = teacherId;
    if (typeof imageUrl === 'string') course.imageUrl = sanitizeSafeUrl(imageUrl, '');
    if (typeof isActive === 'boolean') course.isActive = isActive;
    logActivity(authUser.fullName, 'Kursni yangiladi', course.title);
    await persistDatabase();
    res.json({ course });
  });

  app.delete('/api/admin/courses/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.courses.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Kurs topilmadi.' });
      return;
    }
    const [removed] = db.courses.splice(idx, 1);
    for (const tch of db.teachers) {
      if (Array.isArray(tch.assignedCourseIds)) {
        tch.assignedCourseIds = tch.assignedCourseIds.filter((cid) => cid !== removed.id);
      }
    }
    for (const grp of db.groups) {
      if (grp.courseId === removed.id) grp.courseId = '';
    }
    for (const stu of db.students) {
      if (stu.courseId === removed.id) stu.courseId = '';
    }
    logActivity(authUser.fullName, "Kursni o'chirdi", removed.title);
    await persistDatabase();
    res.json({ ok: true });
  });

  // Admin Groups & Schedules
  app.post('/api/admin/groups', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { name, courseId, teacherId, scheduleSummary, room, startDate, capacity, status } = req.body || {};
    if (!name || !courseId || !teacherId) {
      res.status(400).json({ error: "Guruh nomi, kurs va o'qituvchi majburiy." });
      return;
    }
    if (!db.courses.some((c) => c.id === courseId) || !db.teachers.some((t) => t.id === teacherId)) {
      res.status(400).json({ error: "Tanlangan kurs yoki o'qituvchi topilmadi." });
      return;
    }
    const group: GroupRecord = {
      id: `grp-${crypto.randomUUID().slice(0, 8)}`,
      name: String(name).trim().slice(0, 80),
      courseId,
      teacherId,
      scheduleSummary: String(scheduleSummary || 'Du / Chor / Ju · 18:00').slice(0, 100),
      room: String(room || 'A-101').slice(0, 60),
      startDate: String(startDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
      capacity: Math.max(1, Number(capacity || 20)),
      status: status === 'Yakunlangan' || status === 'Rejada' ? status : 'Faol',
      createdAt: new Date().toISOString(),
    };
    db.groups.unshift(group);
    logActivity(authUser.fullName, 'Yangi guruh yaratdi', group.name);
    await persistDatabase();
    res.status(201).json({ group });
  });

  app.put('/api/admin/groups/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const group = db.groups.find((g) => g.id === req.params.id);
    if (!group) {
      res.status(404).json({ error: 'Guruh topilmadi.' });
      return;
    }
    const { name, courseId, teacherId, scheduleSummary, room, capacity, status } = req.body || {};
    if (typeof name === 'string' && name.trim()) group.name = name.trim().slice(0, 80);
    if (typeof courseId === 'string' && db.courses.some((c) => c.id === courseId)) group.courseId = courseId;
    if (typeof teacherId === 'string' && db.teachers.some((t) => t.id === teacherId)) group.teacherId = teacherId;
    if (typeof scheduleSummary === 'string') group.scheduleSummary = scheduleSummary.slice(0, 100);
    if (typeof room === 'string') group.room = room.slice(0, 60);
    if (typeof capacity === 'number') group.capacity = Math.max(1, capacity);
    if (status === 'Faol' || status === 'Yakunlangan' || status === 'Rejada') group.status = status;
    logActivity(authUser.fullName, 'Guruh maʼlumotlarini yangiladi', group.name);
    await persistDatabase();
    res.json({ group });
  });

  app.delete('/api/admin/groups/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.groups.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Guruh topilmadi.' });
      return;
    }
    const [removed] = db.groups.splice(idx, 1);
    for (const stu of db.students) {
      if (stu.groupId === removed.id) stu.groupId = '';
    }
    db.schedules = db.schedules.filter((s) => s.groupId !== removed.id);
    const removedAsgIds = new Set(db.assignments.filter((a) => a.groupId === removed.id).map((a) => a.id));
    db.assignments = db.assignments.filter((a) => a.groupId !== removed.id);
    db.submissions = db.submissions.filter((s) => !removedAsgIds.has(s.assignmentId));
    db.materials = db.materials.filter((m) => m.groupId !== removed.id);
    const removedTestIds = new Set((db.tests || []).filter((t) => t.groupId === removed.id).map((t) => t.id));
    db.tests = (db.tests || []).filter((t) => t.groupId !== removed.id);
    db.testAttempts = (db.testAttempts || []).filter((a) => !removedTestIds.has(a.testId));
    logActivity(authUser.fullName, "Guruhni o'chirdi", removed.name);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/admin/schedules', requireRole('admin'), async (req, res) => {
    const { groupId, dayOfWeek, startTime, endTime, room, topic } = req.body || {};
    if (!groupId || !dayOfWeek || !startTime || !endTime || !topic) {
      res.status(400).json({ error: 'Jadvalning barcha maydonlarini kiriting.' });
      return;
    }
    if (!db.groups.some((g) => g.id === groupId)) {
      res.status(400).json({ error: 'Tanlangan guruh topilmadi.' });
      return;
    }
    const validDays: ScheduleRecord['dayOfWeek'][] = [
      'Dushanba',
      'Seshanba',
      'Chorshanba',
      'Payshanba',
      'Juma',
      'Shanba',
    ];
    if (!validDays.includes(dayOfWeek)) {
      res.status(400).json({ error: "Hafta kuni noto'g'ri." });
      return;
    }
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
    const sTime = String(startTime).trim();
    const eTime = String(endTime).trim();
    if (!timeRegex.test(sTime) || !timeRegex.test(eTime) || sTime >= eTime) {
      res.status(400).json({ error: "Boshlanish vaqti tugash vaqtidan oldin (SS:DD) bo'lishi kerak." });
      return;
    }
    const item: ScheduleRecord = {
      id: `sch-${crypto.randomUUID().slice(0, 8)}`,
      groupId,
      dayOfWeek,
      startTime: sTime,
      endTime: eTime,
      room: String(room || 'A-101').slice(0, 60),
      topic: String(topic).trim().slice(0, 160),
    };
    db.schedules.unshift(item);
    await persistDatabase();
    res.status(201).json({ schedule: item });
  });

  app.delete('/api/admin/schedules/:id', requireRole('admin'), async (req, res) => {
    db.schedules = db.schedules.filter((s) => s.id !== req.params.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  // Admin Attendance Monitoring & Corrections
  app.post('/api/admin/attendance', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { studentId, groupId, date, status, note } = req.body || {};
    const student = db.students.find((s) => s.id === studentId);
    const targetGroupId = typeof groupId === 'string' && groupId ? groupId : student?.groupId;
    const group = db.groups.find((g) => g.id === targetGroupId);
    if (!student || !group) {
      res.status(404).json({ error: 'Talaba yoki guruh topilmadi.' });
      return;
    }
    const validStatus: AttendanceRecord['status'][] = ['Kelgan', 'Kelmagan', 'Kechikkan'];
    if (!validStatus.includes(status)) {
      res.status(400).json({ error: "Davomat holati noto'g'ri." });
      return;
    }
    const attDate = String(date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(attDate)) {
      res.status(400).json({ error: "Sana YYYY-MM-DD formatida bo'lishi kerak." });
      return;
    }
    const existing = db.attendance.find(
      (a) => a.studentId === student.id && a.groupId === group.id && a.date === attDate,
    );
    if (existing) {
      existing.status = status;
      existing.note = String(note || '').trim().slice(0, 200);
      existing.recordedBy = authUser.id;
      logActivity(authUser.fullName, `Davomatni yangiladi (${status})`, `${student.fullName} · ${attDate}`);
      await persistDatabase();
      res.json({ attendance: existing });
      return;
    }
    const record: AttendanceRecord = {
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      studentId: student.id,
      groupId: group.id,
      date: attDate,
      status,
      note: String(note || '').trim().slice(0, 200),
      recordedBy: authUser.id,
    };
    db.attendance.unshift(record);
    logActivity(authUser.fullName, `Davomat belgiladi (${status})`, `${student.fullName} · ${attDate}`);
    await persistDatabase();
    res.status(201).json({ attendance: record });
  });

  app.put('/api/admin/attendance/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const record = db.attendance.find((a) => a.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Davomat yozuvi topilmadi.' });
      return;
    }
    const { status, note, date } = req.body || {};
    const validStatus: AttendanceRecord['status'][] = ['Kelgan', 'Kelmagan', 'Kechikkan'];
    if (status !== undefined) {
      if (!validStatus.includes(status)) {
        res.status(400).json({ error: "Davomat holati noto'g'ri." });
        return;
      }
      record.status = status;
    }
    if (typeof note === 'string') record.note = note.trim().slice(0, 200);
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.slice(0, 10))) {
      record.date = date.slice(0, 10);
    }
    record.recordedBy = authUser.id;
    const stu = db.students.find((s) => s.id === record.studentId);
    logActivity(authUser.fullName, `Davomat yozuvini tahrirladi (${record.status})`, stu?.fullName || record.date);
    await persistDatabase();
    res.json({ attendance: record });
  });

  // Admin Certificates (only Admin can approve & issue certificates)
  app.post('/api/admin/certificates', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { studentId, courseId, issuedAt } = req.body || {};
    const student = db.students.find((s) => s.id === studentId);
    const course = db.courses.find((c) => c.id === (courseId || student?.courseId));
    if (!student || !course) {
      res.status(404).json({ error: 'Talaba yoki kurs topilmadi.' });
      return;
    }

    const code = `CAMPUS-2026-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();
    const cert: CertificateRecord = {
      id: `crt-${crypto.randomUUID().slice(0, 8)}`,
      certificateCode: code,
      studentId: student.id,
      studentName: student.fullName,
      courseId: course.id,
      courseTitle: course.title,
      issuedAt: String(issuedAt || now.slice(0, 10)).slice(0, 20),
      approvedBy: authUser.fullName,
      status: 'Faol',
    };
    db.certificates.unshift(cert);

    const stuUser = db.users.find((u) => u.studentId === student.id);
    if (stuUser) {
      db.notifications.unshift({
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        targetRole: 'student',
        targetUserId: stuUser.id,
        title: `Tabriklaymiz! Rasmiy sertifikat berildi`,
        message: `"${course.title}" kursi bo'yicha sertifikat tayyor (ID: ${code}).`,
        type: 'success',
        isReadBy: [],
        createdAt: now,
      });
    }
    logActivity(authUser.fullName, `Sertifikat tasdiqladi (${code})`, student.fullName);
    await persistDatabase();
    res.status(201).json({ certificate: cert });
  });

  app.patch('/api/admin/certificates/:id', requireRole('admin'), async (req, res) => {
    const cert = db.certificates.find((c) => c.id === req.params.id);
    if (!cert) {
      res.status(404).json({ error: 'Sertifikat topilmadi.' });
      return;
    }
    const { status } = req.body || {};
    if (status === 'Faol' || status === 'Bekor qilingan') cert.status = status;
    await persistDatabase();
    res.json({ certificate: cert });
  });

  // Admin Financial Management (Fee Tracking & Reports — no live payment gateway)
  app.post('/api/admin/payments', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { studentId, courseId, amountDue, amountPaid, dueDate, method, notes } = req.body || {};
    const student = db.students.find((s) => s.id === studentId);
    if (!student) {
      res.status(404).json({ error: 'Talaba topilmadi.' });
      return;
    }
    const due = Number(amountDue);
    const paid = amountPaid === undefined || amountPaid === '' ? 0 : Number(amountPaid);
    if (!Number.isFinite(due) || due <= 0 || due > 1e11 || !Number.isFinite(paid) || paid < 0 || paid > 1e11) {
      res.status(400).json({ error: "To'lov summasi to'g'ri va musbat son bo'lishi kerak." });
      return;
    }
    const now = new Date().toISOString();
    const status: PaymentRecord['status'] =
      paid >= due ? "To'langan" : paid > 0 ? 'Qisman' : 'Kutilmoqda';
    const record: PaymentRecord = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      studentId: student.id,
      courseId: String(courseId || student.courseId),
      amountDue: due,
      amountPaid: paid,
      status,
      dueDate: String(dueDate || now.slice(0, 10)).slice(0, 20),
      notes: String(notes || '').slice(0, 300),
      history:
        paid > 0
          ? [
              {
                id: `tx-${crypto.randomUUID().slice(0, 6)}`,
                amount: paid,
                date: now.slice(0, 10),
                method:
                  method === 'Naqd' || method === "Bank o'tkazmasi"
                    ? method
                    : 'Karta / Click / Payme',
                note: String(notes || "Boshlang'ich to'lov").slice(0, 160),
              },
            ]
          : [],
      updatedAt: now,
    };
    db.payments.unshift(record);
    logActivity(authUser.fullName, "Moliyaviy hisob-kitob qo'shdi", student.fullName);
    await persistDatabase();
    res.status(201).json({ payment: record });
  });

  app.post('/api/admin/payments/:id/transactions', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const payment = db.payments.find((p) => p.id === req.params.id);
    if (!payment) {
      res.status(404).json({ error: "To'lov yozuvi topilmadi." });
      return;
    }
    const { amount, method, note } = req.body || {};
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 1e11) {
      res.status(400).json({ error: "To'lov miqdori to'g'ri va musbat son bo'lishi kerak." });
      return;
    }
    const now = new Date().toISOString();
    payment.amountPaid += numAmount;
    payment.status =
      payment.amountPaid >= payment.amountDue
        ? "To'langan"
        : payment.amountPaid > 0
          ? 'Qisman'
          : 'Kutilmoqda';
    payment.history.unshift({
      id: `tx-${crypto.randomUUID().slice(0, 6)}`,
      amount: numAmount,
      date: now.slice(0, 10),
      method:
        method === 'Naqd' || method === "Bank o'tkazmasi" ? method : 'Karta / Click / Payme',
      note: String(note || "Qo'shimcha to'lov").slice(0, 160),
    });
    payment.updatedAt = now;
    const stu = db.students.find((s) => s.id === payment.studentId);
    logActivity(authUser.fullName, `To'lov qayd etdi (+${numAmount.toLocaleString()} so'm)`, stu?.fullName || '');
    await persistDatabase();
    res.json({ payment });
  });

  // Admin Applications review
  app.post('/api/admin/applications/:id/review', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) {
      res.status(404).json({ error: 'Ariza topilmadi.' });
      return;
    }
    const { decision, reviewNote, groupId } = req.body || {};
    if (
      decision !== 'Kutilmoqda' &&
      decision !== "Ko'rib chiqilmoqda" &&
      decision !== 'Tasdiqlangan' &&
      decision !== 'Rad etilgan'
    ) {
      res.status(400).json({
        error: "Holat 'Kutilmoqda', \"Ko'rib chiqilmoqda\", 'Tasdiqlangan' yoki 'Rad etilgan' bo'lishi kerak.",
      });
      return;
    }
    const now = new Date().toISOString();
    appRecord.status = decision;
    appRecord.reviewNote = String(reviewNote || '').slice(0, 300);
    appRecord.reviewedAt = now;

    let enrolledStudent: StudentRecord | null = null;
    let generatedPassword = '';

    if (decision === 'Tasdiqlangan') {
      const targetGroup =
        db.groups.find((g) => g.id === groupId) ||
        (appRecord.groupId ? db.groups.find((g) => g.id === appRecord.groupId) : undefined) ||
        db.groups.find((g) => g.courseId === appRecord.courseId) ||
        db.groups[0];

      const studentEmail =
        appRecord.email ||
        `talaba.${appRecord.phone.replace(/\D/g, '').slice(-6) || appRecord.id.slice(-4)}@campus.uz`;

      if (targetGroup && !db.students.some((s) => s.phone === appRecord.phone || s.email === studentEmail)) {
        const studentId = `stu-${crypto.randomUUID().slice(0, 8)}`;
        enrolledStudent = {
          id: studentId,
          studentCode: `CMP-2026-${String(db.students.length + 1).padStart(3, '0')}`,
          fullName: appRecord.fullName,
          email: studentEmail,
          phone: appRecord.phone,
          birthDate: appRecord.birthDate || '2005-01-01',
          courseId: appRecord.courseId,
          groupId: targetGroup.id,
          avatarUrl: '',
          progressPercent: 0,
          status: 'Faol',
          accountStatus: 'Faol',
          createdAt: now,
        };
        db.students.unshift(enrolledStudent);

        if (!db.users.some((u) => u.email === studentEmail)) {
          generatedPassword = `Campus${crypto.randomInt(1000, 9999)}!`;
          db.users.push({
            id: `usr-${crypto.randomUUID().slice(0, 8)}`,
            email: studentEmail,
            passwordHash: hashPassword(generatedPassword),
            role: 'student',
            fullName: appRecord.fullName,
            phone: appRecord.phone,
            studentId,
            createdAt: now,
          });
        }
      }
    }

    logActivity(authUser.fullName, `Ariza holati: ${decision}`, appRecord.fullName);
    await persistDatabase();
    res.json({ application: appRecord, enrolledStudent, generatedPassword });
  });

  // Admin Contact Messages management
  app.patch('/api/admin/contact-messages/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const item = db.contactMessages.find((m) => m.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Aloqa xabari topilmadi.' });
      return;
    }
    const { status } = req.body || {};
    if (
      status !== 'Yangi' &&
      status !== "Ko'rib chiqilmoqda" &&
      status !== "Ko'rib chiqilgan" &&
      status !== 'Javob berildi' &&
      status !== 'Javob berilgan'
    ) {
      res.status(400).json({ error: "Holat noto'g'ri." });
      return;
    }
    item.status = status;
    logActivity(authUser.fullName, `Murojaat holati: ${status}`, item.fullName);
    await persistDatabase();
    res.json({ contactMessage: item });
  });

  app.delete('/api/admin/contact-messages/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const idx = db.contactMessages.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Aloqa xabari topilmadi.' });
      return;
    }
    const [removed] = db.contactMessages.splice(idx, 1);
    logActivity(authUser.fullName, "Aloqa xabarini o'chirdi", removed.fullName);
    await persistDatabase();
    res.json({ ok: true });
  });

  // Admin Leadership CRUD (Rahbariyatimiz)
  app.post('/api/admin/leadership', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const {
      fullName,
      role,
      description,
      focusAreas,
      photoUrl,
      workingHours,
      telegramHandle,
      telegramUrl,
      sortOrder,
    } = req.body || {};
    const cleanName = typeof fullName === 'string' ? fullName.trim().slice(0, 120) : '';
    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Ism kamida 2 ta belgidan iborat bo‘lishi kerak.' });
      return;
    }
    if (!Array.isArray(db.leadership)) db.leadership = [];
    const now = new Date().toISOString();
    const cleanAreas = Array.isArray(focusAreas)
      ? focusAreas
          .map((item) => String(item || '').trim().slice(0, 120))
          .filter(Boolean)
          .slice(0, 8)
      : [];
    const member: LeadershipMemberRecord = {
      id: `lead-${crypto.randomUUID().slice(0, 8)}`,
      fullName: cleanName,
      role: typeof role === 'string' ? role.trim().slice(0, 140) : '',
      description: typeof description === 'string' ? description.trim().slice(0, 800) : '',
      focusAreas: cleanAreas,
      photoUrl: sanitizeSafeUrl(photoUrl, ''),
      workingHours: typeof workingHours === 'string' ? workingHours.trim().slice(0, 60) : '',
      telegramHandle: typeof telegramHandle === 'string' ? telegramHandle.trim().slice(0, 80) : '',
      telegramUrl: sanitizeSafeUrl(telegramUrl, ''),
      sortOrder:
        typeof sortOrder === 'number' && Number.isFinite(sortOrder)
          ? Math.max(1, Math.min(999, Math.round(sortOrder)))
          : db.leadership.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    db.leadership.push(member);
    logActivity(authUser.fullName, 'Rahbariyat a’zosini qo‘shdi', member.fullName);
    await persistDatabase();
    res.status(201).json({ member });
  });

  app.put('/api/admin/leadership/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    if (!Array.isArray(db.leadership)) db.leadership = [];
    const member = db.leadership.find((m) => m.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'Rahbariyat a’zosi topilmadi.' });
      return;
    }
    const {
      fullName,
      role,
      description,
      focusAreas,
      photoUrl,
      workingHours,
      telegramHandle,
      telegramUrl,
      sortOrder,
    } = req.body || {};
    if (typeof fullName === 'string') {
      const trimmed = fullName.trim().slice(0, 120);
      if (trimmed.length < 2) {
        res.status(400).json({ error: 'Ism kamida 2 ta belgidan iborat bo‘lishi kerak.' });
        return;
      }
      member.fullName = trimmed;
    }
    if (typeof role === 'string') member.role = role.trim().slice(0, 140);
    if (typeof description === 'string') member.description = description.trim().slice(0, 800);
    if (Array.isArray(focusAreas)) {
      member.focusAreas = focusAreas
        .map((item) => String(item || '').trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 8);
    }
    if (typeof photoUrl === 'string') member.photoUrl = sanitizeSafeUrl(photoUrl, '');
    if (typeof workingHours === 'string') member.workingHours = workingHours.trim().slice(0, 60);
    if (typeof telegramHandle === 'string') member.telegramHandle = telegramHandle.trim().slice(0, 80);
    if (typeof telegramUrl === 'string') member.telegramUrl = sanitizeSafeUrl(telegramUrl, '');
    if (typeof sortOrder === 'number' && Number.isFinite(sortOrder)) {
      member.sortOrder = Math.max(1, Math.min(999, Math.round(sortOrder)));
    }
    member.updatedAt = new Date().toISOString();
    logActivity(authUser.fullName, 'Rahbariyat a’zosini tahrirladi', member.fullName);
    await persistDatabase();
    res.json({ member });
  });

  app.delete('/api/admin/leadership/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    if (!Array.isArray(db.leadership)) db.leadership = [];
    const idx = db.leadership.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Rahbariyat a’zosi topilmadi.' });
      return;
    }
    const [removed] = db.leadership.splice(idx, 1);
    logActivity(authUser.fullName, 'Rahbariyat a’zosini o‘chirdi', removed.fullName);
    await persistDatabase();
    res.json({ ok: true });
  });

  // Admin News CRUD (supports scheduledFor)
  app.post('/api/admin/news', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { title, summary, contentHtml, coverImage, publishedAt, scheduledFor, author, category, status } =
      req.body || {};
    if (!title || !summary || !contentHtml) {
      res.status(400).json({ error: "Sarlavha, qisqa tavsif va matn majburiy." });
      return;
    }
    const now = new Date().toISOString();
    const article: NewsRecord = {
      id: `news-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim().slice(0, 180),
      summary: String(summary).trim().slice(0, 400),
      contentHtml: sanitizeServerHtml(String(contentHtml)),
      coverImage: sanitizeSafeUrl(coverImage, ''),
      publishedAt: String(publishedAt || now.slice(0, 10)).slice(0, 20),
      scheduledFor: scheduledFor ? String(scheduledFor).slice(0, 20) : undefined,
      author: String(author || 'CAMPUS Tahririyati').trim().slice(0, 80),
      category: String(category || 'Akademiya').trim().slice(0, 60),
      status: status === 'draft' ? 'draft' : 'published',
      updatedAt: now,
    };
    db.news.unshift(article);
    logActivity(authUser.fullName, 'Yangilik yaratdi', article.title);
    await persistDatabase();
    res.status(201).json({ article });
  });

  app.put('/api/admin/news/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const article = db.news.find((n) => n.id === req.params.id);
    if (!article) {
      res.status(404).json({ error: 'Yangilik topilmadi.' });
      return;
    }
    const { title, summary, contentHtml, coverImage, publishedAt, scheduledFor, author, category, status } =
      req.body || {};
    if (typeof title === 'string' && title.trim()) article.title = title.trim().slice(0, 180);
    if (typeof summary === 'string') article.summary = summary.trim().slice(0, 400);
    if (typeof contentHtml === 'string') article.contentHtml = sanitizeServerHtml(contentHtml);
    if (typeof coverImage === 'string') article.coverImage = sanitizeSafeUrl(coverImage, '');
    if (typeof publishedAt === 'string') article.publishedAt = publishedAt.slice(0, 20);
    if (scheduledFor !== undefined) {
      article.scheduledFor = scheduledFor ? String(scheduledFor).slice(0, 20) : undefined;
    }
    if (typeof author === 'string') article.author = author.trim().slice(0, 80);
    if (typeof category === 'string') article.category = category.trim().slice(0, 60);
    if (status === 'draft' || status === 'published') article.status = status;
    article.updatedAt = new Date().toISOString();
    logActivity(
      authUser.fullName,
      article.status === 'published' ? 'Yangilikni chop etdi / yangiladi' : 'Yangilikni qoralamaga oldi',
      article.title,
    );
    await persistDatabase();
    res.json({ article });
  });

  app.delete('/api/admin/news/:id', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const target = db.news.find((n) => n.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Yangilik topilmadi.' });
      return;
    }
    db.news = db.news.filter((n) => n.id !== req.params.id);
    logActivity(authUser.fullName, "Yangilikni o'chirdi", target.title);
    await persistDatabase();
    res.json({ ok: true });
  });

  // Admin Settings
  app.put('/api/admin/settings', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const body = req.body || {};
    if (typeof body.heroTitle === 'string') db.settings.heroTitle = body.heroTitle.trim().slice(0, 200);
    if (typeof body.heroSubtitle === 'string') db.settings.heroSubtitle = body.heroSubtitle.trim().slice(0, 500);
    if (typeof body.heroBadge === 'string') db.settings.heroBadge = body.heroBadge.trim().slice(0, 120);
    if (typeof body.aboutText === 'string') db.settings.aboutText = body.aboutText.trim().slice(0, 800);
    if (typeof body.logoUrl === 'string') {
      db.settings.logoUrl = sanitizeSafeUrl(
        body.logoUrl,
        '/assets/aistudio/photo_2026-06-20_16-53-33_6fe4b33c.jpg',
      );
    }
    if (typeof body.systemBanner === 'string') db.settings.systemBanner = body.systemBanner.trim().slice(0, 240);
    if (typeof body.phone === 'string') db.settings.phone = body.phone.trim().slice(0, 60);
    if (typeof body.phone2 === 'string') db.settings.phone2 = body.phone2.trim().slice(0, 60);
    if (typeof body.telegramUrl === 'string') {
      db.settings.telegramUrl = sanitizeSafeUrl(body.telegramUrl, 'https://t.me/campus_AYTI_academy');
    }
    if (typeof body.email === 'string') db.settings.email = body.email.trim().slice(0, 100);
    if (typeof body.workingHours === 'string') db.settings.workingHours = body.workingHours.trim().slice(0, 100);
    if (typeof body.address === 'string') db.settings.address = body.address.trim().slice(0, 240);
    if (typeof body.locationReference === 'string') {
      db.settings.locationReference = body.locationReference.trim().slice(0, 240);
    }
    if (
      body.lat === null ||
      (typeof body.lat === 'number' && !Number.isNaN(body.lat) && body.lat >= -90 && body.lat <= 90)
    ) {
      db.settings.lat = body.lat;
    }
    if (
      body.lng === null ||
      (typeof body.lng === 'number' && !Number.isNaN(body.lng) && body.lng >= -180 && body.lng <= 180)
    ) {
      db.settings.lng = body.lng;
    }
    if (typeof body.locationVerified === 'boolean') {
      db.settings.locationVerified =
        body.locationVerified &&
        typeof db.settings.lat === 'number' &&
        typeof db.settings.lng === 'number';
    } else if (typeof db.settings.lat === 'number' && typeof db.settings.lng === 'number') {
      db.settings.locationVerified = true;
    } else {
      db.settings.locationVerified = false;
    }
    logActivity(authUser.fullName, 'Akademiya sozlamalarini yangiladi', 'Bosh sahifa / Aloqa / Xarita');
    await persistDatabase();
    res.json({ settings: db.settings });
  });

  // Admin Broadcast Notification
  app.post('/api/admin/notifications', requireRole('admin'), async (req, res) => {
    const authUser = (req as express.Request & { authUser: UserRecord }).authUser;
    const { targetRole, title, message, type } = req.body || {};
    if (!title || !message) {
      res.status(400).json({ error: 'Sarlavha va xabar majburiy.' });
      return;
    }
    const item: NotificationRecord = {
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      targetRole:
        targetRole === 'student' || targetRole === 'teacher' || targetRole === 'admin'
          ? targetRole
          : 'all',
      senderUserId: authUser.id,
      senderName: authUser.fullName,
      title: String(title).trim().slice(0, 140),
      message: String(message).trim().slice(0, 500),
      type: type === 'success' || type === 'warning' ? type : 'info',
      isReadBy: [],
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(item);
    logActivity(authUser.fullName, `E'lon yubordi (${item.targetRole})`, item.title);
    await persistDatabase();
    res.status(201).json({ notification: item });
  });

  // Admin Presentation Demo Credentials Generator (only authenticated Admin)
  app.post('/api/admin/demo-accounts', requireRole('admin'), async (_req, res) => {
    const credentials: { role: string; email: string; password: string }[] = [];
    const teacherUser = db.users.find((u) => u.role === 'teacher');
    if (teacherUser) {
      const pwd = `Tch-${crypto.randomBytes(4).toString('hex')}`;
      teacherUser.passwordHash = hashPassword(pwd);
      credentials.push({ role: "O'qituvchi", email: teacherUser.email, password: pwd });
    }
    const studentUser = db.users.find((u) => u.role === 'student');
    if (studentUser) {
      const pwd = `Stu-${crypto.randomBytes(4).toString('hex')}`;
      studentUser.passwordHash = hashPassword(pwd);
      credentials.push({ role: 'Talaba', email: studentUser.email, password: pwd });
    }
    await persistDatabase();
    res.json({ credentials });
  });

  // Never fall through unmatched /api/* routes to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint topilmadi.' });
  });

  app.use(
    (err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
      if (res.headersSent) return;
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      if (status === 413) {
        res.status(413).json({ error: "Yuborilgan ma'lumot hajmi juda katta." });
        return;
      }
      if (status === 400 && err instanceof SyntaxError) {
        res.status(400).json({ error: "Noto'g'ri JSON so'rov yuborildi." });
        return;
      }
      console.error('Unhandled Express error:', req.method, req.path, err);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: 'Serverda kutilmagan xatolik yuz berdi.',
      });
    },
  );

  // Vite / Static serving (skipped in Vercel serverless mode; handled by Vercel CDN + rewrites)
  if (options.serveStatic !== false && !IS_VERCEL) {
    if (process.env.NODE_ENV !== 'production') {
      app.use((req, res, next) => {
        let decodedPath = req.path;
        try {
          decodedPath = decodeURIComponent(req.path);
        } catch {
          res.status(400).end();
          return;
        }
        const lower = decodedPath.toLowerCase();
        const rawUrlLower = String(req.originalUrl || '').toLowerCase();
        const isBlockedDotPath =
          /\/\.[^/]+/.test(lower) &&
          !lower.startsWith('/node_modules/.vite/') &&
          !(
            lower.startsWith('/@fs/') &&
            /\/node_modules\/\.vite\//.test(lower) &&
            !/(\/\.env|\/\.git)/.test(lower)
          );
        if (
          rawUrlLower.includes('..') ||
          lower === '/data' ||
          lower.startsWith('/data/') ||
          lower === '/server.ts' ||
          lower === '/vite.config.ts' ||
          lower === '/tsconfig.json' ||
          lower === '/package.json' ||
          lower === '/package-lock.json' ||
          lower === '/bun.lock' ||
          lower === '/metadata.json' ||
          isBlockedDotPath ||
          (lower.startsWith('/@fs/') && /(\/data\/|\/server\.ts|\/\.env|\/\.git)/.test(lower))
        ) {
          res.status(404).end();
          return;
        }
        next();
      });
      app.get('/manifest.json', (_req, res) => {
        res.redirect(307, '/manifest.webmanifest');
      });
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true, hmr: false, ws: false },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        const reqPath = req.path.toLowerCase();
        if (
          reqPath.startsWith('/assets/') ||
          reqPath.startsWith('/src/assets/') ||
          reqPath.startsWith('/uploads/') ||
          /\.(js|mjs|css|map|png|jpg|jpeg|webp|svg|ico|mp4|webm|ogg|webmanifest|json|woff|woff2|pdf|txt)$/.test(
            reqPath,
          )
        ) {
          res.status(404).end();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'), (err) => {
          if (err && !res.headersSent) {
            console.error('Production SPA index.html missing or unreadable:', err);
            res.status(503).send('Build output not found. Run npm run build first.');
          }
        });
      });
    }
  }

  return app;
}

export async function startServer() {
  const app = await createApp({ serveStatic: true });
  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CAMPUS server running on http://0.0.0.0:${PORT}`);
  });
}

const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
const isDirectEntry =
  entryPath === path.resolve(BASE_DIR, 'server.ts') ||
  entryPath === path.resolve(BASE_DIR, 'server.js');

if (!IS_VERCEL && (isDirectEntry || process.env.CAMPUS_AUTOSTART === 'true')) {
  startServer().catch((err) => {
    console.error('Server startup failed:', err);
    process.exit(1);
  });
}
