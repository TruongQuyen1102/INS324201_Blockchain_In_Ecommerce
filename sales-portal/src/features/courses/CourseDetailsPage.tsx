import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { resolveCourseThumbnail } from '../../assets/courseThumbnails';
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  MaterialIcon,
  Modal,
  StatusBadge,
  useToast,
} from '../../components';
import type { CourseVisibilityStatus } from '../../domain/course.types';
import { ApiError } from '../../services/apiClient';
import { courseRepository } from '../../services/repositories';

export function CourseDetailsPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const numericId = Number(courseId);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [feedback, setFeedback] = useState<{ message: string; isError: boolean } | null>(null);
  const [activeModalOpen, setActiveModalOpen] = useState(false);

  const categoriesQuery = useQuery({
    queryKey: ['course-categories'],
    queryFn: () => courseRepository.listCategories(),
  });

  const courseQuery = useQuery({
    queryKey: ['course', numericId],
    queryFn: () => courseRepository.getCourseById(numericId),
    enabled: Number.isInteger(numericId) && numericId > 0,
  });

  const visibilityMutation = useMutation({
    mutationFn: (visibilityStatus: CourseVisibilityStatus) =>
      courseRepository.updateVisibility(numericId, visibilityStatus),
    onSuccess: (updated) => {
      queryClient.setQueryData(['course', numericId], updated);
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      const msg = `Storefront visibility updated to ${updated.visibilityStatus}.`;
      setFeedback({ message: msg, isError: false });
      showToast(msg, 'success');
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Unable to update storefront visibility.';
      setFeedback({ message: msg, isError: true });
      showToast(msg, 'error');
    },
  });

  const activeMutation = useMutation({
    mutationFn: (isActive: boolean) => courseRepository.setActiveStatus(numericId, isActive),
    onSuccess: (updated) => {
      queryClient.setQueryData(['course', numericId], updated);
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      const msg = `Course marked as ${updated.isActive ? 'Active' : 'Inactive'} (mock status).`;
      setFeedback({ message: msg, isError: false });
      showToast(msg, 'success');
      setActiveModalOpen(false);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Unable to update course status.';
      setFeedback({ message: msg, isError: true });
      showToast(msg, 'error');
    },
  });

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return (
      <div className="flex flex-col gap-lg">
        <ErrorState
          title="Invalid course ID"
          message="The requested course identifier is invalid."
        />
        <div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
          >
            <MaterialIcon name="arrow_back" size={18} />
            <span>Back to Course Management</span>
          </Link>
        </div>
      </div>
    );
  }

  if (courseQuery.isLoading) {
    return <LoadingState label="Loading course details..." />;
  }

  if (courseQuery.isError || !courseQuery.data) {
    return (
      <div className="flex flex-col gap-lg">
        <ErrorState
          title="Unable to load course"
          message={
            courseQuery.error instanceof ApiError
              ? courseQuery.error.message
              : 'Unable to load the selected course.'
          }
          onRetry={() => void courseQuery.refetch()}
        />
        <div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-xs px-md py-sm rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
          >
            <MaterialIcon name="arrow_back" size={18} />
            <span>Back to Course Management</span>
          </Link>
        </div>
      </div>
    );
  }

  const course = courseQuery.data;
  const categoryName =
    categoriesQuery.data?.find((c) => c.categoryId === course.categoryId)?.categoryName ??
    `Category ${course.categoryId}`;
  const thumbSrc = resolveCourseThumbnail(course.thumbnailUrl, course.categoryId);

  const handleToggleVisibility = () => {
    if (course.visibilityStatus === 'Draft') {
      const msg =
        'Draft courses cannot be auto-published without backend-confirmed Draft transition rules (TBD). Use Edit Course to update.';
      setFeedback({ message: msg, isError: true });
      showToast(msg, 'error');
      return;
    }
    const next: CourseVisibilityStatus =
      course.visibilityStatus === 'Published' ? 'Hidden' : 'Published';
    visibilityMutation.mutate(next);
  };

  return (
    <div className="flex flex-col gap-lg">
      <section className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
            Course Details
          </h1>
          <p className="font-body text-body-md text-slate">
            Inspect course catalog metadata, pricing, syllabus, and storefront visibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-sm">
          <Link
            to="/courses"
            className="inline-flex items-center gap-xs px-md py-sm min-h-[40px] rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
          >
            <MaterialIcon name="arrow_back" size={18} />
            <span>Back to Course Management</span>
          </Link>
          <Link
            to={`/courses/${course.courseId}/edit`}
            className="inline-flex items-center gap-xs px-md py-sm min-h-[40px] rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg"
          >
            <MaterialIcon name="edit" size={18} />
            <span>Edit Course</span>
          </Link>
        </div>
      </section>

      {feedback ? (
        <div
          role={feedback.isError ? 'alert' : 'status'}
          className={`flex items-center gap-sm p-md rounded-md border ${
            feedback.isError
              ? 'bg-error-surface border-error text-on-error-surface'
              : 'bg-success-surface border-success text-on-success-surface'
          }`}
        >
          <MaterialIcon name={feedback.isError ? 'error' : 'check_circle'} size={20} />
          <span className="font-label text-label-lg">{feedback.message}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-lg items-start">
        <div className="xl:col-span-8 flex flex-col gap-lg">
          <Card className="p-lg flex flex-col md:flex-row gap-lg">
            <img
              src={thumbSrc}
              alt={`${course.title} thumbnail`}
              className="w-full md:w-64 h-40 rounded-md object-cover border border-border-gray shrink-0"
            />
            <div className="flex-1 flex flex-col justify-between gap-md">
              <div className="flex flex-col gap-xs">
                <div className="flex flex-wrap items-center gap-sm">
                  <span className="font-label text-label-sm font-semibold text-primary">
                    {course.courseCode}
                  </span>
                  <StatusBadge status={course.visibilityStatus} />
                  <span
                    className={`inline-flex items-center px-sm py-xs rounded-full font-label text-label-sm font-semibold ${
                      course.isActive
                        ? 'bg-ice-blue text-primary'
                        : 'bg-error-surface text-on-error-surface'
                    }`}
                  >
                    {course.isActive ? 'Active (Mock)' : 'Inactive (Mock)'}
                  </span>
                </div>
                <h2 className="font-headline text-headline-md text-navy">{course.title}</h2>
                <p className="font-label text-label-lg text-slate">
                  {categoryName} · Instructor: {course.instructorName} · {course.difficultyLevel}
                </p>
              </div>

              <div className="flex flex-wrap items-baseline gap-sm pt-sm border-t border-border-gray">
                <span className="font-price text-price text-navy tabular-nums">
                  ${course.priceUsd}
                </span>
                <span className="font-label text-label-sm text-medium-gray tabular-nums">
                  {course.priceStablecoin} USDC (ERC-20)
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-lg flex flex-col gap-md">
            <h3 className="font-title text-title-lg text-navy">Course Description</h3>
            <p className="font-body text-body-md text-on-surface whitespace-pre-line">
              {course.description}
            </p>

            <div className="pt-md border-t border-border-gray flex flex-col gap-sm">
              <h3 className="font-title text-title-lg text-navy">
                Course Syllabus &amp; Lecture Content
              </h3>
              {course.syllabus ? (
                <p className="font-body text-body-md text-slate">{course.syllabus}</p>
              ) : null}

              {course.modules.length === 0 ? (
                <p className="font-label text-label-sm text-medium-gray">
                  No structured modules added yet.
                </p>
              ) : (
                <div className="flex flex-col gap-sm">
                  {course.modules.map((mod) => (
                    <div
                      key={mod.moduleId}
                      className="border border-border-gray rounded overflow-hidden"
                    >
                      <div className="p-md bg-ice-blue border-b border-border-gray flex items-center justify-between gap-sm">
                        <span className="font-label text-label-lg text-navy">{mod.title}</span>
                        <span className="font-label text-label-sm text-slate">
                          {mod.lectures.length} lecture{mod.lectures.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      {mod.lectures.length > 0 ? (
                        <ul className="divide-y divide-border-gray">
                          {mod.lectures.map((lec, idx) => (
                            <li
                              key={lec.lectureId}
                              className="p-md flex flex-wrap items-center justify-between gap-sm"
                            >
                              <div className="flex flex-col gap-xs">
                                <span className="font-label text-label-lg text-navy">
                                  {idx + 1}. {lec.title}
                                </span>
                                {lec.summary ? (
                                  <span className="font-label text-label-sm text-slate">
                                    {lec.summary}
                                  </span>
                                ) : null}
                              </div>
                              <span className="font-label text-label-sm text-medium-gray">
                                {lec.durationMinutes
                                  ? `${lec.durationMinutes} min`
                                  : `Lecture ${idx + 1}`}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="xl:col-span-4 flex flex-col gap-lg">
          <Card className="p-lg flex flex-col gap-md">
            <h3 className="font-title text-title-lg text-navy">Pricing &amp; Metadata</h3>
            <dl className="flex flex-col divide-y divide-border-gray">
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">USD Tuition</dt>
                <dd className="font-label text-label-lg text-navy tabular-nums">
                  ${course.priceUsd}
                </dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Stablecoin (ERC-20)</dt>
                <dd className="font-label text-label-lg text-navy tabular-nums">
                  {course.priceStablecoin} USDC
                </dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Category</dt>
                <dd className="font-label text-label-lg text-on-surface">{categoryName}</dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Instructor</dt>
                <dd className="font-label text-label-lg text-on-surface">
                  {course.instructorName}
                </dd>
              </div>
              <div className="py-sm flex items-center justify-between gap-sm">
                <dt className="font-label text-label-lg text-slate">Difficulty Level</dt>
                <dd className="font-label text-label-lg text-on-surface">
                  {course.difficultyLevel}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-lg flex flex-col gap-md">
            <header>
              <h3 className="font-title text-title-lg text-navy">Storefront Visibility</h3>
              <p className="font-label text-label-sm text-medium-gray">
                Control whether this course appears on the customer storefront.
              </p>
            </header>

            <Button
              type="button"
              variant="secondary"
              fullWidth
              isLoading={visibilityMutation.isPending}
              loadingLabel="Updating visibility..."
              onClick={handleToggleVisibility}
              leftIcon={
                <MaterialIcon
                  name={course.visibilityStatus === 'Published' ? 'visibility_off' : 'visibility'}
                  size={18}
                />
              }
            >
              {course.visibilityStatus === 'Published'
                ? 'Hide from Storefront'
                : course.visibilityStatus === 'Hidden'
                  ? 'Show on Storefront'
                  : 'Draft (Transition TBD)'}
            </Button>
          </Card>

          <Card className="p-lg flex flex-col gap-md">
            <header>
              <h3 className="font-title text-title-lg text-navy">Course Status (Mock)</h3>
              <p className="font-label text-label-sm text-medium-gray">
                Separate from storefront visibility. Permanent deletion is prohibited.
              </p>
            </header>

            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => setActiveModalOpen(true)}
              leftIcon={
                <MaterialIcon name={course.isActive ? 'pause_circle' : 'play_circle'} size={18} />
              }
            >
              {course.isActive ? 'Deactivate Course' : 'Activate Course'}
            </Button>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={activeModalOpen}
        onClose={() => {
          if (!activeMutation.isPending) setActiveModalOpen(false);
        }}
        title={course.isActive ? 'Deactivate Course' : 'Activate Course'}
        description={`Change mock course status for "${course.title}" (${course.courseCode}) to ${
          course.isActive ? 'Inactive' : 'Active'
        }?`}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={activeMutation.isPending}
              onClick={() => setActiveModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={activeMutation.isPending}
              onClick={() => activeMutation.mutate(!course.isActive)}
            >
              {course.isActive ? 'Deactivate Course' : 'Activate Course'}
            </Button>
          </>
        }
      >
        <p className="font-label text-label-sm text-slate">
          Active/Inactive mapping to database visibility_status remains TBD pending backend
          confirmation.
        </p>
      </Modal>
    </div>
  );
}
