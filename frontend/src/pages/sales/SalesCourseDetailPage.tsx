import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  PlayCircle,
  Star,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';
import type { CourseVisibility } from '../../types';

export const SalesCourseDetailPage: React.FC = () => {
  const { courseCode } = useParams<{ courseCode: string }>();
  const { getCourseByCode, orders, setCourseVisibility } = useSales();

  const course = courseCode ? getCourseByCode(courseCode) : undefined;
  const [openModuleIdx, setOpenModuleIdx] = useState<number>(0);

  const courseOrders = useMemo(
    () =>
      course
        ? orders.filter(
            (o) =>
              o.course_code.toLowerCase() === course.course_code.toLowerCase() &&
              o.order_status === 'Paid'
          )
        : [],
    [course, orders]
  );

  if (!course) {
    return (
      <div className="bg-white rounded-2xl border border-[#DAE1ED] p-12 text-center">
        <h2 className="text-xl font-bold text-[#002761]">Course not found</h2>
        <p className="text-sm text-[#64748B] mt-1">
          The requested course code does not exist in the catalog.
        </p>
        <Link
          to="/sales/courses"
          className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-[#0056D2] text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Course Management
        </Link>
      </div>
    );
  }

  const grossRevenue = courseOrders.reduce((s, o) => s + o.final_amount, 0);

  // Group lectures into modules cleanly for accordion display
  const modules = useMemo(() => {
    const chunked: { title: string; lectures: typeof course.lectures }[] = [];
    const perModule = Math.max(1, Math.ceil(course.lectures.length / 2));
    for (let i = 0; i < course.lectures.length; i += perModule) {
      const slice = course.lectures.slice(i, i + perModule);
      chunked.push({
        title: `Module ${chunked.length + 1}: ${slice[0]?.title || 'Core Lessons'}`,
        lectures: slice,
      });
    }
    return chunked.length > 0
      ? chunked
      : [{ title: 'Module 1: Course Overview', lectures: course.lectures }];
  }, [course.lectures]);

  const visibilityOptions: {
    status: CourseVisibility;
    label: string;
    helper: string;
    dot: string;
  }[] = [
    { status: 'Published', label: 'Published', helper: 'Active', dot: 'bg-[#1B8057]' },
    { status: 'Hidden', label: 'Hidden', helper: 'Enrolled only', dot: 'bg-[#F28100]' },
    { status: 'Draft', label: 'Draft', helper: 'Unpublished', dot: 'bg-[#64748B]' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/sales/courses"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#0056D2] shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Course Management
        </Link>

        <Link
          to={`/sales/courses/${course.course_code}/edit`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold shadow-sm"
        >
          <Pencil className="w-3.5 h-3.5" />
          Edit Course
        </Link>
      </div>

      {/* Dark Navy Course Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-[#001B44] via-[#002761] to-[#00398A] text-white p-6 sm:p-7 shadow-md grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20">
              {course.course_code}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#0056D2]/60 border border-[#60A5FA]/30 text-[#DBEAFE]">
              {course.category_name}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                course.visibility_status === 'Published'
                  ? 'bg-[#1B8057]/90 text-white'
                  : course.visibility_status === 'Hidden'
                  ? 'bg-[#F28100]/90 text-white'
                  : 'bg-white/20 text-white'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              {course.visibility_status}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{course.title}</h1>
          <p className="text-sm text-[#C7DCF9] leading-relaxed max-w-2xl">{course.description}</p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#DBEAFE] pt-1">
            <span className="inline-flex items-center gap-1 font-bold text-[#FBBF24]">
              <Star className="w-3.5 h-3.5 fill-[#FBBF24]" />
              {course.rating > 0 ? course.rating.toFixed(2) : 'New'}
            </span>
            <span>•</span>
            <span>
              Instructor: <strong className="text-white">{course.instructor_name}</strong>
            </span>
            <span>•</span>
            <span>
              Level: <strong className="text-white">{course.difficulty_level}</strong>
            </span>
            <span>•</span>
            <span>
              Published:{' '}
              <strong className="text-white">{course.published_at ?? 'Unpublished'}</strong>
            </span>
          </div>
        </div>

        {/* Right Thumbnail Preview Card */}
        <div className="lg:col-span-4">
          <div className="rounded-xl overflow-hidden border border-white/15 bg-[#001538] shadow-lg">
            <CourseThumbnail
              categoryId={course.category_id}
              courseCode={course.course_code}
              title={course.title}
              thumbnailUrl={course.thumbnail_url}
              className="h-32"
            />
            <div className="px-4 py-3 flex items-center justify-between text-xs bg-[#001433]">
              <span className="font-bold text-white text-sm">
                ${course.price_usd.toFixed(2)} USD
              </span>
              <span className="font-semibold text-[#60A5FA]">
                {course.price_stablecoin.toFixed(2)} USDC / USDT
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Stat Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#64748B]">Gross Course Revenue</p>
          <p className="text-2xl font-bold text-[#002761] mt-2">${grossRevenue.toFixed(2)}</p>
          <p className="text-xs text-[#64748B] mt-1">
            From {courseOrders.length} finalized Paid{' '}
            {courseOrders.length === 1 ? 'order' : 'orders'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#64748B]">Active Enrollments</p>
          <p className="text-2xl font-bold text-[#002761] mt-2">
            {course.enrollments_count} {course.enrollments_count === 1 ? 'Learner' : 'Learners'}
          </p>
          <p className="text-xs font-semibold text-[#1B8057] mt-1">
            {course.enrollments_count > 0 ? '100% Active access status' : 'Awaiting first enrollment'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#64748B]">Avg. Completion Rate</p>
          <p className="text-2xl font-bold text-[#002761] mt-2">
            {course.avg_completion.toFixed(1)}%
          </p>
          <p className="text-xs text-[#64748B] mt-1">Tracked via syllabus progress</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#64748B]">Tuition Pricing</p>
          <p className="text-2xl font-bold text-[#002761] mt-2">${course.price_usd.toFixed(2)}</p>
          <p className="text-xs font-semibold text-[#0056D2] mt-1">
            {course.price_stablecoin.toFixed(2)} USDC / USDT 1:1 peg
          </p>
        </div>
      </div>

      {/* Main Content Grid (8 cols left + 4 cols right) */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* About & Learning Outcomes */}
          <section className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-[#002761]">
              About This Course &amp; Key Learning Outcomes
            </h2>
            <p className="text-sm text-[#334155] leading-relaxed">{course.description}</p>

            <div className="rounded-xl bg-[#F3F8FF] border border-[#DCE8FA] p-4">
              <p className="text-xs font-bold text-[#002761] mb-3">What Learners Will Master</p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {course.what_learners_master.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs font-semibold text-[#1F2937]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#1B8057] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Course Syllabus Accordion */}
          <section className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-[#002761]">Course Syllabus &amp; Lecture Content</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {modules.length} {modules.length === 1 ? 'Module' : 'Modules'} •{' '}
                {course.lectures.length} Lectures
              </p>
            </div>

            <div className="space-y-3">
              {modules.map((mod, idx) => {
                const isOpen = openModuleIdx === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#DAE1ED] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenModuleIdx(isOpen ? -1 : idx)}
                      className="w-full px-4 py-3.5 bg-[#F8FAFC] hover:bg-[#F3F8FF] flex items-center justify-between text-left cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#002761]">{mod.title}</p>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {mod.lectures.length}{' '}
                          {mod.lectures.length === 1 ? 'Lecture' : 'Lectures'}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#0056D2]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#64748B]" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-[#EEF2F7] bg-white">
                        {mod.lectures.map((lec, lIdx) => (
                          <div
                            key={lec.id}
                            className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                          >
                            <span className="flex items-center gap-2.5 text-[#1F2937] font-medium">
                              <PlayCircle className="w-4 h-4 text-[#0056D2] shrink-0" />
                              {idx + 1}.{lIdx + 1} {lec.title}
                            </span>
                            <span className="text-xs text-[#64748B] shrink-0">{lec.duration}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Sticky Controls */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Storefront Visibility Control */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs space-y-3">
            <div>
              <h3 className="text-base font-bold text-[#002761]">Storefront Visibility Control</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                {course.visibility_status === 'Published'
                  ? 'Visible to all visitors on the Course catalog.'
                  : course.visibility_status === 'Hidden'
                  ? 'Hidden from public catalog; existing learners keep access.'
                  : 'Unpublished draft visible only to Sales personnel.'}
              </p>
            </div>

            <div className="space-y-2">
              {visibilityOptions.map((opt) => {
                const selected = course.visibility_status === opt.status;
                return (
                  <button
                    key={opt.status}
                    type="button"
                    onClick={() => setCourseVisibility(course.course_code, opt.status)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#E8F1FF] border-[#0056D2] text-[#002761]'
                        : 'bg-white border-[#DAE1ED] text-[#334155] hover:border-[#94B8F5]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 text-sm font-semibold">
                      <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                      {opt.label}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        selected ? 'text-[#0056D2]' : 'text-[#64748B]'
                      }`}
                    >
                      {opt.helper}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Catalog & Settlement Metadata */}
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
            <h3 className="text-base font-bold text-[#002761] mb-4">
              Catalog &amp; Settlement Metadata
            </h3>
            <dl className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Course Code</dt>
                <dd className="font-bold text-[#002761]">{course.course_code}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Category</dt>
                <dd className="font-bold text-[#002761]">{course.category_name}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Instructor</dt>
                <dd className="font-bold text-[#002761]">{course.instructor_name}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Difficulty</dt>
                <dd className="font-bold text-[#002761]">{course.difficulty_level}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Accepted Tokens</dt>
                <dd className="font-bold text-[#0056D2]">USDC &amp; USDT (ERC-20)</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Last Updated</dt>
                <dd className="font-bold text-[#002761]">{course.updated_at}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
};
