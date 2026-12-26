import {
  BookOpen,
  Clock,
  Coffee,
  Cpu,
  FileCheck2,
  Package,
  Printer,
  Shirt,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { Business, BusinessArchetype } from '../../types/marketplace';
import { getServiceDetails } from '../../types/marketplace';

interface ServiceCoverArtProps {
  name: string;
  category: string;
  archetype: BusinessArchetype;
  priceLabel: string;
  turnaroundTime?: string | null;
  detailsJson?: Business['details_json'];
  variant?: 'card' | 'hero' | 'thumb';
  compact?: boolean;
}

function getCategoryVisual(category: string, archetype: BusinessArchetype, name: string) {
  const lower = `${category} ${name}`.toLowerCase();

  if (lower.includes('turnitin') || lower.includes('similarity') || lower.includes('plagiarism')) {
    return {
      Icon: FileCheck2,
      accentText: 'text-emerald-400',
      accentBorder: 'border-emerald-500/25',
      accentBg: 'bg-emerald-500/10',
      glow: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
    };
  }
  if (lower.includes('print') || lower.includes('doc') || lower.includes('bind')) {
    return {
      Icon: Printer,
      accentText: 'text-sky-400',
      accentBorder: 'border-sky-500/25',
      accentBg: 'bg-sky-500/10',
      glow: 'from-sky-500/15 via-sky-500/5 to-transparent',
    };
  }
  if (lower.includes('tutor') || lower.includes('calc') || lower.includes('exam') || lower.includes('note')) {
    return {
      Icon: BookOpen,
      accentText: 'text-violet-400',
      accentBorder: 'border-violet-500/25',
      accentBg: 'bg-violet-500/10',
      glow: 'from-violet-500/15 via-violet-500/5 to-transparent',
    };
  }
  if (lower.includes('creative') || lower.includes('tech') || lower.includes('design') || lower.includes('video')) {
    return {
      Icon: Cpu,
      accentText: 'text-amber-400',
      accentBorder: 'border-amber-500/25',
      accentBg: 'bg-amber-500/10',
      glow: 'from-amber-500/15 via-amber-500/5 to-transparent',
    };
  }
  if (archetype === 'food' || lower.includes('food') || lower.includes('coffee')) {
    return {
      Icon: Coffee,
      accentText: 'text-amber-400',
      accentBorder: 'border-amber-500/25',
      accentBg: 'bg-amber-500/10',
      glow: 'from-amber-500/15 via-amber-500/5 to-transparent',
    };
  }
  if (lower.includes('thrift')) {
    return {
      Icon: Tag,
      accentText: 'text-zinc-200',
      accentBorder: 'border-zinc-500/30',
      accentBg: 'bg-zinc-500/15',
      glow: 'from-zinc-400/15 via-zinc-500/5 to-transparent',
    };
  }
  if (archetype === 'goods' || lower.includes('apparel') || lower.includes('hoodie')) {
    return {
      Icon: Shirt,
      accentText: 'text-zinc-200',
      accentBorder: 'border-zinc-500/30',
      accentBg: 'bg-zinc-500/15',
      glow: 'from-zinc-300/15 via-zinc-500/5 to-transparent',
    };
  }
  if (archetype === 'service') {
    return {
      Icon: Sparkles,
      accentText: 'text-emerald-400',
      accentBorder: 'border-emerald-500/25',
      accentBg: 'bg-emerald-500/10',
      glow: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
    };
  }
  return {
    Icon: Package,
    accentText: 'text-zinc-300',
    accentBorder: 'border-zinc-700',
    accentBg: 'bg-zinc-800/80',
    glow: 'from-zinc-500/15 via-zinc-500/5 to-transparent',
  };
}

export function ServiceCoverArt({
  name,
  category,
  archetype,
  priceLabel,
  turnaroundTime,
  detailsJson,
  variant = 'card',
  compact = false,
}: ServiceCoverArtProps) {
  const { Icon, accentText, accentBorder, accentBg, glow } = getCategoryVisual(
    category,
    archetype,
    name,
  );
  const serviceDetails = archetype === 'service' && detailsJson ? getServiceDetails(detailsJson) : null;
  const isHero = variant === 'hero';
  const isThumb = variant === 'thumb';

  if (isThumb) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0D0D10] bg-dot-grid select-none">
        <div
          className={`pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-gradient-to-br blur-xl ${glow}`}
        />
        <div
          className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-xl border ${accentBorder} ${accentBg}`}
        >
          <Icon className={`${accentText} h-4 w-4`} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0D0D10] bg-dot-grid select-none">
      {/* Radial ambient wash */}
      <div
        className={`pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-gradient-to-br blur-2xl ${glow}`}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-[#09090B]/30" />

      {/* Center Icon + Price Lockup */}
      <div
        className={`relative z-10 flex flex-1 min-h-0 flex-col items-center justify-center text-center ${
          isHero
            ? 'px-8 pt-10 pb-6'
            : compact
              ? 'px-2 pt-7 pb-1 sm:px-4 sm:pt-9 sm:pb-3'
              : 'px-4 pt-9 pb-3'
        }`}
      >
        <div
          className={`flex shrink-0 items-center justify-center rounded-xl border ${accentBorder} ${accentBg} ${
            isHero
              ? 'mb-3 h-14 w-14'
              : compact
                ? 'mb-1 h-7 w-7 rounded-lg sm:mb-2.5 sm:h-10 sm:w-10 sm:rounded-xl'
                : 'mb-2.5 h-10 w-10'
          }`}
        >
          <Icon
            className={`${accentText} ${
              isHero
                ? 'h-7 w-7'
                : compact
                  ? 'h-3.5 w-3.5 sm:h-5 sm:w-5'
                  : 'h-5 w-5'
            }`}
          />
        </div>

        <span
          className={`max-w-full truncate font-mono font-bold tracking-tight text-[#F4F4F5] ${
            isHero
              ? 'text-2xl sm:text-3xl'
              : compact
                ? 'text-[12px] leading-tight sm:text-xl'
                : 'text-lg sm:text-xl'
          }`}
        >
          {priceLabel || 'Custom Quote'}
        </span>

        <span
          className={`max-w-full truncate font-mono uppercase tracking-[0.14em] text-zinc-500 ${
            compact ? 'hidden sm:block sm:mt-1 text-[10px]' : 'mt-1 text-[10px]'
          }`}
        >
          {category}
        </span>
      </div>

      {/* Bottom Technical Strip */}
      <div
        className={`relative z-10 flex shrink-0 items-center justify-between gap-1 border-t border-[#222228]/80 bg-[#111114]/85 backdrop-blur-sm ${
          isHero
            ? 'px-5 py-3'
            : compact
              ? 'px-2 py-1 sm:px-3 sm:py-2'
              : 'px-3 py-2'
        }`}
      >
        <span
          className={`truncate font-mono uppercase tracking-wider text-zinc-400 ${
            compact ? 'text-[9px] sm:text-[11px]' : 'text-[10px] sm:text-[11px]'
          }`}
        >
          {serviceDetails ? serviceDetails.delivery_mode : archetype}
        </span>

        {turnaroundTime ? (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border font-mono font-semibold uppercase tracking-wide ${accentBorder} ${accentBg} ${accentText} ${
              compact
                ? 'px-1 py-0.5 text-[9px] sm:px-1.5 sm:text-[10px]'
                : 'px-1.5 py-0.5 text-[10px]'
            }`}
          >
            <Clock className={compact ? 'h-2 w-2 sm:h-2.5 sm:w-2.5' : 'h-2.5 w-2.5'} />
            {turnaroundTime}
          </span>
        ) : (
          <span className="shrink-0 font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-zinc-500">
            LUMS Direct
          </span>
        )}
      </div>
    </div>
  );
}
