import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BadgeCheck,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MessageSquare,
  Pencil,
  Plus,
  Shield,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ServiceCoverArt } from '../components/cards/ServiceCoverArt';
import { PaymentModal } from '../components/dashboard/PaymentModal';
import { Footer } from '../components/layout/Footer';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusSegmentedSwitch } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../lib/dataService';
import { formatRelativeFreshness } from '../lib/slug';
import {
  DEFAULT_APP_SETTINGS,
  type Business,
  type BusinessStatus,
  type FoundingWaveInfo,
} from '../types/marketplace';

export function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [listings, setListings] = useState<Business[]>([]);
  const [waveInfo, setWaveInfo] = useState<FoundingWaveInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [payingBusiness, setPayingBusiness] = useState<Business | null>(null);

  const loadListings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [owned, wave] = await Promise.all([
        dataService.listBusinessesByOwner(user.id),
        dataService.getFoundingWaveInfo(),
      ]);
      setListings(owned);
      setWaveInfo(wave);

      // Auto-open payment modal when redirected from builder with ?pay=<id>
      const payId = searchParams.get('pay');
      if (payId) {
        const match = owned.find(
          (b) => b.id === payId && (b.approval_status === 'pending_payment' || b.approval_status === 'rejected'),
        );
        if (match) {
          setPayingBusiness(match);
        }
        const next = new URLSearchParams(searchParams);
        next.delete('pay');
        setSearchParams(next, { replace: true });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load your listings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast, searchParams, setSearchParams]);

  useEffect(() => {
    if (user) {
      void loadListings();
    }
  }, [user, loadListings]);

  if (!authLoading && !user) {
    return <Navigate to="/auth" replace />;
  }

  const handleStatusChange = async (business: Business, nextStatus: BusinessStatus) => {
    if (business.status === nextStatus) return;
    setUpdatingId(business.id);
    setListings((prev) =>
      prev.map((item) =>
        item.id === business.id
          ? { ...item, status: nextStatus, updated_at: new Date().toISOString() }
          : item,
      ),
    );
    try {
      const updated = await dataService.updateBusinessStatus(business.id, nextStatus);
      setListings((prev) => prev.map((item) => (item.id === business.id ? updated : item)));
      const label =
        nextStatus === 'open' ? 'Open' : nextStatus === 'preorder' ? 'Pre-Order' : 'Paused';
      showToast(`${business.name} is now ${label}.`);
    } catch (err) {
      setListings((prev) => prev.map((item) => (item.id === business.id ? business : item)));
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCopyShare = async (business: Business) => {
    const url = `${window.location.origin}/b/${business.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(business.id);
      showToast(`Copied link for ${business.name}`);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast(url, 'info');
    }
  };

  const handleDelete = async (business: Business) => {
    try {
      await dataService.deleteBusiness(business.id);
      setListings((prev) => prev.filter((item) => item.id !== business.id));
      setConfirmDeleteId(null);
      showToast(`Deleted "${business.name}".`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete listing.', 'error');
    }
  };

  const settings = waveInfo?.settings ?? DEFAULT_APP_SETTINGS;
  const activeCountedListings = listings.filter((b) => b.approval_status !== 'rejected').length;
  const atLimit =
    user?.role !== 'admin' && activeCountedListings >= settings.max_listings_per_seller;

  const totalLeads = listings.reduce((sum, b) => sum + b.lead_clicks, 0);
  const liveListings = listings.filter(
    (b) => b.approval_status === 'approved' && b.status === 'open',
  ).length;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-7 sm:px-6 sm:pt-9">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-3xl">
                Seller Dashboard
              </h1>
              {user && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {user.lums_email}
                </span>
              )}
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-300 hover:bg-amber-500/20"
                >
                  <Shield className="h-3 w-3" />
                  Open Admin Panel
                </Link>
              )}
            </div>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Pause orders during midterms in 1 tap, edit menus, and track student inquiries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {user?.role !== 'admin' && (
              <span className="font-mono text-xs text-zinc-400">
                {activeCountedListings}/{settings.max_listings_per_seller} slots used
              </span>
            )}

            {atLimit ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#18181C] px-4 py-2.5 text-xs font-medium text-zinc-400">
                Max {settings.max_listings_per_seller} listings reached
              </span>
            ) : (
              <Link
                to="/dashboard/new"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-zinc-200"
              >
                <Plus className="h-4 w-4" />
                <span>New Business Listing</span>
              </Link>
            )}
          </div>
        </div>

        {/* Founding Wave / Pricing Info Banner */}
        {waveInfo && (
          <div className="mt-5">
            {!waveInfo.requiresPaymentNow ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200">
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    <strong>Free Founding Wave Active:</strong>{' '}
                    {waveInfo.freeSlotsRemaining > 0
                      ? `${waveInfo.freeSlotsRemaining} of ${waveInfo.settings.founding_free_limit} free campus slots left`
                      : 'Listings are currently free'}{' '}
                    — new listings go live instantly.
                  </span>
                </span>
                <span className="font-mono text-[11px] text-emerald-300/80">Rs. 0</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200">
                <span className="inline-flex items-center gap-2">
                  <Wallet className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    New listings require a one-time{' '}
                    <strong className="font-mono">
                      Rs. {waveInfo.settings.listing_fee_pkr}
                    </strong>{' '}
                    fee via {waveInfo.settings.payment_provider} (approved within ~15 mins).
                  </span>
                </span>
              </div>
            )}
          </div>
        )}

        {/* Summary Metrics */}
        <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-[#222228] bg-[#111114] p-4">
            <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-zinc-500">
              Your Shops
            </p>
            <p className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-[#F4F4F5]">
              {listings.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#222228] bg-[#111114] p-4">
            <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-zinc-500">
              Live & Open
            </p>
            <p className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-emerald-400">
              {liveListings}
            </p>
          </div>
          <div className="rounded-2xl border border-[#222228] bg-[#111114] p-4">
            <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-zinc-500">
              Total Inquiries
            </p>
            <p className="mt-1.5 flex items-baseline gap-1.5 font-mono text-xl sm:text-2xl font-bold text-[#F4F4F5]">
              <span>{totalLeads}</span>
              <TrendingUp className="hidden sm:inline h-4 w-4 text-emerald-400" />
            </p>
          </div>
        </div>

        {/* Owned Listings */}
        <section className="mt-7 space-y-4">
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-36 rounded-2xl border border-[#222228] bg-[#111114] animate-pulse"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <EmptyState
              icon={<Store className="h-5 w-5" />}
              title="No businesses listed yet"
              description="Publish your first storefront in under 2 minutes — apparel, food, Turnitin checks, printing, or tutoring."
              action={
                <Link
                  to="/dashboard/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create First Listing
                </Link>
              }
            />
          ) : (
            listings.map((biz) => {
              const isApproved = biz.approval_status === 'approved';
              return (
                <article
                  key={biz.id}
                  className="rounded-2xl border border-[#222228] bg-[#111114] p-4 sm:p-5 transition-colors hover:border-[#2E2E37]"
                >
                  {/* Approval / Payment Status Banner for Non-Approved Listings */}
                  {biz.approval_status === 'pending_payment' && (
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                      <div className="flex items-start gap-2.5 text-xs text-amber-200">
                        <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                        <div>
                          <p className="font-semibold text-amber-100">
                            Payment Required (Rs. {biz.payment_amount_pkr || settings.listing_fee_pkr})
                          </p>
                          <p className="mt-0.5 text-amber-200/80">
                            Your listing is saved as a draft. Transfer via {settings.payment_provider}{' '}
                            and upload your screenshot to go live on LUMS Marketplace.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPayingBusiness(biz)}
                        className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-[#1A1300] hover:bg-amber-300"
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        Pay Rs. {biz.payment_amount_pkr || settings.listing_fee_pkr} & Upload Proof
                      </button>
                    </div>
                  )}

                  {biz.approval_status === 'pending_review' && (
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs text-sky-200">
                      <div className="flex items-start gap-2.5">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                        <div>
                          <p className="font-semibold text-sky-100">
                            Payment Proof Submitted — Awaiting Admin Approval
                          </p>
                          <p className="mt-0.5 text-sky-200/80">
                            {biz.payment_reference
                              ? `Reference: ${biz.payment_reference} · `
                              : ''}
                            Usually verified and published within 15 minutes.
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] uppercase text-sky-300">
                        In Review
                      </span>
                    </div>
                  )}

                  {biz.approval_status === 'rejected' && (
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
                      <div className="flex items-start gap-2.5 text-xs text-rose-200">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                        <div>
                          <p className="font-semibold text-rose-100">Payment / Listing Needs Attention</p>
                          <p className="mt-0.5 text-rose-200/85">
                            {biz.rejection_reason || 'Please re-upload a clear payment screenshot.'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPayingBusiness(biz)}
                        className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
                      >
                        Resubmit Payment Proof
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    {/* Left Identity Block */}
                    <div className="flex items-start gap-3.5 min-w-0">
                      <Link
                        to={`/b/${biz.slug}`}
                        className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#222228] bg-[#0D0D10]"
                      >
                        {biz.cover_image_url ? (
                          <img
                            src={biz.cover_image_url}
                            alt={biz.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ServiceCoverArt
                            name={biz.name}
                            category={biz.category}
                            archetype={biz.archetype}
                            priceLabel={biz.price_label}
                            turnaroundTime={biz.turnaround_time}
                            detailsJson={biz.details_json}
                            variant="thumb"
                          />
                        )}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/b/${biz.slug}`}
                            className="text-base font-semibold text-[#F4F4F5] hover:text-emerald-300 transition-colors truncate"
                          >
                            {biz.name}
                          </Link>
                          <span className="rounded-md border border-[#222228] bg-[#18181C] px-2 py-0.5 text-[11px] text-zinc-400">
                            {biz.category}
                          </span>
                          {biz.is_founding && (
                            <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                              Founding
                            </span>
                          )}
                          {biz.is_featured && (
                            <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                              Featured
                            </span>
                          )}
                        </div>

                        <p className="mt-0.5 text-xs sm:text-sm text-[#A1A1AA] line-clamp-1">
                          {biz.tagline}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                          <span className="font-mono font-semibold text-[#F4F4F5]">
                            {biz.price_label}
                          </span>
                          <span className="text-zinc-700">·</span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300">
                            <MessageSquare className="h-3.5 w-3.5" />
                            {biz.lead_clicks} student{' '}
                            {biz.lead_clicks === 1 ? 'inquiry' : 'inquiries'}
                          </span>
                          <span className="hidden sm:inline text-zinc-700">·</span>
                          <span className="hidden sm:inline font-mono text-[11px] text-zinc-500">
                            {formatRelativeFreshness(biz.updated_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right One-Tap Availability Switch (only when approved) */}
                    {isApproved && (
                      <div className="flex flex-col items-start lg:items-end gap-1.5">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          Availability Switch
                        </span>
                        <StatusSegmentedSwitch
                          value={biz.status}
                          disabled={updatingId === biz.id}
                          onChange={(next) => void handleStatusChange(biz, next)}
                        />
                      </div>
                    )}
                  </div>

                  {/* Quick Action Bar */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#1D1D23] pt-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/dashboard/edit/${biz.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#222228] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#34343D] hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit Listing</span>
                      </Link>

                      <Link
                        to={`/b/${biz.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#222228] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#34343D] hover:text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{isApproved ? 'View Public Page' : 'Preview Draft'}</span>
                      </Link>

                      {isApproved && (
                        <button
                          type="button"
                          onClick={() => void handleCopyShare(biz)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#222228] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#34343D] hover:text-white"
                        >
                          {copiedId === biz.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                              <span className="text-emerald-300">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy Share Link</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Delete with inline safety confirmation */}
                    {confirmDeleteId === biz.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-rose-300">Delete permanently?</span>
                        <button
                          type="button"
                          onClick={() => void handleDelete(biz)}
                          className="rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-400"
                        >
                          Yes, Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[#222228] px-2.5 py-1 text-xs text-zinc-300 hover:bg-[#18181C]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(biz.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      <PaymentModal
        business={payingBusiness}
        settings={settings}
        onClose={() => setPayingBusiness(null)}
        onSubmitted={(updated) => {
          setListings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
        }}
      />

      <Footer onDemoReset={() => void loadListings()} />
    </div>
  );
}
