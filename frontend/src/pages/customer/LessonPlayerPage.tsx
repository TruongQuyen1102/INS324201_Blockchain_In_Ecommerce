import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Download,
  FileCode2,
  Info,
  Lock,
  Maximize2,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Footer } from '../../components/layout/Footer';
import { LiveChatWidget } from '../../components/chat/LiveChatWidget';
import { ToastStack } from '../../components/layout/CustomerLayout';
import { CertificateModal } from '../../components/common/CertificateModal';

export const LessonPlayerPage: React.FC = () => {
  const { courseCode } = useParams();
  const { currentUser, courses, getEnrollmentForCourse, toggleLessonComplete, showToast } =
    useApp();

  const course = courses.find(
    (c) => c.course_code.toLowerCase() === (courseCode ?? '').toLowerCase()
  );
  const enrollment = course ? getEnrollmentForCourse(course.course_id) : undefined;

  const flatLessons = useMemo(() => {
    if (!course) return [];
    return course.modules.flatMap((m) =>
      m.lessons.map((lesson) => ({ ...lesson, moduleTitle: m.title, moduleId: m.module_id }))
    );
  }, [course]);

  // Default to first uncompleted lesson (e.g. 1.4 Server Actions in Next.js course!)
  const defaultLessonIndex = useMemo(() => {
    if (!enrollment || flatLessons.length === 0) return 0;
    const firstIncomplete = flatLessons.findIndex(
      (l) => !enrollment.completed_lectures.includes(l.lesson_id)
    );
    return firstIncomplete >= 0 ? firstIncomplete : 0;
  }, [enrollment?.enrollment_id, flatLessons.length]);

  const [activeLessonIdx, setActiveLessonIdx] = useState<number>(defaultLessonIndex);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState('1x');
  const [activeTab, setActiveTab] = useState<'overview' | 'resources' | 'notes'>('overview');
  const [openModules, setOpenModules] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    if (course?.modules[0]) map[course.modules[0].module_id] = true;
    return map;
  });
  const [noteInput, setNoteInput] = useState('');
  const [notes, setNotes] = useState<string[]>([
    'Provisional access unlocks immediately after 2 Sepolia confirmations — full certificate at 40/40 blocks.',
  ]);
  const [certOpen, setCertOpen] = useState(false);

  if (!course || !currentUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Lesson Player Unavailable</h1>
        <p className="text-sm text-[#757575] mb-5">
          Please sign in and enroll in this course to access full lectures.
        </p>
        <Link
          to="/my-learning"
          className="px-5 py-2.5 rounded-lg bg-[#0056D2] text-white text-sm font-semibold"
        >
          Back to My Learning
        </Link>
      </div>
    );
  }

  if (!enrollment || enrollment.access_status === 'Revoked') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <Lock className="w-12 h-12 text-[#D32F2F] mb-3" />
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Enrollment Required</h1>
        <p className="text-sm text-[#757575] mb-5 max-w-md">
          You need an active or provisional enrollment (≥ 2 block confirmations) to watch lectures
          for <strong>{course.title}</strong>.
        </p>
        <Link
          to={`/courses/${course.course_code}`}
          className="px-5 py-2.5 rounded-lg bg-[#0056D2] text-white text-sm font-semibold"
        >
          View Course Details
        </Link>
      </div>
    );
  }

  const currentLesson = flatLessons[activeLessonIdx] ?? flatLessons[0];
  const isCurrentCompleted = enrollment.completed_lectures.includes(currentLesson.lesson_id);
  const canIssueCertificate =
    enrollment.access_status === 'Active' && enrollment.progress_percent >= 100;

  const handleMarkCompleteAndNext = () => {
    if (!isCurrentCompleted) {
      toggleLessonComplete(course.course_id, currentLesson.lesson_id);
      showToast(`Completed "${currentLesson.code} ${currentLesson.title}"!`, 'success');
    }
    if (activeLessonIdx < flatLessons.length - 1) {
      const nextLesson = flatLessons[activeLessonIdx + 1];
      setActiveLessonIdx(activeLessonIdx + 1);
      setOpenModules((prev) => ({ ...prev, [nextLesson.moduleId]: true }));
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setNotes((prev) => [noteInput.trim(), ...prev]);
    setNoteInput('');
    showToast('Lesson note saved.', 'success');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Dark Navy Lesson Player Top Bar */}
      <header className="bg-[#002761] text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/my-learning"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#CFE2FF] hover:text-white shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to My Learning
            </Link>
            <span className="text-white/25 hidden sm:inline">|</span>
            <span className="font-bold text-sm sm:text-base truncate hidden sm:inline">
              {course.title}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-[#BDD3F5] font-medium">
              {enrollment.completed_lectures.length} / {flatLessons.length} Lessons (
              {Math.round(enrollment.progress_percent)}%)
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                enrollment.access_status === 'Active'
                  ? 'bg-[#1B8057] text-white'
                  : 'bg-[#0056D2] text-white'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-white" />
              {enrollment.access_status === 'Active'
                ? 'Active Access (40/40 Finalized)'
                : `Provisional Access (${enrollment.confirmations ?? 2}/40 Blocks)`}
            </span>
            <Link
              to="/profile"
              className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold text-white/90 hover:text-white"
            >
              <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center">
                {currentUser.full_name.slice(0, 2).toUpperCase()}
              </span>
              <span className="hidden lg:inline">{currentUser.full_name}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Video Player + Controls + Tabs */}
        <div className="lg:col-span-8 space-y-5">
          {/* Interactive HD Code / Video Player */}
          <div className="rounded-2xl overflow-hidden bg-[#061124] border border-[#1B2C4B] shadow-xl">
            <div className="p-4 sm:p-6 min-h-[340px] sm:min-h-[420px] flex flex-col justify-between relative">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-white">
                  <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
                  {currentLesson.code} {currentLesson.title}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/10 text-[11px] font-bold text-[#CFE2FF]">
                  1080p HD
                </span>
              </div>

              {/* Code Window Stage */}
              <div className="my-6 mx-auto w-full max-w-2xl rounded-xl bg-[#0B172A] border border-white/10 shadow-2xl overflow-hidden">
                <div className="px-4 py-2.5 bg-[#0F1E36] border-b border-white/10 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                    <span className="ml-2 font-mono text-[#94A3B8]">
                      {currentLesson.code_filename ?? 'src/index.ts'}
                    </span>
                  </div>
                  <span className="text-[#60A5FA] font-medium">
                    {currentLesson.code_language ?? 'TypeScript'}
                  </span>
                </div>
                <pre className="p-5 text-xs sm:text-sm font-mono text-[#E2E8F0] leading-relaxed overflow-x-auto">
                  <code>{currentLesson.code_snippet}</code>
                </pre>
              </div>

              {/* Player Scrubber Controls */}
              <div className="space-y-2.5">
                <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-[#0056D2] rounded-full transition-all"
                    style={{ width: isPlaying ? '38%' : '20%' }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#CFE2FF]">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((v) => !v)}
                      className="p-1.5 rounded hover:bg-white/10 text-white cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <Volume2 className="w-4 h-4" />
                    <span className="font-mono">06:42 / {currentLesson.duration}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPlaybackSpeed((s) => (s === '1x' ? '1.25x' : s === '1.25x' ? '1.5x' : '1x'))
                      }
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
                    >
                      {playbackSpeed}
                    </button>
                    <span className="px-2 py-0.5 rounded bg-white/10 font-semibold">CC</span>
                    <Maximize2 className="w-4 h-4 ml-1" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Lesson Title + Navigation + Provisional Banner */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-[#002761]">
                  {currentLesson.code} {currentLesson.title}
                </h1>
                <p className="text-xs text-[#757575] mt-1">
                  {currentLesson.moduleTitle} • Instructor: {course.instructor_name}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={activeLessonIdx === 0}
                  onClick={() => setActiveLessonIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DAE1ED] text-sm font-semibold text-[#002761] hover:bg-[#F3F8FF] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={handleMarkCompleteAndNext}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-semibold cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {isCurrentCompleted ? 'Next Lesson' : 'Mark Complete & Next'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {enrollment.access_status === 'Provisional' && (
              <div className="rounded-xl bg-[#FFF8EE] border border-[#FFD699] p-3.5 flex items-start gap-2.5 text-xs text-[#7C4000]">
                <Info className="w-4 h-4 text-[#F28100] shrink-0 mt-0.5" />
                <span>
                  <strong>Provisional Access ({enrollment.confirmations ?? 2}/40 Sepolia Blocks):</strong>{' '}
                  All video lectures &amp; downloadable code resources are unlocked. Official
                  certificate generation will unlock automatically once your order reaches 40/40
                  block confirmations.
                </span>
              </div>
            )}
          </div>

          {/* Lesson Tabs: Overview / Resources & Source Code / Q&A Notes */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card">
            <div className="flex items-center gap-6 border-b border-[#DAE1ED] text-sm font-semibold mb-5">
              {(
                [
                  { key: 'overview', label: 'Overview' },
                  { key: 'resources', label: 'Resources & Source Code' },
                  { key: 'notes', label: 'Q&A Notes' },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`pb-3 border-b-2 cursor-pointer ${
                    activeTab === t.key
                      ? 'text-[#0056D2] border-[#0056D2]'
                      : 'text-[#48546E] border-transparent hover:text-[#0056D2]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === 'overview' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-bold text-[#002761] mb-2">About this lesson</h2>
                  <p className="text-sm text-[#48546E] leading-relaxed">{currentLesson.summary}</p>
                </div>

                {currentLesson.starter_file && (
                  <div className="rounded-xl border border-[#DAE1ED] p-4 flex flex-wrap items-center justify-between gap-3 bg-[#FAFCFF]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center">
                        <FileCode2 className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#002761]">
                          {currentLesson.starter_file.name}
                        </p>
                        <p className="text-xs text-[#757575]">
                          {currentLesson.starter_file.description} •{' '}
                          {currentLesson.starter_file.size}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(`Downloading ${currentLesson.starter_file?.name}...`, 'info')
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#0056D2] text-[#0056D2] hover:bg-[#0056D2] hover:text-white text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download ZIP
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'resources' && (
              <div className="space-y-3 text-sm">
                <p className="text-[#48546E]">
                  Download starter code and inspect the lesson snippet below:
                </p>
                <pre className="p-4 rounded-xl bg-[#0B172A] text-[#E2E8F0] font-mono text-xs overflow-x-auto">
                  {currentLesson.code_snippet}
                </pre>
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="space-y-4">
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add a personal study note for this lecture..."
                    className="flex-1 px-3.5 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0056D2] text-white text-sm font-semibold cursor-pointer"
                  >
                    Save Note
                  </button>
                </form>
                <ul className="space-y-2.5">
                  {notes.map((n, i) => (
                    <li
                      key={i}
                      className="p-3.5 rounded-xl bg-[#F3F8FF] border border-[#D4E5FF] text-sm text-[#002761]"
                    >
                      {n}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right: Course Content Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 bg-white rounded-2xl border border-[#DAE1ED] shadow-card overflow-hidden">
            <div className="p-5 border-b border-[#DAE1ED]">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-base font-bold text-[#002761]">Course Content</h2>
                <span className="text-xs font-bold text-[#0056D2]">
                  {Math.round(enrollment.progress_percent)}% completed
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E3EEFF] overflow-hidden">
                <div
                  className="h-full bg-[#0056D2] rounded-full transition-all"
                  style={{ width: `${Math.max(4, enrollment.progress_percent)}%` }}
                />
              </div>
            </div>

            <div className="divide-y divide-[#DAE1ED] max-h-[540px] overflow-y-auto">
              {course.modules.map((mod) => {
                const isOpen = Boolean(openModules[mod.module_id]);
                const completedInMod = mod.lessons.filter((l) =>
                  enrollment.completed_lectures.includes(l.lesson_id)
                ).length;

                return (
                  <div key={mod.module_id}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenModules((prev) => ({
                          ...prev,
                          [mod.module_id]: !prev[mod.module_id],
                        }))
                      }
                      className="w-full px-5 py-3.5 bg-[#FAFCFF] hover:bg-[#F3F8FF] flex items-center justify-between text-left cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#002761]">{mod.title}</p>
                        <p className="text-xs text-[#757575] mt-0.5">
                          {completedInMod} / {mod.lessons.length} completed • {mod.duration}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-[#48546E] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-[#F1F5F9]">
                        {mod.lessons.map((lesson) => {
                          const flatIdx = flatLessons.findIndex(
                            (fl) => fl.lesson_id === lesson.lesson_id
                          );
                          const isActiveLesson = flatIdx === activeLessonIdx;
                          const done = enrollment.completed_lectures.includes(lesson.lesson_id);

                          return (
                            <button
                              key={lesson.lesson_id}
                              type="button"
                              onClick={() => setActiveLessonIdx(flatIdx)}
                              className={`w-full px-5 py-3 text-left flex items-start gap-3 cursor-pointer ${
                                isActiveLesson ? 'bg-[#E3EEFF]/80' : 'hover:bg-[#F8FAFC]'
                              }`}
                            >
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleLessonComplete(course.course_id, lesson.lesson_id);
                                }}
                                className="mt-0.5 shrink-0"
                                title="Toggle completion"
                              >
                                {done ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#1B8057]" />
                                ) : isActiveLesson ? (
                                  <Play className="w-4 h-4 text-[#0056D2] fill-current" />
                                ) : (
                                  <Circle className="w-4 h-4 text-[#94A3B8]" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm leading-snug ${
                                    isActiveLesson
                                      ? 'font-bold text-[#0056D2]'
                                      : 'font-medium text-[#1F1F1F]'
                                  }`}
                                >
                                  {lesson.code} {lesson.title}
                                </p>
                                <p className="text-xs text-[#757575] mt-0.5">
                                  {lesson.duration}
                                  {isActiveLesson ? ' • Playing now' : ''}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Course Certificate Footer Row */}
            <div className="p-4 border-t border-[#DAE1ED] bg-[#F8FAFC]">
              {canIssueCertificate ? (
                <button
                  type="button"
                  onClick={() => setCertOpen(true)}
                  className="w-full py-2.5 rounded-lg bg-[#1B8057] hover:bg-[#146544] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  Claim Verified Course Certificate
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs text-[#757575]">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Course Certificate (Unlocks at 100% &amp; 40/40 Blocks)</span>
                </div>
              )}
            </div>
          </div>
        </aside>
      </main>

      <Footer />
      <LiveChatWidget />
      <ToastStack />

      {certOpen && (
        <CertificateModal
          course={course}
          user={currentUser}
          completedDate={new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          })}
          onClose={() => setCertOpen(false)}
        />
      )}
    </div>
  );
};
