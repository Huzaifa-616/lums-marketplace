import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Clock,
  Flag,
  Package,
  Pencil,
  Share2,
  Sparkles,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import { ContactActionBar } from '../components/storefront/ContactActionBar';
import { MediaGallery } from '../components/storefront/MediaGallery';
import { ReportModal } from '../components/storefront/ReportModal';
import { StructuredTable } from '../components/storefront/StructuredTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { Footer } from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../lib/dataService';
import { formatRelativeFreshness } from '../lib/slug';
import {
  getFoodDetails,
  getGoodsDetails,
  getServiceDetails,
  type Business,
} from '../types/marketplace';

export function StorefrontPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [business, setBusiness] = useState<Business | null>(null);
  const [leadClicks, setLeadClicks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!slug) {
      setLoading(false);
      return;
    }

    dataService
      .getBusinessBySlug(slug)
      .then((result) => {
        if (!active) return;
        setBusiness(result);
        setLeadClicks(result?.lead_clicks ?? 0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/b/${business?.slug ?? slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('Storefront link copied to clipboard!');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(shareUrl, 'info');
    }
  };

  const handleLeadClick = () => {
    if (!business) return;
    setLeadClicks((prev) => prev + 1);
    void dataService.incrementLeadClick(business.id);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 animate-pulse space-y-6">
        <div className="h-5 w-32 rounded bg-[#18181C]" />
        <div className="h-10 w-72 rounded bg-[#18181C]" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="aspect-[16/10] rounded-2xl bg-[#111114]" />
            <div className="h-48 rounded-2xl bg-[#111114]" />
          </div>
          <div className="lg:col-span-4">
            <div className="h-72 rounded-2xl bg-[#111114]" />
          </div>
        </div>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Business storefront not found"
          description="This listing may have been removed or the link might be mistyped."
          action={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Explore
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = user?.id === business.owner_id;
  const goodsDetails = business.archetype === 'goods' ? getGoodsDetails(business.details_json) : null;
  const foodDetails = business.archetype === 'food' ? getFoodDetails(business.details_json) : null;
  const serviceDetails =
    business.archetype === 'service' ? getServiceDetails(business.details_json) : null;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col pb-24 lg:pb-0">
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Top Breadcrumb + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-zinc-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>All campus businesses</span>
          </Link>

          <div className="flex items-center gap-2">
            {isOwner && (
              <Link
                to={`/dashboard/edit/${business.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#222228] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#34343D] hover:bg-[#18181C]"
              >
                <Pencil className="h-3.5 w-3.5 text-emerald-400" />
                <span>Edit Listing</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#222228] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#34343D] hover:bg-[#18181C]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Copied Link</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-zinc-400" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Draft / Non-Approved Preview Banner for Owner/Admin */}
        {business.approval_status !== 'approved' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <span>
              <strong>Preview Only:</strong> This listing is currently{' '}
              <span className="font-mono">{business.approval_status.replace('_', ' ')}</span> and
              is not visible in the public Explore feed yet.
            </span>
            <Link
              to={user?.role === 'admin' ? '/admin' : '/dashboard'}
              className="font-semibold text-amber-100 underline underline-offset-4"
            >
              {user?.role === 'admin' ? 'Review in Admin →' : 'Complete in Dashboard →'}
            </Link>
          </div>
        )}

        {/* Storefront Header */}
        <header className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={business.status} size="md" />
            <span className="inline-flex items-center rounded-full border border-[#222228] bg-[#111114] px-2.5 py-1 text-xs font-medium text-zinc-300">
              {business.category}
            </span>
            {business.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-amber-300">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                Featured
              </span>
            )}
            {business.is_founding && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                Founding Seller
              </span>
            )}
            {business.owner_verified !== false && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" />
                <span>Verified LUMS{business.owner_name ? ` · ${business.owner_name}` : ''}</span>
              </span>
            )}
            <span className="font-mono text-[11px] text-zinc-500">
              {formatRelativeFreshness(business.updated_at)}
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-4xl">
            {business.name}
          </h1>
          <p className="max-w-3xl text-sm sm:text-base text-[#A1A1AA]">{business.tagline}</p>
        </header>

        {/* Main Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Content Column */}
          <div className="lg:col-span-8 space-y-6">
            <MediaGallery business={business} />

            {/* Archetype-Specific Highlight Card */}
            {goodsDetails && (goodsDetails.sizes.length > 0 || goodsDetails.stock_status) && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#222228] bg-[#111114] px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 text-zinc-400" />
                  <span className="text-xs font-medium text-zinc-400">Stock:</span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                      goodsDetails.stock_status === 'In Stock'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    }`}
                  >
                    {goodsDetails.stock_status}
                  </span>
                </div>

                {goodsDetails.sizes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-zinc-500 mr-1">Sizes:</span>
                    {goodsDetails.sizes.map((size) => (
                      <span
                        key={size}
                        className="rounded-lg border border-[#26262E] bg-[#18181C] px-2.5 py-0.5 font-mono text-xs font-medium text-zinc-200"
                      >
                        {size}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {foodDetails &&
              (foodDetails.cutoff_time || (foodDetails.dietary_tags?.length ?? 0) > 0) && (
                <div className="space-y-3 rounded-2xl border border-[#222228] bg-[#111114] p-4 sm:p-5">
                  {foodDetails.cutoff_time && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-amber-200">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <span>{foodDetails.cutoff_time}</span>
                    </div>
                  )}

                  {foodDetails.dietary_tags && foodDetails.dietary_tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <UtensilsCrossed className="h-3.5 w-3.5 text-zinc-500" />
                      {foodDetails.dietary_tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-lg border border-[#222228] bg-[#18181C] px-2.5 py-1 text-xs font-medium text-zinc-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

            {serviceDetails && (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#222228] bg-[#111114] px-4 py-3.5 sm:px-5">
                <div className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <span className="text-xs text-zinc-400">Delivery Mode:</span>
                  <span className="rounded-md border border-[#26262E] bg-[#18181C] px-2 py-0.5 font-mono text-xs font-semibold text-zinc-200">
                    {serviceDetails.delivery_mode}
                  </span>
                </div>
                <span className="text-zinc-700">·</span>
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs text-zinc-400">Pricing Basis:</span>
                  <span className="font-mono text-xs text-zinc-200">
                    {serviceDetails.rate_unit}
                  </span>
                </div>
              </div>
            )}

            {/* Structured Menu / Catalog / Rate Card */}
            <StructuredTable business={business} onItemContactClick={handleLeadClick} />

            {/* About / Description */}
            {business.description && (
              <section className="rounded-2xl border border-[#222228] bg-[#111114] p-4 sm:p-5">
                <h2 className="text-sm font-semibold text-[#F4F4F5]">About this business</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#A1A1AA]">
                  {business.description}
                </p>
              </section>
            )}

            {/* Storefront Footnote + Report */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1D1D23] pt-4 text-xs text-zinc-500">
              <span className="font-mono">
                lums.market/b/{business.slug}
              </span>
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1.5 text-zinc-500 transition-colors hover:text-zinc-300"
              >
                <Flag className="h-3.5 w-3.5" />
                <span>Report outdated or incorrect info</span>
              </button>
            </div>
          </div>

          {/* Right Sidebar / Mobile Sticky CTA */}
          <div className="lg:col-span-4">
            <ContactActionBar
              business={business}
              leadClicks={leadClicks}
              onContactClick={handleLeadClick}
            />
          </div>
        </div>
      </main>

      <ReportModal
        businessId={business.id}
        businessName={business.name}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />

      <Footer />
    </div>
  );
}
