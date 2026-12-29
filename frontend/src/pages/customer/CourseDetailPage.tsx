import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  Play,
  PlayCircle,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Star,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';

export const CourseDetailPage: React.FC = () => {
  const { courseCode } = useParams();
  const navigate = useNavigate();
  const { courses, publishedCourses, categories, addToCart, isCourseOwned, cartCourseIds } =
    useApp();

  const course = courses.find(
    (c) => c.course_code.toLowerCase() === (courseCode ?? '').toLowerCase()
  );

  const [openModules, setOpenModules] = useState<Record<string, boolean>>(() =>
    course?.modules[0] ? { [course.modules[0].module_id]: true } : {}
  );
  const [previewPlaying, setPreviewPlaying] = useState(false);

  if (!course) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#002761] mb-2">Course not found</h1>
        <Link to="/courses" className="text-sm font-semibold text-[#0056D2] hover:underline">
          Return to Course Catalog
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.category_id === course.category_id);
  const owned = isCourseOwned(course.course_id);
  const inCart = cartCourseIds.includes(course.course_id);

  // FR_C_016: Up to 4 related courses prioritizing same category
  const relatedCourses = [
    ...publishedCourses.filter(
      (c) => c.course_id !== course.course_id && c.category_id === course.category_id
    ),
    ...publishedCourses.filter(
      (c) => c.course_id !== course.course_id && c.category_id !== course.category_id
    ),
  ].slice(0, 4);

  const toggleModule = (id: string) => {
    setOpenModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePrimaryCta = () => {
    if (owned) {
      navigate(`/learn/${course.course_code}`);
      return;
    }
    if (inCart) {
      navigate('/cart');
      return;
    }
    addToCart(course.course_id);
  };

  const updatedLabel = new Date(course.updated_at).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Header Banner */}
      <section className="bg-[#F3F8FF] border-b border-[#DAE1ED]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 lg:py-10">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-[#757575] mb-5 flex-wrap">
            <Link to="/" className="hover:text-[#0056D2]">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/courses" className="hover:text-[#0056D2]">
              Browse
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            {category && (
              <>
                <Link
                  to={`/courses?category=${category.category_code}`}
                  className="hover:text-[#0056D2]"
                >
                  {category.category_name}
                </Link>
                <ChevronRight className="w-3.5 h-3.5" />
              </>
            )}
            <span className="font-semibold text-[#002761]">{course.course_code}</span>
          </nav>

          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              {category && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white border border-[#DAE1ED] text-[#002761] mb-3">
                  {category.category_name}
                </span>
              )}

              <h1 className="text-3xl sm:text-4xl font-bold text-[#002761] leading-tight">
                {course.title}
              </h1>
              <p className="text-base text-[#48546E] mt-3 leading-relaxed">{course.description}</p>

              <div className="flex flex-wrap items-center gap-2 mt-4 text-sm text-[#48546E]">
                <span>
                  Instructor: <strong className="text-[#002761]">{course.instructor_name}</strong>
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#002761]">
                  <Star className="w-4 h-4 fill-[#F28100] text-[#F28100]" />
                  {course.rating.toFixed(2)}
                </span>
                <span className="text-[#757575]">({course.ratings_count} ratings)</span>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm shadow-md cursor-pointer"
                >
                  {owned ? (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      Go to Course Player
                    </>
                  ) : inCart ? (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      View in Shopping Cart
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      Add to Cart — ${course.price_usd.toFixed(2)}
                    </>
                  )}
                </button>
              </div>

              <p className="mt-3 text-xs text-[#48546E] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0056D2] shrink-0" />
                Pay with Stablecoin, VietQR, or Card at Checkout • Instant provisional access at 2
                confirmations
              </p>
            </div>

            {/* Right Course Preview Video Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden bg-[#002761] border border-[#DAE1ED] shadow-xl aspect-video relative flex items-center justify-center">
                {previewPlaying ? (
                  <div className="w-full h-full p-5 flex flex-col justify-between bg-[#071428] text-white">
                    <div className="flex items-center justify-between text-xs text-[#9AB8E6]">
                      <span>Course Preview — {course.title}</span>
                      <button
                        type="button"
                        onClick={() => setPreviewPlaying(false)}
                        className="text-white hover:underline cursor-pointer"
                      >
                        Close Preview
                      </button>
                    </div>
                    <pre className="text-xs font-mono text-[#93C5FD] bg-black/40 p-3 rounded-lg overflow-x-auto">
                      {course.modules[0]?.lessons[0]?.code_snippet ??
                        `// Preview: ${course.title}\nconsole.log("Ready to learn Web3!");`}
                    </pre>
                    <div className="flex items-center justify-between text-xs text-[#9AB8E6]">
                      <span>HD 1080p • Interactive Lab</span>
                      <span>03:24</span>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPreviewPlaying(true)}
                    className="group w-full h-full flex flex-col items-center justify-center relative cursor-pointer"
                  >
                    <div className="w-16 h-16 rounded-full bg-white text-[#0056D2] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                      <Play className="w-7 h-7 fill-current ml-1" />
                    </div>
                    <span className="absolute bottom-3.5 left-4 px-2.5 py-1 rounded-md bg-black/45 text-white text-xs font-semibold">
                      Preview • 03:24
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Stat Meta Bar */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 -mt-5 relative z-10">
        <div className="bg-white rounded-2xl border border-[#DAE1ED] shadow-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#DAE1ED]">
          <div className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-[#757575]">Course Code</p>
              <p className="text-sm font-bold text-[#002761]">{course.course_code}</p>
            </div>
          </div>

          <div className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-[#757575]">Difficulty Level</p>
              <p className="text-sm font-bold text-[#002761]">{course.difficulty_level}</p>
            </div>
          </div>

          <div className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-[#757575]">Price</p>
              <p className="text-sm font-bold text-[#0056D2]">
                ${course.price_usd.toFixed(2)} USD
              </p>
            </div>
          </div>

          <div className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E3EEFF] text-[#0056D2] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-[#757575]">Last Updated</p>
              <p className="text-sm font-bold text-[#002761]">{updatedLabel}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Anchor Tabs */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 mt-6">
        <div className="flex items-center gap-6 border-b border-[#DAE1ED] text-sm font-semibold">
          <a href="#overview" className="pb-3 text-[#0056D2] border-b-2 border-[#0056D2]">
            Overview
          </a>
          <a href="#syllabus" className="pb-3 text-[#48546E] hover:text-[#0056D2]">
            Syllabus
          </a>
          <a href="#reviews" className="pb-3 text-[#48546E] hover:text-[#0056D2]">
            Reviews
          </a>
          <a href="#related" className="pb-3 text-[#48546E] hover:text-[#0056D2]">
            Related Courses
          </a>
        </div>
      </div>

      {/* Main Content + Sticky Right Sidebar */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* What You'll Learn */}
          <section
            id="overview"
            className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card"
          >
            <h2 className="text-xl font-bold text-[#002761] mb-4">What you&apos;ll learn</h2>
            <div className="grid sm:grid-cols-2 gap-3.5">
              {course.what_you_learn.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-sm text-[#1F1F1F]">
                  <CheckCircle2 className="w-4 h-4 text-[#1B8057] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-[#DAE1ED] flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#757575]">Skills:</span>
              {course.syllabus.map((skill) => (
                <span
                  key={skill}
                  className="px-3 py-1 rounded-full bg-[#E3EEFF] text-[#002761] font-semibold"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>

          {/* Course Syllabus Accordion */}
          <section
            id="syllabus"
            className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-xl font-bold text-[#002761]">Course Syllabus</h2>
              <span className="text-xs text-[#757575]">
                {course.modules.length} modules • {course.total_lectures} lectures •{' '}
                {course.total_hours}h total
              </span>
            </div>

            <div className="space-y-3">
              {course.modules.map((mod) => {
                const isOpen = Boolean(openModules[mod.module_id]);
                return (
                  <div
                    key={mod.module_id}
                    className="rounded-xl border border-[#DAE1ED] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleModule(mod.module_id)}
                      className="w-full px-4 py-3.5 bg-[#F8FAFC] hover:bg-[#F3F8FF] flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <ChevronDown
                          className={`w-4 h-4 text-[#0056D2] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                        <span className="text-sm font-bold text-[#002761]">{mod.title}</span>
                      </div>
                      <span className="text-xs text-[#757575]">
                        {mod.lessons.length} lectures • {mod.duration}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-[#DAE1ED] bg-white">
                        {mod.lessons.map((lesson) => (
                          <div
                            key={lesson.lesson_id}
                            className="px-5 py-3 flex items-center justify-between text-sm"
                          >
                            <div className="flex items-center gap-2.5">
                              <PlayCircle className="w-4 h-4 text-[#0056D2] shrink-0" />
                              <span className="text-[#1F1F1F]">
                                {lesson.code} {lesson.title}
                              </span>
                            </div>
                            <span className="text-xs text-[#757575]">{lesson.duration}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Learner Reviews */}
          <section
            id="reviews"
            className="bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card"
          >
            <h2 className="text-xl font-bold text-[#002761] mb-5">Learner Reviews</h2>

            <div className="grid sm:grid-cols-12 gap-6">
              <div className="sm:col-span-4 rounded-xl bg-[#F8FAFC] border border-[#DAE1ED] p-5">
                <div className="flex items-center gap-2">
                  <span className="text-4xl font-bold text-[#002761]">
                    {course.rating.toFixed(2)}
                  </span>
                  <Star className="w-6 h-6 fill-[#F28100] text-[#F28100]" />
                </div>
                <p className="text-xs text-[#757575] mt-1">
                  Based on {course.ratings_count} verified learner ratings
                </p>

                <div className="mt-4 space-y-2 text-xs">
                  {[
                    { stars: 5, pct: 86 },
                    { stars: 4, pct: 11 },
                    { stars: 3, pct: 2 },
                    { stars: 2, pct: 1 },
                  ].map((row) => (
                    <div key={row.stars} className="flex items-center gap-2">
                      <span className="w-6 font-semibold text-[#48546E]">{row.stars}★</span>
                      <div className="flex-1 h-2 rounded-full bg-[#DAE1ED] overflow-hidden">
                        <div
                          className="h-full bg-[#0056D2] rounded-full"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[#757575]">{row.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-8 space-y-3.5">
                {course.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-[#DAE1ED] p-4 bg-white"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div>
                        <p className="text-sm font-bold text-[#002761]">{rev.author}</p>
                        <p className="text-xs text-[#757575]">{rev.role}</p>
                      </div>
                      <div className="flex items-center gap-0.5 text-[#F28100]">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#48546E] leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Right Instructor & Perks Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-card space-y-5">
            <div>
              <p className="text-xs font-bold tracking-wider uppercase text-[#0056D2] mb-3">
                Instructor
              </p>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#E3EEFF] text-[#0056D2] font-bold flex items-center justify-center shrink-0">
                  {course.instructor_name
                    .split(' ')
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <div>
                  <p className="text-base font-bold text-[#002761]">
                    Instructor: {course.instructor_name}
                  </p>
                  <p className="text-xs text-[#757575]">
                    {course.instructor_title ?? 'Senior Industry Instructor'}
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#48546E] mt-3 leading-relaxed">
                {course.instructor_bio}
              </p>
            </div>

            <div className="rounded-xl bg-[#F3F8FF] border border-[#D4E5FF] p-4 space-y-2">
              <p className="text-sm font-bold text-[#002761] flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#0056D2]" />
                Web3 Payment &amp; Unlock Perks
              </p>
              <ul className="text-xs text-[#48546E] space-y-1.5 pl-1">
                <li>• 2-Block Provisional Course Unlock</li>
                <li>• 40-Block Finality Verified Certificate</li>
                <li>• Zero Conversion Fees (USDT / USDC)</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handlePrimaryCta}
              className="w-full py-3 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white font-semibold text-sm shadow-sm cursor-pointer"
            >
              {owned
                ? 'Go to My Learning'
                : inCart
                ? 'Proceed to Cart'
                : `Add to Cart — $${course.price_usd.toFixed(2)}`}
            </button>
          </div>
        </aside>
      </div>

      {/* Related Courses (FR_C_016: Up to 4 related courses) */}
      <section id="related" className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-16 pt-4">
        <h2 className="text-2xl font-bold text-[#002761] mb-6">
          Related Courses in {category?.category_name ?? 'Course'}
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {relatedCourses.map((rel) => {
            const relOwned = isCourseOwned(rel.course_id);
            const relInCart = cartCourseIds.includes(rel.course_id);
            return (
              <div
                key={rel.course_id}
                className="bg-white rounded-2xl border border-[#DAE1ED] shadow-card hover:shadow-card-hover overflow-hidden flex flex-col"
              >
                <Link to={`/courses/${rel.course_code}`}>
                  <CourseThumbnail
                    categoryId={rel.category_id}
                    courseCode={rel.course_code}
                    title={rel.title}
                    thumbnailUrl={rel.thumbnail_url}
                    categoryLabel={rel.difficulty_level}
                    className="h-32"
                  />
                </Link>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <Link
                      to={`/courses/${rel.course_code}`}
                      className="text-sm font-bold text-[#002761] hover:text-[#0056D2] line-clamp-2"
                    >
                      {rel.title}
                    </Link>
                    <p className="text-xs text-[#757575] mt-1.5 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#F28100] text-[#F28100]" />
                      <strong className="text-[#002761]">{rel.rating.toFixed(2)}</strong> •{' '}
                      {rel.instructor_name}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#DAE1ED] flex items-center justify-between">
                    <span className="text-base font-bold text-[#0056D2]">
                      ${rel.price_usd.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (relOwned) navigate(`/learn/${rel.course_code}`);
                        else if (relInCart) navigate('/cart');
                        else addToCart(rel.course_id);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0056D2] hover:bg-[#0048B0] text-white cursor-pointer"
                    >
                      {relOwned ? 'Enrolled' : relInCart ? 'In Cart' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
