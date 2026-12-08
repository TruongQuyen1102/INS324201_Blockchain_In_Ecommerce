import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LoadingState, MaterialIcon, useToast } from '../../components';
import type { CourseFormPayload } from '../../domain/course.types';
import { ApiError } from '../../services/apiClient';
import { courseRepository } from '../../services/repositories';
import { CourseForm } from './components/CourseForm';

export function CreateCoursePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | undefined>();

  const categoriesQuery = useQuery({
    queryKey: ['course-categories'],
    queryFn: () => courseRepository.listCategories(),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CourseFormPayload) => courseRepository.createCourse(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(['course', created.courseId], created);
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      showToast(`Course "${created.title}" created successfully.`, 'success');
      navigate(`/courses/${created.courseId}`, { replace: true });
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : 'Unable to create course.');
    },
  });

  if (categoriesQuery.isLoading) {
    return <LoadingState label="Loading course form..." />;
  }

  const categories = categoriesQuery.data ?? [];
  const defaultCategoryId = categories[0]?.categoryId ?? 1;

  return (
    <div className="flex flex-col gap-lg">
      <section className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
            Create Course
          </h1>
          <p className="font-body text-body-md text-slate">
            Create a new course with USD &amp; Stablecoin tuition, syllabus, and storefront
            visibility.
          </p>
        </div>

        <Link
          to="/courses"
          className="inline-flex items-center gap-xs px-md py-sm min-h-[40px] rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue font-label text-label-lg"
        >
          <MaterialIcon name="arrow_back" size={18} />
          <span>Back to Course Management</span>
        </Link>
      </section>

      <CourseForm
        mode="create"
        categories={categories}
        initialValues={{
          courseCode: '',
          categoryId: defaultCategoryId,
          title: '',
          description: '',
          syllabus: '',
          modules: [
            {
              moduleId: 'mod-new-1',
              title: 'Module 1: Introduction',
              lectures: [],
            },
          ],
          instructorName: '',
          difficultyLevel: 'Beginner',
          priceUsd: '',
          priceStablecoin: '',
          thumbnailUrl: null,
          visibilityStatus: 'Published',
          isActive: true,
        }}
        isSubmitting={createMutation.isPending}
        serverError={serverError}
        onCancel={() => navigate('/courses')}
        onSubmit={async (payload) => {
          setServerError(undefined);
          try {
            await createMutation.mutateAsync(payload);
          } catch {
            // Error handled via createMutation.onError
          }
        }}
      />
    </div>
  );
}
