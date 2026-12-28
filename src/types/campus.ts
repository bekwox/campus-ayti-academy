export type UserRole = 'admin' | 'teacher' | 'student';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  studentId?: string;
  teacherId?: string;
}

export interface Course {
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

export interface PublicTeacher {
  id: string;
  fullName: string;
  specialization: string;
  bio: string;
  experienceYears: number;
  avatarUrl: string;
  technologies?: string[];
}

export interface Teacher extends PublicTeacher {
  email: string;
  phone: string;
  status?: 'Faol' | 'Nofaol';
  assignedCourseIds?: string[];
  createdAt: string;
}

export interface Group {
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

export interface Student {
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

export interface ScheduleItem {
  id: string;
  groupId: string;
  dayOfWeek: 'Dushanba' | 'Seshanba' | 'Chorshanba' | 'Payshanba' | 'Juma' | 'Shanba';
  startTime: string;
  endTime: string;
  room: string;
  topic: string;
}

export interface GradeRecord {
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

export interface AttendanceRecord {
  id: string;
  studentId: string;
  groupId: string;
  date: string;
  status: 'Kelgan' | 'Kelmagan' | 'Kechikkan';
  note?: string;
  recordedBy: string;
}

export interface Assignment {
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

export interface AssignmentSubmission {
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

export interface LearningMaterial {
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

export interface TestQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex?: number;
  points: number;
  explanation?: string;
}

export interface OnlineTest {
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
  questions: TestQuestion[];
  createdAt: string;
}

export interface TestAttempt {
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

export type ProjectCategory =
  | 'HTML'
  | 'CSS'
  | 'JavaScript'
  | 'AI'
  | 'Robotics'
  | 'Graphic Design';

export interface StudentProject {
  id: string;
  studentId: string;
  studentName?: string;
  courseTitle?: string;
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

export interface CertificateRecord {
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

export interface PaymentTransaction {
  id: string;
  amount: number;
  date: string;
  method: 'Naqd' | 'Karta / Click / Payme' | "Bank o'tkazmasi";
  note?: string;
}

export interface PaymentRecord {
  id: string;
  studentId: string;
  courseId: string;
  amountDue: number;
  amountPaid: number;
  status: "To'langan" | 'Qisman' | 'Kutilmoqda';
  dueDate: string;
  notes?: string;
  history: PaymentTransaction[];
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  unlocked: boolean;
  progressLabel: string;
}

export interface LeaderboardEntry {
  studentId: string;
  studentName: string;
  studentCode: string;
  avatarUrl: string;
  courseTitle: string;
  xp: number;
  level: number;
  rank: number;
  weeklyXp: number;
  monthlyXp: number;
}

export interface GamificationSummary {
  xp: number;
  level: number;
  nextLevelXp: number;
  rank: number;
  achievements: AchievementBadge[];
  weeklyLeaderboard: LeaderboardEntry[];
  monthlyLeaderboard: LeaderboardEntry[];
}

export interface NewsArticle {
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

export interface Application {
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

export interface ContactMessage {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: 'Yangi' | "Ko'rib chiqilmoqda" | "Ko'rib chiqilgan" | 'Javob berildi' | 'Javob berilgan';
  createdAt: string;
}

export interface NotificationItem {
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

export interface MediaAsset {
  id: string;
  fileName: string;
  url: string;
  mimeType: string;
  kind: 'image' | 'video' | 'document';
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

export interface AcademySettings {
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

export interface LeadershipMember {
  id: string;
  fullName: string;
  role: string;
  description: string;
  focusAreas: string[];
  photoUrl: string;
  workingHours?: string;
  telegramHandle?: string;
  telegramUrl?: string;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicGroup {
  id: string;
  name: string;
  courseId: string;
  scheduleSummary: string;
}

export interface PublicBootstrapData {
  courses: Course[];
  teachers: PublicTeacher[];
  groups?: PublicGroup[];
  leadership?: LeadershipMember[];
  news: NewsArticle[];
  gallery: MediaAsset[];
  projects: StudentProject[];
  settings: AcademySettings;
  stats: {
    coursesCount: number;
    teachersCount: number;
    studentsCount: number;
    groupsCount: number;
  };
}
