import { MessageCircle } from 'lucide-react';
import { InstagramIcon } from '../ui/BrandIcons';
import {
  getFoodDetails,
  getGoodsDetails,
  getServiceDetails,
  type Business,
} from '../../types/marketplace';
import { buildWhatsAppUrl, normalizeInstagramInput } from '../../lib/whatsapp';

interface StructuredTableProps {
  business: Business;
  onItemContactClick: () => void;
}

interface NormalizedRow {
  title: string;
  price: string;
  meta?: string;
}

export function StructuredTable({ business, onItemContactClick }: StructuredTableProps) {
  let heading = 'Offerings';
  let subtitle = 'Tap any item to inquire directly';
  let metaHeader = 'Notes';
  let rows: NormalizedRow[] = [];

  if (business.archetype === 'goods') {
    const details = getGoodsDetails(business.details_json);
    heading = 'Catalog & Pricing';
    metaHeader = 'Details';
    rows = details.catalog_items.map((item) => ({
      title: item.name,
      price: item.price,
      meta: item.note,
    }));
  } else if (business.archetype === 'food') {
    const details = getFoodDetails(business.details_json);
    heading = 'Menu';
    metaHeader = 'Notes';
    rows = details.menu_items.map((item) => ({
      title: item.name,
      price: item.price,
      meta: item.note,
    }));
  } else {
    const details = getServiceDetails(business.details_json);
    heading = 'Rate Card';
    metaHeader = 'Turnaround';
    rows = details.rate_card.map((item) => ({
      title: item.service,
      price: item.price,
      meta: item.turnaround,
    }));
  }

  const hasWhatsApp = Boolean(buildWhatsAppUrl(business.whatsapp_number, business.name));
  const instagram = normalizeInstagramInput(business.instagram_url);

  if (rows.length === 0) {
    return null;
  }

  if (!hasWhatsApp && instagram.url) {
    subtitle = 'Reach out via Instagram DM to reserve or order';
  }

  return (
    <section className="rounded-2xl border border-[#222228] bg-[#111114] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222228] px-4 py-3.5 sm:px-5">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#F4F4F5] sm:text-base">
            {heading}
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>
        </div>
        <span className="rounded-md border border-[#222228] bg-[#18181C] px-2 py-0.5 font-mono text-[11px] text-zinc-400">
          {rows.length} {rows.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Desktop Column Header */}
      <div className="hidden sm:grid sm:grid-cols-12 gap-3 border-b border-[#1D1D23] bg-[#0D0D10] px-5 py-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
        <div className="col-span-5">Item / Service</div>
        <div className="col-span-2">Price</div>
        <div className="col-span-3">{metaHeader}</div>
        <div className="col-span-2 text-right">Inquire</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-[#1D1D23]">
        {rows.map((row, index) => {
          const itemWaUrl = buildWhatsAppUrl(business.whatsapp_number, business.name, {
            name: row.title,
            price: row.price,
          });
          const targetUrl = itemWaUrl ?? instagram.url;

          return (
            <div
              key={`${row.title}-${index}`}
              className="grid grid-cols-1 sm:grid-cols-12 items-start sm:items-center gap-2 sm:gap-3 px-4 py-3.5 sm:px-5 transition-colors hover:bg-[#16161B]"
            >
              {/* Name & mobile price row */}
              <div className="sm:col-span-5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F4F4F5] leading-snug">{row.title}</p>
                  {row.meta && (
                    <p className="mt-0.5 text-xs text-zinc-400 sm:hidden">{row.meta}</p>
                  )}
                </div>
                <span className="sm:hidden shrink-0 font-mono text-sm font-semibold text-emerald-300">
                  {row.price}
                </span>
              </div>

              {/* Desktop Price */}
              <div className="hidden sm:block sm:col-span-2 font-mono text-sm font-semibold text-[#F4F4F5]">
                {row.price}
              </div>

              {/* Desktop Meta */}
              <div className="hidden sm:block sm:col-span-3 text-xs text-zinc-400">
                {row.meta || '—'}
              </div>

              {/* Action */}
              <div className="sm:col-span-2 flex sm:justify-end">
                {targetUrl && (
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onItemContactClick}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      itemWaUrl
                        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        : 'border-[#2A2A32] bg-[#18181C] text-zinc-200 hover:border-[#3A3A46] hover:bg-[#202028]'
                    }`}
                  >
                    {itemWaUrl ? (
                      <>
                        <MessageCircle className="h-3 w-3" />
                        <span>Ask</span>
                      </>
                    ) : (
                      <>
                        <InstagramIcon className="h-3 w-3" />
                        <span>DM</span>
                      </>
                    )}
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
