import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Code2,
  CreditCard,
  Eye,
  FileText,
  FolderGit2,
  GraduationCap,
  KeyRound,
  MessageSquare,
  Pencil,
  PlayCircle,
  Search,
  Send,
  Settings,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, apiRequest, fileToBase64 } from '../../services/api';
import { sanitizeUrl } from '../../utils/sanitize';
import type {
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  AuthUser,
  CertificateRecord,
  Course,
  GamificationSummary,
  GradeRecord,
  Group,
  LearningMaterial,
  NewsArticle,
  NotificationItem,
  OnlineTest,
  PaymentRecord,
  ProjectCategory,
  PublicTeacher,
  ScheduleItem,
  Student,
  StudentProject,
  TestAttempt,
} from '../../types/campus';
import { CertificateCard } from '../CertificateCard';
import { CodingLab } from '../CodingLab';
import { DashboardShell, type SidebarNavItem } from './DashboardShell';
import { DashboardErrorView, DashboardLoadingView } from './DashboardStatusViews';

interface StudentDashboardData {
  student: Student;
  course: Course | null;
  group: Group | null;
  teacher: PublicTeacher | null;
  schedules: ScheduleItem[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  materials: LearningMaterial[];
  tests: OnlineTest[];
  testAttempts: TestAttempt[];
  projects: StudentProject[];
  certificates: CertificateRecord[];
  payments: PaymentRecord[];
  gamification: GamificationSummary;
  notifications: NotificationItem[];
  news: NewsArticle[];
}

interface StudentDashboardProps {
  user: AuthUser;
  onOpenAI: (prefillCode?: string) => void;
  onUserUpdated: (user: AuthUser) => void;
  onLogout?: () => void;
}

type StudentTab =
  | 'overview'
  | 'courses'
  | 'schedule'
  | 'grades'
  | 'attendance'
  | 'homework'
  | 'tests'
  | 'materials'
  | 'videos'
  | 'coding-lab'
  | 'projects'
  | 'gamification'
  | 'certificates'
  | 'notifications'
  | 'settings';

const DAY_ORDER: Record<ScheduleItem['dayOfWeek'], number> = {
  Dushanba: 1,
  Seshanba: 2,
  Chorshanba: 3,
  Payshanba: 4,
  Juma: 5,
  Shanba: 6,
};

const UZ_WEEKDAYS = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

function formatTimer(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  onOpenAI,
  onUserUpdated,
  onLogout,
}) => {
  const [tab, setTab] = useState<StudentTab>('overview');
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Profile & account settings state
  const [fullNameInput, setFullNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [birthInput, setBirthInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Progress toggle
  const [togglingModuleIdx, setTogglingModuleIdx] = useState<number | null>(null);

  // Homework submission state
  const [hwFilter, setHwFilter] = useState<'all' | 'pending' | 'submitted' | 'graded' | 'rework'>('all');
  const [submittingAsgId, setSubmittingAsgId] = useState<string | null>(null);
  const [submittingHomework, setSubmittingHomework] = useState(false);
  const [subText, setSubText] = useState('');
  const [subUrl, setSubUrl] = useState('');
  const [subAttachment, setSubAttachment] = useState('');

  // Materials & Video state
  const [matSearch, setMatSearch] = useState('');
  const [matFilter, setMatFilter] = useState<'all' | 'Hujjat' | 'Taqdimot' | 'Kod'>('all');
  const [readingMaterial, setReadingMaterial] = useState<LearningMaterial | null>(null);

  // Attendance & Grades filters
  const [attFilter, setAttFilter] = useState<'all' | AttendanceRecord['status']>('all');
  const [gradeSearch, setGradeSearch] = useState('');

  // Online tests runner & review state
  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [testAnswers, setTestAnswers] = useState<number[]>([]);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [testStartedAt, setTestStartedAt] = useState<number>(0);
  const [submittingTest, setSubmittingTest] = useState(false);
  const [reviewAttemptId, setReviewAttemptId] = useState<string | null>(null);
  const [unlockedSolutions, setUnlockedSolutions] = useState<Record<string, OnlineTest>>({});
  const autoSubmittedRef = useRef(false);

  // Notifications & direct message to teacher
  const [msgFilter, setMsgFilter] = useState<'all' | 'unread' | 'sent'>('all');
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Projects CRUD state
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projCat, setProjCat] = useState<ProjectCategory>('HTML');
  const [projImg, setProjImg] = useState('');
  const [projDemo, setProjDemo] = useState('');
  const [projPublic, setProjPublic] = useState(true);
  const [savingProject, setSavingProject] = useState(false);

  // Leaderboard toggle
  const [boardPeriod, setBoardPeriod] = useState<'weekly' | 'monthly'>('weekly');

  const showToast = (msg: string) => {
    setError(null);
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    try {
      const res = await apiRequest<StudentDashboardData>('/api/student/dashboard');
      setData(res);
      setFullNameInput(res.student.fullName || '');
      setPhoneInput(res.student.phone || '');
      setBirthInput(res.student.birthDate || '');
    } catch (err) {
      setErrorStatus(err instanceof ApiError ? err.status : null);
      setError(err instanceof Error ? err.message : "Ma'lumotlarni yuklashda xatolik.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, [user.id]);

  // Active exam countdown timer
  const activeTest = useMemo(
    () => data?.tests.find((t) => t.id === activeTestId) || null,
    [data?.tests, activeTestId],
  );

  const hasActiveTest = Boolean(activeTest);

  useEffect(() => {
    if (!activeTestId || !hasActiveTest) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [activeTestId, hasActiveTest]);

  useEffect(() => {
    if (!activeTestId || !activeTest || secondsLeft > 0) return;
    if (!autoSubmittedRef.current && !submittingTest) {
      autoSubmittedRef.current = true;
      void submitActiveTest(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTestId, activeTest, secondsLeft, submittingTest]);

  const startOnlineTest = (test: OnlineTest) => {
    autoSubmittedRef.current = false;
    setActiveTestId(test.id);
    setTestAnswers(new Array(test.questions.length).fill(-1));
    setCurrentQIdx(0);
    setSecondsLeft(Math.max(1, test.durationMinutes) * 60);
    setTestStartedAt(Date.now());
    setReviewAttemptId(null);
  };

  const submitActiveTest = async (isTimeout = false) => {
    if (!activeTest) return;
    if (!isTimeout && testAnswers.some((a) => a < 0)) {
      setError("Barcha savollarga javob belgilang yoki vaqt tugashini kuting.");
      return;
    }
    setSubmittingTest(true);
    setError(null);
    try {
      const elapsedSec = Math.max(1, Math.round((Date.now() - testStartedAt) / 1000));
      const res = await apiRequest<{ attempt: TestAttempt; testWithSolutions?: OnlineTest }>(
        `/api/student/tests/${activeTest.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({
            answers: testAnswers,
            durationSeconds: elapsedSec,
          }),
        },
      );
      if (res.testWithSolutions) {
        setUnlockedSolutions((prev) => ({
          ...prev,
          [activeTest.id]: res.testWithSolutions as OnlineTest,
        }));
      }
      setActiveTestId(null);
      setReviewAttemptId(res.attempt.id);
      showToast(
        `Imtihon yakunlandi! Natija: ${res.attempt.score}/${res.attempt.maxScore} (${res.attempt.percent}%)`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Testni topshirishda xatolik.');
    } finally {
      setSubmittingTest(false);
    }
  };

  const handleToggleModule = async (moduleIndex: number) => {
    setTogglingModuleIdx(moduleIndex);
    try {
      await apiRequest<{ student: Student }>('/api/student/progress/toggle-module', {
        method: 'POST',
        body: JSON.stringify({ moduleIndex }),
      });
      showToast('O‘quv moduli holati yangilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Progressni yangilashda xatolik.');
    } finally {
      setTogglingModuleIdx(null);
    }
  };

  const handleMarkMaterialComplete = async (materialId: string) => {
    try {
      await apiRequest(`/api/student/materials/${materialId}/complete`, { method: 'POST' });
      showToast('Material o‘rganilgan deb belgilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Materialni belgilashda xatolik.');
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bildirishnomani belgilashda xatolik.');
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      showToast('Barcha bildirishnomalar o‘qilgan deb belgilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bildirishnomalarni yangilashda xatolik.');
    }
  };

  const handleSendTeacherMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingMessage(true);
    try {
      await apiRequest('/api/student/message-teacher', {
        method: 'POST',
        body: JSON.stringify({ title: msgTitle, message: msgBody }),
      });
      setMsgTitle('');
      setMsgBody('');
      showToast('Xabaringiz guruh ustoziga yuborildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xabar yuborishda xatolik.');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSavingProfile(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const uploaded = await apiRequest<{ asset: { url: string } }>('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, dataBase64 }),
      });
      const updated = await apiRequest<{ student: Student; user: AuthUser }>('/api/student/profile', {
        method: 'PATCH',
        body: JSON.stringify({ avatarUrl: uploaded.asset.url }),
      });
      onUserUpdated(updated.user);
      showToast('Profil rasmi yangilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rasmni saqlashda xatolik.');
    } finally {
      e.target.value = '';
      setSavingProfile(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await apiRequest<{ student: Student; user: AuthUser }>('/api/student/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: fullNameInput,
          phone: phoneInput,
          birthDate: birthInput,
        }),
      });
      onUserUpdated(updated.user);
      showToast('Profil maʼlumotlari saqlandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlashda xatolik.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      setError('Yangi parol va tasdiqlash paroli mos kelmadi.');
      return;
    }
    if (newPwd.length < 6) {
      setError("Yangi parol kamida 6 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    setSavingPassword(true);
    try {
      await apiRequest('/api/student/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword: currentPwd, newPassword: newPwd }),
      });
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      showToast('Hisob paroli muvaffaqiyatli yangilandi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parolni yangilashda xatolik.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSubmissionFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiRequest<{ asset: { url: string } }>('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, dataBase64 }),
      });
      setSubAttachment(res.asset.url);
      showToast('Vazifa fayli yuklandi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fayl yuklashda xatolik.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingAsgId) return;
    setSubmittingHomework(true);
    try {
      await apiRequest('/api/student/submissions', {
        method: 'POST',
        body: JSON.stringify({
          assignmentId: submittingAsgId,
          contentText: subText,
          projectUrl: subUrl,
          attachmentUrl: subAttachment,
        }),
      });
      setSubmittingAsgId(null);
      setSubText('');
      setSubUrl('');
      setSubAttachment('');
      showToast('Uy vazifasi muvaffaqiyatli topshirildi!');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Topshirishda xatolik.');
    } finally {
      setSubmittingHomework(false);
    }
  };

  const handleProjectImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiRequest<{ asset: { url: string } }>('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, dataBase64 }),
      });
      setProjImg(res.asset.url);
      showToast('Loyiha rasmi yuklandi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rasm yuklashda xatolik.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProject(true);
    try {
      const payload = {
        title: projTitle,
        description: projDesc,
        category: projCat,
        imageUrl: projImg,
        demoUrl: projDemo,
        isPublic: projPublic,
      };
      if (editingProjId) {
        await apiRequest(`/api/student/projects/${editingProjId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Loyiha yangilandi.');
      } else {
        await apiRequest('/api/student/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Yangi loyiha qo‘shildi!');
      }
      setEditingProjId(null);
      setProjTitle('');
      setProjDesc('');
      setProjImg('');
      setProjDemo('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Loyiha saqlashda xatolik.');
    } finally {
      setSavingProject(false);
    }
  };

  if (loading && !data) {
    return <DashboardLoadingView message="Talaba kabineti yuklanmoqda..." />;
  }

  if (error && !data) {
    return (
      <DashboardErrorView
        panelName="Talaba kabineti"
        error={error}
        errorStatus={errorStatus}
        onRetry={loadData}
        onLogout={onLogout}
      />
    );
  }

  if (!data) return null;

  const {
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
    tests = [],
    testAttempts = [],
    projects,
    certificates,
    payments,
    gamification,
    notifications,
    news,
  } = data;

  const presentCount = attendance.filter((a) => a.status === 'Kelgan').length;
  const lateCount = attendance.filter((a) => a.status === 'Kechikkan').length;
  const absentCount = attendance.filter((a) => a.status === 'Kelmagan').length;
  const attendedCount = presentCount + lateCount;
  const attendancePercent =
    attendance.length > 0 ? Math.round((attendedCount / attendance.length) * 100) : 0;

  const avgGrade =
    grades.length > 0
      ? Math.round(
          grades.reduce((sum, g) => sum + (g.maxScore > 0 ? (g.score / g.maxScore) * 100 : 0), 0) /
            grades.length,
        )
      : 0;

  const unreadCount = notifications.filter(
    (n) => n.senderUserId !== user.id && !n.isReadBy.includes(user.id),
  ).length;
  const activePendingTestsCount = tests.filter((t) => {
    if (t.status !== 'Faol') return false;
    const used = testAttempts.filter((a) => a.testId === t.id).length;
    return used === 0;
  }).length;

  const videoMaterials = materials.filter((m) => m.type === 'Video');
  const docMaterials = materials.filter((m) => m.type !== 'Video');
  const completedMatSet = new Set(student.completedMaterialIds || []);
  const completedModulesSet = new Set(student.completedModules || []);

  const orderedSchedules = [...schedules].sort(
    (a, b) =>
      (DAY_ORDER[a.dayOfWeek] || 99) - (DAY_ORDER[b.dayOfWeek] || 99) ||
      a.startTime.localeCompare(b.startTime),
  );
  const todayUz = UZ_WEEKDAYS[new Date().getDay()] || '';

  const filteredAssignments = assignments.filter((asg) => {
    const sub = submissions.find((s) => s.assignmentId === asg.id);
    if (hwFilter === 'all') return true;
    if (hwFilter === 'pending') return !sub;
    if (hwFilter === 'submitted') return sub?.status === 'Topshirildi';
    if (hwFilter === 'graded') return sub?.status === 'Baholandi';
    if (hwFilter === 'rework') return sub?.status === 'Qayta ishlash';
    return true;
  });

  const filteredDocs = docMaterials.filter((m) => {
    const matchType = matFilter === 'all' || m.type === matFilter;
    const q = matSearch.trim().toLowerCase();
    const matchQuery =
      !q || m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    return matchType && matchQuery;
  });

  const filteredVideos = videoMaterials.filter((v) => {
    const q = matSearch.trim().toLowerCase();
    return !q || v.title.toLowerCase().includes(q) || v.description.toLowerCase().includes(q);
  });

  const filteredAttendance = attendance.filter(
    (a) => attFilter === 'all' || a.status === attFilter,
  );

  const filteredGrades = grades.filter((g) => {
    const q = gradeSearch.trim().toLowerCase();
    return !q || g.title.toLowerCase().includes(q) || g.comment.toLowerCase().includes(q);
  });

  const filteredNotifications = notifications.filter((n) => {
    if (msgFilter === 'sent') return n.senderUserId === user.id;
    if (msgFilter === 'unread') {
      return n.senderUserId !== user.id && !n.isReadBy.includes(user.id);
    }
    return true;
  });

  const navItems: SidebarNavItem<StudentTab>[] = [
    { id: 'overview', label: 'Umumiy kabinet', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'courses', label: 'Kurs va Progress', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'schedule', label: 'Shaxsiy jadval', icon: <Calendar className="h-4 w-4" /> },
    {
      id: 'tests',
      label: 'Testlar va Imtihonlar',
      icon: <ClipboardCheck className="h-4 w-4" />,
      badge: activePendingTestsCount,
    },
    {
      id: 'homework',
      label: 'Uy vazifalari',
      icon: <ClipboardList className="h-4 w-4" />,
      badge: assignments.filter((a) => !submissions.some((s) => s.assignmentId === a.id)).length,
    },
    { id: 'grades', label: 'Baholar', icon: <Award className="h-4 w-4" /> },
    { id: 'attendance', label: 'Davomat tarixi', icon: <CheckCircle2 className="h-4 w-4" /> },
    { id: 'materials', label: 'O‘quv materiallari', icon: <FileText className="h-4 w-4" /> },
    { id: 'videos', label: 'Video darslar', icon: <PlayCircle className="h-4 w-4" /> },
    { id: 'coding-lab', label: 'CAMPUS Coding Lab', icon: <Code2 className="h-4 w-4" /> },
    { id: 'projects', label: 'Mening loyihalarim', icon: <FolderGit2 className="h-4 w-4" /> },
    { id: 'gamification', label: 'Reyting va Yutuqlar', icon: <Trophy className="h-4 w-4" /> },
    { id: 'certificates', label: 'Sertifikatlar', icon: <Award className="h-4 w-4" /> },
    {
      id: 'notifications',
      label: 'Xabarlar va To‘lov',
      icon: <Bell className="h-4 w-4" />,
      badge: unreadCount,
    },
    { id: 'settings', label: 'Profil va Sozlamalar', icon: <Settings className="h-4 w-4" /> },
  ];

  const gradeChartData = grades
    .slice(0, 8)
    .reverse()
    .map((g) => ({
      name: g.title.slice(0, 16),
      ball: g.maxScore > 0 ? Math.round((g.score / g.maxScore) * 100) : 0,
    }));

  const leaderboardList =
    boardPeriod === 'weekly'
      ? gamification.weeklyLeaderboard
      : gamification.monthlyLeaderboard;

  const passedTestsCount = testAttempts.filter((a) => a.passed).length;

  return (
    <DashboardShell
      portalTitle={student.fullName}
      portalSubtitle={`Talaba Portali · ${course?.title || 'Kurs'} · Guruh: ${group?.name || '—'}`}
      userName={student.fullName}
      userMeta={`${student.studentCode} · Daraja ${gamification.level} (${gamification.xp} XP)`}
      avatarUrl={student.avatarUrl}
      navItems={navItems}
      activeId={tab}
      onSelect={setTab}
      headerActions={
        <>
          <button
            type="button"
            onClick={() => setTab('tests')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-white hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
          >
            <ClipboardCheck className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
            Onlayn testlar
          </button>
          <button
            type="button"
            onClick={() => setTab('coding-lab')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#00E5FF]/40 bg-white dark:bg-[#071329] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-[#00E5FF] hover:border-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
          >
            <Code2 className="h-4 w-4" />
            Coding Lab
          </button>
          <button
            type="button"
            onClick={() => onOpenAI()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors whitespace-nowrap shrink-0"
          >
            <Bot className="h-4 w-4" />
            CAMPUS AI Ustoz
          </button>
        </>
      }
    >
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded p-1 hover:bg-red-500/15"
            aria-label="Xabarni yopish"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 dark:border-[#00E5FF]/40 bg-emerald-50 dark:bg-[#071329] p-3.5 text-xs text-emerald-700 dark:text-[#00E5FF]">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 hover:bg-[#00E5FF]/10"
            aria-label="Bildirishnomani yopish"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-6 transition-opacity duration-200">
          <div className="rounded-2xl border border-[#1677FF]/35 bg-gradient-to-r from-[#071329] via-[#0B1F42] to-[#071329] p-5 sm:p-6 text-white shadow-[0_0_30px_-12px_rgba(0,229,255,0.3)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00E5FF]">
              O‘quvchi kabineti
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Xush kelibsiz, {student.fullName}!
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
              {course
                ? `${course.title} kursi · ${group ? `${group.name} guruhi` : 'Guruh hali biriktirilmagan'}`
                : 'Kurs va guruhingiz administrator tomonidan biriktirilgach, dars jadvali, vazifalar va testlar shu yerda ko‘rinadi.'}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5 cyber-glow-border">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Kurs progressi</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-[#00E5FF] tabular-nums">
                {student.progressPercent}%
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#050B18]">
                <div
                  className="h-full rounded-full bg-[#1677FF] transition-all duration-300"
                  style={{ width: `${student.progressPercent}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500 tabular-nums">
                {completedModulesSet.size} / {course?.curriculum.length || 0} modul yakunlandi
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Davomat</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {attendancePercent}%
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {attendedCount} / {attendance.length} darsda qatnashgan
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">O‘rtacha baho</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {avgGrade}%
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {grades.length} ta baho · {passedTestsCount} test o‘tgan
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">XP & Reyting</p>
              <p className="mt-2 font-mono text-2xl font-bold text-[#1677FF] dark:text-[#00E5FF] tabular-nums">
                {gamification.xp} XP
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                Daraja {gamification.level} · #{gamification.rank}-o‘rin
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Upcoming Lessons */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Yaqinlashayotgan darslar
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('schedule')}
                  className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                >
                  To‘liq jadval
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {orderedSchedules.length === 0 ? (
                  <p className="text-xs text-slate-500">Dars jadvali hali kiritilmagan.</p>
                ) : (
                  orderedSchedules.slice(0, 4).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                          {s.dayOfWeek} · <span className="font-mono">{s.startTime}–{s.endTime}</span>
                        </p>
                        <p className="mt-0.5 font-medium text-slate-900 dark:text-white">{s.topic}</p>
                      </div>
                      <span className="font-mono text-slate-500 shrink-0">{s.room}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Upcoming Assignments & Online Tests */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Vazifalar va Onlayn testlar
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('homework')}
                  className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                >
                  Barchasi
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {tests
                  .filter((t) => t.status === 'Faol')
                  .slice(0, 2)
                  .map((t) => {
                    const lastAttempt = testAttempts.find((a) => a.testId === t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab('tests')}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#00E5FF]/30 bg-slate-50 dark:bg-[#050B18] p-3.5 text-left text-xs hover:border-[#00E5FF] transition-colors"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            Test: {t.title}
                          </p>
                          <p className="mt-0.5 text-slate-500 font-mono">
                            {t.questions.length} savol · {t.durationMinutes} daqiqa
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF] shrink-0">
                          {lastAttempt ? `${lastAttempt.percent}%` : 'Topshirish'}
                        </span>
                      </button>
                    );
                  })}
                {assignments.length === 0 && tests.length === 0 ? (
                  <p className="text-xs text-slate-500">Hozircha topshiriqlar va testlar yo‘q.</p>
                ) : (
                  assignments.slice(0, 3).map((asg) => {
                    const sub = submissions.find((s) => s.assignmentId === asg.id);
                    return (
                      <div
                        key={asg.id}
                        className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {asg.title}
                          </span>
                          <span
                            className={`font-semibold shrink-0 ${
                              sub
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {sub ? sub.status : `Muddat: ${asg.dueDate}`}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* News */}
          {news.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Akademiya yangiliklari
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {news.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4"
                  >
                    <p className="text-[11px] text-[#1677FF] dark:text-[#00E5FF]">
                      {item.category} · <span className="font-mono">{item.publishedAt}</span>
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {item.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'courses' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/30 bg-white dark:bg-[#071329] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                  Biriktirilgan yo‘nalish {course ? `· ${course.level} · ${course.duration}` : ''}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {course?.title || 'Kurs biriktirilmagan'}
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                  {course?.description || 'Kurs tafsilotlari administrator tomonidan biriktiriladi.'}
                </p>
              </div>
              <div className="rounded-xl border border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] px-4 py-3 text-right">
                <p className="text-[11px] text-slate-500">Umumiy progress</p>
                <p className="font-mono text-2xl font-bold text-[#1677FF] dark:text-[#00E5FF] tabular-nums">
                  {student.progressPercent}%
                </p>
              </div>
            </div>

            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#050B18]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1677FF] to-[#00E5FF] transition-all duration-300"
                style={{ width: `${student.progressPercent}%` }}
              />
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4">
                <p className="text-slate-500">Guruh va Xona</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {group ? `${group.name} · ${group.room}` : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4">
                <p className="text-slate-500">Dars jadvali</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {group?.scheduleSummary || '—'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4">
                <p className="text-slate-500">Mentor</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {teacher ? `${teacher.fullName} (${teacher.specialization})` : '—'}
                </p>
              </div>
            </div>

            {course && course.curriculum.length > 0 && (
              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    O‘quv dasturi va Modullar progressi
                  </h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {completedModulesSet.size} / {course.curriculum.length} bajarildi
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  O‘zlashtirgan modulingizni belgilang — progress ko‘rsatkichi avtomatik saqlanadi.
                </p>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 text-xs">
                  {course.curriculum.map((mod, idx) => {
                    const done = completedModulesSet.has(idx);
                    const busy = togglingModuleIdx === idx;
                    return (
                      <li key={idx}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleModule(idx)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                            done
                              ? 'border-emerald-500/45 bg-emerald-50/70 dark:bg-emerald-950/25 text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] text-slate-700 dark:text-slate-300 hover:border-[#00E5FF]'
                          }`}
                        >
                          <span>
                            <span className="font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF] mr-2">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            {mod}
                          </span>
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                              done
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {done && <Check className="h-3.5 w-3.5" />}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {course && course.outcomes.length > 0 && (
              <div className="mt-6 border-t border-slate-200 dark:border-[#1677FF]/20 pt-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Kurs yakunida ega bo‘ladigan ko‘nikmalar
                </h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-3 text-xs text-slate-600 dark:text-slate-300">
                  {course.outcomes.map((out, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] p-3"
                    >
                      {out}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'schedule' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Shaxsiy haftalik dars jadvali
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Guruh: {group?.name || '—'} · Ustoz: {teacher?.fullName || '—'} · Bugun: {todayUz}
                </p>
              </div>
            </div>

            {orderedSchedules.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">Dars jadvali hali kiritilmagan.</p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {orderedSchedules.map((sch) => {
                  const isToday = sch.dayOfWeek === todayUz;
                  return (
                    <div
                      key={sch.id}
                      className={`rounded-2xl border p-5 transition-colors ${
                        isToday
                          ? 'border-[#00E5FF] bg-blue-50/50 dark:bg-[#050B18] cyber-glow-border'
                          : 'border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                          {sch.dayOfWeek} {isToday ? '· Bugun' : ''}
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {sch.startTime} – {sch.endTime}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                        {sch.topic}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">Xona: {sch.room}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'tests' && (
        <div className="space-y-6">
          {/* Active Timed Exam Runner */}
          {activeTest ? (
            <div className="rounded-2xl border border-[#00E5FF]/50 bg-white dark:bg-[#071329] p-6 space-y-6 cyber-glow-border">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1677FF]/25 pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                    Faol onlayn imtihon · Savol {currentQIdx + 1} / {activeTest.questions.length}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {activeTest.title}
                  </h2>
                </div>
                <div
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 font-mono text-base font-bold tabular-nums ${
                    secondsLeft <= 60
                      ? 'border-red-500/50 bg-red-500/10 text-red-500'
                      : 'border-[#00E5FF]/40 bg-slate-50 dark:bg-[#050B18] text-[#1677FF] dark:text-[#00E5FF]'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {formatTimer(secondsLeft)}
                </div>
              </div>

              {/* Question navigator */}
              <div className="flex flex-wrap gap-2">
                {activeTest.questions.map((q, idx) => {
                  const answered = testAnswers[idx] >= 0;
                  const current = idx === currentQIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentQIdx(idx)}
                      className={`h-9 w-9 rounded-lg font-mono text-xs font-bold transition-colors ${
                        current
                          ? 'bg-[#1677FF] text-white'
                          : answered
                            ? 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {activeTest.questions[currentQIdx] && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {currentQIdx + 1}. {activeTest.questions[currentQIdx].prompt}
                    </h3>
                    <span className="font-mono text-xs text-slate-500 shrink-0 tabular-nums">
                      {activeTest.questions[currentQIdx].points} ball
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {activeTest.questions[currentQIdx].options.map((opt, oIdx) => {
                      const selected = testAnswers[currentQIdx] === oIdx;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setTestAnswers((prev) => {
                              const next = [...prev];
                              next[currentQIdx] = oIdx;
                              return next;
                            })
                          }
                          className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition-all ${
                            selected
                              ? 'border-[#00E5FF] bg-[#1677FF]/15 text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] text-slate-700 dark:text-slate-300 hover:border-[#1677FF]'
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold ${
                              selected
                                ? 'border-[#00E5FF] bg-[#1677FF] text-white'
                                : 'border-slate-400 text-slate-500'
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-[#1677FF]/25 pt-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={currentQIdx === 0}
                    onClick={() => setCurrentQIdx((p) => Math.max(0, p - 1))}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    Oldingi
                  </button>
                  <button
                    type="button"
                    disabled={currentQIdx >= activeTest.questions.length - 1}
                    onClick={() =>
                      setCurrentQIdx((p) => Math.min(activeTest.questions.length - 1, p + 1))
                    }
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-4 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    Keyingi
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTestId(null)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
                  >
                    Chiqish
                  </button>
                  <button
                    type="button"
                    disabled={submittingTest}
                    onClick={() => submitActiveTest(false)}
                    className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {submittingTest ? 'Tekshirilmoqda...' : 'Testni yakunlash'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
                  <p className="text-xs text-slate-500">Mavjud testlar</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-[#00E5FF] tabular-nums">
                    {tests.filter((t) => t.status === 'Faol').length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
                  <p className="text-xs text-slate-500">Topshirilgan urinishlar</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {testAttempts.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
                  <p className="text-xs text-slate-500">O‘rtacha test natijasi</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#1677FF] dark:text-[#00E5FF] tabular-nums">
                    {testAttempts.length > 0
                      ? `${Math.round(
                          testAttempts.reduce((acc, a) => acc + a.percent, 0) / testAttempts.length,
                        )}%`
                      : '—'}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
                  <p className="text-xs text-slate-500">Muvaffaqiyatli imtihonlar</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-500 tabular-nums">
                    {passedTestsCount}
                  </p>
                </div>
              </div>

              {/* Test List */}
              <div className="space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Guruh onlayn testlari
                </h2>
                {tests.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 text-sm text-slate-500">
                    Hozircha guruhingiz uchun onlayn testlar joylanmagan.
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {tests.map((test) => {
                      const attempts = testAttempts.filter((a) => a.testId === test.id);
                      const bestAttempt = attempts.reduce<TestAttempt | null>(
                        (best, cur) => (!best || cur.percent > best.percent ? cur : best),
                        null,
                      );
                      const canTake = test.status === 'Faol' && attempts.length < test.maxAttempts;
                      return (
                        <div
                          key={test.id}
                          className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 flex flex-col justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span
                                className={`font-semibold ${
                                  test.status === 'Faol'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-500'
                                }`}
                              >
                                {test.status}
                              </span>
                              <span className="font-mono text-slate-500 tabular-nums">
                                {test.questions.length} savol · {test.durationMinutes} daqiqa
                              </span>
                            </div>
                            <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                              {test.title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                              {test.description || 'Onlayn nazorat testi'}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 font-mono tabular-nums">
                              <span>O‘tish bali: {test.passingScorePercent}%</span>
                              <span>
                                Urinish: {attempts.length} / {test.maxAttempts}
                              </span>
                              {bestAttempt && (
                                <span className="text-[#1677FF] dark:text-[#00E5FF] font-semibold">
                                  Eng yaxshi: {bestAttempt.percent}%
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {canTake ? (
                              <button
                                type="button"
                                onClick={() => startOnlineTest(test)}
                                className="rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors"
                              >
                                {attempts.length > 0 ? 'Qayta topshirish' : 'Testni boshlash'}
                              </button>
                            ) : (
                              <span className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-500">
                                {test.status === 'Yopiq' ? 'Test yopilgan' : 'Urinishlar tugagan'}
                              </span>
                            )}
                            {attempts[0] && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReviewAttemptId((prev) =>
                                    prev === attempts[0].id ? null : attempts[0].id,
                                  )
                                }
                                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-[#00E5FF]"
                              >
                                Natija tahlili
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Attempt History & Solution Review */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329]">
                <div className="border-b border-slate-200 dark:border-[#1677FF]/25 px-6 py-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Imtihon natijalari tarixi
                  </h2>
                </div>
                {testAttempts.length === 0 ? (
                  <p className="p-6 text-sm text-slate-500">Hali onlayn test topshirmagansiz.</p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-[#1677FF]/20">
                    {testAttempts.map((att) => {
                      const baseTest = tests.find((t) => t.id === att.testId);
                      const resolvedTest = unlockedSolutions[att.testId] || baseTest;
                      const isExpanded = reviewAttemptId === att.id;
                      const hasSolutions = Boolean(
                        resolvedTest?.questions.some((q) => typeof q.correctIndex === 'number'),
                      );
                      return (
                        <div key={att.id} className="p-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {resolvedTest?.title || 'Onlayn test'}
                              </p>
                              <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                                {att.submittedAt.slice(0, 16).replace('T', ' ')} · Sarflangan vaqt:{' '}
                                {formatTimer(att.durationSeconds)}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span
                                className={`text-xs font-bold ${
                                  att.passed ? 'text-emerald-500' : 'text-amber-500'
                                }`}
                              >
                                {att.passed ? 'O‘tdi' : 'Qayta topshirish kerak'}
                              </span>
                              <span className="font-mono font-bold text-[#1677FF] dark:text-[#00E5FF] tabular-nums">
                                {att.score}/{att.maxScore} ({att.percent}%)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setReviewAttemptId(isExpanded ? null : att.id)
                                }
                                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-1.5 text-xs font-semibold"
                              >
                                {isExpanded ? 'Yopish' : 'Tahlil'}
                              </button>
                            </div>
                          </div>

                          {isExpanded && resolvedTest && (
                            <div className="space-y-2.5 border-t border-slate-200 dark:border-[#1677FF]/20 pt-3 text-xs">
                              {!hasSolutions && (
                                <p className="text-slate-500">
                                  To‘g‘ri javoblar barcha urinishlar tugagach yoki test yopilgandan so‘ng ko‘rsatiladi.
                                </p>
                              )}
                              {resolvedTest.questions.map((q, qIdx) => {
                                const chosen = att.answers[qIdx];
                                const correctIdx = q.correctIndex;
                                const isRight =
                                  typeof correctIdx === 'number' && chosen === correctIdx;
                                return (
                                  <div
                                    key={q.id}
                                    className="rounded-xl border border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] p-3.5 space-y-1"
                                  >
                                    <p className="font-semibold text-slate-900 dark:text-white">
                                      {qIdx + 1}. {q.prompt}
                                    </p>
                                    <p className="text-slate-600 dark:text-slate-300">
                                      Sizning javobingiz:{' '}
                                      <span
                                        className={
                                          typeof correctIdx === 'number'
                                            ? isRight
                                              ? 'font-semibold text-emerald-500'
                                              : 'font-semibold text-red-500'
                                            : 'font-semibold text-[#00E5FF]'
                                        }
                                      >
                                        {chosen >= 0 && q.options[chosen]
                                          ? q.options[chosen]
                                          : 'Belgilanmagan'}
                                      </span>
                                    </p>
                                    {typeof correctIdx === 'number' && (
                                      <>
                                        <p className="text-emerald-600 dark:text-emerald-400">
                                          To‘g‘ri javob: {q.options[correctIdx]}
                                        </p>
                                        {q.explanation && (
                                          <p className="text-slate-500">Izoh: {q.explanation}</p>
                                        )}
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'grades' && (
        <div className="space-y-6">
          {gradeChartData.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                O‘zlashtirish dinamikasi (%)
              </h2>
              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gradeChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071329',
                        borderColor: 'rgba(0, 229, 255, 0.35)',
                        borderRadius: '0.75rem',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="ball" fill="#1677FF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-[#1677FF]/25 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Mening baholarim</h2>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={gradeSearch}
                  onChange={(e) => setGradeSearch(e.target.value)}
                  placeholder="Bahoni qidirish..."
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-slate-50 dark:bg-[#050B18] pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
            </div>
            {filteredGrades.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">Mos baholar topilmadi.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] text-xs text-slate-500">
                    <tr>
                      <th className="px-6 py-3 font-medium">Mavzu / Nazorat</th>
                      <th className="px-6 py-3 font-medium">Sana</th>
                      <th className="px-6 py-3 font-medium text-right">Ball</th>
                      <th className="px-6 py-3 font-medium">Ustoz izohi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#1677FF]/15">
                    {filteredGrades.map((g) => (
                      <tr key={g.id}>
                        <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">
                          {g.title}
                        </td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-500 tabular-nums">
                          {g.date}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono font-bold text-[#1677FF] dark:text-[#00E5FF] tabular-nums">
                          {g.score} / {g.maxScore}
                        </td>
                        <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">
                          {g.comment || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-4">
              <p className="text-xs text-slate-500">Umumiy qatnashish</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#1677FF] dark:text-[#00E5FF] tabular-nums">
                {attendancePercent}%
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-4">
              <p className="text-xs text-slate-500">Kelgan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-500 tabular-nums">
                {presentCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-4">
              <p className="text-xs text-slate-500">Kechikkan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-500 tabular-nums">
                {lateCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-4">
              <p className="text-xs text-slate-500">Kelmagan</p>
              <p className="mt-1 font-mono text-2xl font-bold text-red-500 tabular-nums">
                {absentCount}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-[#1677FF]/25 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Davomat tarixi</h2>
              <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 dark:bg-[#050B18] p-1">
                {(['all', 'Kelgan', 'Kechikkan', 'Kelmagan'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setAttFilter(status)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      attFilter === status
                        ? 'bg-[#1677FF] text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {status === 'all' ? 'Barchasi' : status}
                  </button>
                ))}
              </div>
            </div>
            {filteredAttendance.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">Davomat qaydnomalari mavjud emas.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] text-xs text-slate-500">
                    <tr>
                      <th className="px-6 py-3 font-medium">Sana</th>
                      <th className="px-6 py-3 font-medium">Holat</th>
                      <th className="px-6 py-3 font-medium">Izoh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-[#1677FF]/15">
                    {filteredAttendance.map((a) => (
                      <tr key={a.id}>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                          {a.date}
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`text-xs font-semibold ${
                              a.status === 'Kelgan'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : a.status === 'Kechikkan'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {a.status}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">
                          {a.note || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'homework' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Uy vazifalari va topshiriqlar
            </h2>
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 dark:bg-[#071329] p-1 border border-slate-200 dark:border-[#1677FF]/25">
              {(
                [
                  { id: 'all', label: 'Barchasi' },
                  { id: 'pending', label: 'Topshirilmagan' },
                  { id: 'submitted', label: 'Tekshirilmoqda' },
                  { id: 'graded', label: 'Baholandi' },
                  { id: 'rework', label: 'Qayta ishlash' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setHwFilter(f.id)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    hwFilter === f.id
                      ? 'bg-[#1677FF] text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAssignments.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 text-sm text-slate-500">
              Ushbu bo‘limda uy vazifalari topilmadi.
            </div>
          ) : (
            filteredAssignments.map((asg) => {
              const sub = submissions.find((s) => s.assignmentId === asg.id);
              const isOpen = submittingAsgId === asg.id;
              const safeAsgAttachment = sanitizeUrl(asg.attachmentUrl);
              return (
                <div
                  key={asg.id}
                  className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {asg.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {asg.description}
                      </p>
                      {safeAsgAttachment && (
                        <a
                          href={safeAsgAttachment}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-block text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] underline"
                        >
                          Ustoz biriktirgan faylni ochish
                        </a>
                      )}
                    </div>
                    <div className="text-right space-y-1">
                      <span className="block font-mono text-xs text-amber-600 dark:text-amber-400 tabular-nums">
                        Muddat: {asg.dueDate} · Maks: {asg.maxScore} ball
                      </span>
                      {sub && (
                        <span className="inline-block font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {sub.status}
                          {typeof sub.score === 'number' ? ` · ${sub.score}/${asg.maxScore}` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {sub && (
                    <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-xs space-y-1">
                      <p className="font-semibold text-slate-700 dark:text-[#00E5FF]">
                        Sizning javobingiz ({sub.submittedAt.slice(0, 10)}):
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">{sub.contentText}</p>
                      <div className="flex flex-wrap gap-3">
                        {sanitizeUrl(sub.projectUrl) && (
                          <a
                            href={sanitizeUrl(sub.projectUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1677FF] dark:text-[#00E5FF] underline"
                          >
                            Havola: {sub.projectUrl}
                          </a>
                        )}
                        {sanitizeUrl(sub.attachmentUrl) && (
                          <a
                            href={sanitizeUrl(sub.attachmentUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1677FF] dark:text-[#00E5FF] underline"
                          >
                            Yuklangan fayl
                          </a>
                        )}
                      </div>
                      {sub.feedback && (
                        <p className="pt-1 text-emerald-600 dark:text-emerald-400">
                          Ustoz izohi: {sub.feedback}
                        </p>
                      )}
                    </div>
                  )}

                  {!isOpen ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittingAsgId(asg.id);
                        setSubText(sub?.contentText || '');
                        setSubUrl(sub?.projectUrl || '');
                        setSubAttachment(sub?.attachmentUrl || '');
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sub ? 'Javobni yangilash' : 'Vazifani topshirish'}
                    </button>
                  ) : (
                    <form
                      onSubmit={handleSubmitHomework}
                      className="space-y-3 rounded-xl border border-[#1677FF]/35 bg-slate-50 dark:bg-[#050B18] p-4"
                    >
                      <textarea
                        rows={3}
                        required
                        value={subText}
                        onChange={(e) => setSubText(e.target.value)}
                        placeholder="Vazifa yechimi yoki izohingizni yozing..."
                        className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-3 py-2 text-xs"
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="url"
                          value={subUrl}
                          onChange={(e) => setSubUrl(e.target.value)}
                          placeholder="GitHub / Figma / Demo havola (ixtiyoriy)"
                          className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-3 py-2 text-xs"
                        />
                        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-3 py-2 text-xs font-medium">
                          <Upload className="h-3.5 w-3.5" />
                          {subAttachment ? 'Fayl biriktirildi' : 'Fayl yuklash (PDF/Rasm)'}
                          <input type="file" onChange={handleSubmissionFile} className="hidden" />
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={submittingHomework}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {submittingHomework ? 'Yuborilmoqda...' : 'Yuborish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSubmittingAsgId(null)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
                        >
                          Bekor qilish
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'materials' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 dark:bg-[#071329] p-1 border border-slate-200 dark:border-[#1677FF]/25">
              {(['all', 'Hujjat', 'Taqdimot', 'Kod'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setMatFilter(f)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    matFilter === f ? 'bg-[#1677FF] text-white' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f === 'all' ? 'Barchasi' : f}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={matSearch}
                onChange={(e) => setMatSearch(e.target.value)}
                placeholder="Material qidirish..."
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#071329] pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {filteredDocs.length === 0 ? (
              <p className="text-sm text-slate-500">Hujjat va materiallar topilmadi.</p>
            ) : (
              filteredDocs.map((mat) => {
                const safeMatUrl = sanitizeUrl(mat.url, '');
                const isExternalOrUpload = safeMatUrl && !safeMatUrl.startsWith('#');
                const isCompleted = completedMatSet.has(mat.id);
                return (
                  <div
                    key={mat.id}
                    className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                          {mat.type}
                        </span>
                        <span
                          className={`font-mono text-[11px] ${
                            isCompleted ? 'text-emerald-500' : 'text-slate-400'
                          }`}
                        >
                          {isCompleted ? 'O‘rganildi' : mat.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {mat.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{mat.description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isExternalOrUpload ? (
                        <a
                          href={safeMatUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => void handleMarkMaterialComplete(mat.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1677FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Ochish
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setReadingMaterial(mat)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1677FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Qo‘llanmani o‘qish
                        </button>
                      )}
                      {!isCompleted && (
                        <button
                          type="button"
                          onClick={() => handleMarkMaterialComplete(mat.id)}
                          className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-1.5 text-xs font-semibold hover:border-[#00E5FF]"
                        >
                          O‘qildi belgilash
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'videos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Video darslar ({filteredVideos.length})
            </h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={matSearch}
                onChange={(e) => setMatSearch(e.target.value)}
                placeholder="Video dars qidirish..."
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#071329] pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {filteredVideos.length === 0 ? (
              <p className="text-sm text-slate-500">Hozircha video darslar joylanmagan.</p>
            ) : (
              filteredVideos.map((vid) => {
                const safeVidUrl = sanitizeUrl(vid.url, '');
                const isUploadedVideo =
                  safeVidUrl.startsWith('/uploads/') ||
                  safeVidUrl.endsWith('.mp4') ||
                  safeVidUrl.endsWith('.webm');
                const isExternal = safeVidUrl && !safeVidUrl.startsWith('#');
                const isCompleted = completedMatSet.has(vid.id);
                return (
                  <div
                    key={vid.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329]"
                  >
                    {isUploadedVideo ? (
                      <video
                        src={safeVidUrl}
                        controls
                        onPlay={() => {
                          if (!isCompleted) void handleMarkMaterialComplete(vid.id);
                        }}
                        className="aspect-video w-full bg-black"
                      />
                    ) : (
                      <div className="flex aspect-video flex-col items-center justify-center bg-[#050B18] p-6 text-center text-white">
                        <PlayCircle className="h-12 w-12 text-[#00E5FF]" />
                        <p className="mt-2 text-xs text-slate-300">
                          {isExternal ? 'Video dars havolasi' : 'Dars konspekti va ko‘rsatmalari'}
                        </p>
                        {isExternal ? (
                          <a
                            href={safeVidUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => void handleMarkMaterialComplete(vid.id)}
                            className="mt-3 rounded-lg bg-[#1677FF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
                          >
                            Videoni ko‘rish
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReadingMaterial(vid)}
                            className="mt-3 rounded-lg bg-[#1677FF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
                          >
                            Dars mazmunini ochish
                          </button>
                        )}
                      </div>
                    )}
                    <div className="p-5">
                      <div className="flex items-center justify-between text-xs text-[#1677FF] dark:text-[#00E5FF]">
                        <span>
                          Video dars {isCompleted ? '· Ko‘rildi' : ''}
                        </span>
                        {vid.durationLabel && <span className="font-mono">{vid.durationLabel}</span>}
                      </div>
                      <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                        {vid.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {vid.description}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'coding-lab' && (
        <CodingLab
          canSaveToPortfolio
          onSavedProject={loadData}
          onAskAIHelp={(codeSummary) => onOpenAI(codeSummary)}
        />
      )}

      {tab === 'projects' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSaveProject}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingProjId ? 'Loyihani tahrirlash' : 'Yangi loyiha joylash'}
              </h2>
              {editingProjId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProjId(null);
                    setProjTitle('');
                    setProjDesc('');
                    setProjImg('');
                    setProjDemo('');
                  }}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Bekor
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              placeholder="Loyiha nomi"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
            />
            <select
              value={projCat}
              onChange={(e) => setProjCat(e.target.value as ProjectCategory)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
            >
              {(['HTML', 'CSS', 'JavaScript', 'AI', 'Robotics', 'Graphic Design'] as const).map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ),
              )}
            </select>
            <textarea
              rows={3}
              required
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="Loyiha tavsifi..."
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={projDemo}
              onChange={(e) => setProjDemo(e.target.value)}
              placeholder="GitHub / Demo havolasi"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={projImg}
                onChange={(e) => setProjImg(e.target.value)}
                placeholder="Rasm URL yoki yuklang..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/35 px-3 py-2 text-xs">
                <Upload className="h-3.5 w-3.5" />
                Rasm
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleProjectImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={projPublic}
                onChange={(e) => setProjPublic(e.target.checked)}
                className="accent-[#1677FF]"
              />
              Saytdagi Talabalar loyihalari ko‘rgazmasida ko‘rsatish
            </label>
            <button
              type="submit"
              disabled={savingProject}
              className="w-full rounded-lg bg-[#1677FF] py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {savingProject ? 'Saqlanmoqda...' : editingProjId ? 'Yangilash' : 'Saqlash'}
            </button>
          </form>

          <div className="lg:col-span-2 grid gap-4 sm:grid-cols-2">
            {projects.length === 0 ? (
              <div className="sm:col-span-2 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 text-sm text-slate-500">
                Hali loyiha qo‘shmagansiz. Yangi loyiha joylang yoki Coding Lab’da kod yozib saqlang!
              </div>
            ) : (
              projects.map((p) => (
                <div
                  key={p.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329]"
                >
                  {sanitizeUrl(p.imageUrl) && (
                    <img
                      src={sanitizeUrl(p.imageUrl)}
                      alt={p.title}
                      referrerPolicy="no-referrer"
                      className="h-36 w-full object-cover"
                    />
                  )}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                        {p.category}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProjId(p.id);
                            setProjTitle(p.title);
                            setProjDesc(p.description);
                            setProjCat(p.category);
                            setProjImg(p.imageUrl);
                            setProjDemo(p.demoUrl || '');
                            setProjPublic(p.isPublic);
                          }}
                          className="rounded p-1 text-slate-500 hover:text-[#00E5FF]"
                          aria-label="Loyihani tahrirlash"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiRequest(`/api/student/projects/${p.id}`, {
                                method: 'DELETE',
                              });
                              showToast('Loyiha o‘chirildi.');
                              await loadData();
                            } catch (err) {
                              setError(
                                err instanceof Error ? err.message : "Loyihani o'chirishda xatolik.",
                              );
                            }
                          }}
                          className="rounded p-1 text-slate-500 hover:text-red-500"
                          aria-label="Loyihani o'chirish"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{p.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{p.description}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'gamification' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#00E5FF]/40 bg-gradient-to-r from-[#071329] via-[#0B224B] to-[#071329] p-6 text-white cyber-glow-border">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#00E5FF]">CAMPUS Gamification</p>
                <h2 className="mt-1 font-display text-2xl font-bold tabular-nums">
                  Daraja {gamification.level} · {gamification.xp} XP
                </h2>
                <p className="mt-1 text-xs text-slate-300 tabular-nums">
                  Keyingi darajagacha: {Math.max(0, gamification.nextLevelXp - gamification.xp)} XP
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-300">Umumiy o‘rin</p>
                <p className="font-mono text-3xl font-extrabold text-[#00E5FF] tabular-nums">
                  #{gamification.rank}
                </p>
              </div>
            </div>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#050B18]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1677FF] to-[#00E5FF]"
                style={{
                  width: `${Math.min(100, Math.round(((gamification.xp % 150) / 150) * 100))}%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Yutuqlar va Nishonlar
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {gamification.achievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`rounded-xl border p-4 text-xs ${
                    ach.unlocked
                      ? 'border-[#00E5FF]/50 bg-[#050B18]/80 text-white'
                      : 'border-slate-200 dark:border-slate-800 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1677FF] dark:text-[#00E5FF]">
                      {ach.title}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">+{ach.xpReward} XP</span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{ach.description}</p>
                  <p className="mt-2 font-mono text-[11px] text-emerald-500">
                    {ach.unlocked ? `Ochildi · ${ach.progressLabel}` : `Jarayon: ${ach.progressLabel}`}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Talabalar reytingi (Leaderboard)
              </h3>
              <div className="flex rounded-lg bg-slate-100 dark:bg-[#050B18] p-1">
                <button
                  type="button"
                  onClick={() => setBoardPeriod('weekly')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    boardPeriod === 'weekly' ? 'bg-[#1677FF] text-white' : 'text-slate-500'
                  }`}
                >
                  Haftalik
                </button>
                <button
                  type="button"
                  onClick={() => setBoardPeriod('monthly')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    boardPeriod === 'monthly' ? 'bg-[#1677FF] text-white' : 'text-slate-500'
                  }`}
                >
                  Oylik
                </button>
              </div>
            </div>
            <div className="mt-4 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
              {leaderboardList.map((entry) => (
                <div
                  key={entry.studentId}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#050B18] font-mono text-xs font-bold text-[#00E5FF] tabular-nums">
                      #{entry.rank}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {entry.studentName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {entry.courseTitle} · Daraja {entry.level}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#1677FF] dark:text-[#00E5FF] tabular-nums">
                    {boardPeriod === 'weekly' ? entry.weeklyXp : entry.monthlyXp} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="space-y-4">
          {certificates.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 text-sm text-slate-500">
              Hozircha tasdiqlangan sertifikatlar mavjud emas. Kursni muvaffaqiyatli tugatganingizdan so‘ng administrator tomonidan rasmiy sertifikat beriladi.
            </div>
          ) : (
            certificates.map((cert) => <CertificateCard key={cert.id} certificate={cert} />)
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Bildirishnomalar va Xabarlar
                </h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Barchasini o‘qildi belgilash
                  </button>
                )}
              </div>

              <div className="flex gap-1 rounded-lg bg-slate-100 dark:bg-[#050B18] p-1">
                {(
                  [
                    { id: 'all', label: 'Barchasi' },
                    { id: 'unread', label: `O‘qilmagan (${unreadCount})` },
                    { id: 'sent', label: 'Yuborganlarim' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setMsgFilter(f.id)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${
                      msgFilter === f.id ? 'bg-[#1677FF] text-white' : 'text-slate-500'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredNotifications.length === 0 ? (
                <p className="text-xs text-slate-500">Xabarlar topilmadi.</p>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {filteredNotifications.map((ntf) => {
                    const isMine = ntf.senderUserId === user.id;
                    const isRead = isMine || ntf.isReadBy.includes(user.id);
                    return (
                      <div
                        key={ntf.id}
                        className={`rounded-xl border p-3.5 text-xs ${
                          isRead
                            ? 'border-slate-200 dark:border-slate-800 opacity-80'
                            : 'border-[#1677FF]/40 bg-blue-50/50 dark:bg-[#050B18]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {ntf.title}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {ntf.createdAt.slice(0, 16).replace('T', ' ')}
                              {ntf.senderName ? ` · ${ntf.senderName}` : ''}
                            </p>
                          </div>
                          {!isRead && (
                            <button
                              type="button"
                              onClick={() => markNotificationRead(ntf.id)}
                              className="text-[#1677FF] dark:text-[#00E5FF] hover:underline shrink-0"
                            >
                              O‘qildi
                            </button>
                          )}
                        </div>
                        <p className="mt-1.5 text-slate-600 dark:text-slate-300">{ntf.message}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {/* Message Teacher Form */}
            <form
              onSubmit={handleSendTeacherMessage}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3"
            >
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <MessageSquare className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                O‘qituvchiga savol / xabar yuborish
              </h2>
              <p className="text-xs text-slate-500">
                Qabul qiluvchi: {teacher?.fullName || 'Guruh ustozi'}
              </p>
              <input
                type="text"
                required
                value={msgTitle}
                onChange={(e) => setMsgTitle(e.target.value)}
                placeholder="Mavzu (masalan: Uy vazifasi bo‘yicha savol)"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
              />
              <textarea
                rows={3}
                required
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Savolingiz yoki xabaringiz..."
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={sendingMessage || !teacher}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {sendingMessage ? 'Yuborilmoqda...' : 'Ustozga yuborish'}
              </button>
            </form>

            {/* Payments */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <CreditCard className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                To‘lovlar holati
              </h2>
              {payments.length === 0 ? (
                <p className="text-xs text-slate-500">To‘lov qaydnomalari kiritilmagan.</p>
              ) : (
                payments.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-xs space-y-1.5"
                  >
                    <div className="flex justify-between font-semibold">
                      <span>Holat: {p.status}</span>
                      <span className="font-mono text-[#00E5FF] tabular-nums">
                        {p.amountPaid.toLocaleString()} / {p.amountDue.toLocaleString()} so‘m
                      </span>
                    </div>
                    <p className="text-slate-500 font-mono">Muddat: {p.dueDate}</p>
                    {p.notes && <p className="text-slate-600 dark:text-slate-300">{p.notes}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Shaxsiy profil maʼlumotlari
            </h2>

            <div className="mt-4 flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#1677FF]/40 bg-[#050B18] font-display text-sm font-bold text-[#00E5FF]">
                {sanitizeUrl(student.avatarUrl) ? (
                  <img
                    src={sanitizeUrl(student.avatarUrl)}
                    alt={student.fullName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  student.fullName.slice(0, 2).toUpperCase()
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3.5 py-2 text-xs font-medium hover:border-[#00E5FF]">
                <Upload className="h-4 w-4" />
                Profil rasmini yuklash
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-500">Talaba ID</label>
                  <input
                    type="text"
                    readOnly
                    value={student.studentCode}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500">Email</label>
                  <input
                    type="text"
                    readOnly
                    value={student.email}
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050B18] px-3 py-2 text-sm text-slate-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500">F.I.O.</label>
                <input
                  type="text"
                  required
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500">Telefon raqam</label>
                <input
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500">Tug‘ilgan sana</label>
                <input
                  type="date"
                  value={birthInput}
                  onChange={(e) => setBirthInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#1677FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {savingProfile ? 'Saqlanmoqda...' : 'Profilni saqlash'}
              </button>
            </form>
          </div>

          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4 self-start"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <KeyRound className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
              Hisob parolini o‘zgartirish
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-500">Joriy parol</label>
              <input
                type="password"
                required
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500">Yangi parol</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Kamida 6 ta belgi"
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500">
                Yangi parolni tasdiqlang
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/35 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingPassword}
              className="rounded-lg bg-[#1677FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {savingPassword ? 'Yangilanmoqda...' : 'Parolni yangilash'}
            </button>
          </form>
        </div>
      )}

      {/* In-app Material / Lesson Reader Modal for internal guides */}
      {readingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#00E5FF]/40 bg-white dark:bg-[#071329] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                  {readingMaterial.type}
                  {readingMaterial.durationLabel ? ` · ${readingMaterial.durationLabel}` : ''}
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {readingMaterial.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReadingMaterial(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:text-white"
                aria-label="Yopish"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {readingMaterial.description || 'Ushbu dars bo‘yicha amaliy qo‘llanma.'}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  await handleMarkMaterialComplete(readingMaterial.id);
                  setReadingMaterial(null);
                }}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                O‘rganildi deb belgilash
              </button>
              <button
                type="button"
                onClick={() => setReadingMaterial(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
};
