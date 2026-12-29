import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Camera,
  ImagePlus,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { SALES_CATEGORIES, type SalesLecture } from '../../data/salesMockDb';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';
import { salesApiRequest } from '../../services/salesApiClient';
import type { CourseVisibility, DifficultyLevel } from '../../types';

interface SalesCourseFormPageProps {
  mode: 'create' | 'edit';
}

export const SalesCourseFormPage: React.FC<SalesCourseFormPageProps> = ({ mode }) => {
  const { courseCode } = useParams<{ courseCode: string }>();
  const navigate = useNavigate();
  const { courses, getCourseByCode, createCourse, updateCourse } = useSales();

  const existing = mode === 'edit' && courseCode ? getCourseByCode(courseCode) : undefined;
  const nextSuggestedCode = `CRS-${String(courses.length + 1).padStart(3, '0')}`;

  const [activeTab, setActiveTab] = useState<'info' | 'curriculum' | 'pricing'>('info');
  const [code, setCode] = useState(existing?.course_code ?? nextSuggestedCode);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [categoryId, setCategoryId] = useState<number>(existing?.category_id ?? 1);
  const [level, setLevel] = useState<DifficultyLevel>(existing?.difficulty_level ?? 'Intermediate');
  const [instructor, setInstructor] = useState(existing?.instructor_name ?? '');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(
    existing?.thumbnail_url && !existing.thumbnail_url.includes('cdn.g6.edu')
      ? existing.thumbnail_url
      : ''
  );
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [description, setDescription] = useState(existing?.description ?? '');
  const [highlights, setHighlights] = useState<string[]>(
    existing?.highlights ?? ['Solidity', 'ERC-20', 'Sepolia Testnet']
  );
  const [newTag, setNewTag] = useState('');
  const [addingTag, setAddingTag] = useState(false);

  const [priceUsd, setPriceUsd] = useState<string>(
    existing ? existing.price_usd.toFixed(2) : '49.00'
  );
  const [priceStablecoin, setPriceStablecoin] = useState<string>(
    existing ? existing.price_stablecoin.toFixed(2) : '49.00'
  );
  const [visibility, setVisibility] = useState<CourseVisibility>(
    existing?.visibility_status ?? 'Published'
  );
  const [lectures, setLectures] = useState<SalesLecture[]>(
    existing?.lectures ?? [
      { id: 'lec-1', title: 'Introduction & Architecture Overview', duration: '18 min' },
      { id: 'lec-2', title: 'Hands-On ERC-20 Settlement Walkthrough', duration: '24 min' },
    ]
  );

  const categoryName =
    SALES_CATEGORIES.find((c) => c.id === categoryId)?.name ?? 'Blockchain & Web3';

  const numericUsd = Number.isFinite(parseFloat(priceUsd)) ? parseFloat(priceUsd) : 0;
  const numericStable = Number.isFinite(parseFloat(priceStablecoin))
    ? parseFloat(priceStablecoin)
    : numericUsd;

  const readinessPct = useMemo(() => {
    let score = 0;
    if (code.trim()) score += 15;
    if (title.trim()) score += 20;
    if (instructor.trim()) score += 15;
    if (description.trim().length > 15) score += 20;
    if (lectures.length > 0) score += 15;
    if (numericUsd > 0) score += 15;
    return score;
  }, [code, title, instructor, description, lectures.length, numericUsd]);

  const handleAddTag = () => {
    const clean = newTag.trim();
    if (clean && !highlights.includes(clean)) {
      setHighlights((prev) => [...prev, clean]);
    }
    setNewTag('');
    setAddingTag(false);
  };

  const handleSyncPeg = () => {
    setPriceStablecoin(numericUsd.toFixed(2));
  };

  const handleAddLecture = () => {
    setLectures((prev) => [
      ...prev,
      {
        id: `lec-${Date.now()}`,
        title: `New Lecture ${prev.length + 1}`,
        duration: '20 min',
      },
    ]);
  };

  const handleUpdateLecture = (id: string, field: 'title' | 'duration', value: string) => {
    setLectures((prev) => prev.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
  };

  const handleRemoveLecture = (id: string) => {
    setLectures((prev) => prev.filter((l) => l.id !== id));
  };

  const handleThumbnailFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, WEBP, or GIF).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Image must be 4MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setUploadingThumb(true);
      try {
        const res = await salesApiRequest<{ url: string }>('/api/sales/courses/upload-thumbnail', {
          method: 'POST',
          body: JSON.stringify({ dataUrl, filename: file.name }),
        });
        setThumbnailUrl(res.url);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Failed to upload image.');
      } finally {
        setUploadingThumb(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !instructor.trim() || !code.trim()) return;

    const payload = {
      course_code: code.trim().toUpperCase(),
      title: title.trim(),
      category_id: categoryId,
      category_name: categoryName,
      instructor_name: instructor.trim(),
      difficulty_level: level,
      description:
        description.trim() ||
        'Hands-on industry course with verified on-chain certificate upon completion.',
      highlights,
      what_learners_master:
        existing?.what_learners_master ?? [
          `${categoryName} Core Architecture`,
          'Production Best Practices & Testing',
          'Real-World Project Implementation',
          'Verified Completion Certificate',
        ],
      price_usd: numericUsd,
      price_stablecoin: numericStable,
      thumbnail_url: thumbnailUrl.trim() || null,
      visibility_status: visibility,
      lectures,
    };

    if (mode === 'edit' && existing) {
      await updateCourse(existing.course_code, payload);
      navigate(`/sales/courses/${existing.course_code}`);
    } else {
      const created = await createCourse(payload);
      if (created) {
        navigate(`/sales/courses/${created.course_code}`);
      }
    }
  };

  if (mode === 'edit' && !existing) {
    return (
      <div className="bg-white rounded-2xl border border-[#DAE1ED] p-12 text-center">
        <h2 className="text-xl font-bold text-[#002761]">Course not found</h2>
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#002761] leading-tight">
            {mode === 'edit' ? `Edit Course — ${existing?.course_code}` : 'Create Course'}
          </h1>
          <p className="text-sm text-[#48546E] mt-1">
            {mode === 'edit'
              ? 'Update curriculum details, USD & ERC-20 tuition, and storefront visibility.'
              : 'Add a new course with curriculum details, USD & Stablecoin tuition, and storefront visibility.'}
          </p>
        </div>

        <Link
          to={mode === 'edit' && existing ? `/sales/courses/${existing.course_code}` : '/sales/courses'}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#0056D2] shadow-xs"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </Link>
      </div>

      {/* Main 12-Col Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Form Card (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#DAE1ED] p-6 shadow-xs space-y-6">
          {/* Stepper Tabs & Readiness Pill */}
          <div className="pb-4 border-b border-[#EEF2F7] space-y-3">
            <div className="flex flex-wrap items-center gap-5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('info')}
                className={`inline-flex items-center gap-2 cursor-pointer ${
                  activeTab === 'info' ? 'text-[#0056D2]' : 'text-[#64748B] hover:text-[#002761]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                    activeTab === 'info'
                      ? 'bg-[#0056D2] text-white'
                      : 'bg-[#EEF2F7] text-[#64748B]'
                  }`}
                >
                  1
                </span>
                Basic Info &amp; Media
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('curriculum')}
                className={`inline-flex items-center gap-2 cursor-pointer ${
                  activeTab === 'curriculum'
                    ? 'text-[#0056D2]'
                    : 'text-[#64748B] hover:text-[#002761]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                    activeTab === 'curriculum'
                      ? 'bg-[#0056D2] text-white'
                      : 'bg-[#EEF2F7] text-[#64748B]'
                  }`}
                >
                  2
                </span>
                Curriculum ({lectures.length} Lectures)
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('pricing')}
                className={`inline-flex items-center gap-2 cursor-pointer ${
                  activeTab === 'pricing'
                    ? 'text-[#0056D2]'
                    : 'text-[#64748B] hover:text-[#002761]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${
                    activeTab === 'pricing'
                      ? 'bg-[#0056D2] text-white'
                      : 'bg-[#EEF2F7] text-[#64748B]'
                  }`}
                >
                  3
                </span>
                Pricing &amp; Visibility
              </button>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#DAE1ED] text-[11px] font-bold text-[#1B8057]">
              <span>Readiness: {readinessPct}%</span>
              <span className="w-12 h-1.5 rounded-full bg-[#DCE4F0] overflow-hidden inline-block">
                <span
                  style={{ width: `${readinessPct}%` }}
                  className="block h-full bg-[#1B8057] rounded-full"
                />
              </span>
            </div>
          </div>

          {/* Section 1: Basic Info & Media (always shown in 'info' tab, or full flow) */}
          {activeTab !== 'curriculum' && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-12 gap-4">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold text-[#002761] mb-1.5">
                    Course Code <span className="text-[#D32F2F]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={mode === 'edit'}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="CRS-011"
                    className={`w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm font-semibold focus:outline-none focus:border-[#0056D2] ${
                      mode === 'edit' ? 'bg-[#F8FAFC] text-[#64748B] cursor-not-allowed' : ''
                    }`}
                  />
                </div>

                <div className="sm:col-span-8">
                  <label className="block text-xs font-bold text-[#002761] mb-1.5">
                    Course Title <span className="text-[#D32F2F]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Smart Contract Security Essentials"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm font-semibold focus:outline-none focus:border-[#0056D2]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#002761] mb-1.5">
                    Category <span className="text-[#D32F2F]">*</span>
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium focus:outline-none focus:border-[#0056D2]"
                  >
                    {SALES_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#002761] mb-1.5">
                    Difficulty Level <span className="text-[#D32F2F]">*</span>
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as DifficultyLevel)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium focus:outline-none focus:border-[#0056D2]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1.5">
                  Course Cover Image <span className="font-normal text-[#64748B]">(Optional — defaults to Auto Theme)</span>
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleThumbnailFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingThumb}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#0056D2] bg-[#EBF3FF] hover:bg-[#DCEBFF] text-[#0056D2] text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <ImagePlus className="w-4 h-4" />
                    {uploadingThumb ? 'Uploading...' : 'Upload Image'}
                  </button>
                  <input
                    type="url"
                    value={thumbnailUrl}
                    onChange={(e) => {
                      setUploadError(null);
                      setThumbnailUrl(e.target.value);
                    }}
                    placeholder="Or paste image URL (https://...)"
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                  />
                  {thumbnailUrl && (
                    <button
                      type="button"
                      onClick={() => setThumbnailUrl('')}
                      className="px-3 py-2.5 rounded-lg border border-[#DAE1ED] text-xs font-semibold text-[#64748B] hover:text-[#D32F2F] hover:border-[#D32F2F] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
                {uploadError && (
                  <p className="text-xs font-semibold text-[#D32F2F] mt-1.5">{uploadError}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1.5">
                  Instructor Name <span className="text-[#D32F2F]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={instructor}
                  onChange={(e) => setInstructor(e.target.value)}
                  placeholder="Dr. Minh Hoang"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1.5">
                  Course Description <span className="text-[#D32F2F]">*</span>
                </label>
                <div className="rounded-xl border border-[#DAE1ED] overflow-hidden focus-within:border-[#0056D2]">
                  <div className="px-3 py-2 bg-[#F8FAFC] border-b border-[#EEF2F7] flex items-center gap-3 text-xs font-bold text-[#48546E]">
                    <span>B</span>
                    <span className="italic">I</span>
                    <span className="underline">U</span>
                    <span>• List</span>
                  </div>
                  <textarea
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Master smart contract auditing, prevent reentrancy attacks, and deploy verified ERC-20 contracts..."
                    className="w-full p-3.5 text-sm leading-relaxed focus:outline-none resize-y"
                  />
                </div>
              </div>

              {/* Course Highlights / Tags */}
              <div>
                <label className="block text-xs font-bold text-[#002761] mb-2">
                  Course Highlights / Tags
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {highlights.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F1FF] text-[#0056D2] text-xs font-semibold"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() =>
                          setHighlights((prev) => prev.filter((item) => item !== tag))
                        }
                        className="hover:text-[#D32F2F] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}

                  {addingTag ? (
                    <div className="inline-flex items-center gap-1">
                      <input
                        type="text"
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTag();
                          }
                        }}
                        placeholder="Tag..."
                        autoFocus
                        className="w-28 px-2.5 py-1 rounded-full border border-[#0056D2] text-xs focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddTag}
                        className="px-2.5 py-1 rounded-full bg-[#0056D2] text-white text-xs font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingTag(true)}
                      className="px-3 py-1 rounded-full border border-dashed border-[#94B8F5] text-xs font-bold text-[#0056D2] hover:bg-[#F3F8FF] cursor-pointer"
                    >
                      + Add tag
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Curriculum & Lectures */}
          {activeTab === 'curriculum' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#002761]">Course Lectures</h2>
                  <p className="text-xs text-[#64748B]">
                    Configure lecture titles and durations shown in the student syllabus.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddLecture}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0056D2] text-xs font-bold hover:bg-[#D7E7FF] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Lecture
                </button>
              </div>

              <div className="space-y-2.5">
                {lectures.map((lec, idx) => (
                  <div
                    key={lec.id}
                    className="p-3 rounded-xl border border-[#DAE1ED] bg-[#F8FAFC] flex flex-wrap sm:flex-nowrap items-center gap-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#002761] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={lec.title}
                      onChange={(e) => handleUpdateLecture(lec.id, 'title', e.target.value)}
                      placeholder="Lecture title"
                      className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-white text-sm focus:outline-none focus:border-[#0056D2]"
                    />
                    <input
                      type="text"
                      value={lec.duration}
                      onChange={(e) => handleUpdateLecture(lec.id, 'duration', e.target.value)}
                      placeholder="20 min"
                      className="w-24 px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-white text-sm focus:outline-none focus:border-[#0056D2]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveLecture(lec.id)}
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#D32F2F] hover:bg-[#FDECEC] cursor-pointer"
                      title="Remove lecture"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pricing & Visibility Box */}
          <div className="rounded-2xl border border-[#DAE1ED] bg-[#F8FAFC] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#002761]">
                Tuition Pricing (USD &amp; ERC-20)
              </span>
              <button
                type="button"
                onClick={handleSyncPeg}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0056D2] hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Sync 1:1
              </button>
            </div>

            <div className="grid sm:grid-cols-11 gap-3 items-center">
              <div className="sm:col-span-5 relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#64748B]">
                  $
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={priceUsd}
                  onChange={(e) => {
                    setPriceUsd(e.target.value);
                    setPriceStablecoin(e.target.value);
                  }}
                  className="w-full pl-8 pr-12 py-2.5 rounded-lg border border-[#DAE1ED] bg-white text-sm font-bold text-[#002761] focus:outline-none focus:border-[#0056D2]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#64748B]">
                  USD
                </span>
              </div>

              <div className="sm:col-span-1 flex justify-center text-[#64748B]">
                <ArrowLeftRight className="w-4 h-4" />
              </div>

              <div className="sm:col-span-5 relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={priceStablecoin}
                  onChange={(e) => setPriceStablecoin(e.target.value)}
                  className="w-full pl-3.5 pr-24 py-2.5 rounded-lg border border-[#DAE1ED] bg-white text-sm font-bold text-[#002761] focus:outline-none focus:border-[#0056D2]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#64748B]">
                  USDC/USDT
                </span>
              </div>
            </div>
          </div>

          {/* Storefront Visibility Selector */}
          <div>
            <label className="block text-xs font-bold text-[#002761] mb-2">
              Storefront Visibility
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { value: 'Published', dot: 'bg-[#1B8057]' },
                  { value: 'Hidden', dot: 'bg-[#F28100]' },
                  { value: 'Draft', dot: 'bg-[#64748B]' },
                ] as { value: CourseVisibility; dot: string }[]
              ).map((opt) => {
                const selected = visibility === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setVisibility(opt.value)}
                    className={`py-2.5 px-3 rounded-full border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#E8F1FF] border-[#0056D2] text-[#002761]'
                        : 'bg-white border-[#DAE1ED] text-[#48546E] hover:border-[#94B8F5]'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                    {opt.value}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Sticky Preview Column (4 cols) */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs space-y-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#002761]">
              Live Student Storefront Preview
            </p>

            {/* Preview Card */}
            <div className="rounded-xl border border-[#DAE1ED] overflow-hidden bg-white">
              <div className="relative">
                <CourseThumbnail
                  categoryId={categoryId}
                  courseCode={code}
                  title={title}
                  thumbnailUrl={thumbnailUrl || null}
                  className="h-36"
                />
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F172A]/85 text-white text-[11px] font-semibold">
                  <Camera className="w-3 h-3" />
                  {thumbnailUrl ? 'Custom Cover' : 'Auto Theme'}
                </span>
              </div>
              <div className="p-4 space-y-2.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8F1FF] text-[#0056D2] text-[11px] font-bold">
                  {categoryName}
                </span>
                <h3 className="text-sm font-bold text-[#002761] leading-snug">
                  {title.trim() || 'Untitled Course Title'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {instructor.trim() || 'Instructor Name'} • {level}
                </p>
                {highlights.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {highlights.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#48546E] text-[10px] font-semibold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="pt-2 border-t border-[#EEF2F7] text-xs">
                  <strong className="text-sm text-[#002761]">${numericUsd.toFixed(2)}</strong>{' '}
                  <span className="text-[#64748B]">/ {numericStable.toFixed(2)} USDC/USDT</span>
                </div>
              </div>
            </div>

            {/* Dark Navy Settlement / Audit Card */}
            <div className="rounded-xl bg-[#002054] text-white p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#93C5FD]">
                  {mode === 'edit' ? 'Catalog Record Audit' : 'ERC-20 Gateway Settlement'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#0056D2]/60 text-[10px] font-bold text-[#DBEAFE]">
                  1:1 USD Peg
                </span>
              </div>
              <p className="text-sm font-bold">
                {numericStable.toFixed(2)} USDC / USDT{' '}
                <span className="text-xs font-normal text-[#BFDBFE]">(1:1 USD Peg)</span>
              </p>
              <div className="pt-1 space-y-0.5 text-[11px] text-[#BFDBFE]">
                <p>
                  Network: <strong className="text-[#60A5FA]">Ethereum Sepolia</strong>
                </p>
                <p>
                  Finality:{' '}
                  <strong className="text-[#34D399]">2 Blocks Provisional / 40 Blocks Active</strong>
                </p>
                {mode === 'edit' && existing && (
                  <p>
                    Last Updated: <strong className="text-white">{existing.updated_at}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-5 gap-2.5 pt-1">
              <Link
                to={
                  mode === 'edit' && existing
                    ? `/sales/courses/${existing.course_code}`
                    : '/sales/courses'
                }
                className="col-span-2 py-2.5 rounded-lg border border-[#DAE1ED] text-center text-xs font-bold text-[#334155] hover:border-[#002761]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="col-span-3 py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                {mode === 'edit' ? 'Save Changes' : 'Save Course'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
};
