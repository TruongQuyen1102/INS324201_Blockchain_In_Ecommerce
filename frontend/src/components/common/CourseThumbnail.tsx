import React, { useEffect, useState } from 'react';
import {
  Blocks,
  Code2,
  Cpu,
  Cloud,
  ShieldCheck,
  Palette,
  Smartphone,
  Landmark,
  Database,
  Award,
  Sparkles,
  Terminal,
  BookOpen,
  Layers,
  Zap,
  Compass,
  BarChart3,
  Globe,
  CheckCircle2,
} from 'lucide-react';

interface CourseThumbnailProps {
  categoryId: number;
  courseCode?: string;
  title?: string;
  thumbnailUrl?: string | null;
  categoryLabel?: string;
  badgeText?: string | null;
  className?: string;
  compact?: boolean;
}

const CATEGORY_VISUALS: Record<
  number,
  { gradient: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  1: { gradient: 'from-[#001B44] via-[#002D72] to-[#0056D2]', Icon: Blocks },
  2: { gradient: 'from-[#002152] via-[#003480] to-[#0A5BD3]', Icon: Code2 },
  3: { gradient: 'from-[#021E48] via-[#06326E] to-[#1255B8]', Icon: Cpu },
  4: { gradient: 'from-[#001F4D] via-[#0B3570] to-[#1D63C6]', Icon: Cloud },
  5: { gradient: 'from-[#01183D] via-[#06295E] to-[#0D4AA6]', Icon: ShieldCheck },
  6: { gradient: 'from-[#07214C] via-[#12397A] to-[#235FD1]', Icon: Palette },
  7: { gradient: 'from-[#031F4A] via-[#0D3878] to-[#185CC4]', Icon: Smartphone },
  8: { gradient: 'from-[#001E4A] via-[#07316B] to-[#0F52B8]', Icon: Landmark },
  9: { gradient: 'from-[#011D47] via-[#093372] to-[#1458BE]', Icon: Database },
};

const LIGHT_EDITORIAL_THEMES = [
  { bg: 'bg-[#F3F7FF]', primary: '#0056D2', secondary: '#F59E0B', tertiary: '#10B981' },
  { bg: 'bg-[#FFF8F0]', primary: '#EA580C', secondary: '#0284C7', tertiary: '#FACC15' },
  { bg: 'bg-[#F2FBF7]', primary: '#059669', secondary: '#6366F1', tertiary: '#38BDF8' },
  { bg: 'bg-[#FAF5FF]', primary: '#7C3AED', secondary: '#EC4899', tertiary: '#0EA5E9' },
];

const SPLIT_BANNER_THEMES = [
  { left: '#EFF6FF', right: '#0056D2', pillBg: '#DBEAFE', pillText: '#1D4ED8' },
  { left: '#FEF3C7', right: '#D97706', pillBg: '#FDE68A', pillText: '#92400E' },
  { left: '#ECFDF5', right: '#059669', pillBg: '#D1FAE5', pillText: '#065F46' },
  { left: '#FCE7F3', right: '#BE185D', pillBg: '#FBCFE8', pillText: '#9D174D' },
];

const STRIPE_THEMES = [
  { bg: '#E0F2FE', stripe: '#BAE6FD', accent: '#0284C7' },
  { bg: '#EDE9FE', stripe: '#DDD6FE', accent: '#6D28D9' },
  { bg: '#DCFCE7', stripe: '#BBF7D0', accent: '#15803D' },
  { bg: '#FFEDD5', stripe: '#FED7AA', accent: '#C2410C' },
];

function hashCode(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash;
}

export const CourseThumbnail: React.FC<CourseThumbnailProps> = ({
  categoryId,
  courseCode,
  title,
  thumbnailUrl,
  categoryLabel,
  badgeText,
  className = 'h-40',
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [thumbnailUrl]);

  const visual = CATEGORY_VISUALS[categoryId] ?? CATEGORY_VISUALS[1];
  const Icon = visual.Icon;

  const hasCustomImage =
    Boolean(thumbnailUrl && thumbnailUrl.trim()) &&
    !thumbnailUrl!.includes('cdn.g6.edu') &&
    !imgFailed;

  const normalizedCode = courseCode?.toUpperCase();
  const seed = hashCode(`${normalizedCode || ''}-${title || ''}-${categoryId}`);
  const variant = seed % 16;
  const colorIdx = (seed >>> 4) % 4;

  const renderArtwork = () => {
    switch (variant) {
      // 0: Google Cloud Light Editorial (white card + dots + color circles)
      case 0: {
        const t = LIGHT_EDITORIAL_THEMES[colorIdx];
        return (
          <div className={`absolute inset-0 ${t.bg}`}>
            <div
              className="absolute inset-0 opacity-25"
              style={{
                backgroundImage: `radial-gradient(${t.primary} 1px, transparent 1px)`,
                backgroundSize: '14px 14px',
              }}
            />
            <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-90" style={{ backgroundColor: t.secondary }} />
            <div className="absolute -left-5 -bottom-8 w-24 h-24 rounded-full opacity-20" style={{ backgroundColor: t.tertiary }} />
            {!compact && (
              <div className="absolute inset-0 flex items-center justify-center pt-4">
                <div className="flex items-center gap-2.5 bg-white px-4 py-2 rounded-2xl shadow-md border border-[#DAE1ED]">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0" style={{ backgroundColor: t.primary }}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#757575]">{normalizedCode || 'Course'}</div>
                    <div className="text-xs font-extrabold text-[#002761] leading-tight">{categoryLabel || 'Professional'}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }

      // 1: IBM Cloud Magenta-Purple Gradient
      case 1:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#3B0764] via-[#7E22CE] to-[#EC4899]">
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#F472B6] blur-2xl opacity-40" />
            <div className="absolute right-3 bottom-2 opacity-15">
              <Icon className={compact ? 'w-16 h-16 text-white' : 'w-24 h-24 text-white'} />
            </div>
            {!compact && (
              <div className="absolute inset-0 flex items-center justify-center pt-3">
                <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-md">
                  <Sparkles className="w-5 h-5 text-[#FDE68A]" />
                  <span className="text-xs font-bold text-white tracking-wide">PRO TRACK</span>
                </div>
              </div>
            )}
          </div>
        );

      // 2: AWS Professional Certificate Card
      case 2:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F294A]">
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #38BDF8 1px, transparent 1px), linear-gradient(to bottom, #38BDF8 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
            {!compact && (
              <div className="absolute inset-x-4 bottom-3 top-10 bg-white rounded-xl shadow-lg p-2.5 flex items-center justify-between border-l-4 border-[#0056D2]">
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#0056D2]">
                    <Award className="w-3 h-3" />
                    Certificate
                  </div>
                  <div className="text-xs font-extrabold text-[#0F172A] truncate mt-0.5">
                    {title || categoryLabel}
                  </div>
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#EBF3FF] text-[#0056D2] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            )}
          </div>
        );

      // 3: Split Diagonal Color Block
      case 3: {
        const split = SPLIT_BANNER_THEMES[colorIdx];
        return (
          <div className="absolute inset-0 flex" style={{ backgroundColor: split.left }}>
            <div
              className="absolute right-0 top-0 bottom-0 w-2/5"
              style={{
                backgroundColor: split.right,
                clipPath: 'polygon(22% 0, 100% 0, 100% 100%, 0% 100%)',
              }}
            />
            <div className="absolute right-4 bottom-3 opacity-25 text-white">
              <Icon className={compact ? 'w-12 h-12' : 'w-16 h-16'} />
            </div>
            {!compact && (
              <div className="relative z-10 flex flex-col justify-end p-4 w-3/4">
                <span
                  className="inline-flex items-center gap-1 w-fit px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider mb-1"
                  style={{ backgroundColor: split.pillBg, color: split.pillText }}
                >
                  <BookOpen className="w-3 h-3" />
                  {normalizedCode || 'Course'}
                </span>
                <div className="text-xs font-extrabold text-[#0F172A] line-clamp-1">{title || categoryLabel}</div>
              </div>
            )}
          </div>
        );
      }

      // 4: Minimal Code Terminal Window
      case 4:
        return (
          <div className="absolute inset-0 bg-[#111827]">
            {!compact && (
              <div className="absolute inset-x-4 bottom-3 top-10 rounded-lg bg-[#1F2937] border border-white/10 shadow-md overflow-hidden flex flex-col">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#111827]/70 border-b border-white/10">
                  <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                  <span className="ml-auto text-[9px] font-mono text-slate-400">{normalizedCode || 'lab.ts'}</span>
                </div>
                <div className="p-2.5 flex items-center gap-2 text-emerald-400 font-mono text-[11px]">
                  <Terminal className="w-4 h-4 shrink-0" />
                  <span className="truncate text-slate-200">npm run build --hands-on</span>
                </div>
              </div>
            )}
          </div>
        );

      // 5: Warm AWS Gold-Amber Wave
      case 5:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#92400E] via-[#D97706] to-[#F59E0B]">
            <div className="absolute -bottom-10 -right-10 w-40 h-40 rounded-full bg-[#FDE68A]/25" />
            <div className="absolute -bottom-4 right-12 w-24 h-24 rounded-full bg-white/15" />
            {!compact && (
              <div className="absolute inset-0 flex items-end p-4">
                <div className="flex items-center gap-2 text-white">
                  <div className="w-8 h-8 rounded-lg bg-black/20 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-100">Guided Project</div>
                    <div className="text-xs font-extrabold leading-tight line-clamp-1">{categoryLabel}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      // 6: Duotone Diagonal Stripes (Bright Editorial)
      case 6: {
        const st = STRIPE_THEMES[colorIdx];
        return (
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: st.bg,
              backgroundImage: `repeating-linear-gradient(-45deg, ${st.stripe}, ${st.stripe} 10px, transparent 10px, transparent 22px)`,
            }}
          >
            {!compact && (
              <div className="absolute inset-0 flex items-center justify-center pt-4">
                <div className="w-12 h-12 rounded-2xl bg-white shadow-md flex items-center justify-center" style={{ color: st.accent }}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            )}
          </div>
        );
      }

      // 7: Emerald-Teal Modern SaaS
      case 7:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#064E3B] via-[#059669] to-[#14B8A6]">
            <div className="absolute right-4 top-4 w-16 h-16 rotate-45 rounded-xl bg-white/10 border border-white/20" />
            <div className="absolute left-8 bottom-3 w-10 h-10 rotate-12 rounded-lg bg-white/10" />
            {!compact && (
              <div className="absolute inset-0 flex items-center justify-center pt-3">
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white text-[#065F46] shadow-md text-xs font-extrabold">
                  <Zap className="w-4 h-4 fill-[#10B981] text-[#10B981]" />
                  Hands-on Lab
                </div>
              </div>
            )}
          </div>
        );

      // 8: Cyan-Blue ISC2 Specialization
      case 8:
        return (
          <div className="absolute inset-0 bg-gradient-to-r from-[#0C4A6E] via-[#0284C7] to-[#38BDF8]">
            <div className="absolute right-4 bottom-2 opacity-20 text-white">
              <Layers className="w-20 h-20" />
            </div>
            {!compact && (
              <div className="absolute inset-0 flex items-end p-4">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/20 backdrop-blur-sm border border-white/30 text-white text-xs font-bold">
                  <Compass className="w-4 h-4" />
                  Specialization
                </div>
              </div>
            )}
          </div>
        );

      // 9: Classic Royal Academic Navy + Gold Accent
      case 9:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#001B44] via-[#003380] to-[#0056D2]">
            <div className="absolute top-0 right-6 w-8 h-16 bg-[#F59E0B] rounded-b-lg shadow-md flex items-end justify-center pb-2">
              <Award className="w-4 h-4 text-white" />
            </div>
            <div className="absolute -left-6 -bottom-6 opacity-10">
              <Icon className="w-28 h-28 text-white" />
            </div>
            {!compact && (
              <div className="absolute inset-0 flex items-end p-4">
                <div className="text-white">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">University Grade</div>
                  <div className="text-xs font-bold text-white/95">{normalizedCode || categoryLabel}</div>
                </div>
              </div>
            )}
          </div>
        );

      // 10: Rose-Coral Modern Gradient + Rings
      case 10:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#9F1239] via-[#E11D48] to-[#FB7185]">
            <div className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full border-[14px] border-white/15" />
            <div className="absolute right-8 -top-6 w-16 h-16 rounded-full bg-white/15" />
            {!compact && (
              <div className="absolute inset-0 flex items-end p-4">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-bold">
                  <Icon className="w-4 h-4" />
                  Featured Path
                </div>
              </div>
            )}
          </div>
        );

      // 11: Clean Paper Editorial + Bold Top Accent Bar
      case 11: {
        const accents = ['#0056D2', '#059669', '#D97706', '#7C3AED'];
        const barColor = accents[colorIdx];
        return (
          <div className="absolute inset-0 bg-[#F8FAFC]">
            <div className="absolute top-0 inset-x-0 h-2" style={{ backgroundColor: barColor }} />
            <div className="absolute right-4 bottom-3 opacity-10" style={{ color: barColor }}>
              <Icon className="w-20 h-20" />
            </div>
            {!compact && (
              <div className="absolute inset-x-4 bottom-3 top-10 flex flex-col justify-end">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: barColor }}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified Curriculum
                </div>
                <div className="text-xs font-extrabold text-[#0F172A] line-clamp-1 mt-0.5">{title || categoryLabel}</div>
              </div>
            )}
          </div>
        );
      }

      // 12: Dark Slate + Analytics Bar Visual
      case 12:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A] to-[#1E1B4B]">
            <div className="absolute right-5 bottom-4 flex items-end gap-1.5 opacity-80">
              <div className="w-2.5 h-6 rounded-t bg-[#38BDF8]" />
              <div className="w-2.5 h-10 rounded-t bg-[#818CF8]" />
              <div className="w-2.5 h-8 rounded-t bg-[#34D399]" />
              <div className="w-2.5 h-14 rounded-t bg-[#F472B6]" />
            </div>
            {!compact && (
              <div className="absolute inset-0 flex items-end p-4">
                <div className="inline-flex items-center gap-1.5 text-white text-xs font-bold">
                  <BarChart3 className="w-4 h-4 text-[#38BDF8]" />
                  <span>Industry Track</span>
                </div>
              </div>
            )}
          </div>
        );

      // 13: Soft Lavender-Indigo Pastel Mesh
      case 13:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#EEF2FF] via-[#F5F3FF] to-[#FCE7F3]">
            <div className="absolute -right-6 top-2 w-24 h-24 rounded-full bg-[#C4B5FD]/50 blur-xl" />
            <div className="absolute left-6 -bottom-6 w-24 h-24 rounded-full bg-[#93C5FD]/50 blur-xl" />
            {!compact && (
              <div className="absolute inset-0 flex items-center justify-center pt-4">
                <div className="flex items-center gap-2 bg-white/90 backdrop-blur-sm px-3.5 py-2 rounded-full shadow-sm border border-[#E0E7FF]">
                  <Icon className="w-4 h-4 text-[#4F46E5]" />
                  <span className="text-xs font-bold text-[#312E81]">{normalizedCode || 'Core Skill'}</span>
                </div>
              </div>
            )}
          </div>
        );

      // 14: Oceanic Teal-Blue Globe Motif
      case 14:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#134E4A] via-[#0F766E] to-[#0284C7]">
            <div className="absolute -right-5 -bottom-5 opacity-15 text-white">
              <Globe className="w-28 h-28" />
            </div>
            {!compact && (
              <div className="absolute inset-0 flex items-end p-4">
                <div className="flex items-center gap-2 text-white">
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold tracking-wide">Global Standard</span>
                </div>
              </div>
            )}
          </div>
        );

      // 15: Warm Sunset Editorial Card
      default:
        return (
          <div className="absolute inset-0 bg-gradient-to-br from-[#7C2D12] via-[#EA580C] to-[#FB923C]">
            <div className="absolute right-4 top-10 w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
              <Icon className="w-6 h-6" />
            </div>
            {!compact && (
              <div className="absolute inset-0 flex items-end p-4">
                <div className="text-white">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-orange-100">Bootcamp</div>
                  <div className="text-xs font-extrabold">{normalizedCode || categoryLabel}</div>
                </div>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${visual.gradient} select-none ${className}`}
    >
      {hasCustomImage ? (
        <>
          <img
            src={thumbnailUrl!}
            alt={title || categoryLabel || 'Course cover'}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#001B44]/40 via-transparent to-[#001B44]/15" />
        </>
      ) : (
        renderArtwork()
      )}

      {/* Compact mode centered emblem so small thumbnails never look blank */}
      {compact && !hasCustomImage && (
        <div className="relative z-10 absolute inset-0 flex items-center justify-center">
          <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 backdrop-blur-sm flex items-center justify-center shadow-sm">
            <Icon className="w-5 h-5 text-white drop-shadow" />
          </div>
        </div>
      )}

      {/* Top-left category/level pill */}
      {categoryLabel && (
        <span className="relative z-10 absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-[#002761] shadow-sm">
          {categoryLabel}
        </span>
      )}

      {/* Optional badge (Bestseller / New) */}
      {badgeText && (
        <span
          className={`relative z-10 absolute top-3 ${
            categoryLabel ? 'right-3' : 'left-3'
          } inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-sm ${
            badgeText === 'Bestseller'
              ? 'bg-[#F28100] text-white'
              : 'bg-[#0056D2] text-white'
          }`}
        >
          {badgeText}
        </span>
      )}
    </div>
  );
};
