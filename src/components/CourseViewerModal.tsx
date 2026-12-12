import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Lock, Unlock, X } from 'lucide-react';
import { authFetch, optionalAuthFetch } from '../lib/firebase';
import type { CourseItem, DbUser, Language } from '../types/platform';

interface CourseViewerModalProps {
  courseSlug: string;
  currentUser: DbUser | null;
  language: Language;
  onClose: () => void;
  onRequestAdmission: (programSlug: string) => void;
  onSignIn: () => void;
}

export function CourseViewerModal({
  courseSlug,
  currentUser,
  language,
  onClose,
  onRequestAdmission,
  onSignIn,
}: CourseViewerModalProps) {
  const [course, setCourse] = useState<CourseItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState<string | null>(null);

  const loadCourse = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await optionalAuthFetch(`/api/courses/${encodeURIComponent(courseSlug)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load course');
      setCourse(data.course);
      const firstLesson = data.course?.modules?.[0]?.lessons?.[0];
      if (firstLesson) setActiveLessonId(firstLesson.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load course.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCourse();
  }, [courseSlug, currentUser?.uid]);

  const handleFreeEnroll = async () => {
    if (!currentUser) {
      onSignIn();
      return;
    }
    setEnrolling(true);
    setEnrollMessage(null);
    try {
      const res = await authFetch(`/api/courses/${encodeURIComponent(courseSlug)}/enroll`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not enroll');
      setEnrollMessage('Enrollment confirmed. All course lessons are now unlocked.');
      await loadCourse();
    } catch (err: unknown) {
      setEnrollMessage(err instanceof Error ? err.message : 'Enrollment failed.');
    } finally {
      setEnrolling(false);
    }
  };

  const allLessons = course?.modules?.flatMap((m) => m.lessons) ?? [];
  const activeLesson = allLessons.find((l) => l.id === activeLessonId) ?? allLessons[0] ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={course?.title || 'Course Curriculum'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {course
                ? `${course.level} · ${course.durationWeeks} weeks · ${
                    course.accessType === 'free'
                      ? 'Open Free Curriculum'
                      : course.accessType === 'paid'
                        ? `Enrolled Track (NPR ${course.priceNpr.toLocaleString()})`
                        : 'Private Partner Faculty Track'
                  }`
                : 'Loading curriculum...'}
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-900 dark:text-white">
              {course?.title || 'Course Curriculum'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course viewer"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {loading ? (
          <div className="p-8 text-sm text-slate-500 dark:text-slate-400">
            Verifying enrollment permissions and loading curriculum...
          </div>
        ) : error ? (
          <div className="p-8 text-sm text-red-700 dark:text-red-400">{error}</div>
        ) : course ? (
          <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
            {/* Left Lesson List */}
            <aside className="border-b border-slate-200 bg-slate-50 p-5 md:col-span-5 md:border-r md:border-b-0 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="mb-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Instructor: {course.instructorName}</span>
                {course.enrolled && (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Enrolled
                  </span>
                )}
              </div>

              <div className="space-y-5">
                {course.modules?.map((mod) => (
                  <div key={mod.id}>
                    <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {mod.title}
                    </h3>
                    <div className="space-y-1.5">
                      {mod.lessons.map((lesson) => {
                        const isSelected = activeLesson?.id === lesson.id;
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => setActiveLessonId(lesson.id)}
                            className={`flex w-full items-start justify-between gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-blue-700 bg-white text-slate-950 dark:border-blue-500 dark:bg-slate-900 dark:text-white'
                                : 'border-transparent bg-transparent text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-900'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-medium leading-snug">{lesson.title}</p>
                              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                {lesson.durationMinutes} min ·{' '}
                                {lesson.isPreview
                                  ? 'Public Preview'
                                  : lesson.locked
                                    ? 'Enrollment Required'
                                    : 'Unlocked'}
                              </p>
                            </div>
                            {lesson.locked ? (
                              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            ) : (
                              <Unlock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </aside>

            {/* Right Lesson Content */}
            <div className="p-6 md:col-span-7">
              {enrollMessage && (
                <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
                  {enrollMessage}
                </div>
              )}

              {activeLesson ? (
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span className="tabular-nums">{activeLesson.durationMinutes} min study unit</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeLesson.locked ? 'Server Access Gate Active' : 'Authorized Content'}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                    {activeLesson.title}
                  </h3>

                  {activeLesson.locked ? (
                    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-start gap-3">
                        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div className="space-y-3">
                          <h4 className="font-semibold text-slate-900 dark:text-white">
                            {language === 'ne'
                              ? 'यो पाठ भर्ना भएका विद्यार्थीका लागि सुरक्षित छ'
                              : 'Protected Lesson — Active Enrollment Required'}
                          </h4>
                          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                            Lesson material for paid and private MindSparQ tracks is verified directly on our database server. Public visitors can study preview units, while enrolled students and assigned teachers unlock the full syllabus after admission confirmation.
                          </p>
                          <div className="flex flex-wrap items-center gap-3 pt-2">
                            {course.accessType === 'free' ? (
                              <button
                                type="button"
                                disabled={enrolling}
                                onClick={handleFreeEnroll}
                                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                              >
                                {enrolling ? 'Enrolling...' : 'Enroll Free with Google Account'}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onRequestAdmission(course.programSlug);
                                  }}
                                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                                >
                                  Request Course Admission
                                </button>
                                {!currentUser && (
                                  <button
                                    type="button"
                                    onClick={onSignIn}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                                  >
                                    Already Enrolled? Sign In
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      <p className="max-w-[68ch] whitespace-pre-line text-base leading-relaxed text-slate-700 dark:text-slate-300">
                        {activeLesson.content}
                      </p>

                      {course.accessType === 'free' && !course.enrolled && (
                        <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                          <button
                            type="button"
                            disabled={enrolling}
                            onClick={handleFreeEnroll}
                            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                          >
                            {currentUser
                              ? enrolling
                                ? 'Saving Enrollment...'
                                : 'Track Progress in Learner Portal (Free)'
                              : 'Sign In to Save Course Progress'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No published lessons available in this course yet.</p>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
