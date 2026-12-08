import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Eye,
  EyeOff,
  FileEdit,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { useSales } from '../../context/SalesContext';
import { SALES_CATEGORIES } from '../../data/salesMockDb';
import type { CourseVisibility, DifficultyLevel } from '../../types';

export const SalesCourseListPage: React.FC = () => {
  const { courses, setCourseVisibility } = useSales();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState<'All' | DifficultyLevel>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | CourseVisibility>('All');

  const stats = useMemo(() => {
    return {
      total: courses.length,
      published: courses.filter((c) => c.visibility_status === 'Published').length,
      hidden: courses.filter((c) => c.visibility_status === 'Hidden').length,
      draft: courses.filter((c) => c.visibility_status === 'Draft').length,
    };
  }, [courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      const matchQ =
        !q ||
        c.course_code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.instructor_name.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'All' || c.category_name === categoryFilter;
      const matchLvl = levelFilter === 'All' || c.difficulty_level === levelFilter;
      const matchStatus = statusFilter === 'All' || c.visibility_status === statusFilter;
      return matchQ && matchCat && matchLvl && matchStatus;
    });
  }, [courses, query, categoryFilter, levelFilter, statusFilter]);

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('All');
    setLevelFilter('All');
    setStatusFilter('All');
  };

  const handleToggle = (courseCode: string, current: CourseVisibility) => {
    if (current === 'Published') {
      setCourseVisibility(courseCode, 'Hidden');
    } else {
      setCourseVisibility(courseCode, 'Published');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#002761] leading-tight">Course Management</h1>
          <p className="text-sm text-[#48546E] mt-1">
            Manage your courses, pricing, content, and storefront visibility.
          </p>
        </div>

        <Link
          to="/sales/courses/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Create Course
        </Link>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Total Courses</span>
            <span className="w-8 h-8 rounded-lg bg-[#E8F1FF] text-[#0056D2] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <p className="text-[28px] font-bold text-[#002761] mt-3 leading-none">{stats.total}</p>
          <p className="text-xs text-[#64748B] mt-2">All catalog records</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Published Courses</span>
            <span className="w-8 h-8 rounded-lg bg-[#E6F6EF] text-[#1B8057] flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </span>
          </div>
          <p className="text-[28px] font-bold text-[#002761] mt-3 leading-none">
            {stats.published}
          </p>
          <p className="text-xs font-semibold text-[#1B8057] mt-2">Visible on storefront</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Hidden Courses</span>
            <span className="w-8 h-8 rounded-lg bg-[#FFF4E5] text-[#D97706] flex items-center justify-center">
              <EyeOff className="w-4 h-4" />
            </span>
          </div>
          <p className="text-[28px] font-bold text-[#002761] mt-3 leading-none">{stats.hidden}</p>
          <p className="text-xs font-semibold text-[#D97706] mt-2">Enrolled access only</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Draft Courses</span>
            <span className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#48546E] flex items-center justify-center">
              <FileEdit className="w-4 h-4" />
            </span>
          </div>
          <p className="text-[28px] font-bold text-[#002761] mt-3 leading-none">{stats.draft}</p>
          <p className="text-xs text-[#64748B] mt-2">Unpublished setup</p>
        </div>
      </div>

      {/* Filters & Table Card */}
      <section className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title or course code..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DAE1ED] text-sm placeholder-[#94A3B8] focus:outline-none focus:border-[#0056D2]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#002761] focus:outline-none focus:border-[#0056D2]"
            >
              <option value="All">All Categories</option>
              {SALES_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as 'All' | DifficultyLevel)}
              className="px-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#002761] focus:outline-none focus:border-[#0056D2]"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | CourseVisibility)}
              className="px-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#002761] focus:outline-none focus:border-[#0056D2]"
            >
              <option value="All">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Hidden">Hidden</option>
              <option value="Draft">Draft</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="px-3.5 py-2 rounded-lg border border-[#DAE1ED] hover:border-[#0056D2] text-xs font-bold text-[#0056D2] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>

        {/* Courses Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EEF2F7] text-[11px] font-bold uppercase tracking-wider text-[#48546E]">
                <th className="py-3 px-5 text-center">Code</th>
                <th className="py-3 px-4 text-center">Course Title</th>
                <th className="py-3 px-4 text-center">Category</th>
                <th className="py-3 px-4 text-center">Price (USD / ERC-20)</th>
                <th className="py-3 px-5 text-center">Visibility</th>
                <th className="py-3 px-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-[#64748B]">
                    No courses matched your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((course) => {
                  const isPublished = course.visibility_status === 'Published';
                  const isHidden = course.visibility_status === 'Hidden';
                  const isDraft = course.visibility_status === 'Draft';

                  return (
                    <tr
                      key={course.course_code}
                      className="hover:bg-[#F8FAFF] transition-colors"
                    >
                      <td className="py-4 px-5 font-bold text-[#0056D2] whitespace-nowrap text-center">
                        <Link
                          to={`/sales/courses/${course.course_code}`}
                          className="hover:underline"
                        >
                          {course.course_code}
                        </Link>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <Link
                          to={`/sales/courses/${course.course_code}`}
                          className="font-bold text-[#002761] hover:text-[#0056D2]"
                        >
                          {course.title}
                        </Link>
                      </td>
                      <td className="py-4 px-4 text-xs text-[#48546E] whitespace-nowrap text-center">
                        {course.category_name}
                      </td>
                      <td className="py-4 px-4 text-center whitespace-nowrap">
                        <p className="font-bold text-[#002761]">${course.price_usd.toFixed(2)}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {course.price_stablecoin.toFixed(2)} USDC/USDT
                        </p>
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap text-center">
                        <div className="inline-flex items-center justify-center gap-2.5">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isPublished}
                            onClick={() =>
                              handleToggle(course.course_code, course.visibility_status)
                            }
                            title={
                              isPublished
                                ? 'Switch to Hidden (enrolled access only)'
                                : 'Publish course to storefront'
                            }
                            className={`relative w-10 h-5.5 rounded-full transition-colors cursor-pointer ${
                              isPublished ? 'bg-[#1B8057]' : 'bg-[#CBD5E1]'
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-all ${
                                isPublished ? 'left-5' : 'left-0.5'
                              }`}
                            />
                          </button>

                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              isPublished
                                ? 'bg-[#E6F6EF] text-[#1B8057]'
                                : isHidden
                                ? 'bg-[#FFF4E5] text-[#C86A00]'
                                : 'bg-[#F1F5F9] text-[#48546E]'
                            }`}
                          >
                            {course.visibility_status}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-5 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-2">
                          <Link
                            to={`/sales/courses/${course.course_code}/edit`}
                            title="Edit Course"
                            className="w-8 h-8 rounded-lg border border-[#DAE1ED] bg-white hover:border-[#0056D2] hover:text-[#0056D2] text-[#48546E] inline-flex items-center justify-center"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Link>
                          {isDraft && (
                            <button
                              type="button"
                              onClick={() => setCourseVisibility(course.course_code, 'Published')}
                              className="px-3 py-1.5 rounded-full bg-[#0056D2] hover:bg-[#0048B0] text-white text-xs font-bold cursor-pointer"
                            >
                              Publish
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3.5 border-t border-[#EEF2F7] flex items-center justify-between text-xs text-[#64748B]">
          <span>
            Showing 1–{filtered.length} of {courses.length} courses
          </span>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled
              className="px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed"
            >
              Previous
            </button>
            <span className="w-8 h-8 rounded-lg bg-[#E3EEFF] text-[#0056D2] font-bold flex items-center justify-center">
              1
            </span>
            <button
              type="button"
              disabled
              className="px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
