import { useEffect, useState } from 'react';
import { Expand, X } from 'lucide-react';
import type { Business } from '../../types/marketplace';
import { ServiceCoverArt } from '../cards/ServiceCoverArt';

interface MediaGalleryProps {
  business: Business;
}

export function MediaGallery({ business }: MediaGalleryProps) {
  const images = Array.from(
    new Set(
      [business.cover_image_url, ...(business.gallery_urls ?? [])].filter(
        (u): u is string => Boolean(u && u.trim()),
      ),
    ),
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(new Set());
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const validImages = images.filter((u) => !failedUrls.has(u));
  const activeUrl = validImages[Math.min(activeIndex, Math.max(0, validImages.length - 1))];

  const markFailed = (url: string) => {
    setFailedUrls((prev) => new Set(prev).add(url));
  };

  if (validImages.length === 0) {
    return (
      <div className="aspect-[16/9] sm:aspect-[21/10] w-full overflow-hidden rounded-2xl border border-[#222228]">
        <ServiceCoverArt
          name={business.name}
          category={business.category}
          archetype={business.archetype}
          priceLabel={business.price_label}
          turnaroundTime={business.turnaround_time}
          detailsJson={business.details_json}
          variant="hero"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="group relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#222228] bg-[#111114]">
        <img
          src={activeUrl}
          alt={business.name}
          onClick={() => setLightboxOpen(true)}
          onError={() => markFailed(activeUrl)}
          className="h-full w-full cursor-zoom-in object-cover"
        />
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Expand cover image"
          className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#09090B]/85 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md opacity-85 transition-opacity group-hover:opacity-100 hover:bg-[#09090B]"
        >
          <Expand className="h-3.5 w-3.5" />
          <span>Expand</span>
        </button>
      </div>

      {validImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {validImages.map((url, idx) => (
            <button
              key={url}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border transition-all ${
                idx === activeIndex
                  ? 'border-emerald-400 ring-2 ring-emerald-500/25'
                  : 'border-[#222228] opacity-65 hover:opacity-100'
              }`}
            >
              <img
                src={url}
                alt={`${business.name} preview ${idx + 1}`}
                onError={() => markFailed(url)}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxOpen && activeUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#111114] text-zinc-200 hover:bg-[#18181C]"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={activeUrl}
            alt={business.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-2xl border border-[#222228] object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
