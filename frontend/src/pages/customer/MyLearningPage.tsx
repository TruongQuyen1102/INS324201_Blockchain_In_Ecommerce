import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Lock,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';
import { EnrollmentStatusBadge } from '../../components/common/StatusBadge';
import { CertificateModal } from '../../components/common/CertificateModal';
import type { Course } from '../../types';

export const MyLearningPage: React.FC = () => {
  const { currentUser, courses, categories, userEnrollments } = useApp();
  const [filter, setFilter] = useState<'all' | 'in_progress' | 'provisional' | 'completed'>('all');
  const [search, setSearch] = useState('');
  const [certCourse, setCertCourse] = useState<Course | null>(null);

  if (!currentUser) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-20 text-center">
        <BookOpen className="w-12 h-12 text-[#0056D2] mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Sign in to access My Learning</h1>
        <p className="text-sm text-[#757575] mb-6">
          Track your enrolled courses, lesson progress, and verified on-chain certificates.
        </p>
        <Link
          to="/signin"
          className="inline-flex px-6 py-2.5 rounded-lg bg-[#0056D2] text-white font-semibold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const enriched = userEnrollments
    .map((enr) => {
      const course = courses.find((c) => c.course_id === enr.course_id);
      if (!course) return null;
      const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
      return { enr, course, totalLessons };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const counts = {
    all: enriched.length,
    in_progress: enriched.filter((x) => x.enr.progress_percent < 100 && x.enr.access_status !== 'Revoked').length,
    provisional: enriched.filter((x) => x.enr.access_status === 'Provisional').length,
    completed: enriched.filter((x) => x.enr.progress_percent >= 100).length,
  };

  const visible = enriched.filter(({ enr, course }) => {
    if (filter === 'in_progress' && (enr.progress_percent >= 100 || enr.access_status === 'Revoked')) {
      return false;
    }
    if (filter === 'provisional' && enr.access_status !== 'Provisional') return false;
    if (filter === 'completed' && enr.progress_percent < 100) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (
        !course.title.toLowerCase().includes(q) &&
        !course.instructor_name.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#DAE1ED]">
        <h1 className="text-3xl font-bold text-[#002761]">My Learning</h1>
        <p className="text-sm text-[#48546E] mt-1">
          Access your unlocked courses, track lesson progress, and manage blockchain-verified
          certificates
        </p>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mt-6 mb-7">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'all', label: `All Courses (${counts.all})` },
              { key: 'in_progress', label: `In Progress (${counts.in_progress})` },
              { key: 'provisional', label: `Provisional Access (${counts.provisional})` },
              { key: 'completed', label: `Completed (${counts.completed})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                filter === t.key
                  ? 'bg-[#002761] text-white'
                  : 'bg-white border border-[#DAE1ED] text-[#48546E] hover:border-[#0056D2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#757575] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search my courses..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm focus:outline-none focus:border-[#0056D2]"
          />
        </div>
      </div>

      {/* Enrolled Courses Grid */}
      {visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-14 text-center shadow-card">
          <BookOpen className="w-10 h-10 text-[#94A3B8] mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#002761]">No courses in this view</h2>
          <p className="text-sm text-[#757575] mt-1 mb-5">
            Browse the catalog and enroll using Stablecoin or VietQR to unlock courses immediately.
          </p>
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0056D2] text-white text-sm font-semibold"
          >
            Browse Courses
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map(({ enr, course, totalLessons }) => {
            const cat = categories.find((c) => c.category_id === course.category_id);
            const isCompleted = enr.progress_percent >= 100;
            const isActive = enr.access_status === 'Active';
            const isRevoked = enr.access_status === 'Revoked';

            return (
              <div
                key={enr.enrollment_id}
                className="bg-white rounded-2xl border border-[#DAE1ED] shadow-card hover:shadow-card-hover overflow-hidden flex flex-col"
              >
                <div className="relative">
                  <CourseThumbnail categoryId={course.category_id} className="h-44" />
                  <div className="absolute top-3 left-3">
                    <EnrollmentStatusBadge
                      status={enr.access_status}
                      confirmations={enr.confirmations}
                    />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <p className="text-[11px] font-bold tracking-wider uppercase text-[#0056D2]">
                      {cat?.category_name ?? 'Course'}
                    </p>
                    <h3 className="text-lg font-bold text-[#002761] mt-1 leading-snug">
                      {course.title}
                    </h3>
                    <p className="text-xs text-[#757575] mt-1">
                      {course.instructor_name} • {course.total_hours} Hours
                    </p>

                    {/* Progress */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                        <span className={isCompleted ? 'text-[#1B8057]' : 'text-[#002761]'}>
                          {isCompleted ? 'Completed' : 'Progress'}: {Math.round(enr.progress_percent)}% (
                          {enr.completed_lectures.length} / {totalLessons} Lessons)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#E3EEFF] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCompleted ? 'bg-[#1B8057]' : 'bg-[#0056D2]'
                          }`}
                          style={{ width: `${Math.max(enr.progress_percent > 0 ? 6 : 0, enr.progress_percent)}%` }}
                        />
                      </div>
                    </div>

                    {/* Access Status Callout */}
                    {enr.access_status === 'Provisional' && (
                      <div className="mt-4 rounded-xl bg-[#FFF8EE] border border-[#FFD699] p-3 flex items-start gap-2 text-xs text-[#7C4000]">
                        <Lock className="w-4 h-4 text-[#F28100] shrink-0 mt-0.5" />
                        <span>
                          Full lessons unlocked. Certificate unlocks at 40/40 Sepolia confirmations.
                        </span>
                      </div>
                    )}

                    {isActive && (
                      <div className="mt-4 rounded-xl bg-[#E6F6EF] border border-[#B2E3CE] p-3 flex items-start gap-2 text-xs text-[#1B8057]">
                        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          40-block finality verified. Eligible for official completion certificate.
                        </span>
                      </div>
                    )}

                    {isRevoked && (
                      <div className="mt-4 rounded-xl bg-[#FDECEC] border border-[#F8C2C2] p-3 flex items-start gap-2 text-xs text-[#D32F2F]">
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          Access revoked due to refund completion or payment exception.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  {isRevoked ? (
                    <Link
                      to={`/courses/${course.course_code}`}
                      className="w-full py-2.5 rounded-lg border border-[#DAE1ED] text-center text-sm font-semibold text-[#48546E] hover:bg-[#F3F8FF]"
                    >
                      View Course Details
                    </Link>
                  ) : isActive && isCompleted ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <Link
                        to={`/learn/${course.course_code}`}
                        className="py-2.5 rounded-lg border border-[#0056D2] text-[#0056D2] hover:bg-[#F3F8FF] text-center text-sm font-semibold"
                      >
                        Review Course
                      </Link>
                      <button
                        type="button"
                        onClick={() => setCertCourse(course)}
                        className="py-2.5 rounded-lg bg-[#1B8057] hover:bg-[#146544] text-white text-sm font-semibold cursor-pointer"
                      >
                        View Certificate
                      </button>
                    </div>
                  ) : (
                    <Link
                      to={`/learn/${course.course_code}`}
                      className="w-full py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                    >
                      {enr.completed_lectures.length > 0 ? 'Continue Learning' : 'Start Learning'}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {certCourse && (
        <CertificateModal
          course={certCourse}
          user={currentUser}
          completedDate="Dec 05, 2026"
          onClose={() => setCertCourse(null)}
        />
      )}
    </div>
  );
};
