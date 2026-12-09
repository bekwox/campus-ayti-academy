import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Copy,
  CreditCard,
  FileImage,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Megaphone,
  Newspaper,
  Pencil,
  Phone,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, apiRequest, fileToBase64 } from '../../services/api';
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
  MediaAsset,
  NewsArticle,
  PaymentRecord,
  ScheduleItem,
  Student,
  Teacher,
} from '../../types/campus';
import { CertificateCard } from '../CertificateCard';
import { LeafletMap } from '../LeafletMap';
import { RichTextEditor } from '../RichTextEditor';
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
  media: MediaAsset[];
  settings: AcademySettings;
  analytics: {
    totalStudents: number;
    totalTeachers: number;
    totalCourses: number;
    totalGroups: number;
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
  | 'media'
  | 'settings';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onSettingsOrCatalogChanged,
  onLogout,
}) => {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'student' | 'teacher' | 'course' | 'group' | 'schedule' | 'news' | 'media' | 'contactMessage';
    id: string;
  } | null>(null);
  const [resetCredBanner, setResetCredBanner] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Student form & edit state
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [stuName, setStuName] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuPhone, setStuPhone] = useState('+998 ');
  const [stuCourseId, setStuCourseId] = useState('');
  const [stuGroupId, setStuGroupId] = useState('');
  const [stuProgress, setStuProgress] = useState('0');
  const [stuStatus, setStuStatus] = useState<Student['status']>('Faol');
  const [stuSearch, setStuSearch] = useState('');

  // Teacher form (create & edit)
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [tchName, setTchName] = useState('');
  const [tchEmail, setTchEmail] = useState('');
  const [tchPhone, setTchPhone] = useState('+998 ');
  const [tchSpec, setTchSpec] = useState('');
  const [tchBio, setTchBio] = useState('');
  const [tchExp, setTchExp] = useState('3');

  // Course form (create & edit)
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [crsTitle, setCrsTitle] = useState('');
  const [crsCat, setCrsCat] = useState('Dasturlash');
  const [crsLevel, setCrsLevel] = useState<"Boshlang'ich" | "O'rta" | 'Professional'>("O'rta");
  const [crsDuration, setCrsDuration] = useState('6 oy');
  const [crsPrice, setCrsPrice] = useState("1 800 000 so'm / oy");
  const [crsDesc, setCrsDesc] = useState('');
  const [crsImg, setCrsImg] = useState('');
  const [crsCurriculumText, setCrsCurriculumText] = useState('');
  const [crsOutcomesText, setCrsOutcomesText] = useState('');
  const [crsTeacherId, setCrsTeacherId] = useState('');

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

  const [schGroupId, setSchGroupId] = useState('');
  const [schDay, setSchDay] = useState<ScheduleItem['dayOfWeek']>('Dushanba');
  const [schStart, setSchStart] = useState('18:30');
  const [schEnd, setSchEnd] = useState('20:30');
  const [schRoom, setSchRoom] = useState('A-201');
  const [schTopic, setSchTopic] = useState('');

  // Finance form
  const [payStudentId, setPayStudentId] = useState('');
  const [payDueAmount, setPayDueAmount] = useState('1600000');
  const [payPaidAmount, setPayPaidAmount] = useState('800000');
  const [payMethod, setPayMethod] = useState<'Naqd' | 'Karta / Click / Payme' | "Bank o'tkazmasi">(
    'Karta / Click / Payme',
  );
  const [payDueDate, setPayDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState('');
  const [addingTxId, setAddingTxId] = useState<string | null>(null);
  const [txAmount, setTxAmount] = useState('500000');

  // Certificates form
  const [certStudentId, setCertStudentId] = useState('');
  const [certCourseId, setCertCourseId] = useState('');

  // News Rich-Text Editor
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

  // Settings & Demo generator
  const [settingsForm, setSettingsForm] = useState<AcademySettings | null>(null);
  const [generatedDemoCreds, setGeneratedDemoCreds] = useState<
    { role: string; email: string; password: string }[]
  >([]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    try {
      const res = await apiRequest<AdminDashboardData>('/api/admin/dashboard');
      setData(res);
      setSettingsForm(res.settings);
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
      setErrorStatus(err instanceof ApiError ? err.status : null);
      setError(err instanceof Error ? err.message : 'Admin panelni yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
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
    setStuProgress('0');
    setStuStatus('Faol');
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
            courseId: stuCourseId,
            groupId: stuGroupId,
            progressPercent: Number(stuProgress),
            status: stuStatus,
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
            courseId: stuCourseId,
            groupId: stuGroupId,
          }),
        });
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
    setCrsPrice("1 800 000 so'm / oy");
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
      notify(`Kurs holati: ${!c.isActive ? 'Faol' : 'Nofaol'}`);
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
          amountPaid: Number(payPaidAmount),
          method: payMethod,
          dueDate: payDueDate,
          notes: payNote,
        }),
      });
      setPayNote('');
      notify("Moliyaviy yozuv yaratildi.");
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
    decision: 'Kutilmoqda' | "Ko'rib chiqilmoqda" | 'Tasdiqlangan' | 'Rad etilgan',
  ) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ generatedPassword?: string }>(
        `/api/admin/applications/${id}/review`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            groupId: stuGroupId,
            reviewNote:
              decision === 'Tasdiqlangan'
                ? 'Qabul tasdiqlandi. Talaba kabinetiga kirish yaratildi.'
                : decision === 'Rad etilgan'
                  ? 'Ayni vaqtda joylar to‘lgan.'
                  : decision === "Ko'rib chiqilmoqda"
                    ? 'Arizangiz qabul bo‘limi tomonidan ko‘rib chiqilmoqda.'
                    : 'Ariza qayta kutilmoqda holatiga o‘tkazildi.',
          }),
        },
      );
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
      notify(`Aloqa xabari holati "${status}" ga yangilandi.`);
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

  const handleMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target?: 'newsCover' | 'courseImg' | 'logo',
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
    { id: 'analytics', label: 'Statistika va Grafiklar', icon: <BarChart3 className="h-4 w-4" /> },
    {
      id: 'applications',
      label: 'Qabul arizalari',
      icon: <UserCheck className="h-4 w-4" />,
      badge: data.analytics.pendingApplications,
    },
    {
      id: 'messages',
      label: 'Aloqa xabarlari',
      icon: <Mail className="h-4 w-4" />,
      badge: data.analytics.unreadContactMessages || 0,
    },
    { id: 'students', label: 'Talabalar', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'teachers', label: "O'qituvchilar", icon: <Users className="h-4 w-4" /> },
    { id: 'courses', label: 'Kurslar', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'groups', label: 'Guruh va Jadval', icon: <Calendar className="h-4 w-4" /> },
    { id: 'academic', label: 'Akademik nazorat', icon: <Activity className="h-4 w-4" /> },
    { id: 'finance', label: 'Moliya va To‘lovlar', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'certificates', label: 'Sertifikatlar', icon: <Award className="h-4 w-4" /> },
    { id: 'news', label: 'Yangiliklar', icon: <Newspaper className="h-4 w-4" /> },
    { id: 'media', label: 'Media kutubxona', icon: <FileImage className="h-4 w-4" /> },
    { id: 'settings', label: 'Sayt, Aloqa va Xarita', icon: <MapPin className="h-4 w-4" /> },
  ];

  const filteredStudents = data.students.filter(
    (s) =>
      s.fullName.toLowerCase().includes(stuSearch.toLowerCase()) ||
      s.studentCode.toLowerCase().includes(stuSearch.toLowerCase()) ||
      s.email.toLowerCase().includes(stuSearch.toLowerCase()),
  );

  const paymentSummaryChart = [
    { name: "To'langan", value: data.analytics.totalRevenuePaid, color: '#00E5FF' },
    { name: 'Qarzdorlik', value: data.analytics.outstandingBalance, color: '#1677FF' },
  ];

  return (
    <DashboardShell
      portalTitle="Administrator Boshqaruv Markazi"
      portalSubtitle="CAMPUS AYTI ACADEMY · Xalqaro Ta'lim Ekotizimi"
      userName="CAMPUS Admin"
      userMeta={`${data.analytics.totalStudents} talaba · ${data.analytics.totalGroups} guruh`}
      navItems={navItems}
      activeId={tab}
      onSelect={setTab}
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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Jami talabalar', val: data.analytics.totalStudents },
              { label: "O'qituvchilar", val: data.analytics.totalTeachers },
              { label: 'Faol kurslar / guruhlar', val: `${data.analytics.totalCourses} / ${data.analytics.totalGroups}` },
              { label: 'Yangi arizalar', val: data.analytics.pendingApplications },
              { label: 'Umumiy davomat', val: `${data.analytics.attendanceRate}%` },
              { label: 'O‘rtacha o‘zlashtirish', val: `${data.analytics.averageGradePercent}%` },
              {
                label: 'Jami tushum',
                val: `${data.analytics.totalRevenuePaid.toLocaleString()} so‘m`,
              },
              { label: 'Berilgan sertifikatlar', val: data.analytics.certificatesCount },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-[#00E5FF] tabular-nums">
                  {stat.val}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Yo‘nalishlar bo‘yicha talabalar va guruhlar
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.analytics.courseDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071329',
                        borderColor: 'rgba(0, 229, 255, 0.35)',
                        borderRadius: '0.75rem',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="students" name="Talabalar" fill="#1677FF" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="groups" name="Guruhlar" fill="#00E5FF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Moliyaviy tushum holati
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentSummaryChart}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                    >
                      {paymentSummaryChart.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071329',
                        borderColor: 'rgba(0, 229, 255, 0.35)',
                        borderRadius: '0.75rem',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#00E5FF' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Activities */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              So‘nggi faoliyatlar jurnali
            </h2>
            <div className="mt-4 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
              {data.activities.slice(0, 8).map((act) => (
                <div key={act.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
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
          </div>
        </div>
      )}

      {tab === 'applications' && (
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Kurs arizalari va talaba aloqa ma’lumotlari ({data.applications.length})
          </h2>
          {data.applications.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Hozircha yangi arizalar kelib tushmagan.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.applications.map((app) => {
                const course = data.courses.find((c) => c.id === app.courseId);
                const cleanTel = app.phone.replace(/\s+/g, '');
                return (
                  <div
                    key={app.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                          {course?.title || 'Kurs'}
                        </span>
                        <span>·</span>
                        <span className="font-mono text-slate-500">{app.createdAt.slice(0, 10)}</span>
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
                      {app.status !== 'Tasdiqlangan' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewApp(app.id, 'Tasdiqlangan')}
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
                          onClick={() => handleReviewApp(app.id, "Ko'rib chiqilmoqda")}
                          className="rounded-lg border border-[#1677FF]/50 px-3 py-1.5 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] disabled:opacity-50"
                        >
                          Ko‘rib chiqilmoqda
                        </button>
                      )}
                      {app.status !== 'Kutilmoqda' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewApp(app.id, 'Kutilmoqda')}
                          className="rounded-lg border border-amber-400/50 px-3 py-1.5 text-xs font-semibold text-amber-500 disabled:opacity-50"
                        >
                          Kutilmoqda
                        </button>
                      )}
                      {app.status !== 'Rad etilgan' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewApp(app.id, 'Rad etilgan')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-500 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Rad etish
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

      {tab === 'messages' && (
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Aloqa formasi xabarlari ({(data.contactMessages || []).length})
          </h2>
          {!data.contactMessages || data.contactMessages.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Hozircha aloqa xabarlari kelib tushmagan.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.contactMessages.map((msg) => {
                const cleanTel = msg.phone.replace(/\s+/g, '');
                const isConfirming =
                  confirmDelete?.kind === 'contactMessage' && confirmDelete.id === msg.id;
                return (
                  <div
                    key={msg.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4"
                  >
                    <div className="space-y-1.5 max-w-2xl">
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
                          className={`font-semibold ${
                            msg.status === 'Javob berilgan'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : msg.status === "Ko'rib chiqilgan"
                                ? 'text-[#1677FF] dark:text-[#00E5FF]'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {msg.status}
                        </span>
                      </div>

                      <p className="font-semibold text-slate-900 dark:text-white">{msg.fullName}</p>
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <a
                          href={`tel:${cleanTel}`}
                          className="inline-flex items-center gap-1 font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {msg.phone}
                        </a>
                        {msg.email && <span className="font-mono text-slate-500">{msg.email}</span>}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {msg.message}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {msg.status !== "Ko'rib chiqilgan" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleUpdateContactMessageStatus(msg.id, "Ko'rib chiqilgan")}
                          className="rounded-lg border border-[#1677FF]/45 px-3 py-1.5 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] disabled:opacity-50"
                        >
                          Ko‘rib chiqilgan
                        </button>
                      )}
                      {msg.status !== 'Javob berilgan' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleUpdateContactMessageStatus(msg.id, 'Javob berilgan')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Javob berilgan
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
        </div>
      )}

      {tab === 'students' && (
        <div className="grid gap-6 lg:grid-cols-3">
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
            <input
              type="tel"
              value={stuPhone}
              onChange={(e) => setStuPhone(e.target.value)}
              placeholder="Telefon"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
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
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={stuProgress}
                  onChange={(e) => setStuProgress(e.target.value)}
                  placeholder="Progress %"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
                <select
                  value={stuStatus}
                  onChange={(e) => setStuStatus(e.target.value as Student['status'])}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                >
                  <option value="Faol">Faol</option>
                  <option value="Bitirgan">Bitirgan</option>
                  <option value="Ta'tilda">Ta'tilda</option>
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
              <input
                type="search"
                value={stuSearch}
                onChange={(e) => setStuSearch(e.target.value)}
                placeholder="Ism, email yoki ID..."
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-sm"
              />
            </div>

            <div className="mt-4 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
              {filteredStudents.map((s) => {
                const grp = data.groups.find((g) => g.id === s.groupId);
                const suspended = s.accountStatus === 'Muzlatilgan';
                return (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900 dark:text-white">{s.fullName}</p>
                        {suspended && (
                          <span className="rounded bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-500">
                            Muzlatilgan
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono">{s.studentCode}</span> · {s.email} · Guruh:{' '}
                        {grp?.name || '—'} · {s.progressPercent}%
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStudentId(s.id);
                          setStuName(s.fullName);
                          setStuEmail(s.email);
                          setStuPhone(s.phone);
                          setStuCourseId(s.courseId);
                          setStuGroupId(s.groupId);
                          setStuProgress(String(s.progressPercent));
                          setStuStatus(s.status);
                        }}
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
          </div>
        </div>
      )}

      {tab === 'teachers' && (
        <div className="grid gap-6 lg:grid-cols-3">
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
            <input
              type="number"
              min={0}
              value={tchExp}
              onChange={(e) => setTchExp(e.target.value)}
              placeholder="Tajriba (yil)"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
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
              {busy ? 'Saqlanmoqda...' : editingTeacherId ? 'O‘zgarishlarni saqlash' : 'O‘qituvchini saqlash'}
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
            {data.teachers.map((t) => {
              const tchGroups = data.groups.filter((g) => g.teacherId === t.id);
              return (
                <div key={t.id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{t.fullName}</p>
                    <p className="text-xs text-[#1677FF] dark:text-[#00E5FF]">
                      {t.specialization} · {t.experienceYears} yil tajriba · {tchGroups.length} ta guruh
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {t.email} · {t.phone}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTeacherId(t.id);
                        setTchName(t.fullName);
                        setTchEmail(t.email);
                        setTchPhone(t.phone);
                        setTchSpec(t.specialization);
                        setTchBio(t.bio);
                        setTchExp(String(t.experienceYears));
                      }}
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
        </div>
      )}

      {tab === 'courses' && (
        <div className="grid gap-6 lg:grid-cols-3">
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
                <input
                  type="text"
                  value={crsCat}
                  onChange={(e) => setCrsCat(e.target.value)}
                  placeholder="Yo'nalish"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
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
                  placeholder="Narxi"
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
                {busy ? 'Saqlanmoqda...' : editingCourseId ? 'O‘zgarishlarni saqlash' : 'Kursni saqlash'}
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
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
              >
                E’lonni chop etish
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
            {data.courses.map((c) => (
              <div key={c.id} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <p className="text-xs text-[#1677FF] dark:text-[#00E5FF]">
                    {c.category} · {c.level} · {c.duration} · {c.priceLabel} ·{' '}
                    <span className={c.isActive ? 'text-emerald-500' : 'text-amber-500'}>
                      {c.isActive ? 'Faol' : 'Nofaol'}
                    </span>
                  </p>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-white">{c.title}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{c.description}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleCourseActive(c)}
                    className="rounded-lg border border-slate-200 dark:border-[#1677FF]/30 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    {c.isActive ? 'O‘chirish' : 'Yoqish'}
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
            ))}
          </div>
        </div>
      )}

      {tab === 'groups' && (
        <div className="grid gap-6 lg:grid-cols-2">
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
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
              >
                Guruhni yaratish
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
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Mavjud guruhlar ({data.groups.length})
            </h2>
            {data.groups.map((g) => {
              const tch = data.teachers.find((t) => t.id === g.teacherId);
              const stuCount = data.students.filter((s) => s.groupId === g.id).length;
              const grpSchedules = data.schedules.filter((s) => s.groupId === g.id);
              return (
                <div
                  key={g.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-sm space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">{g.name}</span>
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
                            <strong className="text-[#1677FF] dark:text-[#00E5FF]">{sch.dayOfWeek}</strong>{' '}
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
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              So‘nggi baholar ({data.grades.length})
            </h2>
            {data.grades.slice(0, 10).map((g) => {
              const stu = data.students.find((s) => s.id === g.studentId);
              return (
                <div
                  key={g.id}
                  className="flex justify-between rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {stu?.fullName || 'Talaba'}
                    </p>
                    <p className="text-slate-500">{g.title}</p>
                  </div>
                  <span className="font-mono font-bold text-[#00E5FF]">
                    {g.score}/{g.maxScore}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Topshiriqlar va Javoblar ({data.assignments.length} / {data.submissions.length})
            </h2>
            {data.assignments.map((a) => {
              const subsCount = data.submissions.filter((s) => s.assignmentId === a.id).length;
              return (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3 text-xs"
                >
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-900 dark:text-white">{a.title}</span>
                    <span className="text-[#00E5FF]">{subsCount} ta javob</span>
                  </div>
                  <p className="mt-1 text-slate-500">Muddat: {a.dueDate}</p>
                </div>
              );
            })}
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

          <div className="grid gap-6 lg:grid-cols-3">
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
                  value={payDueAmount}
                  onChange={(e) => setPayDueAmount(e.target.value)}
                  placeholder="Shartnoma summasi"
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
                <input
                  type="number"
                  required
                  value={payPaidAmount}
                  onChange={(e) => setPayPaidAmount(e.target.value)}
                  placeholder="To'langan summa"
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
                className="w-full rounded-lg bg-[#1677FF] py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
              >
                Saqlash
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  To‘lovlar ro‘yxati ({data.payments.length})
                </h2>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-1.5 text-xs font-semibold"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Hisobotni chop etish
                </button>
              </div>

              {data.payments.map((p) => {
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
                          {stu?.fullName || 'Talaba'} · <span className="text-[#00E5FF]">{p.status}</span>
                        </p>
                        <p className="text-slate-500">
                          To‘landi: {p.amountPaid.toLocaleString()} / {p.amountDue.toLocaleString()} so‘m · Qoldiq:{' '}
                          {balance.toLocaleString()} so‘m
                        </p>
                      </div>
                      {addingTxId === p.id ? (
                        <form onSubmit={handleAddPaymentTx} className="flex items-center gap-2">
                          <input
                            type="number"
                            required
                            value={txAmount}
                            onChange={(e) => setTxAmount(e.target.value)}
                            className="w-28 rounded border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2 py-1 font-mono"
                          />
                          <button
                            type="submit"
                            className="rounded bg-emerald-600 px-2.5 py-1 text-white font-semibold"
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
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="grid gap-6 lg:grid-cols-3">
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
              className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
            >
              Sertifikat berish
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            {data.certificates.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 text-sm text-slate-500">
                Hozircha berilgan sertifikatlar yo‘q.
              </div>
            ) : (
              data.certificates.map((cert) => (
                <div key={cert.id} className="space-y-2">
                  <CertificateCard certificate={cert} />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={async () => {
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
                          setError(err instanceof Error ? err.message : 'Sertifikat holatini yangilashda xatolik');
                        }
                      }}
                      className="text-xs font-semibold text-amber-500 hover:underline"
                    >
                      {cert.status === 'Faol' ? 'Sertifikatni bekor qilish' : 'Qayta faollashtirish'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'news' && (
        <div className="grid gap-6 lg:grid-cols-2">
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
              className="w-full rounded-lg bg-[#1677FF] py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
            >
              {editingNewsId ? 'Yangilikni yangilash' : 'Saqlash'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Barcha yangiliklar ({data.news.length})
            </h2>
            {data.news.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      {item.category} · <span className="font-mono">{item.publishedAt}</span>{' '}
                      {item.scheduledFor ? `(Reja: ${item.scheduledFor}) ` : ''}·{' '}
                      <span className={item.status === 'published' ? 'text-emerald-500' : 'text-amber-500'}>
                        {item.status === 'published' ? 'Chop etilgan' : 'Qoralama'}
                      </span>
                    </p>
                    <h3 className="mt-1 font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                              await apiRequest(`/api/admin/news/${item.id}`, { method: 'DELETE' });
                              setConfirmDelete(null);
                              if (editingNewsId === item.id) setEditingNewsId(null);
                              notify("Yangilik o'chirildi.");
                              await loadData();
                              onSettingsOrCatalogChanged();
                            } catch (err) {
                              setError(err instanceof Error ? err.message : "Yangilikni o'chirishda xatolik");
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
            ))}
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
                        <p className="font-semibold text-slate-900 dark:text-white truncate">{m.fileName}</p>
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
                  placeholder="Logo URL (/icon.svg)"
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
                onChange={(e) => setSettingsForm({ ...settingsForm, systemBanner: e.target.value })}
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
                  onChange={(e) => setSettingsForm({ ...settingsForm, telegramUrl: e.target.value })}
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
                className="rounded-lg bg-[#1677FF] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
              >
                Barcha sozlamalarni saqlash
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
                    onClick={handleGenerateDemoCreds}
                    className="rounded-lg bg-[#1677FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
                  >
                    Yaratish
                  </button>
                </div>
                {generatedDemoCreds.length > 0 && (
                  <div className="space-y-1.5 font-mono text-[11px]">
                    {generatedDemoCreds.map((c) => (
                      <div key={c.role} className="rounded border border-[#00E5FF]/30 p-2 text-slate-700 dark:text-slate-200">
                        {c.role}: {c.email} / <strong className="text-[#00E5FF]">{c.password}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
};
