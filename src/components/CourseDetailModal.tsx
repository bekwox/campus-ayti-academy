import React, { useEffect, useState } from 'react';
import { BookOpen, Check, Clock, GraduationCap, X } from 'lucide-react';
import type { Course, PublicTeacher } from '../types/campus';
import { sanitizeUrl } from '../utils/sanitize';

interface CourseDetailModalProps {
  course: Course | null;
  teacher: PublicTeacher | null;
  onClose: () => void;
  onEnroll: (courseId: string) => void;
}

export const CourseDetailModal: React.FC<CourseDetailModalProps> = ({
  course,
  teacher,
  onClose,
  onEnroll,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [course?.id, course?.imageUrl]);

  if (!course) return null;

  const safeImageUrl = course.imageUrl ? sanitizeUrl(course.imageUrl) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="my-8 w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl">
        <div className="relative h-52 w-full bg-slate-900">
          {safeImageUrl && !imgFailed ? (
            <img
              src={safeImageUrl}
              alt={course.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A1628] via-[#0F213E] to-[#1D4ED8]/40 p-6">
              <GraduationCap className="h-14 w-14 text-blue-400" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="absolute right-4 top-4 rounded-lg bg-slate-950/60 p-2 text-white hover:bg-slate-950/80"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-4 left-6 right-6">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-300">
              <span>{course.category}</span>
              <span aria-hidden="true">·</span>
              <span>{course.level}</span>
              <span aria-hidden="true">·</span>
              <span>{course.duration}</span>
            </div>
            <h2 className="mt-1 text-2xl font-bold text-white">{course.title}</h2>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {course.description}
          </p>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <BookOpen className="h-4 w-4 text-blue-600" />
                O‘quv dasturi (Curriculum)
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                {course.curriculum.map((mod, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                      0{idx + 1}.
                    </span>
                    <span>{mod}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Check className="h-4 w-4 text-blue-600" />
                Kurs natijalari
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                {course.outcomes.map((out, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{out}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {teacher && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Yo‘nalish mentori · {teacher.experienceYears} yillik tajriba
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                {teacher.fullName} — {teacher.specialization}
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{teacher.bio}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              <Clock className="h-4 w-4 text-blue-600" />
              <span>{course.duration}</span>
              {course.priceLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {course.priceLabel}
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnroll(course.id);
              }}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              Kursga yozilish
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
