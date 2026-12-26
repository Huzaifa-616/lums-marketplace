import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  BadgeCheck,
  Check,
  Copy,
  ExternalLink,
  MessageSquare,
  Pencil,
  Plus,
  Store,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { ServiceCoverArt } from '../components/cards/ServiceCoverArt';
import { Footer } from '../components/layout/Footer';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusSegmentedSwitch } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../lib/dataService';
import { formatRelativeFreshness } from '../lib/slug';
import type { Business, BusinessStatus } from '../types/marketplace';

export function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [listings, setListings] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadListings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const owned = await dataService.listBusinessesByOwner(user.id);
      setListings(owned);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load your listings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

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
    // Optimistic update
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
      // Revert on failure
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

  const totalLeads = listings.reduce((sum, b) => sum + b.lead_clicks, 0);
  const openListings = listings.filter((b) => b.status === 'open').length;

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
            </div>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Pause orders during midterms in 1 tap, edit menus, and track student inquiries.
            </p>
          </div>

          <Link
            to="/dashboard/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-zinc-200"
          >
            <Plus className="h-4 w-4" />
            <span>New Business Listing</span>
          </Link>
        </div>

        {/* Summary Metrics */}
        <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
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
              Currently Open
            </p>
            <p className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-emerald-400">
              {openListings}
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
            listings.map((biz) => (
              <article
                key={biz.id}
                className="rounded-2xl border border-[#222228] bg-[#111114] p-4 sm:p-5 transition-colors hover:border-[#2E2E37]"
              >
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

                  {/* Right One-Tap Availability Switch */}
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
                      <span>View Public Page</span>
                    </Link>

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
            ))
          )}
        </section>
      </main>

      <Footer onDemoReset={() => void loadListings()} />
    </div>
  );
}
