import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  Copy,
  GraduationCap,
  Mail,
  Phone,
  ShieldAlert,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { sanitizeUrl } from '../../utils/sanitize';
import type {
  Application,
  AttendanceRecord,
  ContactMessage,
  Course,
  GradeRecord,
  Group,
  ScheduleItem,
  Student,
  Teacher,
} from '../../types/campus';

const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, children }) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#1677FF]/40 bg-white dark:bg-[#071329] p-6 shadow-2xl cyber-glow-border"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-[#1677FF]/25 pb-4">
          <div className="min-w-0">
            {subtitle && (
              <p className="text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF]">{subtitle}</p>
            )}
            <h3 className="mt-0.5 truncate font-display text-lg font-bold text-slate-900 dark:text-white">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="rounded-lg border border-slate-200 dark:border-[#1677FF]/30 p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5 space-y-5">{children}</div>
      </div>
    </div>
  );
};

export const StudentDetailModal: React.FC<{
  student: Student;
  course?: Course;
  group?: Group;
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  onClose: () => void;
  onEdit: (s: Student) => void;
}> = ({ student, course, group, attendance, grades, onClose, onEdit }) => {
  const safeAvatar = sanitizeUrl(student.avatarUrl);
  const stuAttendance = attendance.filter((a) => a.studentId === student.id);
  const present = stuAttendance.filter((a) => a.status === 'Kelgan').length;
  const late = stuAttendance.filter((a) => a.status === 'Kechikkan').length;
  const absent = stuAttendance.filter((a) => a.status === 'Kelmagan').length;
  const attRate =
    stuAttendance.length > 0 ? Math.round(((present + late) / stuAttendance.length) * 100) : 0;

  const stuGrades = grades.filter((g) => g.studentId === student.id);
  const avgGrade =
    stuGrades.length > 0
      ? Math.round(
          stuGrades.reduce((acc, g) => acc + (g.maxScore > 0 ? (g.score / g.maxScore) * 100 : 0), 0) /
            stuGrades.length,
        )
      : 0;

  return (
    <ModalShell
      title={student.fullName}
      subtitle={`Talaba kabineti maʼlumotlari · ${student.studentCode}`}
      onClose={onClose}
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#1677FF]/40 bg-[#050B18] font-display text-lg font-bold text-[#00E5FF]">
          {safeAvatar ? (
            <img src={safeAvatar} alt={student.fullName} className="h-full w-full object-cover" />
          ) : (
            student.fullName.slice(0, 2).toUpperCase()
          )}
        </div>
        <div className="flex-1 min-w-[200px] space-y-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[#1677FF]/15 px-2 py-0.5 font-semibold text-[#1677FF] dark:bg-[#00E5FF]/15 dark:text-[#00E5FF]">
              {student.status}
            </span>
            <span
              className={`rounded px-2 py-0.5 font-semibold ${
                student.accountStatus === 'Muzlatilgan'
                  ? 'bg-red-500/15 text-red-500'
                  : 'bg-emerald-500/15 text-emerald-500'
              }`}
            >
              Hisob: {student.accountStatus || 'Faol'}
            </span>
          </div>
          <p className="font-mono text-slate-600 dark:text-slate-300">
            {student.email} · {student.phone || 'Telefon kiritilmagan'}
          </p>
          <p className="text-slate-500">
            Tug‘ilgan sana: <span className="font-mono">{student.birthDate}</span> · Ro‘yxatga olingan:{' '}
            <span className="font-mono">{student.createdAt.slice(0, 10)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onEdit(student);
            onClose();
          }}
          className="rounded-lg bg-[#1677FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
        >
          Tahrirlash
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3">
          <p className="text-[11px] text-slate-500">Yo‘nalish / Guruh</p>
          <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white truncate">
            {course?.title || 'Biriktirilmagan'}
          </p>
          <p className="text-[11px] text-[#1677FF] dark:text-[#00E5FF]">{group?.name || '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3">
          <p className="text-[11px] text-slate-500">Kurs progressi</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#00E5FF]">{student.progressPercent}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3">
          <p className="text-[11px] text-slate-500">Davomat ({stuAttendance.length} dars)</p>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-500">{attRate}%</p>
          <p className="text-[10px] text-slate-500">
            Kelgan: {present} · Kech: {late} · Yo‘q: {absent}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3">
          <p className="text-[11px] text-slate-500">O‘rtacha baho ({stuGrades.length})</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#1677FF] dark:text-[#00E5FF]">
            {avgGrade}%
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
            <Calendar className="h-3.5 w-3.5 text-[#00E5FF]" />
            So‘nggi davomat tarixi
          </h4>
          {stuAttendance.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">Hozircha davomat yozuvlari yo‘q.</p>
          ) : (
            <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto text-xs">
              {stuAttendance.slice(0, 12).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-[#050B18] px-2.5 py-1.5"
                >
                  <span className="font-mono text-slate-600 dark:text-slate-300">{a.date}</span>
                  <span
                    className={`font-semibold ${
                      a.status === 'Kelgan'
                        ? 'text-emerald-500'
                        : a.status === 'Kechikkan'
                          ? 'text-amber-500'
                          : 'text-red-500'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
            <Award className="h-3.5 w-3.5 text-[#00E5FF]" />
            Baholar jurnali
          </h4>
          {stuGrades.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">Hozircha baholar kiritilmagan.</p>
          ) : (
            <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto text-xs">
              {stuGrades.slice(0, 12).map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-[#050B18] px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-white">{g.title}</p>
                    <p className="font-mono text-[10px] text-slate-500">{g.date}</p>
                  </div>
                  <span className="shrink-0 font-mono font-bold text-[#00E5FF]">
                    {g.score}/{g.maxScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

export const TeacherDetailModal: React.FC<{
  teacher: Teacher;
  courses: Course[];
  groups: Group[];
  students: Student[];
  schedules: ScheduleItem[];
  onClose: () => void;
  onEdit: (t: Teacher) => void;
}> = ({ teacher, courses, groups, students, schedules, onClose, onEdit }) => {
  const safeAvatar = sanitizeUrl(teacher.avatarUrl);
  const assignedCourses = courses.filter(
    (c) => teacher.assignedCourseIds?.includes(c.id) || c.teacherId === teacher.id,
  );
  const teacherGroups = groups.filter((g) => g.teacherId === teacher.id);
  const groupIds = new Set(teacherGroups.map((g) => g.id));
  const teacherSchedules = schedules.filter((s) => groupIds.has(s.groupId));
  const teacherStudentsCount = students.filter((s) => groupIds.has(s.groupId)).length;

  return (
    <ModalShell
      title={teacher.fullName}
      subtitle={`O‘qituvchi profili · ${teacher.specialization}`}
      onClose={onClose}
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#1677FF]/40 bg-[#050B18] font-display text-lg font-bold text-[#00E5FF]">
          {safeAvatar ? (
            <img src={safeAvatar} alt={teacher.fullName} className="h-full w-full object-cover" />
          ) : (
            teacher.fullName.slice(0, 2).toUpperCase()
          )}
        </div>
        <div className="flex-1 min-w-[200px] space-y-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded px-2 py-0.5 font-semibold ${
                (teacher.status || 'Faol') === 'Faol'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-amber-500/15 text-amber-500'
              }`}
            >
              {teacher.status || 'Faol'}
            </span>
            <span className="font-mono text-[#1677FF] dark:text-[#00E5FF]">
              {teacher.experienceYears} yil tajriba
            </span>
          </div>
          <p className="font-mono text-slate-600 dark:text-slate-300">
            {teacher.email} · {teacher.phone || 'Telefon kiritilmagan'}
          </p>
          {teacher.bio && <p className="text-slate-500 dark:text-slate-400">{teacher.bio}</p>}
        </div>
        <button
          type="button"
          onClick={() => {
            onEdit(teacher);
            onClose();
          }}
          className="rounded-lg bg-[#1677FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18]"
        >
          Tahrirlash
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3">
          <p className="text-[11px] text-slate-500">Biriktirilgan kurslar</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#00E5FF]">{assignedCourses.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3">
          <p className="text-[11px] text-slate-500">Faol guruhlar</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#1677FF] dark:text-[#00E5FF]">
            {teacherGroups.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3">
          <p className="text-[11px] text-slate-500">Jami talabalari</p>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-500">{teacherStudentsCount}</p>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
          <BookOpen className="h-3.5 w-3.5 text-[#00E5FF]" />
          Biriktirilgan kurslar va guruhlar
        </h4>
        <div className="flex flex-wrap gap-2">
          {assignedCourses.length === 0 ? (
            <span className="text-xs text-slate-500">Hozircha kurs biriktirilmagan.</span>
          ) : (
            assignedCourses.map((c) => (
              <span
                key={c.id}
                className="rounded-lg border border-[#1677FF]/30 bg-[#1677FF]/10 px-2.5 py-1 text-xs font-medium text-[#1677FF] dark:text-[#00E5FF]"
              >
                {c.title}
              </span>
            ))
          )}
        </div>
        {teacherGroups.length > 0 && (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {teacherGroups.map((g) => (
              <div
                key={g.id}
                className="rounded-lg border border-slate-200 dark:border-[#1677FF]/20 bg-slate-50 dark:bg-[#050B18] p-2.5 text-xs"
              >
                <p className="font-semibold text-slate-900 dark:text-white">{g.name}</p>
                <p className="text-slate-500">
                  {g.room} · {g.scheduleSummary}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
          <Calendar className="h-3.5 w-3.5 text-[#00E5FF]" />
          Dars jadvali ({teacherSchedules.length})
        </h4>
        {teacherSchedules.length === 0 ? (
          <p className="text-xs text-slate-500">Hozircha jadval darslari kiritilmagan.</p>
        ) : (
          <div className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
            {teacherSchedules.map((sch) => {
              const grp = groups.find((g) => g.id === sch.groupId);
              return (
                <div
                  key={sch.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-[#050B18] px-3 py-2"
                >
                  <span>
                    <strong className="text-[#1677FF] dark:text-[#00E5FF]">{sch.dayOfWeek}</strong> ·{' '}
                    {sch.startTime}–{sch.endTime} · {grp?.name || 'Guruh'} ({sch.room})
                  </span>
                  <span className="text-slate-500">{sch.topic}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
};

export const ApplicationDetailModal: React.FC<{
  application: Application;
  course?: Course;
  groups: Group[];
  busy: boolean;
  onClose: () => void;
  onReview: (
    id: string,
    decision: Application['status'],
    customNote: string,
    groupId: string,
  ) => Promise<void> | void;
}> = ({ application, course, groups, busy, onClose, onReview }) => {
  const courseGroups = groups.filter((g) => g.courseId === application.courseId);
  const [selectedGroupId, setSelectedGroupId] = useState(
    courseGroups[0]?.id || groups[0]?.id || '',
  );
  const [reviewNote, setReviewNote] = useState(application.reviewNote || '');

  return (
    <ModalShell
      title={application.fullName}
      subtitle={`Qabul arizasi · ${course?.title || 'Kurs'}`}
      onClose={onClose}
    >
      <div className="grid gap-3 sm:grid-cols-2 text-xs">
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3 space-y-1">
          <p className="text-slate-500">Aloqa maʼlumotlari</p>
          <p className="font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF]">
            {application.phone}
          </p>
          {application.email && <p className="font-mono text-slate-600 dark:text-slate-300">{application.email}</p>}
          {application.age !== undefined && <p className="text-slate-500">Yoshi: {application.age}</p>}
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3 space-y-1">
          <p className="text-slate-500">Ariza tafsilotlari</p>
          <p className="font-semibold text-slate-900 dark:text-white">Holat: {application.status}</p>
          <p className="text-slate-500">Qulay vaqt: {application.preferredSchedule}</p>
          <p className="font-mono text-slate-500">Sana: {application.createdAt.slice(0, 10)}</p>
        </div>
      </div>

      {application.notes && (
        <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-3 text-xs">
          <p className="font-semibold text-slate-700 dark:text-slate-300">Ariza beruvchi izohi:</p>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{application.notes}</p>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Tasdiqlashda biriktiriladigan guruh
          </label>
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
          >
            {(courseGroups.length > 0 ? courseGroups : groups).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.scheduleSummary})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Ichki ko‘rib chiqish izohi (reviewNote)
          </label>
          <textarea
            rows={2}
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Masalan: Suhbatdan o‘tdi, guruhga qabul qilindi..."
            className="w-full rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            await onReview(application.id, 'Tasdiqlangan', reviewNote, selectedGroupId);
            onClose();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Check className="h-3.5 w-3.5" />
          Tasdiqlash
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            await onReview(application.id, "Ko'rib chiqilmoqda", reviewNote, selectedGroupId);
            onClose();
          }}
          className="rounded-lg border border-[#1677FF]/50 px-3.5 py-2 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] disabled:opacity-50"
        >
          Ko‘rib chiqilmoqda
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            await onReview(application.id, 'Kutilmoqda', reviewNote, selectedGroupId);
            onClose();
          }}
          className="rounded-lg border border-amber-400/50 px-3.5 py-2 text-xs font-semibold text-amber-500 disabled:opacity-50"
        >
          Kutilmoqda
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            await onReview(application.id, 'Rad etilgan', reviewNote, selectedGroupId);
            onClose();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/50 px-3.5 py-2 text-xs font-semibold text-red-500 disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5" />
          Rad etish
        </button>
      </div>
    </ModalShell>
  );
};

export const ContactMessageDetailModal: React.FC<{
  messageItem: ContactMessage;
  busy: boolean;
  onCopyPhone: (phone: string) => void;
  copiedPhone: string | null;
  onUpdateStatus: (id: string, status: ContactMessage['status']) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
  onClose: () => void;
}> = ({
  messageItem,
  busy,
  onCopyPhone,
  copiedPhone,
  onUpdateStatus,
  onDelete,
  onClose,
}) => {
  const [confirming, setConfirming] = useState(false);

  return (
    <ModalShell
      title={messageItem.subject}
      subtitle={`Murojaat · ${messageItem.fullName}`}
      onClose={onClose}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-slate-500">
          {messageItem.createdAt.slice(0, 16).replace('T', ' ')}
        </span>
        <span
          className={`rounded px-2.5 py-0.5 font-semibold ${
            messageItem.status === 'Javob berildi' || messageItem.status === 'Javob berilgan'
              ? 'bg-emerald-500/15 text-emerald-500'
              : messageItem.status === "Ko'rib chiqilmoqda" ||
                  messageItem.status === "Ko'rib chiqilgan"
                ? 'bg-[#1677FF]/15 text-[#1677FF] dark:text-[#00E5FF]'
                : 'bg-amber-500/15 text-amber-500'
          }`}
        >
          {messageItem.status === "Ko'rib chiqilmoqda"
            ? 'Ko‘rib chiqilmoqda'
            : messageItem.status === 'Javob berilgan'
              ? 'Javob berildi'
              : messageItem.status}
        </span>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#1677FF]/25 bg-slate-50 dark:bg-[#050B18] p-4 space-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`tel:${messageItem.phone.replace(/[^\d+]/g, '')}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1677FF]/10 px-2.5 py-1 font-mono font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:bg-[#1677FF]/20 transition-colors"
          >
            <Phone className="h-3.5 w-3.5" />
            {messageItem.phone}
          </a>
          <button
            type="button"
            onClick={() => onCopyPhone(messageItem.phone)}
            className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-[#1677FF]/40 px-2 py-1 text-[11px]"
          >
            <Copy className="h-3 w-3" />
            {copiedPhone === messageItem.phone ? 'Nusxalandi' : 'Nusxalash'}
          </button>
          {messageItem.email && (
            <span className="inline-flex items-center gap-1 font-mono text-slate-500">
              <Mail className="h-3.5 w-3.5" />
              {messageItem.email}
            </span>
          )}
        </div>
        <p className="pt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
          {messageItem.message}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          {messageItem.status !== "Ko'rib chiqilmoqda" && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onUpdateStatus(messageItem.id, "Ko'rib chiqilmoqda");
                onClose();
              }}
              className="rounded-lg border border-[#1677FF]/45 px-3 py-1.5 text-xs font-semibold text-[#1677FF] dark:text-[#00E5FF] hover:bg-[#1677FF]/10 disabled:opacity-50"
            >
              Ko‘rib chiqilmoqda
            </button>
          )}
          {messageItem.status !== 'Javob berildi' && messageItem.status !== 'Javob berilgan' && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onUpdateStatus(messageItem.id, 'Javob berildi');
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Javob berildi
            </button>
          )}
        </div>

        {confirming ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onDelete(messageItem.id);
                onClose();
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              O‘chirishni tasdiqlash
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs"
            >
              Bekor
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-lg border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10"
          >
            Xabarni o‘chirish
          </button>
        )}
      </div>
    </ModalShell>
  );
};
