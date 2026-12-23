import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  ClipboardPlus,
  Clock,
  Eye,
  FilePlus2,
  GraduationCap,
  KeyRound,
  Layers,
  Megaphone,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Upload,
  User,
  Users,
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
  Course,
  GradeRecord,
  Group,
  LearningMaterial,
  NotificationItem,
  OnlineTest,
  ScheduleItem,
  Student,
  Teacher,
  TestAttempt,
} from '../../types/campus';
import { DashboardShell, type SidebarNavItem } from './DashboardShell';
import { DashboardErrorView, DashboardLoadingView } from './DashboardStatusViews';

interface TeacherDashboardData {
  teacher: Teacher;
  groups: Group[];
  students: Student[];
  schedules: ScheduleItem[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  materials: LearningMaterial[];
  tests: OnlineTest[];
  testAttempts: TestAttempt[];
  courses: Course[];
  notifications: NotificationItem[];
}

interface TeacherDashboardProps {
  user: AuthUser;
  onUserUpdated?: (user: AuthUser) => void;
  onLogout?: () => void;
}

type TeacherTab =
  | 'overview'
  | 'groups'
  | 'attendance'
  | 'grades'
  | 'assignments'
  | 'tests'
  | 'materials'
  | 'communicate'
  | 'profile';

interface DraftQuestion {
  localId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  points: number;
  explanation: string;
}

const DAY_ORDER: Record<ScheduleItem['dayOfWeek'], number> = {
  Dushanba: 1,
  Seshanba: 2,
  Chorshanba: 3,
  Payshanba: 4,
  Juma: 5,
  Shanba: 6,
};

function createEmptyQuestion(index: number): DraftQuestion {
  return {
    localId: `draft-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    prompt: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    points: 20,
    explanation: '',
  };
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  user,
  onUserUpdated,
  onLogout,
}) => {
  const [tab, setTab] = useState<TeacherTab>('overview');
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attNotes, setAttNotes] = useState<Record<string, string>>({});

  // Groups / Student Inspector
  const [studentSearch, setStudentSearch] = useState('');
  const [inspectStudentId, setInspectStudentId] = useState<string | null>(null);
  const [inspectProgress, setInspectProgress] = useState<number>(0);

  // Grade form & editing
  const [gradeStudentId, setGradeStudentId] = useState('');
  const [gradeTitle, setGradeTitle] = useState('');
  const [gradeScore, setGradeScore] = useState('90');
  const [gradeMax, setGradeMax] = useState('100');
  const [gradeComment, setGradeComment] = useState('');
  const [gradeSearch, setGradeSearch] = useState('');
  const [editingGradeId, setEditingGradeId] = useState<string | null>(null);
  const [editGradeTitle, setEditGradeTitle] = useState('');
  const [editGradeScore, setEditGradeScore] = useState('');
  const [editGradeMax, setEditGradeMax] = useState('');
  const [editGradeComment, setEditGradeComment] = useState('');
  const [confirmDeleteGradeId, setConfirmDeleteGradeId] = useState<string | null>(null);

  // Assignment create/edit
  const [editingAsgId, setEditingAsgId] = useState<string | null>(null);
  const [asgTitle, setAsgTitle] = useState('');
  const [asgDesc, setAsgDesc] = useState('');
  const [asgDue, setAsgDue] = useState(new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10));
  const [asgMaxScore, setAsgMaxScore] = useState('100');
  const [asgAttachmentUrl, setAsgAttachmentUrl] = useState('');
  const [confirmDeleteAsgId, setConfirmDeleteAsgId] = useState<string | null>(null);

  // Submission review
  const [subFilter, setSubFilter] = useState<'Barchasi' | 'Topshirildi' | 'Baholandi' | 'Qayta ishlash'>('Barchasi');
  const [reviewingSubId, setReviewingSubId] = useState<string | null>(null);
  const [revScore, setRevScore] = useState('95');
  const [revStatus, setRevStatus] = useState<'Baholandi' | 'Qayta ishlash'>('Baholandi');
  const [revFeedback, setRevFeedback] = useState('');

  // Online tests builder & results
  const [testTitle, setTestTitle] = useState('');
  const [testDesc, setTestDesc] = useState('');
  const [testDuration, setTestDuration] = useState('15');
  const [testPassing, setTestPassing] = useState('60');
  const [testMaxAttempts, setTestMaxAttempts] = useState('2');
  const [draftQuestions, setDraftQuestions] = useState<DraftQuestion[]>([createEmptyQuestion(1)]);
  const [expandedTestResultsId, setExpandedTestResultsId] = useState<string | null>(null);
  const [confirmDeleteTestId, setConfirmDeleteTestId] = useState<string | null>(null);

  // Materials
  const [matTitle, setMatTitle] = useState('');
  const [matType, setMatType] = useState<'Hujjat' | 'Video' | 'Taqdimot' | 'Kod'>('Hujjat');
  const [matUrl, setMatUrl] = useState('');
  const [matDuration, setMatDuration] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matSearch, setMatSearch] = useState('');
  const [matTypeFilter, setMatTypeFilter] = useState<'Barchasi' | 'Hujjat' | 'Video' | 'Taqdimot' | 'Kod'>('Barchasi');
  const [confirmDeleteMatId, setConfirmDeleteMatId] = useState<string | null>(null);

  // Communicate & Notifications
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annType, setAnnType] = useState<'info' | 'success' | 'warning'>('info');

  // Profile & Password
  const [tchFullName, setTchFullName] = useState('');
  const [tchPhone, setTchPhone] = useState('');
  const [tchBio, setTchBio] = useState('');
  const [tchAvatar, setTchAvatar] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    try {
      const res = await apiRequest<TeacherDashboardData>('/api/teacher/dashboard');
      setData(res);
      setTchFullName(res.teacher.fullName || '');
      setTchPhone(res.teacher.phone || '');
      setTchBio(res.teacher.bio || '');
      setTchAvatar(res.teacher.avatarUrl || '');
      setSelectedGroupId((prev) =>
        prev && res.groups.some((g) => g.id === prev) ? prev : res.groups[0]?.id || '',
      );
      setGradeStudentId((prev) =>
        prev && res.students.some((s) => s.id === prev) ? prev : res.students[0]?.id || '',
      );
    } catch (err) {
      setErrorStatus(err instanceof ApiError ? err.status : null);
      setError(err instanceof Error ? err.message : "O'qituvchi ma'lumotlarini yuklashda xatolik.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [user.id]);

  // Derived data (hooks before conditional returns)
  const activeGroupStudents = useMemo(() => {
    if (!data) return [];
    return data.students.filter((s) => !selectedGroupId || s.groupId === selectedGroupId);
  }, [data, selectedGroupId]);

  const filteredGroupStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return activeGroupStudents;
    return activeGroupStudents.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q),
    );
  }, [activeGroupStudents, studentSearch]);

  const inspectedStudent = useMemo(() => {
    if (!data || !inspectStudentId) return null;
    return data.students.find((s) => s.id === inspectStudentId) || null;
  }, [data, inspectStudentId]);

  const incomingNotifications = useMemo(() => {
    if (!data) return [];
    return data.notifications.filter((n) => n.senderUserId !== user.id);
  }, [data, user.id]);

  const sentAnnouncements = useMemo(() => {
    if (!data) return [];
    return data.notifications.filter((n) => n.senderUserId === user.id);
  }, [data, user.id]);

  const unreadCount = useMemo(
    () => incomingNotifications.filter((n) => !n.isReadBy.includes(user.id)).length,
    [incomingNotifications, user.id],
  );

  // Handlers
  const handleMarkAttendance = async (
    studentId: string,
    groupId: string,
    status: 'Kelgan' | 'Kelmagan' | 'Kechikkan',
  ) => {
    setError(null);
    try {
      await apiRequest('/api/teacher/attendance', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          groupId,
          date: attDate,
          status,
          note: attNotes[studentId] || '',
        }),
      });
      showToast(`Davomat saqlandi: ${status}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Davomat saqlashda xatolik.');
    }
  };

  const handleBulkAttendance = async (status: 'Kelgan' | 'Kelmagan' | 'Kechikkan') => {
    if (!selectedGroupId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ count: number }>('/api/teacher/attendance/bulk', {
        method: 'POST',
        body: JSON.stringify({ groupId: selectedGroupId, date: attDate, status }),
      });
      showToast(`${res.count} nafar talaba uchun "${status}" belgilandi.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Guruh davomatida xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStudentProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedStudent) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/teacher/students/${inspectedStudent.id}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ progressPercent: inspectProgress }),
      });
      showToast(`${inspectedStudent.fullName} progressi ${inspectProgress}% ga yangilandi.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Progressni yangilashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = data?.students.find((s) => s.id === gradeStudentId);
    if (!stu) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/api/teacher/grades', {
        method: 'POST',
        body: JSON.stringify({
          studentId: stu.id,
          groupId: stu.groupId,
          title: gradeTitle,
          score: Number(gradeScore),
          maxScore: Number(gradeMax),
          comment: gradeComment,
        }),
      });
      setGradeTitle('');
      setGradeComment('');
      showToast('Baho muvaffaqiyatli qo‘yildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Baho qo‘yishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGradeId) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/teacher/grades/${editingGradeId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editGradeTitle,
          score: Number(editGradeScore),
          maxScore: Number(editGradeMax),
          comment: editGradeComment,
        }),
      });
      setEditingGradeId(null);
      showToast('Baho yangilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bahoni tahrirlashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGrade = async (id: string) => {
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/teacher/grades/${id}`, { method: 'DELETE' });
      setConfirmDeleteGradeId(null);
      showToast('Baho o‘chirildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bahoni o‘chirishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAssignmentAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setError(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiRequest<{ asset: { url: string; fileName: string } }>('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, dataBase64 }),
      });
      setAsgAttachmentUrl(res.asset.url);
      showToast('Topshiriq fayli biriktirildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fayl yuklashda xatolik.');
    } finally {
      e.target.value = '';
      setSaving(false);
    }
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingAsgId) {
        await apiRequest(`/api/teacher/assignments/${editingAsgId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: asgTitle,
            description: asgDesc,
            dueDate: asgDue,
            maxScore: Number(asgMaxScore || 100),
          }),
        });
        setEditingAsgId(null);
        showToast('Topshiriq tahrirlandi.');
      } else {
        await apiRequest('/api/teacher/assignments', {
          method: 'POST',
          body: JSON.stringify({
            groupId: selectedGroupId,
            title: asgTitle,
            description: asgDesc,
            dueDate: asgDue,
            maxScore: Number(asgMaxScore || 100),
            attachmentUrl: asgAttachmentUrl || undefined,
          }),
        });
        showToast('Yangi topshiriq guruhga yuborildi.');
      }
      setAsgTitle('');
      setAsgDesc('');
      setAsgMaxScore('100');
      setAsgAttachmentUrl('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Topshiriqni saqlashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/teacher/assignments/${id}`, { method: 'DELETE' });
      setConfirmDeleteAsgId(null);
      showToast('Topshiriq va uning javoblari o‘chirildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Topshiriqni o‘chirishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleReviewSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingSubId) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/teacher/submissions/${reviewingSubId}/review`, {
        method: 'POST',
        body: JSON.stringify({
          status: revStatus,
          score: revScore ? Number(revScore) : undefined,
          feedback: revFeedback,
        }),
      });
      setReviewingSubId(null);
      setRevFeedback('');
      showToast('Talaba javobi tekshirildi va baholandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tekshirishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId) return;
    setSaving(true);
    setError(null);
    try {
      const questionsPayload = draftQuestions.map((q) => {
        const cleanedOptions = q.options.map((o) => o.trim()).filter(Boolean);
        return {
          prompt: q.prompt.trim(),
          options: cleanedOptions,
          correctIndex: Math.min(q.correctIndex, Math.max(0, cleanedOptions.length - 1)),
          points: Number(q.points) || 20,
          explanation: q.explanation.trim() || undefined,
        };
      });
      await apiRequest('/api/teacher/tests', {
        method: 'POST',
        body: JSON.stringify({
          groupId: selectedGroupId,
          title: testTitle,
          description: testDesc,
          durationMinutes: Number(testDuration) || 15,
          passingScorePercent: Number(testPassing) || 60,
          maxAttempts: Number(testMaxAttempts) || 2,
          questions: questionsPayload,
        }),
      });
      setTestTitle('');
      setTestDesc('');
      setTestDuration('15');
      setTestPassing('60');
      setTestMaxAttempts('2');
      setDraftQuestions([createEmptyQuestion(1)]);
      showToast('Yangi onlayn test yaratildi va talabalarga xabar yuborildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test yaratishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTestStatus = async (test: OnlineTest) => {
    setSaving(true);
    setError(null);
    try {
      const nextStatus = test.status === 'Faol' ? 'Yopiq' : 'Faol';
      await apiRequest(`/api/teacher/tests/${test.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(`Test holati "${nextStatus}" ga o‘zgartirildi.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test holatini o‘zgartirishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTest = async (id: string) => {
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/teacher/tests/${id}`, { method: 'DELETE' });
      setConfirmDeleteTestId(null);
      showToast('Test o‘chirildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Testni o‘chirishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadMaterialFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setError(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiRequest<{ asset: { url: string; fileName: string } }>('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, dataBase64 }),
      });
      setMatUrl(res.asset.url);
      if (!matTitle) setMatTitle(res.asset.fileName);
      showToast('Fayl serverga yuklandi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fayl yuklashda xatolik.');
    } finally {
      e.target.value = '';
      setSaving(false);
    }
  };

  const handleAddMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/api/teacher/materials', {
        method: 'POST',
        body: JSON.stringify({
          groupId: selectedGroupId,
          title: matTitle,
          type: matType,
          url: matUrl,
          durationLabel: matDuration,
          description: matDesc,
        }),
      });
      setMatTitle('');
      setMatUrl('');
      setMatDuration('');
      setMatDesc('');
      showToast('O‘quv materiali joylandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Material qo‘shishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/teacher/materials/${id}`, { method: 'DELETE' });
      setConfirmDeleteMatId(null);
      showToast('Material o‘chirildi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Materialni o‘chirishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleAnnounce = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ recipients: number }>('/api/teacher/announce', {
        method: 'POST',
        body: JSON.stringify({
          groupId: selectedGroupId,
          title: annTitle,
          message: annMsg,
          type: annType,
        }),
      });
      setAnnTitle('');
      setAnnMsg('');
      showToast(`${res.recipients} nafar talabaga xabar yuborildi.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xabar yuborishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      showToast('Barcha xabarnomalar o‘qildi deb belgilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setError(null);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await apiRequest<{ asset: { url: string } }>('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, dataBase64 }),
      });
      setTchAvatar(res.asset.url);
      showToast('Rasm yuklandi. Saqlash tugmasini bosing.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rasm yuklashda xatolik.');
    } finally {
      e.target.value = '';
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/teacher/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: tchFullName,
          phone: tchPhone,
          bio: tchBio,
          avatarUrl: tchAvatar,
        }),
      });
      if (onUserUpdated && res.user) {
        onUserUpdated(res.user);
      }
      showToast('O‘qituvchi profili yangilandi.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profilni saqlashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Yangi parol va tasdiqlash paroli mos kelmadi.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/api/teacher/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Parol muvaffaqiyatli yangilandi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parolni yangilashda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return <DashboardLoadingView message="O‘qituvchi kabineti yuklanmoqda..." />;
  }

  if (error && !data) {
    return (
      <DashboardErrorView
        panelName="O‘qituvchi kabineti"
        error={error}
        errorStatus={errorStatus}
        onRetry={loadData}
        onLogout={onLogout}
      />
    );
  }

  if (!data) return null;

  const {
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
  } = data;

  const pendingSubsCount = submissions.filter((s) => s.status === 'Topshirildi').length;

  const studentPerfData = activeGroupStudents.map((stu) => {
    const stuGrades = grades.filter((g) => g.studentId === stu.id);
    const avg =
      stuGrades.length > 0
        ? Math.round(
            stuGrades.reduce(
              (acc, g) => acc + (g.maxScore > 0 ? (g.score / g.maxScore) * 100 : 0),
              0,
            ) / stuGrades.length,
          )
        : 0;
    return {
      name: stu.fullName.split(' ')[0],
      baho: avg,
      progress: stu.progressPercent,
    };
  });

  const orderedSchedules = [...schedules]
    .filter((s) => !selectedGroupId || s.groupId === selectedGroupId)
    .sort((a, b) => (DAY_ORDER[a.dayOfWeek] || 99) - (DAY_ORDER[b.dayOfWeek] || 99));

  const filteredGrades = grades.filter((g) => {
    if (selectedGroupId && g.groupId !== selectedGroupId) return false;
    const q = gradeSearch.trim().toLowerCase();
    if (!q) return true;
    const stu = students.find((s) => s.id === g.studentId);
    return (
      g.title.toLowerCase().includes(q) ||
      (stu?.fullName || '').toLowerCase().includes(q) ||
      (stu?.studentCode || '').toLowerCase().includes(q)
    );
  });

  const filteredSubmissions = submissions.filter((sub) => {
    if (selectedGroupId && sub.groupId !== selectedGroupId) return false;
    if (subFilter !== 'Barchasi' && sub.status !== subFilter) return false;
    return true;
  });

  const groupAssignments = assignments.filter((a) => !selectedGroupId || a.groupId === selectedGroupId);
  const groupTests = tests.filter((t) => !selectedGroupId || t.groupId === selectedGroupId);
  const filteredMaterials = materials.filter((m) => {
    if (selectedGroupId && m.groupId !== selectedGroupId) return false;
    if (matTypeFilter !== 'Barchasi' && m.type !== matTypeFilter) return false;
    const q = matSearch.trim().toLowerCase();
    if (!q) return true;
    return m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
  });

  const navItems: SidebarNavItem<TeacherTab>[] = [
    { id: 'overview', label: 'Umumiy statistika', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'groups', label: 'Kurs, Guruh va Talabalar', icon: <Users className="h-4 w-4" /> },
    { id: 'attendance', label: 'Davomat', icon: <CheckSquare className="h-4 w-4" /> },
    { id: 'grades', label: 'Baholash', icon: <BookOpen className="h-4 w-4" /> },
    {
      id: 'assignments',
      label: 'Vazifa va Tekshirish',
      icon: <ClipboardPlus className="h-4 w-4" />,
      badge: pendingSubsCount,
    },
    { id: 'tests', label: 'Onlayn testlar', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'materials', label: 'Materiallar va Video', icon: <FilePlus2 className="h-4 w-4" /> },
    {
      id: 'communicate',
      label: 'Xabarlar va E’lonlar',
      icon: <Megaphone className="h-4 w-4" />,
      badge: unreadCount,
    },
    { id: 'profile', label: 'Shaxsiy profil', icon: <User className="h-4 w-4" /> },
  ];

  const getStudentStats = (stuId: string) => {
    const stuAtt = attendance.filter((a) => a.studentId === stuId);
    const present = stuAtt.filter((a) => a.status === 'Kelgan').length;
    const attPct = stuAtt.length > 0 ? Math.round((present / stuAtt.length) * 100) : 100;
    const stuGrades = grades.filter((g) => g.studentId === stuId);
    const avgGrade =
      stuGrades.length > 0
        ? Math.round(
            stuGrades.reduce(
              (acc, g) => acc + (g.maxScore > 0 ? (g.score / g.maxScore) * 100 : 0),
              0,
            ) / stuGrades.length,
          )
        : 0;
    return { attPct, avgGrade, totalAtt: stuAtt.length, present };
  };

  return (
    <DashboardShell
      portalTitle={teacher.fullName}
      portalSubtitle={`O‘qituvchi kabineti · ${teacher.specialization}`}
      userName={teacher.fullName}
      userMeta={`${groups.length} guruh · ${students.length} talaba`}
      avatarUrl={teacher.avatarUrl}
      navItems={navItems}
      activeId={tab}
      onSelect={setTab}
      headerActions={
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-500">Faol guruh:</label>
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            disabled={groups.length === 0}
            className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white disabled:opacity-60"
          >
            {groups.length === 0 ? (
              <option value="">Guruh biriktirilmagan</option>
            ) : (
              groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.room})
                </option>
              ))
            )}
          </select>
        </div>
      }
    >
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded-md p-1 hover:bg-red-200/40 dark:hover:bg-red-900/40"
            aria-label="Yopish"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {toast && (
        <div className="rounded-xl border border-emerald-200 dark:border-[#00E5FF]/40 bg-emerald-50 dark:bg-[#071329] p-3.5 text-xs font-medium text-emerald-700 dark:text-[#00E5FF]">
          {toast}
        </div>
      )}

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">Guruhlar</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-[#00E5FF]">
                {groups.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">Talabalar</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                {students.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">Tekshirilmagan vazifa</p>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-500">{pendingSubsCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">Onlayn testlar</p>
              <p className="mt-2 font-mono text-2xl font-bold text-[#1677FF] dark:text-[#00E5FF]">
                {tests.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">O‘quv materiallari</p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                {materials.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-5">
              <p className="text-xs text-slate-500">Yangi xabarlar</p>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-500">{unreadCount}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setTab('attendance')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
            >
              <CheckSquare className="h-4 w-4" />
              Bugungi davomat
            </button>
            <button
              type="button"
              onClick={() => setTab('grades')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:border-[#00E5FF]"
            >
              <BookOpen className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
              Baho qo‘yish
            </button>
            <button
              type="button"
              onClick={() => setTab('tests')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:border-[#00E5FF]"
            >
              <ClipboardList className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
              Onlayn test tuzish
            </button>
            <button
              type="button"
              onClick={() => setTab('communicate')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:border-[#00E5FF]"
            >
              <Megaphone className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
              E’lon yuborish
            </button>
          </div>

          {studentPerfData.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Guruh talabalari o‘zlashtirish tahlili (%)
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={studentPerfData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip />
                    <Bar dataKey="baho" name="O'rtacha baho" fill="#1677FF" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="progress" name="Progress" fill="#00E5FF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* GROUPS, COURSES & STUDENT PROGRESS */}
      {tab === 'groups' && (
        <div className="space-y-6">
          {/* Assigned Courses */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <GraduationCap className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
              Biriktirilgan kurslar ({courses.length})
            </h2>
            {courses.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Sizga hozircha kurs biriktirilmagan.</p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {courses.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                        {c.category}
                      </span>
                      <span className="text-slate-500">
                        {c.level} · {c.duration}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {c.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Groups Selector */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Layers className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
              Biriktirilgan guruhlar ({groups.length})
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {groups.map((g) => {
                const count = students.filter((s) => s.groupId === g.id).length;
                const active = g.id === selectedGroupId;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGroupId(g.id)}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      active
                        ? 'border-[#00E5FF] bg-[#1677FF]/10 dark:bg-[#1677FF]/15 shadow-sm'
                        : 'border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] hover:border-[#1677FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {g.name}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                        {count}/{g.capacity}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {g.scheduleSummary} · Xona: {g.room}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Student Roster */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Guruh talabalari ({filteredGroupStudents.length})
                </h2>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Talaba qidirish..."
                    className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] pl-8 pr-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="mt-4 divide-y divide-slate-200 dark:divide-[#1677FF]/20">
                {filteredGroupStudents.length === 0 ? (
                  <p className="py-4 text-sm text-slate-500">Talabalar topilmadi.</p>
                ) : (
                  filteredGroupStudents.map((s) => {
                    const stats = getStudentStats(s.id);
                    return (
                      <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{s.fullName}</p>
                          <p className="font-mono text-xs text-slate-500">
                            {s.studentCode} · {s.phone}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Davomat: {stats.attPct}% · O‘rtacha baho: {stats.avgGrade}%
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] tabular-nums">
                            {s.progressPercent}%
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectStudentId(s.id);
                              setInspectProgress(s.progressPercent);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#1677FF]/40 px-2.5 py-1.5 text-xs font-medium text-[#1677FF] dark:text-[#00E5FF] hover:bg-[#1677FF]/10"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Progress
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Timetable */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Calendar className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                Dars jadvali
              </h2>
              <div className="mt-4 space-y-3">
                {orderedSchedules.length === 0 ? (
                  <p className="text-sm text-slate-500">Bu guruh uchun dars jadvali kiritilmagan.</p>
                ) : (
                  orderedSchedules.map((sch) => (
                    <div
                      key={sch.id}
                      className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3.5"
                    >
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                          {sch.dayOfWeek}
                        </span>
                        <span className="font-mono text-slate-500">
                          {sch.startTime} – {sch.endTime}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                        {sch.topic}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">Xona: {sch.room}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Student Progress Inspector Modal */}
          {inspectedStudent && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
              <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#00E5FF]/40 bg-white dark:bg-[#071329] p-6 shadow-2xl space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {inspectedStudent.fullName}
                    </h3>
                    <p className="font-mono text-xs text-slate-500">
                      {inspectedStudent.studentCode} · {inspectedStudent.email} · {inspectedStudent.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectStudentId(null)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#050B18]"
                    aria-label="Yopish"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Progress update form */}
                <form
                  onSubmit={handleSaveStudentProgress}
                  className="rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-slate-50 dark:bg-[#050B18] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-700 dark:text-slate-200">
                      Umumiy o‘zlashtirish progressi
                    </span>
                    <span className="font-mono text-[#1677FF] dark:text-[#00E5FF]">
                      {inspectProgress}%
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={inspectProgress}
                      onChange={(e) => setInspectProgress(Number(e.target.value))}
                      className="flex-1 accent-[#1677FF]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={inspectProgress}
                      onChange={(e) => setInspectProgress(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                      className="w-20 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
                  >
                    {saving ? 'Saqlanmoqda...' : 'Progressni saqlash'}
                  </button>
                </form>

                {/* Student stats breakdown */}
                <div className="grid gap-4 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 p-4 space-y-2">
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      So‘nggi baholar ({grades.filter((g) => g.studentId === inspectedStudent.id).length})
                    </h4>
                    {grades
                      .filter((g) => g.studentId === inspectedStudent.id)
                      .slice(0, 5)
                      .map((g) => (
                        <div key={g.id} className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                          <span className="truncate">{g.title}</span>
                          <span className="font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF]">
                            {g.score}/{g.maxScore}
                          </span>
                        </div>
                      ))}
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 p-4 space-y-2">
                    <h4 className="font-bold text-slate-900 dark:text-white">
                      Test natijalari ({testAttempts.filter((a) => a.studentId === inspectedStudent.id).length})
                    </h4>
                    {testAttempts
                      .filter((a) => a.studentId === inspectedStudent.id)
                      .slice(0, 5)
                      .map((att) => {
                        const t = tests.find((item) => item.id === att.testId);
                        return (
                          <div key={att.id} className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                            <span className="truncate">{t?.title || 'Onlayn test'}</span>
                            <span className={`font-mono font-semibold ${att.passed ? 'text-emerald-500' : 'text-amber-500'}`}>
                              {att.percent}%
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ATTENDANCE */}
      {tab === 'attendance' && (
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Davomat belgilash
              </h2>
              <p className="text-xs text-slate-500">
                Tanlangan sana va guruh bo‘yicha talabalar davomati
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                disabled={saving || activeGroupStudents.length === 0}
                onClick={() => handleBulkAttendance('Kelgan')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Barchasini &apos;Kelgan&apos; belgilash
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-[#1677FF]/20">
            {activeGroupStudents.length === 0 ? (
              <p className="py-4 text-sm text-slate-500">Bu guruhda talabalar mavjud emas.</p>
            ) : (
              activeGroupStudents.map((stu) => {
                const record = attendance.find(
                  (a) => a.studentId === stu.id && a.groupId === stu.groupId && a.date === attDate,
                );
                const stats = getStudentStats(stu.id);
                return (
                  <div key={stu.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{stu.fullName}</p>
                      <p className="font-mono text-xs text-slate-500">
                        {stu.studentCode} · Umumiy davomat: {stats.attPct}% ({stats.present}/{stats.totalAtt})
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={attNotes[stu.id] ?? record?.note ?? ''}
                        onChange={(e) => setAttNotes((prev) => ({ ...prev, [stu.id]: e.target.value }))}
                        placeholder="Izoh (ixtiyoriy)"
                        className="w-36 rounded-lg border border-slate-300 dark:border-[#1677FF]/30 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                      />
                      {(['Kelgan', 'Kechikkan', 'Kelmagan'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => handleMarkAttendance(stu.id, stu.groupId, status)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                            record?.status === status
                              ? status === 'Kelgan'
                                ? 'bg-emerald-600 text-white'
                                : status === 'Kechikkan'
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-red-600 text-white'
                              : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#050B18]'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* GRADES */}
      {tab === 'grades' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleAddGrade}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4 self-start"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Yangi baho qo‘yish
            </h2>
            <select
              value={gradeStudentId}
              onChange={(e) => setGradeStudentId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            >
              {students.map((s) => {
                const grp = groups.find((g) => g.id === s.groupId);
                return (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.studentCode}) — {grp?.name || ''}
                  </option>
                );
              })}
            </select>
            <input
              type="text"
              required
              value={gradeTitle}
              onChange={(e) => setGradeTitle(e.target.value)}
              placeholder="Nazorat / Vazifa nomi"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500">Ball</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={gradeScore}
                  onChange={(e) => setGradeScore(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500">Maksimal ball</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={gradeMax}
                  onChange={(e) => setGradeMax(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>
            <textarea
              rows={2}
              value={gradeComment}
              onChange={(e) => setGradeComment(e.target.value)}
              placeholder="Ustoz izohi..."
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving || students.length === 0}
              className="rounded-lg bg-[#1677FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {saving ? 'Saqlanmoqda...' : 'Bahoni saqlash'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Baholar jurnali ({filteredGrades.length})
              </h2>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={gradeSearch}
                  onChange={(e) => setGradeSearch(e.target.value)}
                  placeholder="Qidirish..."
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
            </div>

            {filteredGrades.length === 0 ? (
              <p className="text-xs text-slate-500">Hali baholar qo‘yilmagan.</p>
            ) : (
              <div className="space-y-3">
                {filteredGrades.map((g) => {
                  const stu = students.find((s) => s.id === g.studentId);
                  const isEditing = editingGradeId === g.id;
                  return (
                    <div
                      key={g.id}
                      className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3.5 text-sm space-y-2"
                    >
                      {!isEditing ? (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {stu?.fullName || 'Talaba'}
                              </span>
                              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                {g.title} · {g.date}
                              </p>
                              {g.comment && (
                                <p className="mt-0.5 text-xs italic text-slate-500">{g.comment}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-[#1677FF] dark:text-[#00E5FF]">
                                {g.score}/{g.maxScore}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingGradeId(g.id);
                                  setEditGradeTitle(g.title);
                                  setEditGradeScore(String(g.score));
                                  setEditGradeMax(String(g.maxScore));
                                  setEditGradeComment(g.comment || '');
                                }}
                                className="rounded p-1 text-slate-500 hover:text-[#1677FF]"
                                aria-label="Bahoni tahrirlash"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {confirmDeleteGradeId === g.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGrade(g.id)}
                                    className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                                  >
                                    Ha
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteGradeId(null)}
                                    className="rounded border border-slate-300 dark:border-slate-600 px-2 py-0.5 text-[11px]"
                                  >
                                    Yo‘q
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteGradeId(g.id)}
                                  className="rounded p-1 text-slate-500 hover:text-red-500"
                                  aria-label="Bahoni o‘chirish"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </>
                      ) : (
                        <form onSubmit={handleUpdateGrade} className="space-y-2">
                          <input
                            type="text"
                            required
                            value={editGradeTitle}
                            onChange={(e) => setEditGradeTitle(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              required
                              min={0}
                              value={editGradeScore}
                              onChange={(e) => setEditGradeScore(e.target.value)}
                              className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 font-mono text-xs"
                            />
                            <input
                              type="number"
                              required
                              min={1}
                              value={editGradeMax}
                              onChange={(e) => setEditGradeMax(e.target.value)}
                              className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 font-mono text-xs"
                            />
                          </div>
                          <input
                            type="text"
                            value={editGradeComment}
                            onChange={(e) => setEditGradeComment(e.target.value)}
                            placeholder="Izoh..."
                            className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                            >
                              Saqlash
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingGradeId(null)}
                              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1 text-xs"
                            >
                              Bekor
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ASSIGNMENTS & SUBMISSIONS */}
      {tab === 'assignments' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSaveAssignment}
              className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingAsgId ? 'Topshiriqni tahrirlash' : 'Topshiriq yaratish'}
                </h2>
                {editingAsgId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAsgId(null);
                      setAsgTitle('');
                      setAsgDesc('');
                      setAsgMaxScore('100');
                    }}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    Bekor qilish
                  </button>
                )}
              </div>
              <input
                type="text"
                required
                value={asgTitle}
                onChange={(e) => setAsgTitle(e.target.value)}
                placeholder="Topshiriq sarlavhasi"
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                required
                value={asgDesc}
                onChange={(e) => setAsgDesc(e.target.value)}
                placeholder="Batafsil topshiriq sharti..."
                className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500">Topshirish muddati</label>
                  <input
                    type="date"
                    required
                    value={asgDue}
                    onChange={(e) => setAsgDue(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500">Maksimal ball</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={asgMaxScore}
                    onChange={(e) => setAsgMaxScore(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              {!editingAsgId && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={asgAttachmentUrl}
                    onChange={(e) => setAsgAttachmentUrl(e.target.value)}
                    placeholder="Qo‘shimcha fayl havolasi (ixtiyoriy)"
                    className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-xs"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-2 text-xs font-medium">
                    <Upload className="h-3.5 w-3.5" />
                    Fayl
                    <input
                      type="file"
                      onChange={handleUploadAssignmentAttachment}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#1677FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
              >
                {saving
                  ? 'Saqlanmoqda...'
                  : editingAsgId
                    ? 'O‘zgarishlarni saqlash'
                    : 'Topshiriqni joylash'}
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Faol topshiriqlar ({groupAssignments.length})
              </h2>
              {groupAssignments.length === 0 ? (
                <p className="text-xs text-slate-500">Ushbu guruhda faol topshiriqlar yo‘q.</p>
              ) : (
                groupAssignments.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3.5 text-sm space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">{a.title}</span>
                        <p className="font-mono text-[11px] text-amber-500">
                          Muddat: {a.dueDate} · Max: {a.maxScore} ball
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAsgId(a.id);
                            setAsgTitle(a.title);
                            setAsgDesc(a.description);
                            setAsgDue(a.dueDate);
                            setAsgMaxScore(String(a.maxScore));
                          }}
                          className="rounded p-1 text-slate-500 hover:text-[#1677FF]"
                          aria-label="Topshiriqni tahrirlash"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {confirmDeleteAsgId === a.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteAssignment(a.id)}
                              className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                            >
                              Ha
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAsgId(null)}
                              className="rounded border border-slate-300 dark:border-slate-600 px-2 py-0.5 text-[11px]"
                            >
                              Yo‘q
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAsgId(a.id)}
                            className="rounded p-1 text-slate-500 hover:text-red-500"
                            aria-label="Topshiriqni o‘chirish"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{a.description}</p>
                    {sanitizeUrl(a.attachmentUrl) && (
                      <a
                        href={sanitizeUrl(a.attachmentUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs text-[#1677FF] dark:text-[#00E5FF] underline"
                      >
                        Biriktirilgan fayl
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Homework Submissions Review */}
          <div className="rounded-2xl border border-slate-200 dark:border-[#00E5FF]/35 bg-white dark:bg-[#071329] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Talabalar topshirgan vazifalarni tekshirish ({filteredSubmissions.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(['Barchasi', 'Topshirildi', 'Baholandi', 'Qayta ishlash'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSubFilter(status)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                      subFilter === status
                        ? 'bg-[#1677FF] text-white'
                        : 'border border-slate-300 dark:border-[#1677FF]/30 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredSubmissions.length === 0 ? (
              <p className="text-xs text-slate-500">Tanlangan filtr bo‘yicha topshirilgan vazifalar yo‘q.</p>
            ) : (
              <div className="space-y-3">
                {filteredSubmissions.map((sub) => {
                  const stu = students.find((s) => s.id === sub.studentId);
                  const asg = assignments.find((a) => a.id === sub.assignmentId);
                  const isEditing = reviewingSubId === sub.id;
                  return (
                    <div
                      key={sub.id}
                      className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 text-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {stu?.fullName || 'Talaba'}
                          </span>
                          <span className="mx-2 text-slate-400">·</span>
                          <span className="text-[#1677FF] dark:text-[#00E5FF]">
                            {asg?.title || 'Topshiriq'}
                          </span>
                        </div>
                        <span
                          className={`font-mono font-semibold ${
                            sub.status === 'Baholandi'
                              ? 'text-emerald-500'
                              : sub.status === 'Qayta ishlash'
                                ? 'text-red-500'
                                : 'text-amber-500'
                          }`}
                        >
                          {sub.status}
                          {typeof sub.score === 'number' ? ` (${sub.score} ball)` : ''}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{sub.contentText}</p>
                      <div className="flex flex-wrap gap-3">
                        {sanitizeUrl(sub.projectUrl) && (
                          <a
                            href={sanitizeUrl(sub.projectUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1677FF] dark:text-[#00E5FF] underline"
                          >
                            Loyiha havolasi
                          </a>
                        )}
                        {sanitizeUrl(sub.attachmentUrl) && (
                          <a
                            href={sanitizeUrl(sub.attachmentUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1677FF] dark:text-[#00E5FF] underline"
                          >
                            Biriktirilgan fayl
                          </a>
                        )}
                      </div>

                      {!isEditing ? (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewingSubId(sub.id);
                            setRevScore(String(sub.score ?? asg?.maxScore ?? 95));
                            setRevFeedback(sub.feedback || '');
                            setRevStatus('Baholandi');
                          }}
                          className="rounded-lg bg-[#1677FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
                        >
                          Tekshirish va Baholash
                        </button>
                      ) : (
                        <form onSubmit={handleReviewSubmission} className="grid gap-2 pt-2 sm:grid-cols-4">
                          <select
                            value={revStatus}
                            onChange={(e) =>
                              setRevStatus(e.target.value as 'Baholandi' | 'Qayta ishlash')
                            }
                            className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 text-xs"
                          >
                            <option value="Baholandi">Baholandi</option>
                            <option value="Qayta ishlash">Qayta ishlash</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={asg?.maxScore || 100}
                            value={revScore}
                            onChange={(e) => setRevScore(e.target.value)}
                            placeholder="Ball"
                            className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 font-mono text-xs"
                          />
                          <input
                            type="text"
                            value={revFeedback}
                            onChange={(e) => setRevFeedback(e.target.value)}
                            placeholder="Izoh..."
                            className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#071329] px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="submit"
                              disabled={saving}
                              className="flex-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              Saqlash
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewingSubId(null)}
                              className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                            >
                              Bekor
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ONLINE TESTS BUILDER & RESULTS */}
      {tab === 'tests' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Test Builder */}
          <form
            onSubmit={handleCreateTest}
            className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4 self-start"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Yangi onlayn test yaratish
            </h2>
            <input
              type="text"
              required
              value={testTitle}
              onChange={(e) => setTestTitle(e.target.value)}
              placeholder="Test sarlavhasi (masalan: Python asoslari yakuniy test)"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={testDesc}
              onChange={(e) => setTestDesc(e.target.value)}
              placeholder="Test haqida qisqacha izoh..."
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500">Vaqt (daq)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={testDuration}
                  onChange={(e) => setTestDuration(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500">O‘tish (%)</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={testPassing}
                  onChange={(e) => setTestPassing(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500">Urinishlar</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={testMaxAttempts}
                  onChange={(e) => setTestMaxAttempts(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-200 dark:border-[#1677FF]/20 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Savollar ({draftQuestions.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setDraftQuestions((prev) => [...prev, createEmptyQuestion(prev.length + 1)])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1677FF]/40 px-2.5 py-1 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:bg-[#1677FF]/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Savol qo‘shish
                </button>
              </div>

              {draftQuestions.map((q, qIdx) => (
                <div
                  key={q.localId}
                  className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1677FF] dark:text-[#00E5FF]">
                      {qIdx + 1}-savol
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-[11px] text-slate-500">
                        Ball:
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={q.points}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 20);
                            setDraftQuestions((prev) =>
                              prev.map((item) =>
                                item.localId === q.localId ? { ...item, points: val } : item,
                              ),
                            );
                          }}
                          className="w-14 rounded border border-slate-300 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] px-1.5 py-0.5 font-mono text-xs"
                        />
                      </label>
                      {draftQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraftQuestions((prev) =>
                              prev.filter((item) => item.localId !== q.localId),
                            )
                          }
                          className="rounded p-1 text-slate-400 hover:text-red-500"
                          aria-label="Savolni olib tashlash"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    value={q.prompt}
                    onChange={(e) =>
                      setDraftQuestions((prev) =>
                        prev.map((item) =>
                          item.localId === q.localId ? { ...item, prompt: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Savol matnini kiriting..."
                    className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] px-2.5 py-1.5 text-xs"
                  />
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${q.localId}`}
                          checked={q.correctIndex === optIdx}
                          onChange={() =>
                            setDraftQuestions((prev) =>
                              prev.map((item) =>
                                item.localId === q.localId
                                  ? { ...item, correctIndex: optIdx }
                                  : item,
                              ),
                            )
                          }
                          title="To‘g‘ri javob"
                        />
                        <input
                          type="text"
                          required={optIdx < 2}
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftQuestions((prev) =>
                              prev.map((item) => {
                                if (item.localId !== q.localId) return item;
                                const nextOpts = [...item.options];
                                nextOpts[optIdx] = val;
                                return { ...item, options: nextOpts };
                              }),
                            );
                          }}
                          placeholder={`${optIdx + 1}-variant${optIdx < 2 ? ' (majburiy)' : ' (ixtiyoriy)'}`}
                          className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] px-2.5 py-1 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={q.explanation}
                    onChange={(e) =>
                      setDraftQuestions((prev) =>
                        prev.map((item) =>
                          item.localId === q.localId
                            ? { ...item, explanation: e.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Javob izohi (ixtiyoriy, testdan keyin ko‘rinadi)"
                    className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] px-2.5 py-1 text-xs"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={saving || !selectedGroupId}
              className="w-full rounded-lg bg-[#1677FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {saving ? 'Yaratilmoqda...' : 'Testni yaratish va e’lon qilish'}
            </button>
          </form>

          {/* Created Tests & Attempts */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Guruh testlari ({groupTests.length})
              </h2>
              {groupTests.length === 0 ? (
                <p className="text-xs text-slate-500">Bu guruhda hali onlayn testlar yaratilmagan.</p>
              ) : (
                <div className="space-y-3">
                  {groupTests.map((t) => {
                    const attempts = testAttempts.filter((a) => a.testId === t.id);
                    const isExpanded = expandedTestResultsId === t.id;
                    return (
                      <div
                        key={t.id}
                        className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                {t.title}
                              </h3>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  t.status === 'Faol'
                                    ? 'bg-emerald-500/15 text-emerald-500'
                                    : 'bg-slate-500/15 text-slate-400'
                                }`}
                              >
                                {t.status}
                              </span>
                            </div>
                            <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                              <span>{t.questions.length} savol</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {t.durationMinutes} daq
                              </span>
                              <span>O‘tish: {t.passingScorePercent}%</span>
                              <span>Urinish: {attempts.length}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleTestStatus(t)}
                              className="rounded-lg border border-slate-300 dark:border-[#1677FF]/30 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]"
                            >
                              {t.status === 'Faol' ? 'Yopish' : 'Faollashtirish'}
                            </button>
                            {confirmDeleteTestId === t.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTest(t.id)}
                                  className="rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white"
                                >
                                  Ha
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteTestId(null)}
                                  className="rounded border border-slate-300 dark:border-slate-600 px-2 py-1 text-[11px]"
                                >
                                  Yo‘q
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteTestId(t.id)}
                                className="rounded p-1.5 text-slate-500 hover:text-red-500"
                                aria-label="Testni o‘chirish"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedTestResultsId(isExpanded ? null : t.id)}
                          className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                        >
                          {isExpanded
                            ? 'Natijalarni yashirish'
                            : `Talabalar natijalarini ko‘rish (${attempts.length})`}
                        </button>

                        {isExpanded && (
                          <div className="mt-2 border-t border-slate-200 dark:border-[#1677FF]/20 pt-2.5 space-y-2">
                            {attempts.length === 0 ? (
                              <p className="text-xs text-slate-500">Hali hech kim test topshirmagan.</p>
                            ) : (
                              attempts.map((att) => {
                                const stu = students.find((s) => s.id === att.studentId);
                                return (
                                  <div
                                    key={att.id}
                                    className="flex items-center justify-between gap-2 text-xs"
                                  >
                                    <div>
                                      <span className="font-semibold text-slate-900 dark:text-white">
                                        {stu?.fullName || 'Talaba'}
                                      </span>
                                      <span className="ml-2 text-slate-500">
                                        {att.submittedAt.slice(0, 10)}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 font-mono">
                                      <span className="text-slate-600 dark:text-slate-300">
                                        {att.score}/{att.maxScore} ({att.percent}%)
                                      </span>
                                      <span
                                        className={`font-semibold ${
                                          att.passed ? 'text-emerald-500' : 'text-red-500'
                                        }`}
                                      >
                                        {att.passed ? 'O‘tdi' : 'O‘ta olmadi'}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MATERIALS */}
      {tab === 'materials' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleAddMaterial}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4 self-start"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              O‘quv materiali yoki Video dars yuklash
            </h2>
            <input
              type="text"
              required
              value={matTitle}
              onChange={(e) => setMatTitle(e.target.value)}
              placeholder="Material / Video dars nomi"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={matType}
                onChange={(e) => setMatType(e.target.value as typeof matType)}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              >
                <option value="Hujjat">Hujjat</option>
                <option value="Taqdimot">Taqdimot</option>
                <option value="Video">Video dars</option>
                <option value="Kod">Kod</option>
              </select>
              <input
                type="text"
                value={matDuration}
                onChange={(e) => setMatDuration(e.target.value)}
                placeholder="Davomiyligi (25 daqiqa)"
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                required
                value={matUrl}
                onChange={(e) => setMatUrl(e.target.value)}
                placeholder="Havola (https://... yoki /uploads/...)"
                className="flex-1 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-2 text-xs font-medium">
                <Upload className="h-4 w-4" />
                Fayl
                <input type="file" onChange={handleUploadMaterialFile} className="hidden" />
              </label>
            </div>
            <textarea
              rows={2}
              value={matDesc}
              onChange={(e) => setMatDesc(e.target.value)}
              placeholder="Qisqa izoh"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1677FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {saving ? 'Saqlanmoqda...' : 'Materialni qo‘shish'}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Yuklangan materiallar ({filteredMaterials.length})
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={matTypeFilter}
                  onChange={(e) => setMatTypeFilter(e.target.value as typeof matTypeFilter)}
                  className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                >
                  <option value="Barchasi">Barchasi</option>
                  <option value="Hujjat">Hujjat</option>
                  <option value="Taqdimot">Taqdimot</option>
                  <option value="Video">Video</option>
                  <option value="Kod">Kod</option>
                </select>
                <input
                  type="text"
                  value={matSearch}
                  onChange={(e) => setMatSearch(e.target.value)}
                  placeholder="Qidirish..."
                  className="w-32 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            {filteredMaterials.length === 0 ? (
              <p className="text-xs text-slate-500">Materiallar topilmadi.</p>
            ) : (
              <div className="space-y-3">
                {filteredMaterials.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3.5 text-sm space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {m.title}
                        </span>
                        <p className="text-xs text-[#1677FF] dark:text-[#00E5FF]">
                          {m.type}
                          {m.durationLabel ? ` · ${m.durationLabel}` : ''}
                        </p>
                      </div>
                      {confirmDeleteMatId === m.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteMaterial(m.id)}
                            className="rounded bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                          >
                            Ha
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMatId(null)}
                            className="rounded border border-slate-300 dark:border-slate-600 px-2 py-0.5 text-[11px]"
                          >
                            Yo‘q
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMatId(m.id)}
                          className="rounded p-1 text-slate-500 hover:text-red-500"
                          aria-label="Materialni o‘chirish"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {m.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">{m.description}</p>
                    )}
                    {sanitizeUrl(m.url) ? (
                      <a
                        href={sanitizeUrl(m.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-xs text-[#1677FF] dark:text-[#00E5FF] underline truncate max-w-full"
                      >
                        {m.url}
                      </a>
                    ) : (
                      <p className="text-xs text-slate-500 truncate">{m.url}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* COMMUNICATE & NOTIFICATIONS */}
      {tab === 'communicate' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleAnnounce}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4 self-start"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Guruh talabalariga bildirishnoma yuborish
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'info', label: 'Ma’lumot' },
                  { id: 'success', label: 'Muhim yangilik' },
                  { id: 'warning', label: 'Eslatma / Ogohlantirish' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAnnType(item.id)}
                  className={`rounded-lg px-2.5 py-2 text-xs font-semibold border transition-colors ${
                    annType === item.id
                      ? 'border-[#00E5FF] bg-[#1677FF] text-white'
                      : 'border-slate-300 dark:border-[#1677FF]/30 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Xabar sarlavhasi"
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <textarea
              rows={4}
              required
              value={annMsg}
              onChange={(e) => setAnnMsg(e.target.value)}
              placeholder="Talabalar uchun xabar matni..."
              className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving || !selectedGroupId}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Guruhga yuborish
            </button>
          </form>

          <div className="space-y-6">
            {/* Incoming messages & notifications */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <Bell className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                  Kiruvchi xabarlar va savollar ({incomingNotifications.length})
                </h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllNotifsRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:underline"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Barchasini o‘qildi belgilash
                  </button>
                )}
              </div>

              {incomingNotifications.length === 0 ? (
                <p className="text-xs text-slate-500">Hozircha kiruvchi xabarlar yo‘q.</p>
              ) : (
                <div className="space-y-2.5">
                  {incomingNotifications.map((n) => {
                    const isRead = n.isReadBy.includes(user.id);
                    return (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                          isRead
                            ? 'border-slate-200 dark:border-[#1677FF]/20 bg-slate-50/70 dark:bg-[#050B18]/60'
                            : 'border-[#00E5FF]/50 bg-[#1677FF]/5 dark:bg-[#1677FF]/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">{n.title}</p>
                            {n.senderName && (
                              <p className="text-[11px] text-[#1677FF] dark:text-[#00E5FF]">
                                Kimdan: {n.senderName}
                              </p>
                            )}
                          </div>
                          {!isRead && (
                            <button
                              type="button"
                              onClick={() => handleMarkNotifRead(n.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#1677FF]/40 px-2 py-0.5 text-[11px] font-semibold text-[#1677FF] dark:text-[#00E5FF]"
                            >
                              <Check className="h-3 w-3" />
                              O‘qildi
                            </button>
                          )}
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">{n.message}</p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {n.createdAt.slice(0, 16).replace('T', ' ')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sent Announcements History */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <MessageSquare className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
                Yuborilgan e’lonlar tarixi ({sentAnnouncements.length})
              </h2>
              {sentAnnouncements.length === 0 ? (
                <p className="text-xs text-slate-500">Hali e’lonlar yuborilmagan.</p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {sentAnnouncements.slice(0, 10).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] p-3 text-xs space-y-1"
                    >
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {n.title}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {n.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PROFILE & PASSWORD */}
      {tab === 'profile' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              O‘qituvchi profili
            </h2>

            <div className="flex items-center gap-4">
              {sanitizeUrl(tchAvatar) ? (
                <img
                  src={sanitizeUrl(tchAvatar)}
                  alt={teacher.fullName}
                  className="h-16 w-16 rounded-2xl object-cover border border-[#00E5FF]/40"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1677FF]/15 font-bold text-xl text-[#1677FF] dark:text-[#00E5FF]">
                  {teacher.fullName.charAt(0)}
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 dark:border-[#1677FF]/40 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#00E5FF]">
                <Upload className="h-3.5 w-3.5" />
                Rasm yuklash
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-500">To‘liq ism</label>
                <input
                  type="text"
                  required
                  value={tchFullName}
                  onChange={(e) => setTchFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500">Telefon raqam</label>
                <input
                  type="tel"
                  value={tchPhone}
                  onChange={(e) => setTchPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] p-3">
                <p className="text-slate-500">Email</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                  {teacher.email}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] p-3">
                <p className="text-slate-500">Mutaxassislik & Tajriba</p>
                <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                  {teacher.specialization} ({teacher.experienceYears} yil)
                </p>
                {teacher.technologies && teacher.technologies.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {teacher.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-[#1677FF]/30 bg-[#1677FF]/10 px-2 py-0.5 text-[11px] font-medium text-[#00E5FF]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500">Qisqacha bio</label>
              <textarea
                rows={3}
                value={tchBio}
                onChange={(e) => setTchBio(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1677FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {saving ? 'Saqlanmoqda...' : 'Profilni saqlash'}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6 space-y-4 self-start"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <KeyRound className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
              Parolni o‘zgartirish
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-500">Joriy parol</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500">
                Yangi parol (kamida 6 belgi)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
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
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1677FF] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] disabled:opacity-50"
            >
              {saving ? 'Yangilanmoqda...' : 'Parolni yangilash'}
            </button>
          </form>
        </div>
      )}
    </DashboardShell>
  );
};
