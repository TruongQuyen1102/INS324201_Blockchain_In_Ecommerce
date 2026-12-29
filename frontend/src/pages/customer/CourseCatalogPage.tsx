import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LayoutGrid, Search, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CourseThumbnail } from '../../components/common/CourseThumbnail';

const PAGE_SIZE = 12;

export const CourseCatalogPage: React.FC = () => {
  const { categories, publishedCourses, addToCart, isCourseOwned, cartCourseIds } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCategory = searchParams.get('category') || 'ALL';
  const initialQuery = searchParams.get('q') || '';

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [query, setQuery] = useState<string>(initialQuery);
  const [priceRange, setPriceRange] = useState<'all' | 'under50' | '50to75' | 'over75'>('all');
  const [level, setLevel] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>('all');
  const [sortBy, setSortBy] = useState<'rating' | 'price_asc' | 'price_desc' | 'newest'>('rating');
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, query, level, priceRange, sortBy]);

  const activeCategories = categories.filter((c) => c.status === 'Active');

  const handleSelectCategory = (code: string) => {
    setSelectedCategory(code);
    const next = new URLSearchParams(searchParams);
    if (code === 'ALL') next.delete('category');
    else next.set('category', code);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSelectedCategory('ALL');
    setQuery('');
    setPriceRange('all');
    setLevel('all');
    setSortBy('rating');
    setSearchParams({}, { replace: true });
  };

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedCourses
      .filter((c) => {
        if (selectedCategory !== 'ALL') {
          const cat = categories.find((catItem) => catItem.category_id === c.category_id);
          if (cat?.category_code !== selectedCategory) return false;
        }
        if (q) {
          const inTitle = c.title.toLowerCase().includes(q);
          const inDesc = c.description.toLowerCase().includes(q);
          const inInst = c.instructor_name.toLowerCase().includes(q);
          if (!inTitle && !inDesc && !inInst) return false;
        }
        if (level !== 'all' && c.difficulty_level !== level) return false;
        if (priceRange === 'under50' && c.price_usd >= 50) return false;
        if (priceRange === '50to75' && (c.price_usd < 50 || c.price_usd > 75)) return false;
        if (priceRange === 'over75' && c.price_usd <= 75) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'price_asc') return a.price_usd - b.price_usd;
        if (sortBy === 'price_desc') return b.price_usd - a.price_usd;
        return new Date(b.published_at ?? b.created_at).getTime() - new Date(a.published_at ?? a.created_at).getTime();
      });
  }, [publishedCourses, categories, selectedCategory, query, level, priceRange, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedCourses = filteredCourses.slice(startIdx, startIdx + PAGE_SIZE);

  const handlePageChange = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pageNumbers = useMemo(() => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push('ellipsis');
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-[#757575] mb-3">
        <Link to="/" className="hover:text-[#0056D2]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span>Browse</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold text-[#002761]">Course Catalog</span>
      </nav>

      {/* Explore Categories Header & Pills */}
      <div className="pb-6 border-b border-[#DAE1ED]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h1 className="text-3xl font-bold text-[#002761]">Explore Categories</h1>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#0056D2] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by keyword or instructor..."
              className="w-full pl-9 pr-3 py-2 rounded-full border border-[#DAE1ED] bg-white text-sm focus:outline-none focus:border-[#0056D2]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleSelectCategory('ALL')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-[#002761] text-white'
                : 'bg-white border border-[#DAE1ED] text-[#1F1F1F] hover:border-[#0056D2]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            All Categories
          </button>

          {activeCategories.map((cat) => (
            <button
              key={cat.category_id}
              type="button"
              onClick={() => handleSelectCategory(cat.category_code)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer ${
                selectedCategory === cat.category_code
                  ? 'bg-[#002761] text-white'
                  : 'bg-white border border-[#DAE1ED] text-[#1F1F1F] hover:border-[#0056D2]'
              }`}
            >
              {cat.category_name}
            </button>
          ))}

          <button
            type="button"
            onClick={clearFilters}
            className="ml-auto text-xs sm:text-sm font-semibold text-[#0056D2] hover:underline cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Published Courses Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-7 mb-6">
        <h2 className="text-xl font-bold text-[#002761]">
          Published Courses{' '}
          <span className="text-sm font-normal text-[#757575]">({filteredCourses.length})</span>
        </h2>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value as typeof priceRange)}
            className="px-3.5 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#1F1F1F] focus:outline-none focus:border-[#0056D2]"
          >
            <option value="all">Price Range</option>
            <option value="under50">Under $50</option>
            <option value="50to75">$50 – $75</option>
            <option value="over75">Over $75</option>
          </select>

          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as typeof level)}
            className="px-3.5 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#1F1F1F] focus:outline-none focus:border-[#0056D2]"
          >
            <option value="all">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3.5 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#1F1F1F] focus:outline-none focus:border-[#0056D2]"
          >
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest Published</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* 4-Column Course Cards Grid */}
      {filteredCourses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-14 text-center">
          <p className="text-lg font-bold text-[#002761]">No published courses match your filters</p>
          <p className="text-sm text-[#757575] mt-1 mb-5">
            Try adjusting your category, difficulty level, or search keywords.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-5 py-2.5 rounded-lg bg-[#0056D2] text-white text-sm font-semibold cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {paginatedCourses.map((course) => {
            const cat = categories.find((c) => c.category_id === course.category_id);
            const owned = isCourseOwned(course.course_id);
            const inCart = cartCourseIds.includes(course.course_id);

            return (
              <div
                key={course.course_id}
                className="bg-white rounded-2xl border border-[#DAE1ED] shadow-card hover:shadow-card-hover overflow-hidden flex flex-col"
              >
                <Link to={`/courses/${course.course_code}`}>
                  <CourseThumbnail
                    categoryId={course.category_id}
                    courseCode={course.course_code}
                    title={course.title}
                    thumbnailUrl={course.thumbnail_url}
                    categoryLabel={cat?.category_name}
                    className="h-36"
                  />
                </Link>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <Link
                      to={`/courses/${course.course_code}`}
                      className="text-base font-bold text-[#002761] hover:text-[#0056D2] leading-snug line-clamp-2"
                    >
                      {course.title}
                    </Link>
                    <p className="text-xs text-[#757575] mt-1.5">{course.instructor_name}</p>
                    <div className="flex items-center gap-1.5 mt-2 text-xs text-[#48546E]">
                      <Star className="w-3.5 h-3.5 fill-[#F28100] text-[#F28100]" />
                      <span className="font-bold text-[#002761]">{course.rating.toFixed(2)}</span>
                      <span>• {course.difficulty_level}</span>
                      <span>• {course.total_hours.toFixed(1)} Hours</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#DAE1ED] flex items-center justify-between gap-2">
                    <div>
                      <span className="text-lg font-bold text-[#0056D2]">
                        ${course.price_usd.toFixed(2)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (owned) navigate(`/learn/${course.course_code}`);
                        else if (inCart) navigate('/cart');
                        else addToCart(course.course_id);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        owned
                          ? 'bg-[#E6F6EF] text-[#1B8057] hover:bg-[#D5F0E3]'
                          : inCart
                          ? 'bg-[#E3EEFF] text-[#0056D2] hover:bg-[#D4E5FF]'
                          : 'bg-[#0056D2] text-white hover:bg-[#0048B0]'
                      }`}
                    >
                      {owned ? 'Enrolled' : inCart ? 'In Cart' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 pt-6 border-t border-[#DAE1ED] flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-sm text-[#757575]">
                Showing{' '}
                <span className="font-semibold text-[#002761]">
                  {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filteredCourses.length)}
                </span>{' '}
                of <span className="font-semibold text-[#002761]">{filteredCourses.length}</span> courses
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePageChange(safePage - 1)}
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#1F1F1F] hover:border-[#0056D2] hover:text-[#0056D2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </button>

                {pageNumbers.map((item, idx) =>
                  item === 'ellipsis' ? (
                    <span key={`e-${idx}`} className="px-2 text-sm text-[#757575]">
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handlePageChange(item)}
                      className={`min-w-[36px] h-9 px-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                        item === safePage
                          ? 'bg-[#002761] text-white'
                          : 'bg-white border border-[#DAE1ED] text-[#1F1F1F] hover:border-[#0056D2] hover:text-[#0056D2]'
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => handlePageChange(safePage + 1)}
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DAE1ED] bg-white text-sm font-medium text-[#1F1F1F] hover:border-[#0056D2] hover:text-[#0056D2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
