import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, ErrorState, LoadingState, MaterialIcon, Modal, useToast } from '../../components';
import type { CourseFormPayload } from '../../domain/course.types';
import { ApiError } from '../../services/apiClient';
import { courseRepository } from '../../services/repositories';
import { CourseForm } from './components/CourseForm';

export function EditCoursePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const numericId = Number(courseId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [serverError, setServerError] = useState<string | undefined>();
  const [isDirty, setIsDirty] = useState(false);
  const [pendingLeaveTarget, setPendingLeaveTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const categoriesQuery = useQuery({
    queryKey: ['course-categories'],
    queryFn: () => courseRepository.listCategories(),
  });

  const courseQuery = useQuery({
    queryKey: ['course', numericId],
    queryFn: () => courseRepository.getCourseById(numericId),
    enabled: Number.isInteger(numericId) && numericId > 0,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: CourseFormPayload) => courseRepository.updateCourse(numericId, payload),
    onSuccess: (updated) => {
      setIsDirty(false);
      queryClient.setQueryData(['course', numericId], updated);
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      showToast(`Changes saved for "${updated.title}".`, 'success');
      navigate(`/courses/${numericId}`, { replace: true });
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Unable to save course changes.');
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

  if (courseQuery.isLoading || categoriesQuery.isLoading) {
    return <LoadingState label="Loading course for editing..." />;
  }

  if (courseQuery.isError || !courseQuery.data) {
    return (
      <div className="flex flex-col gap-lg">
        <ErrorState
          title="Course not found"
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

  const requestNavigation = (targetPath: string) => {
    if (isDirty) {
      setPendingLeaveTarget(targetPath);
    } else {
      navigate(targetPath);
    }
  };

  return (
    <div className="flex flex-col gap-lg">
      <section className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
            Edit Course
          </h1>
          <p className="font-body text-body-md text-slate">
            Update details, tuition pricing, and lecture content for {course.courseCode}.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          onClick={() => requestNavigation(`/courses/${numericId}`)}
          leftIcon={<MaterialIcon name="arrow_back" size={18} />}
        >
          Back to Course Details
        </Button>
      </section>

      <CourseForm
        mode="edit"
        categories={categoriesQuery.data ?? []}
        initialValues={{
          courseCode: course.courseCode,
          categoryId: course.categoryId,
          title: course.title,
          description: course.description,
          syllabus: course.syllabus,
          modules: course.modules,
          instructorName: course.instructorName,
          difficultyLevel: course.difficultyLevel,
          priceUsd: course.priceUsd,
          priceStablecoin: course.priceStablecoin,
          thumbnailUrl: course.thumbnailUrl,
          visibilityStatus: course.visibilityStatus,
          isActive: course.isActive,
        }}
        isSubmitting={updateMutation.isPending}
        serverError={serverError}
        onDirtyChange={setIsDirty}
        onCancel={() => requestNavigation(`/courses/${numericId}`)}
        onSubmit={async (payload) => {
          setServerError(undefined);
          try {
            await updateMutation.mutateAsync(payload);
          } catch {
            // Error handled via updateMutation.onError
          }
        }}
      />

      <Modal
        isOpen={Boolean(pendingLeaveTarget)}
        onClose={() => setPendingLeaveTarget(null)}
        title="Discard unsaved changes?"
        description="You have unsaved edits to this course. Leaving now will discard your changes."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingLeaveTarget(null)}>
              Continue Editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const target = pendingLeaveTarget;
                setPendingLeaveTarget(null);
                setIsDirty(false);
                if (target) navigate(target);
              }}
            >
              Discard Changes
            </Button>
          </>
        }
      />
    </div>
  );
}
