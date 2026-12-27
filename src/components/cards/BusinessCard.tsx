import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BadgeCheck, Clock, MapPin, Star } from 'lucide-react';
import type { Business } from '../../types/marketplace';
import { StatusBadge } from '../ui/StatusBadge';
import { ServiceCoverArt } from './ServiceCoverArt';

interface BusinessCardProps {
  business: Business;
  compact?: boolean;
}

export function BusinessCard({ business, compact = false }: BusinessCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(business.cover_image_url) && !imgFailed;
  const isPaused = business.status === 'paused';
  const primaryFulfillment = business.fulfillment_modes[0] ?? 'Campus Direct';

  return (
    <Link
      to={`/b/${business.slug}`}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-[#222228] bg-[#111114] transition-all duration-200 hover:border-[#34343D] hover:bg-[#141418] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
        isPaused ? 'opacity-75 hover:opacity-95' : ''
      }`}
    >
      {/* 4:3 Cover Area */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#222228] bg-[#0D0D10]">
        {showImage ? (
          <img
            src={business.cover_image_url!}
            alt={business.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
              isPaused ? 'grayscale-[45%]' : ''
            }`}
          />
        ) : (
          <ServiceCoverArt
            name={business.name}
            category={business.category}
            archetype={business.archetype}
            priceLabel={business.price_label}
            turnaroundTime={business.turnaround_time}
            detailsJson={business.details_json}
            compact={compact}
          />
        )}

        {/* Subtle gradient overlay on images for badge contrast */}
        {showImage && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/65 to-transparent" />
        )}

        {/* Top-left Status Pill */}
        <div
          className={`absolute z-20 flex items-center gap-1.5 ${
            compact ? 'top-2 left-2 sm:top-2.5 sm:left-2.5' : 'top-2.5 left-2.5'
          }`}
        >
          <StatusBadge status={business.status} size="sm" />
          {business.is_featured && (
            <span
              title="Featured campus business"
              className="inline-flex items-center gap-0.5 rounded-full border border-amber-500/35 bg-[#09090B]/85 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-300 backdrop-blur-md"
            >
              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
              <span className="hidden sm:inline">Featured</span>
            </span>
          )}
        </div>

        {/* Top-right Verified LUMS Badge */}
        {business.owner_verified !== false && (
          <div
            title="Verified @lums.edu.pk student business"
            className={`absolute z-20 flex items-center gap-1 rounded-full border border-white/10 bg-[#09090B]/80 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-md ${
              compact ? 'top-2 right-2 sm:top-2.5 sm:right-2.5' : 'top-2.5 right-2.5'
            }`}
          >
            <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline pr-0.5">LUMS</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className={`flex flex-1 flex-col ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}>
        <div className="flex items-start justify-between gap-2">
          <h3
            className={`font-semibold tracking-tight text-[#F4F4F5] group-hover:text-white line-clamp-1 ${
              compact ? 'text-[13px] sm:text-[15px]' : 'text-[15px]'
            }`}
          >
            {business.name}
          </h3>
          <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-300" />
        </div>

        <p
          className={`mt-1 text-[#A1A1AA] line-clamp-1 ${
            compact ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-[13px]'
          }`}
        >
          {business.tagline}
        </p>

        {/* Category + Fulfillment Meta */}
        <div className="mt-3 mb-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-md border border-[#222228] bg-[#18181C] px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
            {business.category}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 line-clamp-1">
            <MapPin className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate max-w-[115px]">{primaryFulfillment}</span>
          </span>
        </div>

        {/* Footer Price + Turnaround */}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[#1D1D23]">
          <span
            className={`font-mono font-semibold text-[#F4F4F5] truncate ${
              compact ? 'text-xs sm:text-sm' : 'text-sm'
            }`}
          >
            {business.price_label}
          </span>

          {business.turnaround_time && (
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-zinc-400">
              <Clock className="h-3 w-3 text-zinc-500" />
              {business.turnaround_time}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
