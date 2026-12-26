import {
  AlertTriangle,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Users,
} from 'lucide-react';
import { InstagramIcon } from '../ui/BrandIcons';
import type { Business } from '../../types/marketplace';
import { buildWhatsAppUrl, normalizeInstagramInput } from '../../lib/whatsapp';

interface ContactActionBarProps {
  business: Business;
  leadClicks: number;
  onContactClick: () => void;
}

export function ContactActionBar({
  business,
  leadClicks,
  onContactClick,
}: ContactActionBarProps) {
  const waUrl = buildWhatsAppUrl(business.whatsapp_number, business.name);
  const instagram = normalizeInstagramInput(business.instagram_url);
  const isPaused = business.status === 'paused';

  return (
    <>
      {/* Desktop Sidebar Conversion Card */}
      <aside className="rounded-2xl border border-[#222228] bg-[#111114] p-5 space-y-5 lg:sticky lg:top-24">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Starting at
            </p>
            <p className="mt-0.5 font-mono text-2xl font-bold text-[#F4F4F5]">
              {business.price_label}
            </p>
          </div>
          {business.turnaround_time && (
            <div className="text-right">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                Turnaround
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-semibold text-emerald-300">
                <Clock className="h-3.5 w-3.5" />
                {business.turnaround_time}
              </p>
            </div>
          )}
        </div>

        {isPaused && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Currently paused by seller (likely exams or restocking). You can still message to
              check when they reopen.
            </span>
          </div>
        )}

        {/* Primary & Secondary Contact Buttons */}
        <div className="space-y-2.5">
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onContactClick}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-semibold text-[#052E1E] shadow-lg shadow-emerald-500/15 transition-all hover:bg-[#14C98D] active:scale-[0.99]"
            >
              <MessageCircle className="h-4 w-4 stroke-[2.25]" />
              <span>Order / Request on WhatsApp</span>
            </a>
          ) : instagram.url ? (
            <a
              href={instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onContactClick}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#09090B] transition-all hover:bg-zinc-200 active:scale-[0.99]"
            >
              <InstagramIcon className="h-4 w-4" />
              <span>DM {instagram.handle} on Instagram</span>
            </a>
          ) : null}

          {waUrl && instagram.url && (
            <a
              href={instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onContactClick}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#26262E] bg-[#18181C] px-4 py-2.5 text-sm font-medium text-[#F4F4F5] transition-colors hover:border-[#34343D] hover:bg-[#1F1F26]"
            >
              <InstagramIcon className="h-4 w-4 text-zinc-300" />
              <span>View {instagram.handle}</span>
              <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
            </a>
          )}
        </div>

        {/* Fulfillment Modes */}
        {business.fulfillment_modes.length > 0 && (
          <div className="border-t border-[#1D1D23] pt-4">
            <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              <MapPin className="h-3.5 w-3.5" />
              Campus Fulfillment
            </p>
            <div className="flex flex-wrap gap-1.5">
              {business.fulfillment_modes.map((mode) => (
                <span
                  key={mode}
                  className="inline-flex items-center rounded-lg border border-[#222228] bg-[#18181C] px-2.5 py-1 text-xs text-zinc-300"
                >
                  {mode}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Lead social proof + Privacy note */}
        <div className="flex items-center justify-between border-t border-[#1D1D23] pt-4 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-zinc-400" />
            <span className="font-mono text-zinc-300">{leadClicks}</span> student inquiries
          </span>
          <span className="font-mono text-[11px] text-zinc-500">
            {waUrl ? 'Pre-filled WA' : 'IG Direct'}
          </span>
        </div>
      </aside>

      {/* Mobile Sticky Bottom Conversion Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#222228] bg-[#09090B]/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2.5">
          {waUrl ? (
            <>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onContactClick}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-semibold text-[#052E1E] shadow-lg shadow-emerald-500/20 active:scale-[0.99]"
              >
                <MessageCircle className="h-4 w-4 stroke-[2.25]" />
                <span>Message on WhatsApp</span>
              </a>
              {instagram.url && (
                <a
                  href={instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onContactClick}
                  aria-label="Open Instagram profile"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2A2A32] bg-[#18181C] text-[#F4F4F5] hover:bg-[#222228]"
                >
                  <InstagramIcon className="h-5 w-5" />
                </a>
              )}
            </>
          ) : instagram.url ? (
            <a
              href={instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onContactClick}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#09090B]"
            >
              <InstagramIcon className="h-4 w-4" />
              <span>Message on Instagram</span>
            </a>
          ) : null}
        </div>
      </div>
    </>
  );
}
