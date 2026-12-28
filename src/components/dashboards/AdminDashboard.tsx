import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Eye,
  FileImage,
  GraduationCap,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Newspaper,
  Pencil,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ApiError, apiRequest, fileToBase64, setSessionToken } from '../../services/api';
import { sanitizeUrl } from '../../utils/sanitize';
import type {
  AcademySettings,
  ActivityLog,
  Application,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  AuthUser,
  CertificateRecord,
  ContactMessage,
  Course,
  GradeRecord,
  Group,
  LeadershipMember,
  MediaAsset,
  NewsArticle,
  NotificationItem,
  PaymentRecord,
  ScheduleItem,
  Student,
  Teacher,
} from '../../types/campus';
import { CertificateCard } from '../CertificateCard';
import { LeafletMap } from '../LeafletMap';
import { RichTextEditor } from '../RichTextEditor';
import { AdminAnalyticsCharts } from './AdminAnalyticsCharts';
import {
  ApplicationDetailModal,
  ContactMessageDetailModal,
  StudentDetailModal,
  TeacherDetailModal,
} from './AdminDetailModals';
import { AdminLeadershipTab } from './AdminLeadershipTab';
import { DashboardShell, type SidebarNavItem } from './DashboardShell';
import { DashboardErrorView, DashboardLoadingView } from './DashboardStatusViews';

interface AdminDashboardData {
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  groups: Group[];
  schedules: ScheduleItem[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  certificates: CertificateRecord[];
  payments: PaymentRecord[];
  activities: ActivityLog[];
  news: NewsArticle[];
  applications: Application[];
  contactMessages: ContactMessage[];
  notifications: NotificationItem[];
  media: MediaAsset[];
  leadership?: LeadershipMember[];
  settings: AcademySettings;
  analytics: {
    totalStudents: number;
    totalTeachers: number;
    activeTeachers?: number;
    totalCourses: number;
    totalGroups: number;
    newRegistrations30d?: number;
    pendingApplications: number;
    unreadContactMessages?: number;
    publishedNews: number;
    attendanceRate: number;
    averageGradePercent: number;
    totalRevenueDue: number;
    totalRevenuePaid: number;
    outstandingBalance: number;
    certificatesCount: number;
    projectsCount: number;
    courseDistribution: { name: string; students: number; groups: number }[];
  };
}

interface AdminDashboardProps {
  user?: AuthUser;
  onSettingsOrCatalogChanged: () => void;
  onUserUpdated?: (user: AuthUser) => void;
  onLogout?: () => void;
}

type AdminTab =
  | 'analytics'
  | 'applications'
  | 'messages'
  | 'students'
  | 'teachers'
  | 'courses'
  | 'groups'
  | 'academic'
  | 'finance'
  | 'certificates'
  | 'news'
  | 'notifications'
  | 'media'
  | 'leadership'
  | 'settings';

const CORE_COURSE_CATEGORIES = [
  'Dasturlash',
  'Robototexnika',
  "Sun'iy intellekt",
  'Grafik dizayn',
  'Intensive English',
];

const PAGE_SIZE = 10;

const PaginationBar: React.FC<{
  page: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (nextPage: number) => void;
}> = ({ page, totalItems, pageSize = PAGE_SIZE, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-[#1677FF]/20 pt-3 text-xs text-slate-500 dark:text-slate-400">
      <span className="font-mono">
        {start}–{end} / {totalItems}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Oldingi sahifa"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/35 px-2.5 py-1 disabled:opacity-40 hover:border-[#00E5FF]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Oldingi
        </button>
        <span className="px-2 font-mono text-slate-700 dark:text-slate-200">
          {safePage}/{totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Keyingi sahifa"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/35 px-2.5 py-1 disabled:opacity-40 hover:border-[#00E5FF]"
        >
          Keyingi
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onSettingsOrCatalogChanged,
  onUserUpdated,
  onLogout,
}) => {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Global search & notifications popover
  const [globalQuery, setGlobalQuery] = useState('');
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);

  // Detail modals
  const [detailStudentId, setDetailStudentId] = useState<string | null>(null);
  const [detailTeacherId, setDetailTeacherId] = useState<string | null>(null);
  const [detailApplicationId, setDetailApplicationId] = useState<string | null>(null);
  const [detailMessageId, setDetailMessageId] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    kind:
      | 'student'
      | 'teacher'
      | 'course'
      | 'group'
      | 'schedule'
      | 'news'
      | 'media'
      | 'contactMessage';
    id: string;
  } | null>(null);
  const [resetCredBanner, setResetCredBanner] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Applications filters & inline review note
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<string>('all');
  const [appCourseFilter, setAppCourseFilter] = useState<string>('all');
  const [appPage, setAppPage] = useState(1);
  const [appNoteDrafts, setAppNoteDrafts] = useState<Record<string, string>>({});
  const [appGroupDrafts, setAppGroupDrafts] = useState<Record<string, string>>({});

  // Contact Messages filters
  const [msgSearch, setMsgSearch] = useState('');
  const [msgStatusFilter, setMsgStatusFilter] = useState<string>('all');
  const [msgPage, setMsgPage] = useState(1);

  // Student form & filters
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [stuName, setStuName] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuPhone, setStuPhone] = useState('+998 ');
  const [stuBirthDate, setStuBirthDate] = useState('2005-01-01');
  const [stuAvatar, setStuAvatar] = useState('');
  const [stuCourseId, setStuCourseId] = useState('');
  const [stuGroupId, setStuGroupId] = useState('');
  const [stuProgress, setStuProgress] = useState('0');
  const [stuStatus, setStuStatus] = useState<Student['status']>('Faol');
  const [stuAccountStatus, setStuAccountStatus] = useState<'Faol' | 'Muzlatilgan'>('Faol');
  const [stuSearch, setStuSearch] = useState('');
  const [stuCourseFilter, setStuCourseFilter] = useState('all');
  const [stuStatusFilter, setStuStatusFilter] = useState('all');
  const [stuPage, setStuPage] = useState(1);

  // Teacher form & filters
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [tchName, setTchName] = useState('');
  const [tchEmail, setTchEmail] = useState('');
  const [tchPhone, setTchPhone] = useState('+998 ');
  const [tchSpec, setTchSpec] = useState('');
  const [tchBio, setTchBio] = useState('');
  const [tchExp, setTchExp] = useState('3');
  const [tchAvatar, setTchAvatar] = useState('');
  const [tchStatus, setTchStatus] = useState<'Faol' | 'Nofaol'>('Faol');
  const [tchCourseIds, setTchCourseIds] = useState<string[]>([]);
  const [tchSearch, setTchSearch] = useState('');
  const [tchStatusFilter, setTchStatusFilter] = useState('all');
  const [tchPage, setTchPage] = useState(1);

  // Course form & filters (priceLabel starts blank so admin enters real pricing)
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [crsTitle, setCrsTitle] = useState('');
  const [crsCat, setCrsCat] = useState('Dasturlash');
  const [crsLevel, setCrsLevel] = useState<"Boshlang'ich" | "O'rta" | 'Professional'>("O'rta");
  const [crsDuration, setCrsDuration] = useState('6 oy');
  const [crsPrice, setCrsPrice] = useState('');
  const [crsDesc, setCrsDesc] = useState('');
  const [crsImg, setCrsImg] = useState('');
  const [crsCurriculumText, setCrsCurriculumText] = useState('');
  const [crsOutcomesText, setCrsOutcomesText] = useState('');
  const [crsTeacherId, setCrsTeacherId] = useState('');
  const [crsSearch, setCrsSearch] = useState('');
  const [crsCatFilter, setCrsCatFilter] = useState('all');
  const [crsPage, setCrsPage] = useState(1);

  // Course announcement form
  const [annCourseId, setAnnCourseId] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annPublishNews, setAnnPublishNews] = useState(true);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  // Group & schedule forms
  const [grpName, setGrpName] = useState('');
  const [grpCourseId, setGrpCourseId] = useState('');
  const [grpTeacherId, setGrpTeacherId] = useState('');
  const [grpRoom, setGrpRoom] = useState('A-201');
  const [grpSummary, setGrpSummary] = useState('Du / Chor / Ju · 18:30–20:30');
  const [grpSearch, setGrpSearch] = useState('');

  const [schGroupId, setSchGroupId] = useState('');
  const [schDay, setSchDay] = useState<ScheduleItem['dayOfWeek']>('Dushanba');
  const [schStart, setSchStart] = useState('18:30');
  const [schEnd, setSchEnd] = useState('20:30');
  const [schRoom, setSchRoom] = useState('A-201');
  const [schTopic, setSchTopic] = useState('');

  // Academic (Attendance & Grades Monitoring)
  const [attCourseFilter, setAttCourseFilter] = useState('all');
  const [attGroupFilter, setAttGroupFilter] = useState('all');
  const [attStudentFilter, setAttStudentFilter] = useState('all');
  const [attDateFilter, setAttDateFilter] = useState('');
  const [attPage, setAttPage] = useState(1);
  const [attMarkStudentId, setAttMarkStudentId] = useState('');
  const [attMarkGroupId, setAttMarkGroupId] = useState('');
  const [attMarkDate, setAttMarkDate] = useState(new Date().toISOString().slice(0, 10));
  const [attMarkStatus, setAttMarkStatus] = useState<AttendanceRecord['status']>('Kelgan');
  const [attMarkNote, setAttMarkNote] = useState('');
  const [grdCourseFilter, setGrdCourseFilter] = useState('all');
  const [grdGroupFilter, setGrdGroupFilter] = useState('all');
  const [grdStudentFilter, setGrdStudentFilter] = useState('all');
  const [grdPage, setGrdPage] = useState(1);

  // Finance form & filters (blank defaults so admin enters real numbers)
  const [payStudentId, setPayStudentId] = useState('');
  const [payDueAmount, setPayDueAmount] = useState('');
  const [payPaidAmount, setPayPaidAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'Naqd' | 'Karta / Click / Payme' | "Bank o'tkazmasi">(
    'Karta / Click / Payme',
  );
  const [payDueDate, setPayDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState('');
  const [addingTxId, setAddingTxId] = useState<string | null>(null);
  const [txAmount, setTxAmount] = useState('');
  const [paySearch, setPaySearch] = useState('');
  const [payStatusFilter, setPayStatusFilter] = useState('all');
  const [payPage, setPayPage] = useState(1);

  // Certificates form & filters
  const [certStudentId, setCertStudentId] = useState('');
  const [certCourseId, setCertCourseId] = useState('');
  const [certSearch, setCertSearch] = useState('');
  const [certPage, setCertPage] = useState(1);

  // News Rich-Text Editor & filters
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContentHtml, setNewsContentHtml] = useState('<p>Yangilik matnini bu yerga yozing...</p>');
  const [newsCover, setNewsCover] = useState('');
  const [newsDate, setNewsDate] = useState(new Date().toISOString().slice(0, 10));
  const [newsScheduledFor, setNewsScheduledFor] = useState('');
  const [newsAuthor, setNewsAuthor] = useState('CAMPUS Tahririyati');
  const [newsCategory, setNewsCategory] = useState('Akademiya');
  const [newsStatus, setNewsStatus] = useState<'published' | 'draft'>('published');
  const [newsSearch, setNewsSearch] = useState('');
  const [newsStatusFilter, setNewsStatusFilter] = useState('all');
  const [newsPage, setNewsPage] = useState(1);

  // Broadcast Notifications Center
  const [ntfRole, setNtfRole] = useState<'all' | 'student' | 'teacher' | 'admin'>('all');
  const [ntfTitle, setNtfTitle] = useState('');
  const [ntfMessage, setNtfMessage] = useState('');
  const [ntfType, setNtfType] = useState<'info' | 'success' | 'warning'>('info');
  const [ntfFilter, setNtfFilter] = useState<'all' | 'unread'>('all');
  const [ntfPage, setNtfPage] = useState(1);
  const [actSearch, setActSearch] = useState('');
  const [actPage, setActPage] = useState(1);

  // Settings & Admin Credentials / Demo generator
  const [settingsForm, setSettingsForm] = useState<AcademySettings | null>(null);
  const [adminCredFullName, setAdminCredFullName] = useState(user?.fullName || 'CAMPUS Administrator');
  const [adminCredEmail, setAdminCredEmail] = useState(user?.email || '');
  const [adminCredCurrentPwd, setAdminCredCurrentPwd] = useState('');
  const [adminCredNewPwd, setAdminCredNewPwd] = useState('');
  const [generatedDemoCreds, setGeneratedDemoCreds] = useState<
    { role: string; email: string; password: string }[]
  >([]);

  const loadData = async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
      setErrorStatus(null);
    }
    try {
      const res = await apiRequest<AdminDashboardData>('/api/admin/dashboard');
      setData(res);
      if (!silent) {
        setSettingsForm(res.settings);
      }
      setStuCourseId((prev) =>
        prev && res.courses.some((c) => c.id === prev) ? prev : res.courses[0]?.id || '',
      );
      setStuGroupId((prev) =>
        prev && res.groups.some((g) => g.id === prev) ? prev : res.groups[0]?.id || '',
      );
      setCrsTeacherId((prev) =>
        prev && res.teachers.some((t) => t.id === prev) ? prev : res.teachers[0]?.id || '',
      );
      setAnnCourseId((prev) =>
        prev && res.courses.some((c) => c.id === prev) ? prev : res.courses[0]?.id || '',
      );
      setGrpCourseId((prev) =>
        prev && res.courses.some((c) => c.id === prev) ? prev : res.courses[0]?.id || '',
      );
      setGrpTeacherId((prev) =>
        prev && res.teachers.some((t) => t.id === prev) ? prev : res.teachers[0]?.id || '',
      );
      setSchGroupId((prev) =>
        prev && res.groups.some((g) => g.id === prev) ? prev : res.groups[0]?.id || '',
      );
      setPayStudentId((prev) =>
        prev && res.students.some((s) => s.id === prev) ? prev : res.students[0]?.id || '',
      );
      setCertStudentId((prev) =>
        prev && res.students.some((s) => s.id === prev) ? prev : res.students[0]?.id || '',
      );
      setCertCourseId((prev) =>
        prev && res.courses.some((c) => c.id === prev) ? prev : res.courses[0]?.id || '',
      );
      setAttMarkStudentId((prev) => {
        const valid = prev && res.students.some((s) => s.id === prev);
        const target = valid
          ? res.students.find((s) => s.id === prev)
          : res.students[0];
        if (target && !attMarkGroupId) {
          setAttMarkGroupId(target.groupId || res.groups[0]?.id || '');
        }
        return target?.id || '';
      });
      setAttMarkGroupId((prev) =>
        prev && res.groups.some((g) => g.id === prev)
          ? prev
          : res.students[0]?.groupId || res.groups[0]?.id || '',
      );
      if (editingStudentId && !res.students.some((s) => s.id === editingStudentId)) {
        resetStudentForm();
      }
      if (editingTeacherId && !res.teachers.some((t) => t.id === editingTeacherId)) {
        resetTeacherForm();
      }
      if (editingCourseId && !res.courses.some((c) => c.id === editingCourseId)) {
        resetCourseForm();
      }
      if (editingNewsId && !res.news.some((n) => n.id === editingNewsId)) {
        setEditingNewsId(null);
      }
    } catch (err) {
      if (!silent) {
        setErrorStatus(err instanceof ApiError ? err.status : null);
        setError(err instanceof Error ? err.message : 'Admin panelni yuklashda xatolik.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadData();
    const pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadData(true);
      }
    }, 10_000);
    return () => {
      clearInterval(pollTimer);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [user?.id]);

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  };

  const resetStudentForm = () => {
    setEditingStudentId(null);
    setStuName('');
    setStuEmail('');
    setStuPhone('+998 ');
    setStuBirthDate('2005-01-01');
    setStuAvatar('');
    setStuProgress('0');
    setStuStatus('Faol');
    setStuAccountStatus('Faol');
  };

  const beginEditStudent = (s: Student) => {
    setEditingStudentId(s.id);
    setStuName(s.fullName);
    setStuEmail(s.email);
    setStuPhone(s.phone);
    setStuBirthDate(s.birthDate || '2005-01-01');
    setStuAvatar(s.avatarUrl || '');
    setStuCourseId(s.courseId);
    setStuGroupId(s.groupId);
    setStuProgress(String(s.progressPercent));
    setStuStatus(s.status);
    setStuAccountStatus(s.accountStatus || 'Faol');
    setTab('students');
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (editingStudentId) {
        await apiRequest(`/api/admin/students/${editingStudentId}`, {
          method: 'PUT',
          body: JSON.stringify({
            fullName: stuName,
            phone: stuPhone,
            birthDate: stuBirthDate,
            avatarUrl: stuAvatar,
            courseId: stuCourseId,
            groupId: stuGroupId,
            progressPercent: Number(stuProgress),
            status: stuStatus,
            accountStatus: stuAccountStatus,
          }),
        });
        notify("Talaba ma'lumotlari yangilandi.");
      } else {
        const res = await apiRequest<{ generatedPassword: string }>('/api/admin/students', {
          method: 'POST',
          body: JSON.stringify({
            fullName: stuName,
            email: stuEmail,
            phone: stuPhone,
            birthDate: stuBirthDate,
            avatarUrl: stuAvatar,
            courseId: stuCourseId,
            groupId: stuGroupId,
            status: stuStatus,
          }),
        });
        if (res.generatedPassword) {
          setResetCredBanner({
            name: stuName,
            email: stuEmail,
            password: res.generatedPassword,
          });
        }
        notify(
          `Talaba qo'shildi.${res.generatedPassword ? ` Kirish paroli: ${res.generatedPassword}` : ''}`,
        );
      }
      resetStudentForm();
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSuspendStudent = async (s: Student) => {
    if (busy) return;
    setBusy(true);
    try {
      const next = s.accountStatus === 'Muzlatilgan' ? 'Faol' : 'Muzlatilgan';
      await apiRequest(`/api/admin/students/${s.id}`, {
        method: 'PUT',
        body: JSON.stringify({ accountStatus: next }),
      });
      notify(`${s.fullName} hisobi: ${next}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Talaba holatini yangilashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleResetStudentPassword = async (s: Student) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ email: string; generatedPassword: string }>(
        `/api/admin/students/${s.id}/reset-password`,
        { method: 'POST' },
      );
      setResetCredBanner({
        name: s.fullName,
        email: res.email,
        password: res.generatedPassword,
      });
      notify(`${s.fullName} uchun yangi parol yaratildi.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parolni tiklashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/students/${id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      if (editingStudentId === id) resetStudentForm();
      if (detailStudentId === id) setDetailStudentId(null);
      notify("Talaba o'chirildi.");
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Talabani o'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const resetTeacherForm = () => {
    setEditingTeacherId(null);
    setTchName('');
    setTchEmail('');
    setTchPhone('+998 ');
    setTchSpec('');
    setTchBio('');
    setTchExp('3');
    setTchAvatar('');
    setTchStatus('Faol');
    setTchCourseIds([]);
  };

  const beginEditTeacher = (t: Teacher) => {
    setEditingTeacherId(t.id);
    setTchName(t.fullName);
    setTchEmail(t.email);
    setTchPhone(t.phone);
    setTchSpec(t.specialization);
    setTchBio(t.bio);
    setTchExp(String(t.experienceYears));
    setTchAvatar(t.avatarUrl || '');
    setTchStatus(t.status || 'Faol');
    setTchCourseIds(Array.isArray(t.assignedCourseIds) ? t.assignedCourseIds : []);
    setTab('teachers');
  };

  const handleToggleTeacherCourseId = (courseId: string) => {
    setTchCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId],
    );
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (editingTeacherId) {
        await apiRequest(`/api/admin/teachers/${editingTeacherId}`, {
          method: 'PUT',
          body: JSON.stringify({
            fullName: tchName,
            phone: tchPhone,
            specialization: tchSpec,
            bio: tchBio,
            experienceYears: Number(tchExp),
            avatarUrl: tchAvatar,
            status: tchStatus,
            assignedCourseIds: tchCourseIds,
          }),
        });
        notify("O'qituvchi ma'lumotlari yangilandi.");
      } else {
        const res = await apiRequest<{ generatedPassword: string }>('/api/admin/teachers', {
          method: 'POST',
          body: JSON.stringify({
            fullName: tchName,
            email: tchEmail,
            phone: tchPhone,
            specialization: tchSpec,
            bio: tchBio,
            experienceYears: Number(tchExp),
            avatarUrl: tchAvatar,
            status: tchStatus,
            assignedCourseIds: tchCourseIds,
          }),
        });
        setResetCredBanner({
          name: tchName,
          email: tchEmail,
          password: res.generatedPassword,
        });
        notify(`O'qituvchi qo'shildi. Kirish paroli: ${res.generatedPassword}`);
      }
      resetTeacherForm();
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleTeacherStatus = async (t: Teacher) => {
    if (busy) return;
    setBusy(true);
    try {
      const next: 'Faol' | 'Nofaol' = (t.status || 'Faol') === 'Faol' ? 'Nofaol' : 'Faol';
      await apiRequest(`/api/admin/teachers/${t.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: next }),
      });
      notify(`${t.fullName} holati: ${next}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "O'qituvchi holatini yangilashda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleResetTeacherPassword = async (t: Teacher) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ email: string; generatedPassword: string }>(
        `/api/admin/teachers/${t.id}/reset-password`,
        { method: 'POST' },
      );
      setResetCredBanner({
        name: t.fullName,
        email: res.email,
        password: res.generatedPassword,
      });
      notify(`${t.fullName} uchun yangi parol yaratildi.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parolni tiklashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/teachers/${id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      if (editingTeacherId === id) resetTeacherForm();
      if (detailTeacherId === id) setDetailTeacherId(null);
      notify("O'qituvchi o'chirildi.");
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "O'qituvchini o'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const startEditCourse = (c: Course) => {
    setEditingCourseId(c.id);
    setCrsTitle(c.title);
    setCrsCat(c.category);
    setCrsLevel(c.level);
    setCrsDuration(c.duration);
    setCrsPrice(c.priceLabel);
    setCrsDesc(c.description);
    setCrsImg(c.imageUrl);
    setCrsCurriculumText(c.curriculum.join('\n'));
    setCrsOutcomesText(c.outcomes.join('\n'));
    setCrsTeacherId(c.teacherId);
  };

  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCrsTitle('');
    setCrsCat('Dasturlash');
    setCrsLevel("O'rta");
    setCrsDuration('6 oy');
    setCrsPrice('');
    setCrsDesc('');
    setCrsImg('');
    setCrsCurriculumText('');
    setCrsOutcomesText('');
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const payload = {
        title: crsTitle,
        category: crsCat,
        level: crsLevel,
        duration: crsDuration,
        priceLabel: crsPrice,
        description: crsDesc,
        imageUrl: crsImg,
        curriculum: crsCurriculumText.split('\n').map((s) => s.trim()).filter(Boolean),
        outcomes: crsOutcomesText.split('\n').map((s) => s.trim()).filter(Boolean),
        teacherId: crsTeacherId,
      };
      if (editingCourseId) {
        await apiRequest(`/api/admin/courses/${editingCourseId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify("Kurs ma'lumotlari yangilandi.");
      } else {
        await apiRequest('/api/admin/courses', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Yangi kurs yaratildi.');
      }
      resetCourseForm();
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleCourseActive = async (c: Course) => {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/courses/${c.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      notify(`Kurs holati: ${!c.isActive ? 'Faol (koʻrinadigan)' : 'Nofaol (yashirilgan)'}`);
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kurs holatini yangilashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handlePublishCourseAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || busy) return;
    setBusy(true);
    setError(null);
    try {
      const course = data.courses.find((c) => c.id === annCourseId);
      const fullTitle = course ? `[${course.title}] ${annTitle.trim()}` : annTitle.trim();
      await apiRequest('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: 'all',
          title: fullTitle,
          message: annMessage.trim(),
          type: 'info',
        }),
      });
      if (annPublishNews) {
        await apiRequest('/api/admin/news', {
          method: 'POST',
          body: JSON.stringify({
            title: fullTitle,
            summary: annMessage.trim().slice(0, 220),
            contentHtml: `<p>${annMessage.trim()}</p>`,
            coverImage: course?.imageUrl || '',
            publishedAt: new Date().toISOString().slice(0, 10),
            author: 'CAMPUS AYTI ACADEMY',
            category: "Kurs e'loni",
            status: 'published',
          }),
        });
      }
      setAnnTitle('');
      setAnnMessage('');
      notify("Kurs e'loni chop etildi.");
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "E'lon yuborishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/courses/${id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      if (editingCourseId === id) resetCourseForm();
      notify("Kurs o'chirildi.");
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kursni o'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/api/admin/groups', {
        method: 'POST',
        body: JSON.stringify({
          name: grpName,
          courseId: grpCourseId,
          teacherId: grpTeacherId,
          room: grpRoom,
          scheduleSummary: grpSummary,
        }),
      });
      setGrpName('');
      notify('Yangi guruh yaratildi.');
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (schStart >= schEnd) {
      setError("Boshlanish vaqti tugash vaqtidan oldin bo'lishi kerak.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/api/admin/schedules', {
        method: 'POST',
        body: JSON.stringify({
          groupId: schGroupId,
          dayOfWeek: schDay,
          startTime: schStart,
          endTime: schEnd,
          room: schRoom,
          topic: schTopic,
        }),
      });
      setSchTopic('');
      notify("Dars jadvaliga qo'shildi.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGroup = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/groups/${id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      notify("Guruh va uning jadvali o'chirildi.");
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Guruhni o'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/schedules/${id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      notify("Jadval darsi o'chirildi.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Jadvalni o'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/api/admin/attendance', {
        method: 'POST',
        body: JSON.stringify({
          studentId: attMarkStudentId,
          groupId: attMarkGroupId,
          date: attMarkDate,
          status: attMarkStatus,
          note: attMarkNote,
        }),
      });
      setAttMarkNote('');
      notify('Davomat yozuvi saqlandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Davomatni saqlashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateAttendanceRecord = async (
    recordId: string,
    status: AttendanceRecord['status'],
  ) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/admin/attendance/${recordId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      notify(`Davomat holati "${status}" ga yangilandi.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Davomatni yangilashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMedia = async (id: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/media/${id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      notify("Media fayl o'chirildi.");
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Media faylni o'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/api/admin/payments', {
        method: 'POST',
        body: JSON.stringify({
          studentId: payStudentId,
          amountDue: Number(payDueAmount),
          amountPaid: payPaidAmount === '' ? 0 : Number(payPaidAmount),
          method: payMethod,
          dueDate: payDueDate,
          notes: payNote,
        }),
      });
      setPayDueAmount('');
      setPayPaidAmount('');
      setPayNote('');
      notify('Moliyaviy yozuv yaratildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPaymentTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingTxId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/admin/payments/${addingTxId}/transactions`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(txAmount), method: payMethod }),
      });
      setAddingTxId(null);
      setTxAmount('');
      notify("To'lov qo'shildi.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ certificate: CertificateRecord }>('/api/admin/certificates', {
        method: 'POST',
        body: JSON.stringify({ studentId: certStudentId, courseId: certCourseId }),
      });
      notify(`Sertifikat berildi! ID: ${res.certificate.certificateCode}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyPhone = (phoneVal: string) => {
    navigator.clipboard?.writeText(phoneVal).catch(() => {});
    setCopiedPhone(phoneVal);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedPhone(null), 2000);
  };

  const handleReviewApp = async (
    id: string,
    decision: Application['status'],
    customNote?: string,
    selectedGroupId?: string,
  ) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const appObj = data?.applications.find((a) => a.id === id);
      const draftNote =
        customNote !== undefined ? customNote : appNoteDrafts[id] ?? appObj?.reviewNote ?? '';
      const defaultNote =
        decision === 'Tasdiqlangan'
          ? 'Qabul tasdiqlandi. Talaba kabinetiga kirish yaratildi.'
          : decision === 'Rad etilgan'
            ? 'Ayni vaqtda joylar to‘lgan.'
            : decision === "Ko'rib chiqilmoqda"
              ? 'Arizangiz qabul bo‘limi tomonidan ko‘rib chiqilmoqda.'
              : 'Ariza qayta kutilmoqda holatiga o‘tkazildi.';
      const groupIdToUse = selectedGroupId || appGroupDrafts[id] || stuGroupId;
      const res = await apiRequest<{ generatedPassword?: string }>(
        `/api/admin/applications/${id}/review`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            groupId: groupIdToUse,
            reviewNote: draftNote.trim() || defaultNote,
          }),
        },
      );
      if (decision === 'Tasdiqlangan' && res.generatedPassword && appObj) {
        setResetCredBanner({
          name: appObj.fullName,
          email:
            appObj.email ||
            `talaba.${appObj.phone.replace(/\D/g, '').slice(-6) || appObj.id.slice(-4)}@campus.uz`,
          password: res.generatedPassword,
        });
      }
      notify(
        decision === 'Tasdiqlangan'
          ? `Ariza tasdiqlandi.${res.generatedPassword ? ` Talaba paroli: ${res.generatedPassword}` : ''}`
          : decision === 'Rad etilgan'
            ? 'Ariza rad etildi.'
            : decision === "Ko'rib chiqilmoqda"
              ? "Ariza holati \"Ko'rib chiqilmoqda\" ga o'zgartirildi."
              : 'Ariza holati "Kutilmoqda" ga o‘zgartirildi.',
      );
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateContactMessageStatus = async (
    id: string,
    status: ContactMessage['status'],
  ) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/admin/contact-messages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      notify(`Murojaat holati "${status}" ga yangilandi.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Holatni yangilashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteContactMessage = async (id: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/api/admin/contact-messages/${id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      if (detailMessageId === id) setDetailMessageId(null);
      notify("Aloqa xabari o'chirildi.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xabarni o'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const payload = {
        title: newsTitle,
        summary: newsSummary,
        contentHtml: newsContentHtml,
        coverImage: newsCover,
        publishedAt: newsDate,
        scheduledFor: newsScheduledFor || undefined,
        author: newsAuthor,
        category: newsCategory,
        status: newsStatus,
      };
      if (editingNewsId) {
        await apiRequest(`/api/admin/news/${editingNewsId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Yangilik yangilandi.');
      } else {
        await apiRequest('/api/admin/news', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify(newsStatus === 'published' ? 'Yangilik chop etildi.' : 'Qoralama saqlandi.');
      }
      setEditingNewsId(null);
      setNewsTitle('');
      setNewsSummary('');
      setNewsContentHtml('<p></p>');
      setNewsCover('');
      setNewsScheduledFor('');
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleNewsPublish = async (item: NewsArticle) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const nextStatus: 'published' | 'draft' = item.status === 'published' ? 'draft' : 'published';
      await apiRequest(`/api/admin/news/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      notify(
        nextStatus === 'published'
          ? `"${item.title}" bosh saytda chop etildi.`
          : `"${item.title}" qoralamaga o'tkazildi.`,
      );
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yangilik holatini yangilashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: ntfRole,
          title: ntfTitle,
          message: ntfMessage,
          type: ntfType,
        }),
      });
      setNtfTitle('');
      setNtfMessage('');
      notify('Bildirishnoma muvaffaqiyatli yuborildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bildirishnoma yuborishda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      notify("Barcha bildirishnomalar o'qilgan deb belgilandi.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target?: 'newsCover' | 'courseImg' | 'logo' | 'studentAvatar' | 'teacherAvatar',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiRequest<{ asset: MediaAsset }>('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, dataBase64 }),
      });
      if (target === 'newsCover') setNewsCover(res.asset.url);
      if (target === 'courseImg') setCrsImg(res.asset.url);
      if (target === 'studentAvatar') setStuAvatar(res.asset.url);
      if (target === 'teacherAvatar') setTchAvatar(res.asset.url);
      if (target === 'logo' && settingsForm) {
        setSettingsForm({ ...settingsForm, logoUrl: res.asset.url });
      }
      notify(`Media yuklandi: ${res.asset.fileName}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Media yuklashda xatolik');
    } finally {
      e.target.value = '';
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm || busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      notify('Bosh sahifa, aloqa va xarita sozlamalari saqlandi.');
      await loadData();
      onSettingsOrCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlashda xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateDemoCreds = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ credentials: { role: string; email: string; password: string }[] }>(
        '/api/admin/demo-accounts',
        { method: 'POST' },
      );
      setGeneratedDemoCreds(res.credentials);
      notify('Taqdimot uchun yangi vaqtinchalik parollar yaratildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAdminCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!adminCredCurrentPwd) {
      setError('Joriy parolni kiriting.');
      return;
    }
    if (adminCredNewPwd && adminCredNewPwd.length < 8) {
      setError("Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak.");
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/admin/credentials', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: adminCredCurrentPwd,
          newEmail: adminCredEmail.trim(),
          newPassword: adminCredNewPwd || undefined,
          fullName: adminCredFullName.trim(),
        }),
      });
      if (res.token) setSessionToken(res.token);
      if (onUserUpdated) onUserUpdated(res.user);
      setAdminCredCurrentPwd('');
      setAdminCredNewPwd('');
      notify("Administrator email va parol sozlamalari xavfsiz yangilandi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ma'lumotlarni yangilashda xatolik");
    } finally {
      setBusy(false);
    }
  };

  // Filtered + derived datasets (memoized safely even before data arrives)
  const adminNotifications = useMemo(() => {
    if (!data) return [];
    return (data.notifications || []).filter(
      (n) =>
        n.targetRole === 'admin' ||
        n.targetRole === 'all' ||
        (user?.id && n.targetUserId === user.id),
    );
  }, [data, user?.id]);

  const unreadNotifsCount = useMemo(() => {
    if (!user?.id) return adminNotifications.length;
    return adminNotifications.filter((n) => !n.isReadBy.includes(user.id)).length;
  }, [adminNotifications, user?.id]);

  const globalSearchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!data || q.length < 2) return [];
    const results: { id: string; type: string; title: string; subtitle: string; onSelect: () => void }[] = [];

    for (const s of data.students) {
      if (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      ) {
        results.push({
          id: `gs-${s.id}`,
          type: 'Talaba',
          title: s.fullName,
          subtitle: `${s.studentCode} · ${s.email}`,
          onSelect: () => {
            setTab('students');
            setDetailStudentId(s.id);
            setGlobalQuery('');
          },
        });
      }
    }
    for (const t of data.teachers) {
      if (
        t.fullName.toLowerCase().includes(q) ||
        t.specialization.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q)
      ) {
        results.push({
          id: `gt-${t.id}`,
          type: "O'qituvchi",
          title: t.fullName,
          subtitle: t.specialization,
          onSelect: () => {
            setTab('teachers');
            setDetailTeacherId(t.id);
            setGlobalQuery('');
          },
        });
      }
    }
    for (const c of data.courses) {
      if (c.title.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)) {
        results.push({
          id: `gc-${c.id}`,
          type: 'Kurs',
          title: c.title,
          subtitle: `${c.category} · ${c.duration}`,
          onSelect: () => {
            setTab('courses');
            setCrsSearch(c.title);
            setGlobalQuery('');
          },
        });
      }
    }
    for (const a of data.applications) {
      if (
        a.fullName.toLowerCase().includes(q) ||
        a.phone.toLowerCase().includes(q) ||
        (a.email && a.email.toLowerCase().includes(q))
      ) {
        results.push({
          id: `ga-${a.id}`,
          type: 'Ariza',
          title: a.fullName,
          subtitle: `${a.phone} · ${a.status}`,
          onSelect: () => {
            setTab('applications');
            setDetailApplicationId(a.id);
            setGlobalQuery('');
          },
        });
      }
    }
    for (const m of data.contactMessages || []) {
      if (
        m.fullName.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      ) {
        results.push({
          id: `gm-${m.id}`,
          type: 'Xabar',
          title: m.subject,
          subtitle: `${m.fullName} · ${m.status}`,
          onSelect: () => {
            setTab('messages');
            setDetailMessageId(m.id);
            setGlobalQuery('');
          },
        });
      }
    }
    for (const n of data.news) {
      if (n.title.toLowerCase().includes(q) || n.category.toLowerCase().includes(q)) {
        results.push({
          id: `gn-${n.id}`,
          type: 'Yangilik',
          title: n.title,
          subtitle: `${n.category} · ${n.publishedAt}`,
          onSelect: () => {
            setTab('news');
            setNewsSearch(n.title);
            setGlobalQuery('');
          },
        });
      }
    }
    return results.slice(0, 12);
  }, [data, globalQuery]);

  if (loading && !data) {
    return <DashboardLoadingView message="Administrator boshqaruv paneli yuklanmoqda..." />;
  }

  if (error && !data) {
    return (
      <DashboardErrorView
        panelName="Administrator paneli"
        error={error}
        errorStatus={errorStatus}
        onRetry={loadData}
        onLogout={onLogout}
      />
    );
  }

  if (!data) {
    return (
      <DashboardErrorView
        panelName="Administrator paneli"
        error="Ma’lumotlar olinmadi. Qayta urinib ko‘ring."
        onRetry={loadData}
        onLogout={onLogout}
      />
    );
  }

  const navItems: SidebarNavItem<AdminTab>[] = [
    { id: 'analytics', label: 'Boshqaruv va Analitika', icon: <BarChart3 className="h-4 w-4" /> },
    {
      id: 'applications',
      label: 'Qabul arizalari',
      icon: <UserCheck className="h-4 w-4" />,
      badge: data.analytics.pendingApplications,
    },
    {
      id: 'messages',
      label: 'Murojaatlar',
      icon: <Mail className="h-4 w-4" />,
      badge: data.analytics.unreadContactMessages || 0,
    },
    { id: 'students', label: 'Talabalar', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'teachers', label: "O'qituvchilar", icon: <Users className="h-4 w-4" /> },
    { id: 'courses', label: 'Kurslar', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'groups', label: 'Guruh va Jadval', icon: <Calendar className="h-4 w-4" /> },
    { id: 'academic', label: 'Davomat va Baholar', icon: <Activity className="h-4 w-4" /> },
    { id: 'finance', label: 'Moliya va To‘lovlar', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'certificates', label: 'Sertifikatlar', icon: <Award className="h-4 w-4" /> },
    { id: 'news', label: 'Yangiliklar', icon: <Newspaper className="h-4 w-4" /> },
    {
      id: 'notifications',
      label: 'Bildirishnomalar',
      icon: <Bell className="h-4 w-4" />,
      badge: unreadNotifsCount,
    },
    { id: 'media', label: 'Media kutubxona', icon: <FileImage className="h-4 w-4" /> },
    { id: 'leadership', label: 'Rahbariyat', icon: <ShieldCheck className="h-4 w-4" /> },
    { id: 'settings', label: 'Sayt, Aloqa va Xarita', icon: <MapPin className="h-4 w-4" /> },
  ];

  // Filtered datasets
  const filteredApplications = data.applications.filter((a) => {
    const q = appSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      a.fullName.toLowerCase().includes(q) ||
      a.phone.toLowerCase().includes(q) ||
      (a.email && a.email.toLowerCase().includes(q));
    const matchStatus = appStatusFilter === 'all' || a.status === appStatusFilter;
    const matchCourse = appCourseFilter === 'all' || a.courseId === appCourseFilter;
    return matchQ && matchStatus && matchCourse;
  });
  const pagedApplications = filteredApplications.slice(
    (appPage - 1) * PAGE_SIZE,
    appPage * PAGE_SIZE,
  );

  const filteredMessages = (data.contactMessages || []).filter((m) => {
    const q = msgSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      m.fullName.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) ||
      m.subject.toLowerCase().includes(q) ||
      m.message.toLowerCase().includes(q);
    const matchStatus =
      msgStatusFilter === 'all' ||
      m.status === msgStatusFilter ||
      (msgStatusFilter === "Ko'rib chiqilmoqda" && m.status === "Ko'rib chiqilgan") ||
      (msgStatusFilter === 'Javob berildi' && m.status === 'Javob berilgan');
    return matchQ && matchStatus;
  });
  const pagedMessages = filteredMessages.slice((msgPage - 1) * PAGE_SIZE, msgPage * PAGE_SIZE);

  const filteredStudents = data.students.filter((s) => {
    const q = stuSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      s.fullName.toLowerCase().includes(q) ||
      s.studentCode.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q);
    const matchCourse = stuCourseFilter === 'all' || s.courseId === stuCourseFilter;
    const matchStatus =
      stuStatusFilter === 'all'
        ? true
        : stuStatusFilter === 'Muzlatilgan'
          ? s.accountStatus === 'Muzlatilgan'
          : s.status === stuStatusFilter;
    return matchQ && matchCourse && matchStatus;
  });
  const pagedStudents = filteredStudents.slice((stuPage - 1) * PAGE_SIZE, stuPage * PAGE_SIZE);

  const filteredTeachers = data.teachers.filter((t) => {
    const q = tchSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      t.fullName.toLowerCase().includes(q) ||
      t.specialization.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q);
    const matchStatus = tchStatusFilter === 'all' || (t.status || 'Faol') === tchStatusFilter;
    return matchQ && matchStatus;
  });
  const pagedTeachers = filteredTeachers.slice((tchPage - 1) * PAGE_SIZE, tchPage * PAGE_SIZE);

  const filteredCourses = data.courses.filter((c) => {
    const q = crsSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q);
    const matchCat = crsCatFilter === 'all' || c.category === crsCatFilter;
    return matchQ && matchCat;
  });
  const pagedCourses = filteredCourses.slice((crsPage - 1) * PAGE_SIZE, crsPage * PAGE_SIZE);

  const filteredGroups = data.groups.filter((g) => {
    const q = grpSearch.trim().toLowerCase();
    return !q || g.name.toLowerCase().includes(q) || g.room.toLowerCase().includes(q);
  });

  // Academic Attendance & Grades
  const filteredAttendance = data.attendance.filter((a) => {
    const grp = data.groups.find((g) => g.id === a.groupId);
    const matchCourse = attCourseFilter === 'all' || grp?.courseId === attCourseFilter;
    const matchGroup = attGroupFilter === 'all' || a.groupId === attGroupFilter;
    const matchStudent = attStudentFilter === 'all' || a.studentId === attStudentFilter;
    const matchDate = !attDateFilter || a.date.slice(0, 10) === attDateFilter;
    return matchCourse && matchGroup && matchStudent && matchDate;
  });
  const pagedAttendance = filteredAttendance.slice((attPage - 1) * PAGE_SIZE, attPage * PAGE_SIZE);
  const attPresent = filteredAttendance.filter((a) => a.status === 'Kelgan').length;
  const attLate = filteredAttendance.filter((a) => a.status === 'Kechikkan').length;
  const attAbsent = filteredAttendance.filter((a) => a.status === 'Kelmagan').length;
  const attFilteredRate =
    filteredAttendance.length > 0
      ? Math.round(((attPresent + attLate) / filteredAttendance.length) * 100)
      : 0;

  const filteredGrades = data.grades.filter((g) => {
    const matchCourse = grdCourseFilter === 'all' || g.courseId === grdCourseFilter;
    const matchGroup = grdGroupFilter === 'all' || g.groupId === grdGroupFilter;
    const matchStudent = grdStudentFilter === 'all' || g.studentId === grdStudentFilter;
    return matchCourse && matchGroup && matchStudent;
  });
  const pagedGrades = filteredGrades.slice((grdPage - 1) * PAGE_SIZE, grdPage * PAGE_SIZE);
  const grdAvgPercent =
    filteredGrades.length > 0
      ? Math.round(
          filteredGrades.reduce(
            (acc, g) => acc + (g.maxScore > 0 ? (g.score / g.maxScore) * 100 : 0),
            0,
          ) / filteredGrades.length,
        )
      : 0;

  // Finance
  const filteredPayments = data.payments.filter((p) => {
    const stu = data.students.find((s) => s.id === p.studentId);
    const q = paySearch.trim().toLowerCase();
    const matchQ =
      !q ||
      (stu &&
        (stu.fullName.toLowerCase().includes(q) || stu.studentCode.toLowerCase().includes(q)));
    const matchStatus = payStatusFilter === 'all' || p.status === payStatusFilter;
    return matchQ && matchStatus;
  });
  const pagedPayments = filteredPayments.slice((payPage - 1) * PAGE_SIZE, payPage * PAGE_SIZE);

  const monthlyPaymentsSummary = (() => {
    const map = new Map<string, { month: string; txCount: number; totalPaid: number }>();
    for (const p of data.payments) {
      for (const tx of p.history || []) {
        const ym = String(tx.date || '').slice(0, 7);
        if (!/^\d{4}-\d{2}$/.test(ym)) continue;
        const curr = map.get(ym) || { month: ym, txCount: 0, totalPaid: 0 };
        curr.txCount += 1;
        curr.totalPaid += Number(tx.amount) || 0;
        map.set(ym, curr);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.month.localeCompare(a.month));
  })();

  // Certificates
  const filteredCerts = data.certificates.filter((c) => {
    const q = certSearch.trim().toLowerCase();
    return (
      !q ||
      c.certificateCode.toLowerCase().includes(q) ||
      c.studentName.toLowerCase().includes(q) ||
      c.courseTitle.toLowerCase().includes(q)
    );
  });
  const pagedCerts = filteredCerts.slice((certPage - 1) * PAGE_SIZE, certPage * PAGE_SIZE);

  // News
  const filteredNews = data.news.filter((n) => {
    const q = newsSearch.trim().toLowerCase();
    const matchQ =
      !q || n.title.toLowerCase().includes(q) || n.category.toLowerCase().includes(q);
    const matchStatus = newsStatusFilter === 'all' || n.status === newsStatusFilter;
    return matchQ && matchStatus;
  });
  const pagedNews = filteredNews.slice((newsPage - 1) * PAGE_SIZE, newsPage * PAGE_SIZE);

  // Notifications & Activities
  const filteredAdminNotifs = adminNotifications.filter((n) =>
    ntfFilter === 'unread' ? !(user?.id && n.isReadBy.includes(user.id)) : true,
  );
  const pagedAdminNotifs = filteredAdminNotifs.slice((ntfPage - 1) * PAGE_SIZE, ntfPage * PAGE_SIZE);

  const filteredActivities = data.activities.filter((act) => {
    const q = actSearch.trim().toLowerCase();
    return (
      !q ||
      act.actor.toLowerCase().includes(q) ||
      act.action.toLowerCase().includes(q) ||
      act.target.toLowerCase().includes(q)
    );
  });
  const pagedActivities = filteredActivities.slice((actPage - 1) * PAGE_SIZE, actPage * PAGE_SIZE);

  const detailStudent = detailStudentId
    ? data.students.find((s) => s.id === detailStudentId) || null
    : null;
  const detailTeacher = detailTeacherId
    ? data.teachers.find((t) => t.id === detailTeacherId) || null
    : null;
  const detailApplication = detailApplicationId
    ? data.applications.find((a) => a.id === detailApplicationId) || null
    : null;
  const detailMessage = detailMessageId
    ? (data.contactMessages || []).find((m) => m.id === detailMessageId) || null
    : null;

  const globalSearchBox = (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={globalQuery}
        onChange={(e) => setGlobalQuery(e.target.value)}
        placeholder="Talaba, o'qituvchi, kurs, ariza qidirish..."
        className="w-full rounded-xl border border-slate-300 dark:border-[#1677FF]/40 bg-slate-50 dark:bg-[#050B18] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:border-[#00E5FF] focus:outline-none"
      />
      {globalQuery.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-xl border border-[#1677FF]/40 bg-white dark:bg-[#071329] p-2 shadow-2xl">
          {globalSearchResults.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-500">Hech qanday mos natija topilmadi.</p>
          ) : (
            globalSearchResults.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={res.onSelect}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-[#050B18]"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">
                    {res.title}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">{res.subtitle}</p>
                </div>
                <span className="shrink-0 rounded bg-[#1677FF]/15 px-2 py-0.5 text-[10px] font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                  {res.type}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );

  const headerActions = (
    <div className="relative flex items-center gap-2">
      <button
        type="button"
        onClick={() => loadData()}
        title="Ma'lumotlarni yangilash"
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        <span className="hidden sm:inline">Yangilash</span>
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setNotifPopoverOpen((v) => !v)}
          aria-label="Admin bildirishnomalari"
          className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
        >
          <Bell className="h-3.5 w-3.5 text-[#1677FF] dark:text-[#00E5FF]" />
          <span className="hidden sm:inline">Bildirishnomalar</span>
          {unreadNotifsCount > 0 && (
            <span className="rounded-full bg-[#00E5FF] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#050B18]">
              {unreadNotifsCount}
            </span>
          )}
        </button>

        {notifPopoverOpen && (
          <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[90vw] rounded-2xl border border-[#1677FF]/40 bg-white dark:bg-[#071329] p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1677FF]/20 pb-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Bildirishnomalar ({unreadNotifsCount} yangi)
              </span>
              <button
                type="button"
                onClick={() => {
                  setNotifPopoverOpen(false);
                  setTab('notifications');
                }}
                className="text-[11px] font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
              >
                Barchasi
              </button>
            </div>
            <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
              {adminNotifications.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-500">
                  Bildirishnomalar mavjud emas.
                </p>
              ) : (
                adminNotifications.slice(0, 6).map((n) => {
                  const isRead = Boolean(user?.id && n.isReadBy.includes(user.id));
                  return (
                    <div
                      key={n.id}
                      className={`rounded-lg border p-2.5 text-xs ${
                        isRead
                          ? 'border-slate-200 dark:border-[#1677FF]/15 opacity-75'
                          : 'border-[#00E5FF]/40 bg-[#1677FF]/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                        {!isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkNotificationRead(n.id)}
                            title="O'qilgan deb belgilash"
                            className="shrink-0 text-[#00E5FF] hover:underline"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-300">
                        {n.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Chiqish</span>
        </button>
      )}
    </div>
  );

  return (
    <DashboardShell
      portalTitle="Administrator Boshqaruv Markazi"
      portalSubtitle="CAMPUS AYTI ACADEMY · Xalqaro Ta'lim Ekotizimi"
      userName={user?.fullName || 'CAMPUS Admin'}
      userMeta={`${data.analytics.totalStudents} talaba · ${data.analytics.totalGroups} guruh`}
      avatarUrl={user?.avatarUrl}
      navItems={navItems}
      activeId={tab}
      onSelect={setTab}
      collapsibleSidebar
      headerCenter={globalSearchBox}
      headerActions={headerActions}
    >
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="font-semibold hover:underline">
            Yopish
          </button>
        </div>
      )}
      {toast && (
        <div className="rounded-xl border border-emerald-200 dark:border-[#00E5FF]/40 bg-emerald-50 dark:bg-[#071329] p-3.5 text-xs text-emerald-700 dark:text-[#00E5FF]">
          {toast}
        </div>
      )}
      {resetCredBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#00E5FF]/50 bg-[#071329] p-3.5 text-xs text-white">
          <div>
            <span className="font-semibold text-[#00E5FF]">{resetCredBanner.name}</span> uchun kirish paroli:{' '}
            <span className="font-mono">{resetCredBanner.email}</span> ·{' '}
            <strong className="font-mono text-[#00E5FF]">{resetCredBanner.password}</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyPhone(`${resetCredBanner.email} / ${resetCredBanner.password}`)}
              className="rounded border border-[#00E5FF]/40 px-2.5 py-1 text-[11px] font-semibold text-[#00E5FF]"
            >
              Nusxalash
            </button>
            <button
              type="button"
              onClick={() => setResetCredBanner(null)}
              className="text-slate-400 hover:text-white"
            >
              Yopish
            </button>
          </div>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: 'Jami talabalar', val: data.analytics.totalStudents, accent: 'text-[#00E5FF]' },
              {
                label: "O'qituvchilar (faol/jami)",
                val: `${data.analytics.activeTeachers ?? data.analytics.totalTeachers} / ${data.analytics.totalTeachers}`,
                accent: 'text-[#1677FF] dark:text-[#00E5FF]',
              },
              {
                label: 'Faol kurslar / guruhlar',
                val: `${data.analytics.totalCourses} / ${data.analytics.totalGroups}`,
                accent: 'text-slate-900 dark:text-white',
              },
              {
                label: 'Yangi ro‘yxatdan o‘tishlar (30k)',
                val: data.analytics.newRegistrations30d ?? 0,
                accent: 'text-emerald-500',
              },
              {
                label: 'Kutilayotgan arizalar',
                val: data.analytics.pendingApplications,
                accent: 'text-amber-500',
              },
              {
                label: 'Chop etilgan yangiliklar',
                val: data.analytics.publishedNews,
                accent: 'text-[#1677FF] dark:text-[#00E5FF]',
              },
              {
                label: 'Umumiy davomat',
                val: `${data.analytics.attendanceRate}%`,
                accent: 'text-emerald-500',
              },
              {
                label: 'O‘rtacha o‘zlashtirish',
                val: `${data.analytics.averageGradePercent}%`,
                accent: 'text-[#00E5FF]',
              },
              {
                label: 'Jami tushum',
                val: `${data.analytics.totalRevenuePaid.toLocaleString()} so‘m`,
                accent: 'text-emerald-500',
              },
              {
                label: 'Faol sertifikatlar',
                val: data.analytics.certificatesCount,
                accent: 'text-slate-900 dark:text-white',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-4"
              >
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {stat.label}
                </p>
                <p className={`mt-2 font-mono text-xl font-bold tabular-nums ${stat.accent}`}>
                  {stat.val}
                </p>
              </div>
            ))}
          </div>

          <AdminAnalyticsCharts
            students={data.students}
            courses={data.courses}
            groups={data.groups}
            applications={data.applications}
            attendance={data.attendance}
            grades={data.grades}
            payments={data.payments}
            activities={data.activities}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Admin Notifications Preview */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  So‘nggi bildirishnomalar ({unreadNotifsCount} o‘qilmagan)
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('notifications')}
                  className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                >
                  Markazga o‘tish
                </button>
              </div>
              {adminNotifications.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">Hozircha bildirishnomalar yo‘q.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
                  {adminNotifications.slice(0, 6).map((n) => (
                    <div key={n.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-slate-900 dark:text-white">{n.title}</strong>
                        <span className="font-mono text-[10px] text-slate-500">
                          {n.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-500 dark:text-slate-400">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Activities */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                So‘nggi faoliyatlar jurnali
              </h2>
              {data.activities.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">Hozircha faoliyat yozuvlari yo‘q.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
                  {data.activities.slice(0, 8).map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <strong className="text-slate-900 dark:text-white">{act.actor}</strong>{' '}
                        <span className="text-slate-600 dark:text-slate-300">{act.action}</span>{' '}
                        <span className="text-[#1677FF] dark:text-[#00E5FF]">· {act.target}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
                        {act.createdAt.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'applications' && (
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Kurs arizalari va qabul boshqaruvi ({filteredApplications.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={appSearch}
                onChange={(e) => {
                  setAppSearch(e.target.value);
                  setAppPage(1);
                }}
                placeholder="Ism, telefon yoki email..."
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
              />
              <select
                value={appStatusFilter}
                onChange={(e) => {
                  setAppStatusFilter(e.target.value);
                  setAppPage(1);
                }}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
              >
                <option value="all">Barcha holatlar</option>
                <option value="Kutilmoqda">Kutilmoqda</option>
                <option value="Ko'rib chiqilmoqda">Ko‘rib chiqilmoqda</option>
                <option value="Tasdiqlangan">Tasdiqlangan</option>
                <option value="Rad etilgan">Rad etilgan</option>
              </select>
              <select
                value={appCourseFilter}
                onChange={(e) => {
                  setAppCourseFilter(e.target.value);
                  setAppPage(1);
                }}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
              >
                <option value="all">Barcha kurslar</option>
                {data.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredApplications.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Tanlangan mezonlar bo‘yicha arizalar topilmadi.
            </p>
          ) : (
            <div className="space-y-3">
              {pagedApplications.map((app) => {
                const course = data.courses.find((c) => c.id === app.courseId);
                const cleanTel = app.phone.replace(/\s+/g, '');
                const courseGroups = data.groups.filter((g) => g.courseId === app.courseId);
                const selectedGrp =
                  appGroupDrafts[app.id] ||
                  app.groupId ||
                  courseGroups[0]?.id ||
                  data.groups[0]?.id ||
                  '';
                const noteVal =
                  appNoteDrafts[app.id] !== undefined
                    ? appNoteDrafts[app.id]
                    : app.reviewNote || '';

                return (
                  <div
                    key={app.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                            {course?.title || 'Kurs'}
                          </span>
                          <span>·</span>
                          <span className="font-mono text-slate-500">
                            {app.createdAt.slice(0, 10)}
                          </span>
                          <span>·</span>
                          <span
                            className={`font-semibold ${
                              app.status === 'Tasdiqlangan'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : app.status === 'Rad etilgan'
                                  ? 'text-red-600 dark:text-red-400'
                                  : app.status === "Ko'rib chiqilmoqda"
                                    ? 'text-[#1677FF] dark:text-[#00E5FF]'
                                    : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>

                        <p className="font-semibold text-slate-900 dark:text-white">
                          {app.fullName}
                          {app.age !== undefined ? ` (${app.age} yosh)` : ''}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <a
                            href={`tel:${cleanTel}`}
                            className="inline-flex items-center gap-1 font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {app.phone}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(app.phone)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-[#1677FF]/40 px-2 py-0.5 text-[11px]"
                          >
                            <Copy className="h-3 w-3" />
                            {copiedPhone === app.phone ? 'Nusxalandi' : 'Nusxalash'}
                          </button>
                          {app.email && (
                            <span className="font-mono text-slate-500">{app.email}</span>
                          )}
                        </div>

                        <p className="text-xs text-slate-500">
                          Dars vaqti: {app.preferredSchedule}
                          {app.notes ? ` · Xabar: "${app.notes}"` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailApplicationId(app.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Batafsil
                        </button>
                        {app.status !== 'Tasdiqlangan' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleReviewApp(app.id, 'Tasdiqlangan', noteVal, selectedGrp)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Tasdiqlash
                          </button>
                        )}
                        {app.status !== "Ko'rib chiqilmoqda" && app.status !== 'Tasdiqlangan' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleReviewApp(app.id, "Ko'rib chiqilmoqda", noteVal, selectedGrp)
                            }
                            className="rounded-lg border border-[#1677FF]/50 px-3 py-1.5 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] disabled:opacity-50"
                          >
                            Ko‘rib chiqilmoqda
                          </button>
                        )}
                        {app.status !== 'Kutilmoqda' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleReviewApp(app.id, 'Kutilmoqda', noteVal, selectedGrp)
                            }
                            className="rounded-lg border border-amber-400/50 px-3 py-1.5 text-xs font-semibold text-amber-500 disabled:opacity-50"
                          >
                            Kutilmoqda
                          </button>
                        )}
                        {app.status !== 'Rad etilgan' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleReviewApp(app.id, 'Rad etilgan', noteVal, selectedGrp)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-500 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Rad etish
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-3 pt-2 border-t border-slate-200 dark:border-[#1677FF]/15">
                      <input
                        type="text"
                        value={noteVal}
                        onChange={(e) =>
                          setAppNoteDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        placeholder="Ichki izoh (masalan: suhbat natijasi)..."
                        className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] px-3 py-1.5 text-xs"
                      />
                      <select
                        value={selectedGrp}
                        onChange={(e) =>
                          setAppGroupDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        aria-label="Biriktiriladigan guruh"
                        className="rounded-lg border border-slate-300 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] px-2.5 py-1.5 text-xs"
                      >
                        {(courseGroups.length > 0 ? courseGroups : data.groups).map((g) => (
                          <option key={g.id} value={g.id}>
                            Guruh: {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <PaginationBar
            page={appPage}
            totalItems={filteredApplications.length}
            onPageChange={setAppPage}
          />
        </div>
      )}

      {tab === 'messages' && (
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Murojaatlar ({filteredMessages.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saytdagi «Bizga xabar qoldiring» formasi orqali kelgan murojaatlar (avtomatik yangilanadi)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={msgSearch}
                onChange={(e) => {
                  setMsgSearch(e.target.value);
                  setMsgPage(1);
                }}
                placeholder="Ism, telefon, mavzu yoki matn..."
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
              />
              <select
                value={msgStatusFilter}
                onChange={(e) => {
                  setMsgStatusFilter(e.target.value);
                  setMsgPage(1);
                }}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
              >
                <option value="all">Barcha holatlar</option>
                <option value="Yangi">Yangi</option>
                <option value="Ko'rib chiqilmoqda">Ko‘rib chiqilmoqda</option>
                <option value="Javob berildi">Javob berildi</option>
              </select>
            </div>
          </div>

          {filteredMessages.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Murojaatlar topilmadi.
            </p>
          ) : (
            <div className="space-y-3">
              {pagedMessages.map((msg) => {
                const cleanTel = msg.phone.replace(/[^\d+]/g, '');
                const isInReview =
                  msg.status === "Ko'rib chiqilmoqda" || msg.status === "Ko'rib chiqilgan";
                const isAnswered =
                  msg.status === 'Javob berildi' || msg.status === 'Javob berilgan';
                const isConfirming =
                  confirmDelete?.kind === 'contactMessage' && confirmDelete.id === msg.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${
                      msg.status === 'Yangi'
                        ? 'border-amber-400/50 bg-amber-50/40 dark:border-[#00E5FF]/45 dark:bg-[#050B18]'
                        : 'border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18]'
                    }`}
                  >
                    <div className="space-y-1.5 max-w-2xl min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                          {msg.subject}
                        </span>
                        <span>·</span>
                        <span className="font-mono text-slate-500">
                          {msg.createdAt.slice(0, 16).replace('T', ' ')}
                        </span>
                        <span>·</span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            isAnswered
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : isInReview
                                ? 'bg-[#1677FF]/15 text-[#1677FF] dark:text-[#00E5FF]'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {msg.status === "Ko'rib chiqilmoqda"
                            ? 'Ko‘rib chiqilmoqda'
                            : isAnswered
                              ? 'Javob berildi'
                              : msg.status}
                        </span>
                      </div>

                      <p className="font-semibold text-slate-900 dark:text-white">{msg.fullName}</p>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <a
                          href={`tel:${cleanTel}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1677FF]/10 px-2.5 py-1 font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:bg-[#1677FF]/20 transition-colors"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {msg.phone}
                        </a>
                        {msg.email && <span className="font-mono text-slate-500">{msg.email}</span>}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 line-clamp-2">
                        {msg.message}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailMessageId(msg.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-2.5 py-1.5 text-xs font-semibold hover:border-[#00E5FF]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        O‘qish
                      </button>
                      <select
                        aria-label="Murojaat holati"
                        value={
                          msg.status === "Ko'rib chiqilgan"
                            ? "Ko'rib chiqilmoqda"
                            : isAnswered
                              ? 'Javob berildi'
                              : msg.status
                        }
                        disabled={busy}
                        onChange={(e) =>
                          handleUpdateContactMessageStatus(
                            msg.id,
                            e.target.value as ContactMessage['status'],
                          )
                        }
                        className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50"
                      >
                        <option value="Yangi">Yangi</option>
                        <option value="Ko'rib chiqilmoqda">Ko‘rib chiqilmoqda</option>
                        <option value="Javob berildi">Javob berildi</option>
                      </select>
                      {msg.status === 'Yangi' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleUpdateContactMessageStatus(msg.id, "Ko'rib chiqilmoqda")
                          }
                          className="rounded-lg border border-[#1677FF]/45 px-2.5 py-1.5 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:bg-[#1677FF]/10 disabled:opacity-50"
                        >
                          O‘qildi
                        </button>
                      )}
                      {!isAnswered && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleUpdateContactMessageStatus(msg.id, 'Javob berildi')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Javob berildi
                        </button>
                      )}
                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteContactMessage(msg.id)}
                            className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            Tasdiqlash
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                          >
                            Bekor
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ kind: 'contactMessage', id: msg.id })}
                          className="rounded-lg border border-red-400/50 p-1.5 text-red-500 hover:bg-red-500/10"
                          aria-label="Xabarni o'chirish"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <PaginationBar
            page={msgPage}
            totalItems={filteredMessages.length}
            onPageChange={setMsgPage}
          />
        </div>
      )}

      {tab === 'students' && (
        <div className="grid gap-6 lg:grid-cols-3 items-start">
          <form
            onSubmit={handleSaveStudent}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingStudentId ? 'Talabani tahrirlash' : 'Talaba qo‘shish'}
              </h2>
              {editingStudentId && (
                <button
                  type="button"
                  onClick={resetStudentForm}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Bekor
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={stuName}
              onChange={(e) => setStuName(e.target.value)}
              placeholder="F.I.O."
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            {!editingStudentId && (
              <input
                type="email"
                required
                value={stuEmail}
                onChange={(e) => setStuEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="tel"
                value={stuPhone}
                onChange={(e) => setStuPhone(e.target.value)}
                placeholder="Telefon"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <input
                type="date"
                aria-label="Tug'ilgan sana"
                value={stuBirthDate}
                onChange={(e) => setStuBirthDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={stuAvatar}
                onChange={(e) => setStuAvatar(e.target.value)}
                placeholder="Profil rasmi URL (ixtiyoriy)"
                className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-2.5 py-2 text-xs">
                <Upload className="h-3.5 w-3.5" />
                Rasm
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => handleMediaUpload(e, 'studentAvatar')}
                  className="hidden"
                />
              </label>
            </div>
            <select
              value={stuCourseId}
              onChange={(e) => setStuCourseId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            >
              {data.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              value={stuGroupId}
              onChange={(e) => setStuGroupId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            >
              {data.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            {editingStudentId && (
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={stuProgress}
                  onChange={(e) => setStuProgress(e.target.value)}
                  placeholder="Progress %"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-2 font-mono text-xs"
                />
                <select
                  value={stuStatus}
                  onChange={(e) => setStuStatus(e.target.value as Student['status'])}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2 py-2 text-xs"
                >
                  <option value="Faol">Faol</option>
                  <option value="Bitirgan">Bitirgan</option>
                  <option value="Ta'tilda">Ta'tilda</option>
                </select>
                <select
                  value={stuAccountStatus}
                  onChange={(e) => setStuAccountStatus(e.target.value as 'Faol' | 'Muzlatilgan')}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2 py-2 text-xs"
                >
                  <option value="Faol">Hisob: Faol</option>
                  <option value="Muzlatilgan">Muzlatilgan</option>
                </select>
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {busy ? 'Saqlanmoqda...' : editingStudentId ? 'Yangilash' : 'Qo‘shish'}
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Talabalar ro‘yxati ({filteredStudents.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={stuSearch}
                  onChange={(e) => {
                    setStuSearch(e.target.value);
                    setStuPage(1);
                  }}
                  placeholder="Ism, email yoki ID..."
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
                />
                <select
                  value={stuCourseFilter}
                  onChange={(e) => {
                    setStuCourseFilter(e.target.value);
                    setStuPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                >
                  <option value="all">Barcha kurslar</option>
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <select
                  value={stuStatusFilter}
                  onChange={(e) => {
                    setStuStatusFilter(e.target.value);
                    setStuPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                >
                  <option value="all">Barcha holatlar</option>
                  <option value="Faol">Faol</option>
                  <option value="Bitirgan">Bitirgan</option>
                  <option value="Ta'tilda">Ta'tilda</option>
                  <option value="Muzlatilgan">Hisob muzlatilgan</option>
                </select>
              </div>
            </div>

            {filteredStudents.length === 0 ? (
              <p className="mt-6 text-center text-sm text-slate-500">
                Talabalar topilmadi.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
                {pagedStudents.map((s) => {
                  const grp = data.groups.find((g) => g.id === s.groupId);
                  const crs = data.courses.find((c) => c.id === s.courseId);
                  const suspended = s.accountStatus === 'Muzlatilgan';
                  const safeAvatar = sanitizeUrl(s.avatarUrl);
                  return (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#1677FF]/30 bg-[#050B18] font-display text-xs font-bold text-[#00E5FF]">
                          {safeAvatar ? (
                            <img
                              src={safeAvatar}
                              alt={s.fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            s.fullName.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailStudentId(s.id)}
                              className="truncate font-semibold text-slate-900 dark:text-white hover:text-[#00E5FF] text-left"
                            >
                              {s.fullName}
                            </button>
                            <span className="rounded bg-[#1677FF]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                              {s.status}
                            </span>
                            {suspended && (
                              <span className="rounded bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-500">
                                Muzlatilgan
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-500">
                            <span className="font-mono">{s.studentCode}</span> · {crs?.title || 'Kurs yo‘q'} ·{' '}
                            {grp?.name || '—'} · {s.progressPercent}%
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setDetailStudentId(s.id)}
                          title="Batafsil ma'lumot"
                          className="rounded-lg p-2 text-slate-400 hover:text-[#00E5FF]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => beginEditStudent(s)}
                          title="Tahrirlash"
                          className="rounded-lg p-2 text-slate-400 hover:text-[#00E5FF]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSuspendStudent(s)}
                          title={suspended ? 'Faollashtirish' : 'Muzlatish'}
                          className="rounded-lg p-2 text-slate-400 hover:text-amber-500"
                        >
                          {suspended ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetStudentPassword(s)}
                          title="Parolni tiklash"
                          className="rounded-lg p-2 text-slate-400 hover:text-[#1677FF]"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        {confirmDelete?.kind === 'student' && confirmDelete.id === s.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteStudent(s.id)}
                              className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Tasdiqlash
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(null)}
                              className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px]"
                            >
                              Bekor
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'student', id: s.id })}
                            title="O'chirish"
                            className="rounded-lg p-2 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <PaginationBar
              page={stuPage}
              totalItems={filteredStudents.length}
              onPageChange={setStuPage}
            />
          </div>
        </div>
      )}

      {tab === 'teachers' && (
        <div className="grid gap-6 lg:grid-cols-3 items-start">
          <form
            onSubmit={handleSaveTeacher}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingTeacherId ? 'O‘qituvchini tahrirlash' : 'O‘qituvchi qo‘shish'}
              </h2>
              {editingTeacherId && (
                <button
                  type="button"
                  onClick={resetTeacherForm}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Bekor
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={tchName}
              onChange={(e) => setTchName(e.target.value)}
              placeholder="F.I.O."
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            {!editingTeacherId && (
              <input
                type="email"
                required
                value={tchEmail}
                onChange={(e) => setTchEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            )}
            <input
              type="tel"
              value={tchPhone}
              onChange={(e) => setTchPhone(e.target.value)}
              placeholder="Telefon"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={tchSpec}
              onChange={(e) => setTchSpec(e.target.value)}
              placeholder="Mutaxassisligi"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={tchExp}
                onChange={(e) => setTchExp(e.target.value)}
                placeholder="Tajriba (yil)"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <select
                value={tchStatus}
                onChange={(e) => setTchStatus(e.target.value as 'Faol' | 'Nofaol')}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                <option value="Faol">Holat: Faol</option>
                <option value="Nofaol">Holat: Nofaol</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={tchAvatar}
                onChange={(e) => setTchAvatar(e.target.value)}
                placeholder="Profil rasmi URL"
                className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-2.5 py-2 text-xs">
                <Upload className="h-3.5 w-3.5" />
                Rasm
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => handleMediaUpload(e, 'teacherAvatar')}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                Biriktirilgan kurslar:
              </p>
              <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] p-2.5">
                {data.courses.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={tchCourseIds.includes(c.id)}
                      onChange={() => handleToggleTeacherCourseId(c.id)}
                      className="h-3.5 w-3.5 accent-[#1677FF]"
                    />
                    <span className="truncate">{c.title}</span>
                  </label>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              value={tchBio}
              onChange={(e) => setTchBio(e.target.value)}
              placeholder="Qisqacha bio"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {busy
                ? 'Saqlanmoqda...'
                : editingTeacherId
                  ? 'O‘zgarishlarni saqlash'
                  : 'O‘qituvchini saqlash'}
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                O‘qituvchilar ({filteredTeachers.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={tchSearch}
                  onChange={(e) => {
                    setTchSearch(e.target.value);
                    setTchPage(1);
                  }}
                  placeholder="Ism, fan yoki email..."
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
                />
                <select
                  value={tchStatusFilter}
                  onChange={(e) => {
                    setTchStatusFilter(e.target.value);
                    setTchPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                >
                  <option value="all">Barcha holatlar</option>
                  <option value="Faol">Faol</option>
                  <option value="Nofaol">Nofaol</option>
                </select>
              </div>
            </div>

            {filteredTeachers.length === 0 ? (
              <p className="mt-6 text-center text-sm text-slate-500">
                O‘qituvchilar topilmadi.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
                {pagedTeachers.map((t) => {
                  const tchGroups = data.groups.filter((g) => g.teacherId === t.id);
                  const isActive = (t.status || 'Faol') === 'Faol';
                  const safeAvatar = sanitizeUrl(t.avatarUrl);
                  return (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-start justify-between gap-4 py-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#1677FF]/30 bg-[#050B18] font-display text-xs font-bold text-[#00E5FF]">
                          {safeAvatar ? (
                            <img
                              src={safeAvatar}
                              alt={t.fullName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            t.fullName.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailTeacherId(t.id)}
                              className="font-semibold text-slate-900 dark:text-white hover:text-[#00E5FF]"
                            >
                              {t.fullName}
                            </button>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                isActive
                                  ? 'bg-emerald-500/15 text-emerald-500'
                                  : 'bg-amber-500/15 text-amber-500'
                              }`}
                            >
                              {t.status || 'Faol'}
                            </span>
                          </div>
                          <p className="text-xs text-[#1677FF] dark:text-[#00E5FF]">
                            {t.specialization} · {t.experienceYears} yil tajriba · {tchGroups.length}{' '}
                            ta guruh
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {t.email} · {t.phone}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setDetailTeacherId(t.id)}
                          title="Batafsil va jadval"
                          className="rounded-lg p-2 text-slate-400 hover:text-[#00E5FF]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleTeacherStatus(t)}
                          className="rounded-lg border border-slate-200 dark:border-[#1677FF]/30 px-2 py-1 text-[11px] font-semibold"
                        >
                          {isActive ? 'Nofaol' : 'Faol'}
                        </button>
                        <button
                          type="button"
                          onClick={() => beginEditTeacher(t)}
                          title="Tahrirlash"
                          className="rounded-lg p-2 text-slate-400 hover:text-[#00E5FF]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetTeacherPassword(t)}
                          title="Parolni tiklash"
                          className="rounded-lg p-2 text-slate-400 hover:text-[#1677FF]"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        {confirmDelete?.kind === 'teacher' && confirmDelete.id === t.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteTeacher(t.id)}
                              className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Tasdiqlash
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(null)}
                              className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px]"
                            >
                              Bekor
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'teacher', id: t.id })}
                            title="O'chirish"
                            className="rounded-lg p-2 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <PaginationBar
              page={tchPage}
              totalItems={filteredTeachers.length}
              onPageChange={setTchPage}
            />
          </div>
        </div>
      )}

      {tab === 'courses' && (
        <div className="grid gap-6 lg:grid-cols-3 items-start">
          <div className="space-y-6">
            <form
              onSubmit={handleSaveCourse}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingCourseId ? 'Kursni tahrirlash' : 'Kurs yaratish'}
                </h2>
                {editingCourseId && (
                  <button
                    type="button"
                    onClick={resetCourseForm}
                    className="text-xs font-medium text-slate-500 hover:underline"
                  >
                    Bekor qilish
                  </button>
                )}
              </div>
              <input
                type="text"
                required
                value={crsTitle}
                onChange={(e) => setCrsTitle(e.target.value)}
                placeholder="Kurs nomi"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <input
                    type="text"
                    list="campus-course-categories"
                    value={crsCat}
                    onChange={(e) => setCrsCat(e.target.value)}
                    placeholder="Yo'nalish"
                    className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                  />
                  <datalist id="campus-course-categories">
                    {CORE_COURSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
                <select
                  value={crsLevel}
                  onChange={(e) => setCrsLevel(e.target.value as typeof crsLevel)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                >
                  <option value="Boshlang'ich">Boshlang‘ich</option>
                  <option value="O'rta">O‘rta</option>
                  <option value="Professional">Professional</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-1">
                {CORE_COURSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCrsCat(cat)}
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                      crsCat === cat
                        ? 'bg-[#1677FF] text-white'
                        : 'border border-slate-200 dark:border-[#1677FF]/30 text-slate-500 hover:border-[#00E5FF]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={crsDuration}
                  onChange={(e) => setCrsDuration(e.target.value)}
                  placeholder="Davomiyligi (6 oy)"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={crsPrice}
                  onChange={(e) => setCrsPrice(e.target.value)}
                  placeholder="Narxi (masalan: 950 000 so'm / oy)"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={crsImg}
                  onChange={(e) => setCrsImg(e.target.value)}
                  placeholder="Kurs muqova rasmi URL"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-2.5 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  Rasm
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleMediaUpload(e, 'courseImg')}
                    className="hidden"
                  />
                </label>
              </div>
              <select
                value={crsTeacherId}
                onChange={(e) => setCrsTeacherId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                required
                value={crsDesc}
                onChange={(e) => setCrsDesc(e.target.value)}
                placeholder="Kurs tavsifi"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                value={crsCurriculumText}
                onChange={(e) => setCrsCurriculumText(e.target.value)}
                placeholder="Nimalarni o'rganasiz (har qatorda bitta)"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={crsOutcomesText}
                onChange={(e) => setCrsOutcomesText(e.target.value)}
                placeholder="Natijalar (har qatorda bitta)"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {busy
                  ? 'Saqlanmoqda...'
                  : editingCourseId
                    ? 'O‘zgarishlarni saqlash'
                    : 'Kursni saqlash'}
              </button>
            </form>

            <form
              onSubmit={handlePublishCourseAnnouncement}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Kurs e’loni chop etish
                </h2>
              </div>
              <select
                value={annCourseId}
                onChange={(e) => setAnnCourseId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                {data.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="E'lon sarlavhasi"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                required
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                placeholder="E'lon matni..."
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={annPublishNews}
                  onChange={(e) => setAnnPublishNews(e.target.checked)}
                  className="h-4 w-4 accent-[#1677FF]"
                />
                Asosiy sayt Yangiliklar bo‘limida ham ko‘rsatish
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {busy ? 'Yuborilmoqda...' : 'E’lonni chop etish'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Kurslar katalogi ({filteredCourses.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={crsSearch}
                  onChange={(e) => {
                    setCrsSearch(e.target.value);
                    setCrsPage(1);
                  }}
                  placeholder="Kurs nomi..."
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
                />
                <select
                  value={crsCatFilter}
                  onChange={(e) => {
                    setCrsCatFilter(e.target.value);
                    setCrsPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                >
                  <option value="all">Barcha yo‘nalishlar</option>
                  {Array.from(
                    new Set([...CORE_COURSE_CATEGORIES, ...data.courses.map((c) => c.category)]),
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredCourses.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Kurslar topilmadi.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#1677FF]/20">
                {pagedCourses.map((c) => {
                  const tch = data.teachers.find((t) => t.id === c.teacherId);
                  const stuCount = data.students.filter((s) => s.courseId === c.id).length;
                  const safeImg = sanitizeUrl(c.imageUrl);
                  return (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-start justify-between gap-4 py-4"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        {safeImg && (
                          <img
                            src={safeImg}
                            alt={c.title}
                            className="h-14 w-20 shrink-0 rounded-lg border border-[#1677FF]/25 object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs text-[#1677FF] dark:text-[#00E5FF]">
                            {c.category} · {c.level} · {c.duration} ·{' '}
                            {c.priceLabel || 'Narx belgilanmagan'} ·{' '}
                            <span className={c.isActive ? 'text-emerald-500' : 'text-amber-500'}>
                              {c.isActive ? 'Faol (saytda)' : 'Nofaol'}
                            </span>
                          </p>
                          <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                            {c.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            O‘qituvchi: {tch?.fullName || 'Biriktirilmagan'} · {stuCount} ta talaba
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {c.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleCourseActive(c)}
                          className="rounded-lg border border-slate-200 dark:border-[#1677FF]/30 px-2.5 py-1 text-[11px] font-semibold"
                        >
                          {c.isActive ? 'Yashirish' : 'Yoqish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditCourse(c)}
                          className="rounded-lg p-2 text-slate-500 hover:text-[#00E5FF]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {confirmDelete?.kind === 'course' && confirmDelete.id === c.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteCourse(c.id)}
                              className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Tasdiqlash
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(null)}
                              className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px]"
                            >
                              Bekor
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'course', id: c.id })}
                            className="rounded-lg p-2 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <PaginationBar
              page={crsPage}
              totalItems={filteredCourses.length}
              onPageChange={setCrsPage}
            />
          </div>
        </div>
      )}

      {tab === 'groups' && (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          <div className="space-y-6">
            <form
              onSubmit={handleAddGroup}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Guruh yaratish</h2>
              <input
                type="text"
                required
                value={grpName}
                onChange={(e) => setGrpName(e.target.value)}
                placeholder="Guruh kodi (masalan: AI-2026-B)"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={grpCourseId}
                  onChange={(e) => setGrpCourseId(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                >
                  {data.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <select
                  value={grpTeacherId}
                  onChange={(e) => setGrpTeacherId(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                >
                  {data.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={grpRoom}
                  onChange={(e) => setGrpRoom(e.target.value)}
                  placeholder="Xona"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={grpSummary}
                  onChange={(e) => setGrpSummary(e.target.value)}
                  placeholder="Dars vaqti"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {busy ? 'Saqlanmoqda...' : 'Guruhni yaratish'}
              </button>
            </form>

            <form
              onSubmit={handleAddSchedule}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Dars jadvali qo‘shish
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={schGroupId}
                  onChange={(e) => setSchGroupId(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                >
                  {data.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <select
                  value={schDay}
                  onChange={(e) => setSchDay(e.target.value as ScheduleItem['dayOfWeek'])}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                >
                  {['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="time"
                  value={schStart}
                  onChange={(e) => setSchStart(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
                <input
                  type="time"
                  value={schEnd}
                  onChange={(e) => setSchEnd(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                value={schRoom}
                onChange={(e) => setSchRoom(e.target.value)}
                placeholder="Xona (masalan: A-201)"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={schTopic}
                onChange={(e) => setSchTopic(e.target.value)}
                placeholder="Dars mavzusi"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {busy ? 'Saqlanmoqda...' : 'Jadvalga qo‘shish'}
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Mavjud guruhlar ({filteredGroups.length})
              </h2>
              <input
                type="search"
                value={grpSearch}
                onChange={(e) => setGrpSearch(e.target.value)}
                placeholder="Guruh yoki xona..."
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
              />
            </div>
            {filteredGroups.map((g) => {
              const tch = data.teachers.find((t) => t.id === g.teacherId);
              const crs = data.courses.find((c) => c.id === g.courseId);
              const stuCount = data.students.filter((s) => s.groupId === g.id).length;
              const grpSchedules = data.schedules.filter((s) => s.groupId === g.id);
              return (
                <div
                  key={g.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-sm space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{g.name}</span>
                      <span className="ml-2 text-xs text-slate-500">· {crs?.title || 'Kurs'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#00E5FF]">{stuCount} talaba</span>
                      {confirmDelete?.kind === 'group' && confirmDelete.id === g.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteGroup(g.id)}
                            className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-semibold text-white"
                          >
                            Tasdiqlash
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="rounded border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 text-[10px]"
                          >
                            Bekor
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ kind: 'group', id: g.id })}
                          title="Guruhni o'chirish"
                          className="rounded p-1 text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    {g.room} · {g.scheduleSummary} · Mentor: {tch?.fullName || '—'}
                  </p>
                  {grpSchedules.length > 0 && (
                    <div className="space-y-1 border-t border-slate-200 dark:border-[#1677FF]/20 pt-2">
                      {grpSchedules.map((sch) => (
                        <div key={sch.id} className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-slate-600 dark:text-slate-300">
                            <strong className="text-[#1677FF] dark:text-[#00E5FF]">
                              {sch.dayOfWeek}
                            </strong>{' '}
                            {sch.startTime}–{sch.endTime} ({sch.room}) · {sch.topic}
                          </span>
                          {confirmDelete?.kind === 'schedule' && confirmDelete.id === sch.id ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteSchedule(sch.id)}
                                className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                              >
                                Ha
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete(null)}
                                className="rounded border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 text-[10px]"
                              >
                                Yo‘q
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ kind: 'schedule', id: sch.id })}
                              title="Jadvalni o'chirish"
                              className="text-slate-400 hover:text-red-500 shrink-0"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'academic' && (
        <div className="space-y-6">
          {/* Attendance Monitoring + Admin Attendance Update */}
          <div className="grid gap-6 lg:grid-cols-3 items-start">
            <form
              onSubmit={handleMarkAttendance}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Davomat belgilash / tahrirlash
              </h2>
              <p className="text-xs text-slate-500">
                Administrator sifatida istalgan talaba davomatini qayd eting yoki yangilang.
              </p>
              <select
                value={attMarkStudentId}
                onChange={(e) => {
                  const sid = e.target.value;
                  setAttMarkStudentId(sid);
                  const stu = data.students.find((s) => s.id === sid);
                  if (stu?.groupId) setAttMarkGroupId(stu.groupId);
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.studentCode})
                  </option>
                ))}
              </select>
              <select
                value={attMarkGroupId}
                onChange={(e) => setAttMarkGroupId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                {data.groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  required
                  value={attMarkDate}
                  onChange={(e) => setAttMarkDate(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
                />
                <select
                  value={attMarkStatus}
                  onChange={(e) => setAttMarkStatus(e.target.value as AttendanceRecord['status'])}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
                >
                  <option value="Kelgan">Kelgan</option>
                  <option value="Kechikkan">Kechikkan</option>
                  <option value="Kelmagan">Kelmagan</option>
                </select>
              </div>
              <input
                type="text"
                value={attMarkNote}
                onChange={(e) => setAttMarkNote(e.target.value)}
                placeholder="Izoh (ixtiyoriy)"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy || !attMarkStudentId || !attMarkGroupId}
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {busy ? 'Saqlanmoqda...' : 'Davomatni saqlash'}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Davomat monitoringi ({filteredAttendance.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ko‘rsatkich: <strong className="text-emerald-500">{attFilteredRate}%</strong> ·
                    Kelgan: {attPresent} · Kechikkan: {attLate} · Kelmagan: {attAbsent}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={attCourseFilter}
                    onChange={(e) => {
                      setAttCourseFilter(e.target.value);
                      setAttPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Barcha kurslar</option>
                    {data.courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={attGroupFilter}
                    onChange={(e) => {
                      setAttGroupFilter(e.target.value);
                      setAttPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Barcha guruhlar</option>
                    {data.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={attStudentFilter}
                    onChange={(e) => {
                      setAttStudentFilter(e.target.value);
                      setAttPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Barcha talabalar</option>
                    {data.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    aria-label="Sana bo'yicha filtr"
                    value={attDateFilter}
                    onChange={(e) => {
                      setAttDateFilter(e.target.value);
                      setAttPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  />
                  {attDateFilter && (
                    <button
                      type="button"
                      onClick={() => setAttDateFilter('')}
                      className="text-xs text-[#00E5FF] hover:underline"
                    >
                      Tozalash
                    </button>
                  )}
                </div>
              </div>

              {filteredAttendance.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Tanlangan filtr bo‘yicha davomat yozuvlari topilmadi.
                </p>
              ) : (
                <div className="space-y-2">
                  {pagedAttendance.map((att) => {
                    const stu = data.students.find((s) => s.id === att.studentId);
                    const grp = data.groups.find((g) => g.id === att.groupId);
                    return (
                      <div
                        key={att.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {stu?.fullName || 'Talaba'}{' '}
                            <span className="font-mono text-slate-500">· {grp?.name || '—'}</span>
                          </p>
                          <p className="text-slate-500">
                            Sana: <span className="font-mono">{att.date}</span>
                            {att.note ? ` · Izoh: ${att.note}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {(['Kelgan', 'Kechikkan', 'Kelmagan'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={busy}
                              onClick={() => handleUpdateAttendanceRecord(att.id, st)}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                                att.status === st
                                  ? st === 'Kelgan'
                                    ? 'bg-emerald-600 text-white'
                                    : st === 'Kechikkan'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-red-600 text-white'
                                  : 'border border-slate-300 dark:border-[#1677FF]/30 text-slate-600 dark:text-slate-300 hover:border-[#00E5FF]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <PaginationBar
                page={attPage}
                totalItems={filteredAttendance.length}
                onPageChange={setAttPage}
              />
            </div>
          </div>

          {/* Grades & Assignments Monitoring */}
          <div className="grid gap-6 lg:grid-cols-2 items-start">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Baholar nazorati ({filteredGrades.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    O‘rtacha natija: <strong className="text-[#00E5FF]">{grdAvgPercent}%</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={grdCourseFilter}
                    onChange={(e) => {
                      setGrdCourseFilter(e.target.value);
                      setGrdPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Barcha kurslar</option>
                    {data.courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={grdGroupFilter}
                    onChange={(e) => {
                      setGrdGroupFilter(e.target.value);
                      setGrdPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Barcha guruhlar</option>
                    {data.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={grdStudentFilter}
                    onChange={(e) => {
                      setGrdStudentFilter(e.target.value);
                      setGrdPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Barcha talabalar</option>
                    {data.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredGrades.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  Tanlangan filtr bo‘yicha baholar topilmadi.
                </p>
              ) : (
                <div className="space-y-2">
                  {pagedGrades.map((g) => {
                    const stu = data.students.find((s) => s.id === g.studentId);
                    const grp = data.groups.find((gr) => gr.id === g.groupId);
                    const pct = g.maxScore > 0 ? Math.round((g.score / g.maxScore) * 100) : 0;
                    return (
                      <div
                        key={g.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 dark:text-white">
                            {stu?.fullName || 'Talaba'}{' '}
                            <span className="font-mono text-slate-500">· {grp?.name || '—'}</span>
                          </p>
                          <p className="truncate text-slate-500">
                            {g.title} · <span className="font-mono">{g.date}</span>
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-bold text-[#00E5FF]">
                          {g.score}/{g.maxScore} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <PaginationBar
                page={grdPage}
                totalItems={filteredGrades.length}
                onPageChange={setGrdPage}
              />
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Topshiriqlar va Javoblar ({data.assignments.length} / {data.submissions.length})
              </h2>
              {data.assignments.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">Topshiriqlar mavjud emas.</p>
              ) : (
                data.assignments.map((a) => {
                  const subsCount = data.submissions.filter((s) => s.assignmentId === a.id).length;
                  const grp = data.groups.find((g) => g.id === a.groupId);
                  return (
                    <div
                      key={a.id}
                      className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3 text-xs"
                    >
                      <div className="flex justify-between font-semibold gap-2">
                        <span className="text-slate-900 dark:text-white">{a.title}</span>
                        <span className="text-[#00E5FF] shrink-0">{subsCount} ta javob</span>
                      </div>
                      <p className="mt-1 text-slate-500">
                        Guruh: {grp?.name || '—'} · Muddat: {a.dueDate} · Maks. ball: {a.maxScore}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'finance' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">Jami hisoblangan to‘lovlar</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                {data.analytics.totalRevenueDue.toLocaleString()} so‘m
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">To‘langan summa</p>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-500">
                {data.analytics.totalRevenuePaid.toLocaleString()} so‘m
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">Qolgan qarzdorlik</p>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-500">
                {data.analytics.outstandingBalance.toLocaleString()} so‘m
              </p>
            </div>
          </div>

          {monthlyPaymentsSummary.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Oylik moliyaviy xulosa (haqiqiy tranzaksiyalar asosida)
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {monthlyPaymentsSummary.map((m) => (
                  <div
                    key={m.month}
                    className="rounded-xl border border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] p-3 text-xs"
                  >
                    <p className="font-mono text-slate-500">{m.month}</p>
                    <p className="mt-1 font-mono text-base font-bold text-emerald-500">
                      {m.totalPaid.toLocaleString()} so‘m
                    </p>
                    <p className="text-[11px] text-slate-500">{m.txCount} ta to‘lov</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3 items-start">
            <form
              onSubmit={handleCreatePayment}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Yangi to‘lov hisobi yaratish
              </h2>
              <select
                value={payStudentId}
                onChange={(e) => setPayStudentId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.studentCode})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min={1}
                  value={payDueAmount}
                  onChange={(e) => setPayDueAmount(e.target.value)}
                  placeholder="Shartnoma summasi"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
                <input
                  type="number"
                  min={0}
                  value={payPaidAmount}
                  onChange={(e) => setPayPaidAmount(e.target.value)}
                  placeholder="To'langan summa (0)"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
              </div>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                <option value="Karta / Click / Payme">Karta / Click / Payme</option>
                <option value="Naqd">Naqd</option>
                <option value="Bank o'tkazmasi">Bank o'tkazmasi</option>
              </select>
              <input
                type="date"
                value={payDueDate}
                onChange={(e) => setPayDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Izoh (masalan: 2-oylik to'lov)"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy || !payStudentId}
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {busy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  To‘lovlar ro‘yxati ({filteredPayments.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={paySearch}
                    onChange={(e) => {
                      setPaySearch(e.target.value);
                      setPayPage(1);
                    }}
                    placeholder="Talaba ismi..."
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={payStatusFilter}
                    onChange={(e) => {
                      setPayStatusFilter(e.target.value);
                      setPayPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Barcha holatlar</option>
                    <option value="To'langan">To‘langan</option>
                    <option value="Qisman">Qisman</option>
                    <option value="Kutilmoqda">Kutilmoqda</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-1.5 text-xs font-semibold"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Hisobotni chop etish
                  </button>
                </div>
              </div>

              {filteredPayments.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  To‘lov yozuvlari topilmadi.
                </p>
              ) : (
                pagedPayments.map((p) => {
                  const stu = data.students.find((s) => s.id === p.studentId);
                  const balance = Math.max(0, p.amountDue - p.amountPaid);
                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">
                            {stu?.fullName || 'Talaba'} ·{' '}
                            <span
                              className={
                                p.status === "To'langan"
                                  ? 'text-emerald-500'
                                  : p.status === 'Qisman'
                                    ? 'text-[#00E5FF]'
                                    : 'text-amber-500'
                              }
                            >
                              {p.status}
                            </span>
                          </p>
                          <p className="text-slate-500">
                            To‘landi: {p.amountPaid.toLocaleString()} / {p.amountDue.toLocaleString()}{' '}
                            so‘m · Qoldiq: {balance.toLocaleString()} so‘m · Muddat: {p.dueDate}
                          </p>
                        </div>
                        {addingTxId === p.id ? (
                          <form onSubmit={handleAddPaymentTx} className="flex items-center gap-2">
                            <input
                              type="number"
                              required
                              min={1}
                              value={txAmount}
                              onChange={(e) => setTxAmount(e.target.value)}
                              placeholder="Summa"
                              className="w-28 rounded border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2 py-1 font-mono"
                            />
                            <button
                              type="submit"
                              disabled={busy}
                              className="rounded bg-emerald-600 px-2.5 py-1 text-white font-semibold disabled:opacity-50"
                            >
                              Qo‘shish
                            </button>
                            <button
                              type="button"
                              onClick={() => setAddingTxId(null)}
                              className="text-slate-500"
                            >
                              Bekor
                            </button>
                          </form>
                        ) : (
                          balance > 0 && (
                            <button
                              type="button"
                              onClick={() => setAddingTxId(p.id)}
                              className="rounded-lg bg-[#1677FF] px-3 py-1.5 font-semibold text-white"
                            >
                              + To‘lov kiritish
                            </button>
                          )
                        )}
                      </div>
                      {p.history && p.history.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-500">
                          {p.history.slice(0, 3).map((tx) => (
                            <span
                              key={tx.id}
                              className="rounded bg-white dark:bg-[#071329] px-2 py-0.5 font-mono"
                            >
                              {tx.date}: +{tx.amount.toLocaleString()} so‘m ({tx.method})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              <PaginationBar
                page={payPage}
                totalItems={filteredPayments.length}
                onPageChange={setPayPage}
              />
            </div>
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="grid gap-6 lg:grid-cols-3 items-start">
          <form
            onSubmit={handleIssueCertificate}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
          >
            <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="h-5 w-5 text-[#1677FF] dark:text-[#00E5FF]" />
              Sertifikat tasdiqlash
            </div>
            <p className="text-xs text-slate-500">
              Faqat vakolatli administrator talaba uchun rasmiy raqamli sertifikat chiqara oladi.
            </p>
            <select
              value={certStudentId}
              onChange={(e) => setCertStudentId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            >
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentCode})
                </option>
              ))}
            </select>
            <select
              value={certCourseId}
              onChange={(e) => setCertCourseId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            >
              {data.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busy || !certStudentId || !certCourseId}
              className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {busy ? 'Rasmiylashtirilmoqda...' : 'Sertifikat berish'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Berilgan sertifikatlar ({filteredCerts.length})
              </h2>
              <input
                type="search"
                value={certSearch}
                onChange={(e) => {
                  setCertSearch(e.target.value);
                  setCertPage(1);
                }}
                placeholder="ID, talaba yoki kurs..."
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
              />
            </div>

            {filteredCerts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 text-sm text-slate-500">
                Hozircha berilgan sertifikatlar yo‘q.
              </div>
            ) : (
              pagedCerts.map((cert) => (
                <div key={cert.id} className="space-y-2">
                  <CertificateCard certificate={cert} />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await apiRequest(`/api/admin/certificates/${cert.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              status: cert.status === 'Faol' ? 'Bekor qilingan' : 'Faol',
                            }),
                          });
                          notify('Sertifikat holati yangilandi.');
                          await loadData();
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : 'Sertifikat holatini yangilashda xatolik',
                          );
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="text-xs font-semibold text-amber-500 hover:underline disabled:opacity-50"
                    >
                      {cert.status === 'Faol' ? 'Sertifikatni bekor qilish' : 'Qayta faollashtirish'}
                    </button>
                  </div>
                </div>
              ))
            )}

            <PaginationBar
              page={certPage}
              totalItems={filteredCerts.length}
              onPageChange={setCertPage}
            />
          </div>
        </div>
      )}

      {tab === 'news' && (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          <form
            onSubmit={handleSaveNews}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingNewsId ? 'Yangilikni tahrirlash' : 'Rich-Text Yangilik Muharriri'}
              </h2>
              {editingNewsId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNewsId(null);
                    setNewsTitle('');
                    setNewsSummary('');
                    setNewsContentHtml('<p></p>');
                    setNewsScheduledFor('');
                  }}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Bekor qilish
                </button>
              )}
            </div>

            <input
              type="text"
              required
              value={newsTitle}
              onChange={(e) => setNewsTitle(e.target.value)}
              placeholder="Yangilik sarlavhasi"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              required
              value={newsSummary}
              onChange={(e) => setNewsSummary(e.target.value)}
              placeholder="Qisqacha tavsif"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                To‘liq maqola matni (Rich-Text)
              </label>
              <RichTextEditor value={newsContentHtml} onChange={setNewsContentHtml} />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newsCover}
                onChange={(e) => setNewsCover(e.target.value)}
                placeholder="Muqova rasm URL yoki yuklang..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-2 text-xs font-medium">
                <Upload className="h-4 w-4" />
                Rasm
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => handleMediaUpload(e, 'newsCover')}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500">Nashr sanasi</label>
                <input
                  type="date"
                  value={newsDate}
                  onChange={(e) => setNewsDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">
                  Rejalashtirilgan sana (ixtiyoriy)
                </label>
                <input
                  type="date"
                  value={newsScheduledFor}
                  onChange={(e) => setNewsScheduledFor(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={newsAuthor}
                onChange={(e) => setNewsAuthor(e.target.value)}
                placeholder="Muallif"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newsCategory}
                onChange={(e) => setNewsCategory(e.target.value)}
                placeholder="Kategoriya"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <select
                value={newsStatus}
                onChange={(e) => setNewsStatus(e.target.value as 'published' | 'draft')}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                <option value="published">Chop etish</option>
                <option value="draft">Qoralama</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {busy
                ? 'Saqlanmoqda...'
                : editingNewsId
                  ? 'Yangilikni yangilash'
                  : 'Saqlash'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Barcha yangiliklar ({filteredNews.length})
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  value={newsSearch}
                  onChange={(e) => {
                    setNewsSearch(e.target.value);
                    setNewsPage(1);
                  }}
                  placeholder="Sarlavha..."
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                />
                <select
                  value={newsStatusFilter}
                  onChange={(e) => {
                    setNewsStatusFilter(e.target.value);
                    setNewsPage(1);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                >
                  <option value="all">Barchasi</option>
                  <option value="published">Chop etilgan</option>
                  <option value="draft">Qoralama</option>
                </select>
              </div>
            </div>

            {filteredNews.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">Yangiliklar topilmadi.</p>
            ) : (
              pagedNews.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500">
                        {item.category} · <span className="font-mono">{item.publishedAt}</span>{' '}
                        {item.scheduledFor ? `(Reja: ${item.scheduledFor}) ` : ''}·{' '}
                        <span
                          className={
                            item.status === 'published' ? 'text-emerald-500' : 'text-amber-500'
                          }
                        >
                          {item.status === 'published' ? 'Chop etilgan' : 'Qoralama'}
                        </span>
                      </p>
                      <h3 className="mt-1 font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleNewsPublish(item)}
                        className="rounded-lg border border-slate-300 dark:border-[#1677FF]/35 px-2.5 py-1 text-[11px] font-semibold hover:border-[#00E5FF]"
                      >
                        {item.status === 'published' ? 'Qoralamaga o‘tkazish' : 'Chop etish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNewsId(item.id);
                          setNewsTitle(item.title);
                          setNewsSummary(item.summary);
                          setNewsContentHtml(item.contentHtml);
                          setNewsCover(item.coverImage);
                          setNewsDate(item.publishedAt);
                          setNewsScheduledFor(item.scheduledFor || '');
                          setNewsAuthor(item.author);
                          setNewsCategory(item.category);
                          setNewsStatus(item.status);
                        }}
                        className="text-xs font-medium text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                      >
                        Tahrirlash
                      </button>
                      {confirmDelete?.kind === 'news' && confirmDelete.id === item.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              if (busy) return;
                              setBusy(true);
                              try {
                                await apiRequest(`/api/admin/news/${item.id}`, {
                                  method: 'DELETE',
                                });
                                setConfirmDelete(null);
                                if (editingNewsId === item.id) setEditingNewsId(null);
                                notify("Yangilik o'chirildi.");
                                await loadData();
                                onSettingsOrCatalogChanged();
                              } catch (err) {
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : "Yangilikni o'chirishda xatolik",
                                );
                              } finally {
                                setBusy(false);
                              }
                            }}
                            className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                          >
                            Tasdiqlash
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="rounded border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-[11px]"
                          >
                            Bekor
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ kind: 'news', id: item.id })}
                          className="text-xs font-medium text-red-500 hover:underline"
                        >
                          O‘chirish
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}

            <PaginationBar
              page={newsPage}
              totalItems={filteredNews.length}
              onPageChange={setNewsPage}
            />
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3 items-start">
            <form
              onSubmit={handleSendNotification}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Umumiy e’lon / xabar yuborish
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={ntfRole}
                  onChange={(e) => setNtfRole(e.target.value as typeof ntfRole)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
                >
                  <option value="all">Hamma uchun</option>
                  <option value="student">Talabalar</option>
                  <option value="teacher">O‘qituvchilar</option>
                  <option value="admin">Administratorlar</option>
                </select>
                <select
                  value={ntfType}
                  onChange={(e) => setNtfType(e.target.value as typeof ntfType)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
                >
                  <option value="info">Maʼlumot</option>
                  <option value="success">Muhim / Ijobiy</option>
                  <option value="warning">Ogohlantirish</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={ntfTitle}
                onChange={(e) => setNtfTitle(e.target.value)}
                placeholder="Bildirishnoma sarlavhasi"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <textarea
                rows={4}
                required
                value={ntfMessage}
                onChange={(e) => setNtfMessage(e.target.value)}
                placeholder="Xabar matni..."
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {busy ? 'Yuborilmoqda...' : 'Yuborish'}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Admin bildirishnomalari ({filteredAdminNotifs.length})
                </h2>
                <div className="flex items-center gap-2">
                  <select
                    value={ntfFilter}
                    onChange={(e) => {
                      setNtfFilter(e.target.value as 'all' | 'unread');
                      setNtfPage(1);
                    }}
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Barchasi</option>
                    <option value="unread">Faqat o‘qilmagan</option>
                  </select>
                  {unreadNotifsCount > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleMarkAllNotificationsRead}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#00E5FF]/40 px-3 py-1.5 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Barchasini o‘qilgan qilish
                    </button>
                  )}
                </div>
              </div>

              {filteredAdminNotifs.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Bildirishnomalar topilmadi.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {pagedAdminNotifs.map((n) => {
                    const isRead = Boolean(user?.id && n.isReadBy.includes(user.id));
                    return (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-3.5 text-xs ${
                          isRead
                            ? 'border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18]/60'
                            : 'border-[#00E5FF]/45 bg-[#1677FF]/5 dark:bg-[#050B18]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#1677FF]/15 px-2 py-0.5 text-[10px] font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                              {n.targetRole}
                            </span>
                            <strong className="text-slate-900 dark:text-white">{n.title}</strong>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-slate-500">
                              {n.createdAt.slice(0, 16).replace('T', ' ')}
                            </span>
                            {!isRead && (
                              <button
                                type="button"
                                onClick={() => handleMarkNotificationRead(n.id)}
                                className="rounded border border-[#00E5FF]/40 px-2 py-0.5 text-[10px] font-semibold text-[#00E5FF]"
                              >
                                O‘qildi
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-1.5 text-slate-600 dark:text-slate-300">{n.message}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              <PaginationBar
                page={ntfPage}
                totalItems={filteredAdminNotifs.length}
                onPageChange={setNtfPage}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                To‘liq admin harakatlar jurnali ({filteredActivities.length})
              </h2>
              <input
                type="search"
                value={actSearch}
                onChange={(e) => {
                  setActSearch(e.target.value);
                  setActPage(1);
                }}
                placeholder="Ijrochi, amal yoki obyekt..."
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-xs"
              />
            </div>
            {filteredActivities.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Faoliyat yozuvlari topilmadi.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-[#1677FF]/20">
                {pagedActivities.map((act) => (
                  <div
                    key={act.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <strong className="text-slate-900 dark:text-white">{act.actor}</strong>{' '}
                      <span className="text-slate-600 dark:text-slate-300">{act.action}</span>{' '}
                      <span className="text-[#1677FF] dark:text-[#00E5FF]">· {act.target}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {act.createdAt.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <PaginationBar
              page={actPage}
              totalItems={filteredActivities.length}
              onPageChange={setActPage}
            />
          </div>
        </div>
      )}

      {tab === 'media' && (
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Media kutubxona (Rasm va Videolar)
              </h2>
              <p className="text-xs text-slate-500">
                JPG, PNG, WEBP, GIF, MP4, WEBM va PDF fayllarni yuklang
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-sm font-medium text-white hover:bg-[#00E5FF] hover:text-[#050B18]">
              <Upload className="h-4 w-4" />
              Fayl yuklash
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,application/pdf"
                onChange={(e) => handleMediaUpload(e)}
                className="hidden"
              />
            </label>
          </div>

          {data.media.length === 0 ? (
            <p className="text-sm text-slate-500">Hozircha yuklangan media fayllar yo‘q.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.media.map((m) => {
                const safeMediaUrl = sanitizeUrl(m.url);
                return (
                  <div
                    key={m.id}
                    className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18]"
                  >
                    {m.kind === 'image' && safeMediaUrl && (
                      <img src={safeMediaUrl} alt={m.fileName} className="h-40 w-full object-cover" />
                    )}
                    {m.kind === 'video' && safeMediaUrl && (
                      <video src={safeMediaUrl} controls className="h-40 w-full bg-black object-cover" />
                    )}
                    <div className="flex items-start justify-between gap-2 p-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white truncate">
                          {m.fileName}
                        </p>
                        <p className="mt-1 font-mono text-slate-500 truncate">{m.url}</p>
                      </div>
                      {confirmDelete?.kind === 'media' && confirmDelete.id === m.id ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteMedia(m.id)}
                            className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-semibold text-white"
                          >
                            Tasdiqlash
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="rounded border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 text-[10px]"
                          >
                            Bekor
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ kind: 'media', id: m.id })}
                          title="Media faylni o'chirish"
                          className="rounded p-1.5 text-slate-400 hover:text-red-500 shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'leadership' && (
        <AdminLeadershipTab
          members={data.leadership || []}
          onChanged={async () => {
            await loadData();
            onSettingsOrCatalogChanged();
          }}
          notify={notify}
          setError={setError}
        />
      )}

      {tab === 'settings' && settingsForm && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveSettings}
            className="grid gap-6 lg:grid-cols-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6"
          >
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Bosh sahifa matnlari, Logo va Aloqa
              </h2>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={settingsForm.logoUrl || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, logoUrl: e.target.value })}
                  placeholder="Logo URL (/assets/aistudio/photo_2026-06-20_16-53-33_6fe4b33c.jpg)"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  Logo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => handleMediaUpload(e, 'logo')}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                value={settingsForm.systemBanner || ''}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, systemBanner: e.target.value })
                }
                placeholder="Tizim e'lon banneri (ixtiyoriy)"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={settingsForm.heroTitle}
                onChange={(e) => setSettingsForm({ ...settingsForm, heroTitle: e.target.value })}
                placeholder="Hero sarlavha"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                value={settingsForm.heroSubtitle}
                onChange={(e) => setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })}
                placeholder="Hero tavsif"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={settingsForm.phone}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  placeholder="Telefon 1"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
                <input
                  type="text"
                  value={settingsForm.phone2 || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phone2: e.target.value })}
                  placeholder="Telefon 2"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="url"
                  value={settingsForm.telegramUrl || ''}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, telegramUrl: e.target.value })
                  }
                  placeholder="Telegram URL"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  placeholder="Email"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                value={settingsForm.address}
                onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                placeholder="Manzil"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="0.000001"
                  value={settingsForm.lat ?? ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? null : Number(e.target.value);
                    setSettingsForm({
                      ...settingsForm,
                      lat: val,
                      locationVerified: val !== null && settingsForm.lng !== null,
                    });
                  }}
                  placeholder="Kenglik (Lat)"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
                <input
                  type="number"
                  step="0.000001"
                  value={settingsForm.lng ?? ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? null : Number(e.target.value);
                    setSettingsForm({
                      ...settingsForm,
                      lng: val,
                      locationVerified: settingsForm.lat !== null && val !== null,
                    });
                  }}
                  placeholder="Uzunlik (Lng)"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#1677FF] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {busy ? 'Saqlanmoqda...' : 'Barcha sozlamalarni saqlash'}
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Xarita ustiga bosib CAMPUS AYTI ACADEMY markerini aniq joyga o‘rnating:
              </p>
              <LeafletMap
                lat={settingsForm.lat}
                lng={settingsForm.lng}
                address={settingsForm.address}
                locationVerified={settingsForm.locationVerified}
                interactivePick
                onPickCoordinates={(lat, lng) =>
                  setSettingsForm({ ...settingsForm, lat, lng, locationVerified: true })
                }
                heightClass="h-80"
              />

              <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <KeyRound className="h-4 w-4 text-[#00E5FF]" />
                    Taqdimot uchun sinov kirish parollari
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGenerateDemoCreds}
                    className="rounded-lg bg-[#1677FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
                  >
                    Yaratish
                  </button>
                </div>
                {generatedDemoCreds.length > 0 && (
                  <div className="space-y-1.5 font-mono text-[11px]">
                    {generatedDemoCreds.map((c) => (
                      <div
                        key={c.role}
                        className="rounded border border-[#00E5FF]/30 p-2 text-slate-700 dark:text-slate-200"
                      >
                        {c.role}: {c.email} /{' '}
                        <strong className="text-[#00E5FF]">{c.password}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </form>

          <form
            onSubmit={handleSaveAdminCredentials}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-[#00E5FF]" />
                  Administrator kirish ma’lumotlari
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Admin Panel uchun email manzil va parolni xavfsiz yangilang (parol yangilanmasa bo‘sh qoldiring).
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                minLength={2}
                value={adminCredFullName}
                onChange={(e) => setAdminCredFullName(e.target.value)}
                placeholder="Administrator ismi"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                value={adminCredEmail}
                onChange={(e) => setAdminCredEmail(e.target.value)}
                placeholder="Administrator email"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                value={adminCredCurrentPwd}
                onChange={(e) => setAdminCredCurrentPwd(e.target.value)}
                placeholder="Joriy parol *"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <input
                type="password"
                minLength={8}
                value={adminCredNewPwd}
                onChange={(e) => setAdminCredNewPwd(e.target.value)}
                placeholder="Yangi parol (kamida 8 belgi)"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#1677FF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {busy ? 'Yangilanmoqda...' : 'Admin kirish ma’lumotlarini yangilash'}
            </button>
          </form>
        </div>
      )}

      {/* Detail Modals */}
      {detailStudent && (
        <StudentDetailModal
          student={detailStudent}
          course={data.courses.find((c) => c.id === detailStudent.courseId)}
          group={data.groups.find((g) => g.id === detailStudent.groupId)}
          attendance={data.attendance}
          grades={data.grades}
          onClose={() => setDetailStudentId(null)}
          onEdit={beginEditStudent}
        />
      )}
      {detailTeacher && (
        <TeacherDetailModal
          teacher={detailTeacher}
          courses={data.courses}
          groups={data.groups}
          students={data.students}
          schedules={data.schedules}
          onClose={() => setDetailTeacherId(null)}
          onEdit={beginEditTeacher}
        />
      )}
      {detailApplication && (
        <ApplicationDetailModal
          application={detailApplication}
          course={data.courses.find((c) => c.id === detailApplication.courseId)}
          groups={data.groups}
          busy={busy}
          onClose={() => setDetailApplicationId(null)}
          onReview={handleReviewApp}
        />
      )}
      {detailMessage && (
        <ContactMessageDetailModal
          messageItem={detailMessage}
          busy={busy}
          onCopyPhone={handleCopyPhone}
          copiedPhone={copiedPhone}
          onUpdateStatus={handleUpdateContactMessageStatus}
          onDelete={handleDeleteContactMessage}
          onClose={() => setDetailMessageId(null)}
        />
      )}
    </DashboardShell>
  );
};
