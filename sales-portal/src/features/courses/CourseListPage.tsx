import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveCourseThumbnail } from '../../assets/courseThumbnails';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  MaterialIcon,
  Modal,
  StatusBadge,
  useToast,
} from '../../components';
import type {
  CourseDifficulty,
  CourseRecord,
  CourseVisibilityStatus,
} from '../../domain/course.types';
import { ApiError } from '../../services/apiClient';
import { courseRepository } from '../../services/repositories';

const PAGE_SIZE = 5;

export function CourseListPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [openMenuCourseId, setOpenMenuCourseId] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);
  const [pendingActiveTarget, setPendingActiveTarget] = useState<CourseRecord | null>(null);

  const tableContainerRef = useRef<HTMLDivElement>(null);

  const categoriesQuery = useQuery({
    queryKey: ['course-categories'],
    queryFn: () => courseRepository.listCategories(),
  });

  const coursesQuery = useQuery({
    queryKey: ['courses'],
    queryFn: () => courseRepository.listCourses(),
  });

  const visibilityMutation = useMutation({
    mutationFn: ({
      courseId,
      visibilityStatus,
    }: {
      courseId: number;
      visibilityStatus: CourseVisibilityStatus;
    }) => courseRepository.updateVisibility(courseId, visibilityStatus),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      void queryClient.invalidateQueries({ queryKey: ['course', updated.courseId] });
      const msg = `Storefront visibility for "${updated.title}" updated to ${updated.visibilityStatus}.`;
      setFeedbackBanner({ message: msg, isError: false });
      showToast(msg, 'success');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Unable to update course visibility.';
      setFeedbackBanner({ message: msg, isError: true });
      showToast(msg, 'error');
    },
  });

  const activeMutation = useMutation({
    mutationFn: ({ courseId, isActive }: { courseId: number; isActive: boolean }) =>
      courseRepository.setActiveStatus(courseId, isActive),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      void queryClient.invalidateQueries({ queryKey: ['course', updated.courseId] });
      const msg = `"${updated.title}" marked as ${updated.isActive ? 'Active' : 'Inactive'} (mock status).`;
      setFeedbackBanner({ message: msg, isError: false });
      showToast(msg, 'success');
      setPendingActiveTarget(null);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Unable to update course status.';
      setFeedbackBanner({ message: msg, isError: true });
      showToast(msg, 'error');
    },
  });

  useEffect(() => {
    if (openMenuCourseId === null) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (tableContainerRef.current && !tableContainerRef.current.contains(event.target as Node)) {
        setOpenMenuCourseId(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenuCourseId(null);
    };
    window.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openMenuCourseId]);

  const categoriesMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const cat of categoriesQuery.data ?? []) {
      map.set(cat.categoryId, cat.categoryName);
    }
    return map;
  }, [categoriesQuery.data]);

  const allCourses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);

  const kpiSummary = useMemo(() => {
    const published = allCourses.filter((c) => c.visibilityStatus === 'Published').length;
    const hidden = allCourses.filter((c) => c.visibilityStatus === 'Hidden').length;
    const draft = allCourses.filter((c) => c.visibilityStatus === 'Draft').length;
    const active = allCourses.filter((c) => c.isActive).length;
    return { total: allCourses.length, published, hidden, draft, active };
  }, [allCourses]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCourses.filter((course) => {
      const matchesQ =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.courseCode.toLowerCase().includes(q) ||
        course.instructorName.toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'all' || course.categoryId === Number(categoryFilter);
      const matchesDiff =
        difficultyFilter === 'all' ||
        course.difficultyLevel === (difficultyFilter as CourseDifficulty);
      const matchesVis =
        visibilityFilter === 'all' ||
        course.visibilityStatus === (visibilityFilter as CourseVisibilityStatus);
      return matchesQ && matchesCat && matchesDiff && matchesVis;
    });
  }, [allCourses, search, categoryFilter, difficultyFilter, visibilityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const pagedCourses = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCourses.slice(start, start + PAGE_SIZE);
  }, [filteredCourses, safePage]);

  const handleResetFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setDifficultyFilter('all');
    setVisibilityFilter('all');
    setCurrentPage(1);
  };

  const handleToggleVisibility = (course: CourseRecord) => {
    setOpenMenuCourseId(null);
    if (course.visibilityStatus === 'Draft') {
      const msg = `Draft course "${course.title}" requires review before publishing (Draft transition rules TBD).`;
      setFeedbackBanner({ message: msg, isError: true });
      showToast(msg, 'error');
      return;
    }
    const nextVis: CourseVisibilityStatus =
      course.visibilityStatus === 'Published' ? 'Hidden' : 'Published';
    visibilityMutation.mutate({ courseId: course.courseId, visibilityStatus: nextVis });
  };

  const startIndex = filteredCourses.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredCourses.length);

  return (
    <div className="flex flex-col gap-lg">
      <section className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
            Course Management
          </h1>
          <p className="font-body text-body-md text-slate">
            Manage your courses, pricing, content, and storefront visibility.
          </p>
        </div>

        <Link
          to="/courses/new"
          className="inline-flex items-center justify-center gap-sm px-md py-sm min-h-[40px] rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <MaterialIcon name="add" size={20} />
          <span>Create Course</span>
        </Link>
      </section>

      {feedbackBanner ? (
        <div
          role={feedbackBanner.isError ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-md p-md rounded-md border ${
            feedbackBanner.isError
              ? 'bg-error-surface border-error text-on-error-surface'
              : 'bg-success-surface border-success text-on-success-surface'
          }`}
        >
          <div className="flex items-center gap-sm">
            <MaterialIcon name={feedbackBanner.isError ? 'error' : 'check_circle'} size={20} />
            <span className="font-label text-label-lg">{feedbackBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Dismiss message"
            className="p-xs rounded hover:bg-black/5"
          >
            <MaterialIcon name="close" size={18} />
          </button>
        </div>
      ) : null}

      <section
        aria-label="Course Summary"
        className="grid grid-cols-1 sm:grid-cols-3 gap-md items-stretch"
      >
        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-md">
          <header className="flex items-center justify-between gap-sm">
            <h2 className="font-label text-label-lg text-slate">Total Courses</h2>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-ice-blue text-primary shrink-0">
              <MaterialIcon name="menu_book" size={18} />
            </span>
          </header>
          <div className="flex flex-col gap-xs">
            <p className="font-headline text-headline-lg text-navy tabular-nums">
              {kpiSummary.total}
            </p>
            <p className="font-label text-label-sm text-medium-gray">
              {kpiSummary.active} Active catalog records (incl. {kpiSummary.draft} Draft)
            </p>
          </div>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-md">
          <header className="flex items-center justify-between gap-sm">
            <h2 className="font-label text-label-lg text-slate">Published Courses</h2>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-success-surface text-on-success-surface shrink-0">
              <MaterialIcon name="visibility" size={18} />
            </span>
          </header>
          <div className="flex flex-col gap-xs">
            <p className="font-headline text-headline-lg text-navy tabular-nums">
              {kpiSummary.published}
            </p>
            <p className="font-label text-label-sm text-medium-gray">
              Visible on customer storefront
            </p>
          </div>
        </article>

        <article className="h-full bg-surface rounded-md border border-border-gray p-md shadow-sm flex flex-col justify-between gap-md">
          <header className="flex items-center justify-between gap-sm">
            <h2 className="font-label text-label-lg text-slate">Hidden Courses</h2>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-surface-secondary text-slate shrink-0">
              <MaterialIcon name="visibility_off" size={18} />
            </span>
          </header>
          <div className="flex flex-col gap-xs">
            <p className="font-headline text-headline-lg text-navy tabular-nums">
              {kpiSummary.hidden}
            </p>
            <p className="font-label text-label-sm text-medium-gray">
              Plus {kpiSummary.draft} course{kpiSummary.draft === 1 ? '' : 's'} in Draft status
            </p>
          </div>
        </article>
      </section>

      <Card className="overflow-visible">
        <div className="p-md border-b border-border-gray flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[220px] max-w-xs">
              <MaterialIcon
                name="search"
                size={20}
                className="text-slate absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search title or course code..."
                aria-label="Search by course title or course code"
                className="w-full pl-10 pr-md py-sm rounded bg-surface text-on-surface border border-border-gray placeholder:text-medium-gray focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none text-label-lg"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-sm py-sm rounded bg-surface text-on-surface border border-border-gray text-label-lg font-label focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
            >
              <option value="all">All Categories</option>
              {(categoriesQuery.data ?? []).map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>
                  {cat.categoryName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by difficulty level"
              value={difficultyFilter}
              onChange={(e) => {
                setDifficultyFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-sm py-sm rounded bg-surface text-on-surface border border-border-gray text-label-lg font-label focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
            >
              <option value="all">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              aria-label="Filter by visibility status"
              value={visibilityFilter}
              onChange={(e) => {
                setVisibilityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-sm py-sm rounded bg-surface text-on-surface border border-border-gray text-label-lg font-label focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Hidden">Hidden</option>
              <option value="Draft">Draft</option>
            </select>
          </div>

          <Button type="button" variant="secondary" onClick={handleResetFilters}>
            Reset Filters
          </Button>
        </div>

        {coursesQuery.isLoading ? (
          <LoadingState label="Loading courses..." />
        ) : coursesQuery.isError ? (
          <div className="p-md">
            <ErrorState
              message={
                coursesQuery.error instanceof ApiError
                  ? coursesQuery.error.message
                  : 'Failed to load courses.'
              }
              onRetry={() => void coursesQuery.refetch()}
            />
          </div>
        ) : allCourses.length === 0 ? (
          <EmptyState
            icon="menu_book"
            title="No courses available"
            description="Create your first course to start managing pricing and storefront visibility."
            action={
              <Link
                to="/courses/new"
                className="inline-flex items-center gap-xs px-md py-sm rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg"
              >
                <MaterialIcon name="add" size={18} />
                <span>Create Course</span>
              </Link>
            }
          />
        ) : filteredCourses.length === 0 ? (
          <EmptyState
            icon="search_off"
            title="No matching courses found"
            description="Try adjusting your search query or clearing the category, level, and visibility filters."
            action={
              <Button variant="primary" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div ref={tableContainerRef} className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-ice-blue border-b border-border-gray">
                <tr>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Code
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Course
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Category
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Instructor
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Level
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy text-right"
                  >
                    USD
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy text-right"
                  >
                    USDC
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy"
                  >
                    Visibility
                  </th>
                  <th
                    scope="col"
                    className="px-sm py-sm font-label text-label-sm font-semibold text-navy text-right"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-gray">
                {pagedCourses.map((course) => {
                  const categoryName =
                    categoriesMap.get(course.categoryId) ?? `Category ${course.categoryId}`;
                  const thumbSrc = resolveCourseThumbnail(course.thumbnailUrl, course.categoryId);
                  const menuOpen = openMenuCourseId === course.courseId;
                  const toggleLabel =
                    course.visibilityStatus === 'Published'
                      ? 'Hide from Storefront'
                      : course.visibilityStatus === 'Hidden'
                        ? 'Show on Storefront'
                        : 'Publish Draft (TBD)';

                  return (
                    <tr
                      key={course.courseId}
                      className="hover:bg-ice-blue transition-colors duration-state-change"
                    >
                      <td className="px-sm py-sm tabular-nums font-label text-label-sm font-semibold text-navy whitespace-nowrap">
                        {course.courseCode}
                      </td>
                      <td className="px-sm py-sm">
                        <div className="flex items-center gap-sm">
                          <img
                            src={thumbSrc}
                            alt={`${course.title} thumbnail`}
                            className="w-12 h-8 rounded object-cover border border-border-gray shrink-0"
                          />
                          <div className="flex flex-col">
                            <Link
                              to={`/courses/${course.courseId}`}
                              className="text-navy hover:text-primary hover:underline font-label text-label-lg"
                            >
                              {course.title}
                            </Link>
                            {!course.isActive ? (
                              <span className="font-label text-label-sm text-error">
                                Inactive (Mock)
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-sm py-sm font-label text-label-sm text-slate whitespace-nowrap">
                        {categoryName}
                      </td>
                      <td className="px-sm py-sm font-label text-label-sm text-on-surface whitespace-nowrap">
                        {course.instructorName}
                      </td>
                      <td className="px-sm py-sm font-label text-label-sm text-slate whitespace-nowrap">
                        {course.difficultyLevel}
                      </td>
                      <td className="px-sm py-sm text-right tabular-nums font-label text-label-lg text-navy whitespace-nowrap">
                        ${course.priceUsd}
                      </td>
                      <td className="px-sm py-sm text-right tabular-nums font-label text-label-sm text-slate whitespace-nowrap">
                        {course.priceStablecoin}
                      </td>
                      <td className="px-sm py-sm">
                        <StatusBadge status={course.visibilityStatus} />
                      </td>
                      <td className="px-sm py-sm text-right relative">
                        <div className="inline-block text-left">
                          <button
                            type="button"
                            aria-label={`Actions for ${course.title}`}
                            aria-expanded={menuOpen}
                            aria-haspopup="menu"
                            onClick={() => setOpenMenuCourseId(menuOpen ? null : course.courseId)}
                            className="inline-flex items-center justify-center w-8 h-8 rounded border border-border-gray bg-surface text-slate hover:bg-ice-blue hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <MaterialIcon name="more_horiz" size={18} />
                          </button>

                          {menuOpen ? (
                            <div
                              role="menu"
                              className="absolute right-2 mt-xs w-52 rounded-md bg-surface border border-border-gray shadow-lg py-xs z-30"
                            >
                              <Link
                                to={`/courses/${course.courseId}`}
                                role="menuitem"
                                className="flex items-center gap-sm px-md py-xs text-on-surface hover:bg-ice-blue font-label text-label-sm"
                              >
                                <MaterialIcon name="visibility" size={16} className="text-slate" />
                                <span>View Details</span>
                              </Link>
                              <Link
                                to={`/courses/${course.courseId}/edit`}
                                role="menuitem"
                                className="flex items-center gap-sm px-md py-xs text-on-surface hover:bg-ice-blue font-label text-label-sm"
                              >
                                <MaterialIcon name="edit" size={16} className="text-slate" />
                                <span>Edit Course</span>
                              </Link>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => handleToggleVisibility(course)}
                                className="w-full flex items-center gap-sm px-md py-xs text-left text-on-surface hover:bg-ice-blue font-label text-label-sm"
                              >
                                <MaterialIcon name="sync_alt" size={16} className="text-primary" />
                                <span>{toggleLabel}</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuCourseId(null);
                                  setPendingActiveTarget(course);
                                }}
                                className="w-full flex items-center gap-sm px-md py-xs text-left text-on-surface hover:bg-ice-blue font-label text-label-sm"
                              >
                                <MaterialIcon
                                  name={course.isActive ? 'pause_circle' : 'play_circle'}
                                  size={16}
                                  className="text-slate"
                                />
                                <span>
                                  {course.isActive ? 'Deactivate Course' : 'Activate Course'}
                                </span>
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-md py-sm border-t border-border-gray flex flex-wrap items-center justify-between gap-sm bg-surface rounded-b-md">
          <span className="font-label text-label-sm text-medium-gray">
            Showing {startIndex}–{endIndex} of {filteredCourses.length} courses
          </span>
          <div className="flex items-center gap-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-sm py-xs rounded border border-border-gray bg-surface text-slate hover:bg-ice-blue disabled:bg-surface-secondary disabled:opacity-60 disabled:cursor-not-allowed font-label text-label-sm"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                aria-current={pageNum === safePage ? 'page' : undefined}
                className={`px-sm py-xs rounded font-label text-label-sm ${
                  pageNum === safePage
                    ? 'bg-primary-light text-primary font-semibold'
                    : 'border border-border-gray bg-surface text-slate hover:bg-ice-blue'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-sm py-xs rounded border border-border-gray bg-surface text-slate hover:bg-ice-blue disabled:bg-surface-secondary disabled:opacity-60 disabled:cursor-not-allowed font-label text-label-sm"
            >
              Next
            </button>
          </div>
        </div>
      </Card>

      <Modal
        isOpen={Boolean(pendingActiveTarget)}
        onClose={() => {
          if (!activeMutation.isPending) setPendingActiveTarget(null);
        }}
        title={pendingActiveTarget?.isActive ? 'Deactivate Course' : 'Activate Course'}
        description={
          pendingActiveTarget
            ? `Change mock course status for "${pendingActiveTarget.title}" (${pendingActiveTarget.courseCode}) to ${
                pendingActiveTarget.isActive ? 'Inactive' : 'Active'
              }?`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              disabled={activeMutation.isPending}
              onClick={() => setPendingActiveTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={activeMutation.isPending}
              onClick={() => {
                if (pendingActiveTarget) {
                  activeMutation.mutate({
                    courseId: pendingActiveTarget.courseId,
                    isActive: !pendingActiveTarget.isActive,
                  });
                }
              }}
            >
              {pendingActiveTarget?.isActive ? 'Deactivate Course' : 'Activate Course'}
            </Button>
          </>
        }
      >
        <p className="font-label text-label-sm text-slate">
          Note: Active/Inactive is a mock domain state for FR_S_004. Permanent course deletion is
          disabled, and the database mapping between Active/Inactive and storefront visibility
          remains TBD.
        </p>
      </Modal>
    </div>
  );
}
