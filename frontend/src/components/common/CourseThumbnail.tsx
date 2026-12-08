import React from 'react';
import {
  Blocks,
  Code2,
  Cpu,
  Cloud,
  ShieldCheck,
  Palette,
  Smartphone,
  Landmark,
} from 'lucide-react';

interface CourseThumbnailProps {
  categoryId: number;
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
};

export const CourseThumbnail: React.FC<CourseThumbnailProps> = ({
  categoryId,
  categoryLabel,
  badgeText,
  className = 'h-40',
  compact = false,
}) => {
  const visual = CATEGORY_VISUALS[categoryId] ?? CATEGORY_VISUALS[1];
  const Icon = visual.Icon;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${visual.gradient} select-none ${className}`}
    >
      {/* Subtle geometric grid & glow */}
      <div
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'radial-gradient(circle at 80% 25%, #60A5FA 0%, transparent 45%), radial-gradient(circle at 20% 80%, #93C5FD 0%, transparent 40%)',
        }}
      />
      <div className="absolute -right-6 -bottom-6 opacity-10">
        <Icon className={compact ? 'w-20 h-20 text-white' : 'w-32 h-32 text-white'} />
      </div>

      {/* Centered subtle emblem */}
      {!compact && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm flex items-center justify-center">
            <Icon className="w-6 h-6 text-white/90" />
          </div>
        </div>
      )}

      {/* Top-left category/level pill */}
      {categoryLabel && (
        <span className="absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-white text-[#002761] shadow-sm">
          {categoryLabel}
        </span>
      )}

      {/* Optional badge (Bestseller / New) */}
      {badgeText && (
        <span
          className={`absolute top-3 ${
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
