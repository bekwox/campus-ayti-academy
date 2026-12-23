import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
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
import { CalendarRange } from 'lucide-react';
import type {
  ActivityLog,
  Application,
  AttendanceRecord,
  Course,
  GradeRecord,
  Group,
  PaymentRecord,
  Student,
} from '../../types/campus';

interface AdminAnalyticsChartsProps {
  students: Student[];
  courses: Course[];
  groups: Group[];
  applications: Application[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  payments: PaymentRecord[];
  activities: ActivityLog[];
}

const tooltipStyle = {
  backgroundColor: '#071329',
  borderColor: 'rgba(0, 229, 255, 0.35)',
  borderRadius: '0.75rem',
  color: '#F8FAFC',
  fontSize: '12px',
};

const EmptyChartState: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-[#1677FF]/25 bg-slate-50/50 dark:bg-[#050B18]/50 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
    {message}
  </div>
);

export const AdminAnalyticsCharts: React.FC<AdminAnalyticsChartsProps> = ({
  students,
  courses,
  groups,
  applications,
  attendance,
  grades,
  payments,
  activities,
}) => {
  const [preset, setPreset] = useState<'all' | '7d' | '30d' | '90d' | 'custom'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const { rangeStart, rangeEnd } = useMemo(() => {
    const today = new Date();
    const endIso = toDate || today.toISOString().slice(0, 10);
    if (preset === 'all') return { rangeStart: '', rangeEnd: '' };
    if (preset === 'custom') return { rangeStart: fromDate, rangeEnd: toDate };
    const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90;
    const start = new Date(today.getTime() - days * 24 * 60 * 60 * 1000);
    return { rangeStart: start.toISOString().slice(0, 10), rangeEnd: endIso };
  }, [preset, fromDate, toDate]);

  const inRange = (dateStr?: string) => {
    if (!dateStr) return false;
    const ymd = dateStr.slice(0, 10);
    if (rangeStart && ymd < rangeStart) return false;
    if (rangeEnd && ymd > rangeEnd) return false;
    return true;
  };

  const filteredStudents = useMemo(
    () => (rangeStart || rangeEnd ? students.filter((s) => inRange(s.createdAt)) : students),
    [students, rangeStart, rangeEnd],
  );
  const filteredApps = useMemo(
    () => (rangeStart || rangeEnd ? applications.filter((a) => inRange(a.createdAt)) : applications),
    [applications, rangeStart, rangeEnd],
  );
  const filteredAttendance = useMemo(
    () => (rangeStart || rangeEnd ? attendance.filter((a) => inRange(a.date)) : attendance),
    [attendance, rangeStart, rangeEnd],
  );
  const filteredGrades = useMemo(
    () => (rangeStart || rangeEnd ? grades.filter((g) => inRange(g.date)) : grades),
    [grades, rangeStart, rangeEnd],
  );
  const filteredActivities = useMemo(
    () => (rangeStart || rangeEnd ? activities.filter((a) => inRange(a.createdAt)) : activities),
    [activities, rangeStart, rangeEnd],
  );

  // 1. Course Popularity
  const coursePopularity = useMemo(
    () =>
      courses.map((c) => ({
        name: c.title.length > 18 ? `${c.title.slice(0, 16)}…` : c.title,
        students: filteredStudents.filter((s) => s.courseId === c.id).length,
        groups: groups.filter((g) => g.courseId === c.id).length,
      })),
    [courses, filteredStudents, groups],
  );

  // 2. Student Growth & Registration Stats by Month
  const growthSeries = useMemo(() => {
    const map = new Map<string, { period: string; students: number; applications: number }>();
    const touch = (ym: string) => {
      if (!/^\d{4}-\d{2}$/.test(ym)) return null;
      let row = map.get(ym);
      if (!row) {
        row = { period: ym, students: 0, applications: 0 };
        map.set(ym, row);
      }
      return row;
    };
    for (const s of filteredStudents) {
      const r = touch(String(s.createdAt || '').slice(0, 7));
      if (r) r.students += 1;
    }
    for (const a of filteredApps) {
      const r = touch(String(a.createdAt || '').slice(0, 7));
      if (r) r.applications += 1;
    }
    return Array.from(map.values()).sort((a, b) => a.period.localeCompare(b.period));
  }, [filteredStudents, filteredApps]);

  // 3. Registration Status Breakdown
  const applicationBreakdown = useMemo(() => {
    const statuses: { name: Application['status']; color: string }[] = [
      { name: 'Tasdiqlangan', color: '#10B981' },
      { name: "Ko'rib chiqilmoqda", color: '#00E5FF' },
      { name: 'Kutilmoqda', color: '#F59E0B' },
      { name: 'Rad etilgan', color: '#EF4444' },
    ];
    return statuses
      .map((item) => ({
        name: item.name,
        value: filteredApps.filter((a) => a.status === item.name).length,
        color: item.color,
      }))
      .filter((x) => x.value > 0);
  }, [filteredApps]);

  // 4. Attendance Trends by Date
  const attendanceTrend = useMemo(() => {
    const map = new Map<string, { date: string; kelgan: number; kechikkan: number; kelmagan: number }>();
    for (const rec of filteredAttendance) {
      const d = rec.date.slice(0, 10);
      let row = map.get(d);
      if (!row) {
        row = { date: d, kelgan: 0, kechikkan: 0, kelmagan: 0 };
        map.set(d, row);
      }
      if (rec.status === 'Kelgan') row.kelgan += 1;
      else if (rec.status === 'Kechikkan') row.kechikkan += 1;
      else row.kelmagan += 1;
    }
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
  }, [filteredAttendance]);

  // 5. Academic Performance by Course
  const academicByCourse = useMemo(() => {
    return courses
      .map((c) => {
        const crsGrades = filteredGrades.filter((g) => g.courseId === c.id && g.maxScore > 0);
        if (crsGrades.length === 0) return null;
        const avg = Math.round(
          crsGrades.reduce((acc, g) => acc + (g.score / g.maxScore) * 100, 0) / crsGrades.length,
        );
        return {
          name: c.title.length > 18 ? `${c.title.slice(0, 16)}…` : c.title,
          averagePercent: avg,
          count: crsGrades.length,
        };
      })
      .filter((x): x is { name: string; averagePercent: number; count: number } => Boolean(x));
  }, [courses, filteredGrades]);

  // 6. Monthly Revenue & Activity Summary
  const monthlyFinanceAndActivity = useMemo(() => {
    const map = new Map<string, { month: string; revenueMillion: number; activities: number }>();
    const touch = (ym: string) => {
      if (!/^\d{4}-\d{2}$/.test(ym)) return null;
      let row = map.get(ym);
      if (!row) {
        row = { month: ym, revenueMillion: 0, activities: 0 };
        map.set(ym, row);
      }
      return row;
    };
    for (const p of payments) {
      for (const tx of p.history || []) {
        if ((rangeStart || rangeEnd) && !inRange(tx.date)) continue;
        const row = touch(String(tx.date || '').slice(0, 7));
        if (row) row.revenueMillion += Number(tx.amount || 0);
      }
    }
    for (const act of filteredActivities) {
      const row = touch(String(act.createdAt || '').slice(0, 7));
      if (row) row.activities += 1;
    }
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((x) => ({
        month: x.month,
        revenue: x.revenueMillion,
        activities: x.activities,
      }));
  }, [payments, filteredActivities, rangeStart, rangeEnd]);

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <CalendarRange className="h-4 w-4 text-[#1677FF] dark:text-[#00E5FF]" />
          <span>Analitika davri:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'Barcha vaqt' },
              { id: '7d', label: '7 kun' },
              { id: '30d', label: '30 kun' },
              { id: '90d', label: '90 kun' },
              { id: 'custom', label: 'Sana tanlash' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setPreset(btn.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                preset === btn.id
                  ? 'bg-[#1677FF] text-white'
                  : 'border border-slate-200 dark:border-[#1677FF]/30 text-slate-600 dark:text-slate-300 hover:border-[#00E5FF]'
              }`}
            >
              {btn.label}
            </button>
          ))}
          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                aria-label="Boshlanish sanasi"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1 text-xs"
              />
              <span className="text-xs text-slate-400">—</span>
              <input
                type="date"
                aria-label="Tugash sanasi"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-[#1677FF]/40 bg-white dark:bg-[#050B18] px-2.5 py-1 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Course Popularity */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Kurslar mashhurligi va guruhlar
          </h2>
          {coursePopularity.length === 0 ? (
            <div className="mt-4">
              <EmptyChartState message="Tanlangan davrda kurs maʼlumotlari topilmadi." />
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={coursePopularity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="students" name="Talabalar" fill="#1677FF" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="groups" name="Guruhlar" fill="#00E5FF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Student Growth & Registrations */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Talabalar o‘sishi va ro‘yxatdan o‘tish dinamikasi
          </h2>
          {growthSeries.length === 0 ? (
            <div className="mt-4">
              <EmptyChartState message="Tanlangan davrda talaba yoki ariza ro‘yxatlari mavjud emas." />
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="students"
                    name="Yangi talabalar"
                    stroke="#00E5FF"
                    fill="#00E5FF"
                    fillOpacity={0.2}
                  />
                  <Area
                    type="monotone"
                    dataKey="applications"
                    name="Arizalar"
                    stroke="#1677FF"
                    fill="#1677FF"
                    fillOpacity={0.25}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Attendance Trends */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Davomat dinamikasi (so‘nggi kunlar)
          </h2>
          {attendanceTrend.length === 0 ? (
            <div className="mt-4">
              <EmptyChartState message="Tanlangan davrda davomat yozuvlari mavjud emas." />
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="kelgan" name="Kelgan" stackId="att" fill="#10B981" />
                  <Bar dataKey="kechikkan" name="Kechikkan" stackId="att" fill="#F59E0B" />
                  <Bar dataKey="kelmagan" name="Kelmagan" stackId="att" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Registration Status Breakdown */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Qabul arizalari holati bo‘yicha statistika
          </h2>
          {applicationBreakdown.length === 0 ? (
            <div className="mt-4">
              <EmptyChartState message="Tanlangan davrda qabul arizalari mavjud emas." />
            </div>
          ) : (
            <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={applicationBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={4}
                    >
                      {applicationBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#00E5FF' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {applicationBreakdown.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-[#1677FF]/20 px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <strong className="font-mono text-slate-900 dark:text-white">{item.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Academic Performance */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Akademik o‘zlashtirish ko‘rsatkichi (%)
          </h2>
          {academicByCourse.length === 0 ? (
            <div className="mt-4">
              <EmptyChartState message="Tanlangan davrda baholash natijalari kiritilmagan." />
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={academicByCourse}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="averagePercent"
                    name="O'rtacha baho (%)"
                    fill="#00E5FF"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Monthly Activity & Revenue */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Oylik tushum va tizim faolligi
          </h2>
          {monthlyFinanceAndActivity.length === 0 ? (
            <div className="mt-4">
              <EmptyChartState message="Tanlangan davrda tranzaksiyalar va faollik yozuvlari yo‘q." />
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyFinanceAndActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis yAxisId="right" orientation="right" allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    yAxisId="left"
                    dataKey="revenue"
                    name="To'lovlar (so'm)"
                    fill="#1677FF"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="activities"
                    name="Faoliyatlar soni"
                    fill="#00E5FF"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
