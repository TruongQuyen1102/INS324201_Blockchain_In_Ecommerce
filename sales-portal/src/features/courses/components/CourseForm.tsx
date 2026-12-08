import { useState, type ChangeEvent, type FormEvent } from 'react';
import { resolveCourseThumbnail } from '../../../assets/courseThumbnails';
import { Button, InputField, MaterialIcon } from '../../../components';
import type {
  CourseCategory,
  CourseDifficulty,
  CourseFormPayload,
  CourseModule,
  CourseVisibilityStatus,
} from '../../../domain/course.types';
import { LectureEditor } from './LectureEditor';

interface CourseFormProps {
  mode: 'create' | 'edit';
  categories: CourseCategory[];
  initialValues: CourseFormPayload;
  isSubmitting: boolean;
  serverError?: string;
  onDirtyChange?: (dirty: boolean) => void;
  onCancel: () => void;
  onSubmit: (payload: CourseFormPayload) => Promise<void>;
}

interface FieldErrors {
  courseCode?: string;
  title?: string;
  categoryId?: string;
  difficultyLevel?: string;
  instructorName?: string;
  description?: string;
  priceUsd?: string;
  priceStablecoin?: string;
  thumbnail?: string;
}

const VALID_PRICE_REGEX = /^\d+(\.\d{1,2})?$/;

export function CourseForm({
  mode,
  categories,
  initialValues,
  isSubmitting,
  serverError,
  onDirtyChange,
  onCancel,
  onSubmit,
}: CourseFormProps) {
  const [courseCode, setCourseCode] = useState(initialValues.courseCode);
  const [title, setTitle] = useState(initialValues.title);
  const [categoryId, setCategoryId] = useState<number>(initialValues.categoryId);
  const [difficultyLevel, setDifficultyLevel] = useState<CourseDifficulty>(
    initialValues.difficultyLevel,
  );
  const [instructorName, setInstructorName] = useState(initialValues.instructorName);
  const [description, setDescription] = useState(initialValues.description);
  const [syllabus, setSyllabus] = useState(initialValues.syllabus);
  const [modules, setModules] = useState<CourseModule[]>(initialValues.modules);
  const [priceUsd, setPriceUsd] = useState(initialValues.priceUsd);
  const [priceStablecoin, setPriceStablecoin] = useState(initialValues.priceStablecoin);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(initialValues.thumbnailUrl);
  const [visibilityStatus, setVisibilityStatus] = useState<CourseVisibilityStatus>(
    initialValues.visibilityStatus,
  );
  const [isActive, setIsActive] = useState<boolean>(initialValues.isActive);
  const [errors, setErrors] = useState<FieldErrors>({});

  const markDirty = () => {
    onDirtyChange?.(true);
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleThumbnailChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, thumbnail: 'Please select a PNG, JPG, or SVG image.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setThumbnailUrl(reader.result);
        setErrors((prev) => ({ ...prev, thumbnail: undefined }));
        markDirty();
      }
    };
    reader.readAsDataURL(file);
  };

  const validate = (): boolean => {
    const next: FieldErrors = {};
    if (!courseCode.trim()) next.courseCode = 'Course code is required.';
    if (!title.trim()) next.title = 'Course title is required.';
    if (!categoryId || categoryId <= 0) next.categoryId = 'Please select a category.';
    if (!difficultyLevel) next.difficultyLevel = 'Please select a difficulty level.';
    if (!instructorName.trim()) next.instructorName = 'Instructor name is required.';
    if (!description.trim()) next.description = 'Course description is required.';

    const usdStr = priceUsd.trim();
    const usdNum = Number(usdStr);
    if (!usdStr || !VALID_PRICE_REGEX.test(usdStr) || !Number.isFinite(usdNum) || usdNum < 0) {
      next.priceUsd = 'Enter a valid non-negative USD price (up to 2 decimal places).';
    }

    const coinStr = priceStablecoin.trim();
    const coinNum = Number(coinStr);
    if (!coinStr || !VALID_PRICE_REGEX.test(coinStr) || !Number.isFinite(coinNum) || coinNum < 0) {
      next.priceStablecoin =
        'Enter a valid non-negative Stablecoin (ERC-20) price (up to 2 decimal places).';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate() || isSubmitting) return;

    await onSubmit({
      courseCode: courseCode.trim().toUpperCase(),
      categoryId,
      title: title.trim(),
      description: description.trim(),
      syllabus: syllabus.trim(),
      modules,
      instructorName: instructorName.trim(),
      difficultyLevel,
      priceUsd: Number(priceUsd.trim()).toFixed(2),
      priceStablecoin: Number(priceStablecoin.trim()).toFixed(2),
      thumbnailUrl,
      visibilityStatus,
      isActive,
    });
  };

  const hasValidationErrors = Object.values(errors).some(Boolean);
  const previewSrc = resolveCourseThumbnail(thumbnailUrl, categoryId);

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 xl:grid-cols-12 gap-lg items-start"
    >
      {serverError || hasValidationErrors ? (
        <div
          role="alert"
          className="xl:col-span-12 flex items-start gap-sm p-md rounded-md bg-error-surface border border-error text-on-error-surface"
        >
          <MaterialIcon name="error" size={20} className="mt-xs" />
          <p className="font-label text-label-lg">
            {serverError ?? 'Please review the highlighted fields before saving.'}
          </p>
        </div>
      ) : null}

      <div className="xl:col-span-8 flex flex-col gap-lg">
        <section className="bg-surface rounded-md border border-border-gray p-lg shadow-sm flex flex-col gap-md">
          <header className="pb-sm border-b border-border-gray">
            <h2 className="font-title text-title-lg text-navy">Basic Information</h2>
            <p className="font-label text-label-sm text-medium-gray">
              {mode === 'edit'
                ? 'Prefilled from the selected course record. Updating pricing preserves historical order snapshots.'
                : 'Core catalog metadata shown on the Course storefront and order tables.'}
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <InputField
              label="Course Code"
              required
              value={courseCode}
              onChange={(e) => {
                setCourseCode(e.target.value);
                clearFieldError('courseCode');
                markDirty();
              }}
              placeholder="e.g., DEMO-004"
              error={errors.courseCode}
            />

            <InputField
              label="Instructor Name"
              required
              value={instructorName}
              onChange={(e) => {
                setInstructorName(e.target.value);
                clearFieldError('instructorName');
                markDirty();
              }}
              placeholder="e.g., Demo Instructor"
              error={errors.instructorName}
            />

            <div className="md:col-span-2">
              <InputField
                label="Course Title"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearFieldError('title');
                  markDirty();
                }}
                placeholder="e.g., Smart Contract Security Essentials"
                error={errors.title}
              />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="course-category" className="font-label text-label-lg text-on-surface">
                Category <span className="text-error">*</span>
              </label>
              <select
                id="course-category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(Number(e.target.value));
                  markDirty();
                }}
                className="w-full px-md py-sm rounded bg-surface text-on-surface border border-border-gray focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.categoryId} value={cat.categoryId}>
                    {cat.categoryName}
                  </option>
                ))}
              </select>
              {errors.categoryId ? (
                <span role="alert" className="font-label text-label-sm text-error">
                  {errors.categoryId}
                </span>
              ) : null}
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="course-level" className="font-label text-label-lg text-on-surface">
                Difficulty Level <span className="text-error">*</span>
              </label>
              <select
                id="course-level"
                value={difficultyLevel}
                onChange={(e) => {
                  setDifficultyLevel(e.target.value as CourseDifficulty);
                  markDirty();
                }}
                className="w-full px-md py-sm rounded bg-surface text-on-surface border border-border-gray focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              {errors.difficultyLevel ? (
                <span role="alert" className="font-label text-label-sm text-error">
                  {errors.difficultyLevel}
                </span>
              ) : null}
            </div>

            <div className="md:col-span-2 flex flex-col gap-xs">
              <label
                htmlFor="course-description"
                className="font-label text-label-lg text-on-surface"
              >
                Course Description <span className="text-error">*</span>
              </label>
              <textarea
                id="course-description"
                rows={4}
                required
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  clearFieldError('description');
                  markDirty();
                }}
                placeholder="Summarize learning outcomes, prerequisites, and practical projects..."
                className={`w-full px-md py-sm rounded bg-surface text-on-surface border font-body text-body-md placeholder:text-medium-gray focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none ${
                  errors.description ? 'border-error' : 'border-border-gray'
                }`}
              />
              {errors.description ? (
                <span role="alert" className="font-label text-label-sm text-error">
                  {errors.description}
                </span>
              ) : null}
            </div>
          </div>
        </section>

        <section className="bg-surface rounded-md border border-border-gray p-lg shadow-sm flex flex-col gap-md">
          <header className="pb-sm border-b border-border-gray">
            <h2 className="font-title text-title-lg text-navy">Course Content</h2>
            <p className="font-label text-label-sm text-medium-gray">
              Organize the syllabus overview and structured mock lectures. Final backend syllabus
              serialization remains TBD.
            </p>
          </header>

          <div className="flex flex-col gap-xs">
            <label htmlFor="course-syllabus" className="font-label text-label-lg text-on-surface">
              Course Syllabus Overview
            </label>
            <textarea
              id="course-syllabus"
              rows={2}
              value={syllabus}
              onChange={(e) => {
                setSyllabus(e.target.value);
                markDirty();
              }}
              placeholder="Outline module structure and learning milestones..."
              className="w-full px-md py-sm rounded bg-surface text-on-surface border border-border-gray font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none"
            />
          </div>

          <LectureEditor
            modules={modules}
            onChange={(nextModules) => {
              setModules(nextModules);
              markDirty();
            }}
          />
        </section>
      </div>

      <div className="xl:col-span-4 flex flex-col gap-lg">
        <section className="bg-surface rounded-md border border-border-gray p-lg shadow-sm flex flex-col gap-md">
          <h2 className="font-title text-title-lg text-navy">Course Thumbnail</h2>
          <div className="rounded-md border border-border-gray overflow-hidden bg-ice-blue">
            <img
              src={previewSrc}
              alt="Course thumbnail preview"
              className="w-full h-44 object-cover"
            />
          </div>
          <label className="inline-flex items-center justify-center gap-xs px-md py-sm rounded bg-surface text-primary border border-border-gray hover:bg-ice-blue cursor-pointer transition-colors duration-state-change font-label text-label-lg">
            <MaterialIcon name="upload" size={18} />
            <span>{mode === 'edit' ? 'Replace Thumbnail' : 'Upload Thumbnail'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleThumbnailChange}
              className="sr-only"
            />
          </label>
          {errors.thumbnail ? (
            <span role="alert" className="font-label text-label-sm text-error">
              {errors.thumbnail}
            </span>
          ) : (
            <p className="font-label text-label-sm text-medium-gray">
              Local preview only (16:9 PNG, JPG, or SVG).
            </p>
          )}
        </section>

        <section className="bg-surface rounded-md border border-border-gray p-lg shadow-sm flex flex-col gap-md">
          <header>
            <h2 className="font-title text-title-lg text-navy">Pricing</h2>
            <p className="font-label text-label-sm text-medium-gray">
              Set both USD and ERC-20 Stablecoin tuition manually.
            </p>
          </header>

          <div className="flex flex-col gap-xs">
            <label htmlFor="price-usd" className="font-label text-label-lg text-on-surface">
              Price in USD <span className="text-error">*</span>
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3 text-slate font-label text-label-lg">$</span>
              <input
                id="price-usd"
                type="number"
                step="0.01"
                min="0"
                required
                value={priceUsd}
                onChange={(e) => {
                  setPriceUsd(e.target.value);
                  clearFieldError('priceUsd');
                  markDirty();
                }}
                placeholder="49.00"
                className={`w-full pl-8 pr-14 py-sm rounded bg-surface text-on-surface border tabular-nums focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none ${
                  errors.priceUsd ? 'border-error' : 'border-border-gray'
                }`}
              />
              <span className="absolute right-3 text-medium-gray font-label text-label-sm">
                USD
              </span>
            </div>
            {errors.priceUsd ? (
              <span role="alert" className="font-label text-label-sm text-error">
                {errors.priceUsd}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="price-stablecoin" className="font-label text-label-lg text-on-surface">
              Corresponding Stablecoin Price <span className="text-error">*</span>
            </label>
            <div className="relative flex items-center">
              <input
                id="price-stablecoin"
                type="number"
                step="0.01"
                min="0"
                required
                value={priceStablecoin}
                onChange={(e) => {
                  setPriceStablecoin(e.target.value);
                  clearFieldError('priceStablecoin');
                  markDirty();
                }}
                placeholder="49.00"
                className={`w-full pl-md pr-16 py-sm rounded bg-surface text-on-surface border tabular-nums focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none ${
                  errors.priceStablecoin ? 'border-error' : 'border-border-gray'
                }`}
              />
              <span className="absolute right-3 text-medium-gray font-label text-label-sm">
                USDC
              </span>
            </div>
            {errors.priceStablecoin ? (
              <span role="alert" className="font-label text-label-sm text-error">
                {errors.priceStablecoin}
              </span>
            ) : null}
          </div>
        </section>

        <section className="bg-surface rounded-md border border-border-gray p-lg shadow-sm flex flex-col gap-md">
          <h2 className="font-title text-title-lg text-navy">Storefront Visibility</h2>
          <div className="flex flex-col gap-sm">
            {(
              [
                {
                  value: 'Published',
                  title: 'Show on Storefront',
                  desc: 'Published to learners.',
                },
                {
                  value: 'Hidden',
                  title: 'Hide from Storefront',
                  desc: 'Hidden from public storefront.',
                },
                {
                  value: 'Draft',
                  title: 'Save as Draft',
                  desc: 'Draft transition rules remain TBD pending backend confirmation.',
                },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className="flex items-start gap-sm p-sm rounded border border-border-gray hover:bg-ice-blue cursor-pointer"
              >
                <input
                  type="radio"
                  name="visibilityStatus"
                  value={option.value}
                  checked={visibilityStatus === option.value}
                  onChange={() => {
                    setVisibilityStatus(option.value);
                    markDirty();
                  }}
                  className="mt-xs text-primary focus:ring-primary"
                />
                <span className="flex flex-col">
                  <span className="font-label text-label-lg text-navy">{option.title}</span>
                  <span className="font-label text-label-sm text-medium-gray">{option.desc}</span>
                </span>
              </label>
            ))}
          </div>

          <div className="pt-sm border-t border-border-gray flex flex-col gap-xs">
            <span className="font-label text-label-lg text-navy">Course Status (Mock Only)</span>
            <label className="flex items-start gap-sm p-sm rounded border border-border-gray hover:bg-ice-blue cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => {
                  setIsActive(e.target.checked);
                  markDirty();
                }}
                className="mt-xs rounded text-primary focus:ring-primary"
              />
              <span className="flex flex-col">
                <span className="font-label text-label-lg text-navy">
                  {isActive ? 'Active Course' : 'Inactive Course'}
                </span>
                <span className="font-label text-label-sm text-medium-gray">
                  Separate from storefront visibility until Active/Inactive DB mapping is confirmed.
                </span>
              </span>
            </label>
          </div>
        </section>

        <div className="flex items-center justify-end gap-sm">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting} loadingLabel="Saving...">
            {mode === 'edit' ? 'Save Changes' : 'Save Course'}
          </Button>
        </div>
      </div>
    </form>
  );
}
