import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Image as ImageIcon,
  Save,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { Footer } from '../components/layout/Footer';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../lib/dataService';
import { formatRelativeFreshness } from '../lib/slug';
import {
  computeFoundingWave,
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type Business,
  type ListingReport,
} from '../types/marketplace';

type AdminTab = 'approvals' | 'listings' | 'reports' | 'settings';

export function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('approvals');
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [proofLightboxUrl, setProofLightboxUrl] = useState<string | null>(null);
  const [proofLoadingId, setProofLoadingId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [allBiz, allReports, cfg] = await Promise.all([
        dataService.adminListAllBusinesses(),
        dataService.adminListReports(),
        dataService.getAppSettings(),
      ]);
      setBusinesses(allBiz);
      setReports(allReports);
      setSettings(cfg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin console.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadAll();
    }
  }, [user, loadAll]);

  useEffect(() => {
    if (!proofLightboxUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProofLightboxUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [proofLightboxUrl]);

  const pendingBusinesses = useMemo(
    () =>
      businesses
        .filter((b) => b.approval_status !== 'approved')
        .sort((a, b) => {
          const rank = (s: Business['approval_status']) =>
            s === 'pending_review' ? 0 : s === 'pending_payment' ? 1 : 2;
          return rank(a.approval_status) - rank(b.approval_status);
        }),
    [businesses],
  );

  const pendingReviewCount = useMemo(
    () => businesses.filter((b) => b.approval_status === 'pending_review').length,
    [businesses],
  );

  const foundingUsed = useMemo(
    () => businesses.filter((b) => b.is_founding).length,
    [businesses],
  );

  const wave = useMemo(
    () => computeFoundingWave(settings, foundingUsed),
    [settings, foundingUsed],
  );

  const filteredAllBusinesses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (b.owner_name ?? '').toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q),
    );
  }, [businesses, searchTerm]);

  if (!authLoading && !user) {
    return <Navigate to="/auth" replace />;
  }
  if (!authLoading && user && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  const handleOpenProof = async (biz: Business) => {
    if (!biz.payment_proof_path) return;
    setProofLoadingId(biz.id);
    try {
      const signed = await dataService.getPaymentProofSignedUrl(biz.payment_proof_path);
      if (!signed) {
        showToast('Could not load payment screenshot.', 'error');
        return;
      }
      setProofLightboxUrl(signed);
    } finally {
      setProofLoadingId(null);
    }
  };

  const handleApprove = async (biz: Business) => {
    try {
      const updated = await dataService.adminApproveBusiness(biz.id);
      setBusinesses((prev) => prev.map((item) => (item.id === biz.id ? updated : item)));
      showToast(`Approved "${biz.name}" — now live on LUMS Marketplace!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Approval failed.', 'error');
    }
  };

  const handleReject = async (biz: Business) => {
    try {
      const updated = await dataService.adminRejectBusiness(biz.id, rejectReason);
      setBusinesses((prev) => prev.map((item) => (item.id === biz.id ? updated : item)));
      setRejectingId(null);
      setRejectReason('');
      showToast(`Marked "${biz.name}" as rejected.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Rejection failed.', 'error');
    }
  };

  const handleToggleFeatured = async (biz: Business) => {
    try {
      const updated = await dataService.adminToggleFeatured(biz.id, !biz.is_featured);
      setBusinesses((prev) => prev.map((item) => (item.id === biz.id ? updated : item)));
      showToast(
        updated.is_featured ? `Pinned "${biz.name}" as Featured.` : `Unpinned "${biz.name}".`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update featured status.', 'error');
    }
  };

  const handleToggleHidden = async (biz: Business) => {
    try {
      const updated = await dataService.adminToggleHidden(biz.id, !biz.is_hidden);
      setBusinesses((prev) => prev.map((item) => (item.id === biz.id ? updated : item)));
      showToast(
        updated.is_hidden
          ? `Hidden "${biz.name}" from public feed.`
          : `Restored "${biz.name}" to public feed.`,
        'info',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update visibility.', 'error');
    }
  };

  const handleDeleteBusiness = async (biz: Business) => {
    try {
      await dataService.deleteBusiness(biz.id);
      setBusinesses((prev) => prev.filter((item) => item.id !== biz.id));
      setConfirmDeleteId(null);
      showToast(`Deleted "${biz.name}".`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleDismissReport = async (reportId: string) => {
    try {
      await dataService.adminDismissReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      showToast('Report dismissed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to dismiss report.', 'error');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const saved = await dataService.updateAppSettings(settings);
      setSettings(saved);
      showToast('Pricing & payment settings saved live!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-7 sm:px-6 sm:pt-9">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <Shield className="h-4 w-4" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-3xl">
                Admin Console
              </h1>
            </div>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Approve Rs. {settings.listing_fee_pkr} payments, control Free Founding Wave vs Paid
              Mode, and moderate campus listings.
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-2 self-start rounded-full border px-3 py-1 font-mono text-xs ${
              wave.requiresPaymentNow
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                wave.requiresPaymentNow ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
            {wave.requiresPaymentNow
              ? `Paid Mode · Rs. ${settings.listing_fee_pkr}/ad`
              : `Founding Wave · ${wave.freeSlotsRemaining}/${settings.founding_free_limit} free left`}
          </span>
        </div>

        {/* Metrics Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-[#222228] bg-[#111114] p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Pending Review
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-400">{pendingReviewCount}</p>
          </div>
          <div className="rounded-2xl border border-[#222228] bg-[#111114] p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Founding Slots
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
              {foundingUsed}/{settings.founding_free_limit}
            </p>
          </div>
          <div className="rounded-2xl border border-[#222228] bg-[#111114] p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Total Listings
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#F4F4F5]">{businesses.length}</p>
          </div>
          <div className="rounded-2xl border border-[#222228] bg-[#111114] p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Open Reports
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-rose-400">{reports.length}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-[#1D1D23]">
          {(
            [
              {
                id: 'approvals',
                label: 'Payment Approvals',
                badge: pendingBusinesses.length,
                Icon: Wallet,
              },
              {
                id: 'listings',
                label: 'All Listings',
                badge: businesses.length,
                Icon: Sparkles,
              },
              {
                id: 'reports',
                label: 'Reports',
                badge: reports.length,
                Icon: Flag,
              },
              {
                id: 'settings',
                label: 'Pricing & Payment',
                badge: 0,
                Icon: Settings,
              },
            ] as const
          ).map(({ id, label, badge, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? 'border-emerald-400 text-white'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      id === 'approvals' && pendingReviewCount > 0
                        ? 'bg-amber-500/20 text-amber-300'
                        : id === 'reports'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-[#1F1F26] text-zinc-400'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl border border-[#222228] bg-[#111114] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6">
            {/* TAB 1: PAYMENT APPROVALS */}
            {tab === 'approvals' && (
              <div className="space-y-4">
                {pendingBusinesses.length === 0 ? (
                  <EmptyState
                    icon={<CheckCircle2 className="h-5 w-5 text-emerald-400" />}
                    title="No pending payment approvals"
                    description="When paid mode is active, newly submitted listings and their SadaPay/NayaPay screenshots appear here for 1-tap approval."
                  />
                ) : (
                  pendingBusinesses.map((biz) => (
                    <article
                      key={biz.id}
                      className="rounded-2xl border border-[#222228] bg-[#111114] p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/b/${biz.slug}`}
                              className="text-base font-semibold text-[#F4F4F5] hover:text-emerald-300"
                            >
                              {biz.name}
                            </Link>
                            <span
                              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                                biz.approval_status === 'pending_review'
                                  ? 'border-sky-500/30 bg-sky-500/15 text-sky-300'
                                  : biz.approval_status === 'pending_payment'
                                    ? 'border-amber-500/30 bg-amber-500/15 text-amber-300'
                                    : 'border-rose-500/30 bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {biz.approval_status.replace('_', ' ')}
                            </span>
                            <span className="font-mono text-xs text-emerald-300">
                              Rs. {biz.payment_amount_pkr || settings.listing_fee_pkr}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-400">
                            by <strong className="text-zinc-200">{biz.owner_name}</strong> ·{' '}
                            {biz.category} · {biz.price_label} ·{' '}
                            {formatRelativeFreshness(biz.updated_at)}
                          </p>
                          {biz.payment_reference && (
                            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 py-1 font-mono text-xs text-zinc-200">
                              Ref: {biz.payment_reference}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {biz.payment_proof_path && (
                            <button
                              type="button"
                              disabled={proofLoadingId === biz.id}
                              onClick={() => void handleOpenProof(biz)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2A2A34] bg-[#18181C] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-emerald-500/40"
                            >
                              <ImageIcon className="h-3.5 w-3.5 text-emerald-400" />
                              <span>
                                {proofLoadingId === biz.id ? 'Loading...' : 'View Screenshot'}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleApprove(biz)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-[#052E1E] hover:bg-[#14C98D]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Approve & Go Live</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(rejectingId === biz.id ? null : biz.id);
                              setRejectReason(biz.rejection_reason ?? '');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>

                      {rejectingId === biz.id && (
                        <div className="flex flex-col gap-2 sm:flex-row border-t border-[#1D1D23] pt-3">
                          <input
                            type="text"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Reason shown to seller (e.g. Payment not received yet — please re-upload clear screenshot)"
                            className="h-9 flex-1 rounded-xl border border-[#222228] bg-[#18181C] px-3 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleReject(biz)}
                            className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-400"
                          >
                            Confirm Reject
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
            )}

            {/* TAB 2: ALL LISTINGS */}
            {tab === 'listings' && (
              <div className="space-y-4">
                <div className="relative max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter listings by name, seller, category..."
                    className="h-10 w-full rounded-xl border border-[#222228] bg-[#111114] pl-9 pr-3 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                </div>

                <div className="space-y-2.5">
                  {filteredAllBusinesses.map((biz) => (
                    <div
                      key={biz.id}
                      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#222228] bg-[#111114] p-4 ${
                        biz.is_hidden ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/b/${biz.slug}`}
                            className="text-sm font-semibold text-[#F4F4F5] hover:text-emerald-300"
                          >
                            {biz.name}
                          </Link>
                          <StatusBadge status={biz.status} size="sm" />
                          {biz.is_featured && (
                            <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                              Featured
                            </span>
                          )}
                          {biz.is_founding && (
                            <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                              Founding
                            </span>
                          )}
                          {biz.is_hidden && (
                            <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-zinc-400">
                          {biz.owner_name} · {biz.category} ·{' '}
                          <span className="font-mono text-zinc-300">{biz.price_label}</span> ·{' '}
                          <span className="font-mono text-emerald-300">{biz.lead_clicks}</span>{' '}
                          leads
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleFeatured(biz)}
                          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            biz.is_featured
                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                              : 'border-[#222228] bg-[#18181C] text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" />
                          <span>{biz.is_featured ? 'Featured' : 'Feature'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleHidden(biz)}
                          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            biz.is_hidden
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-[#222228] bg-[#18181C] text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {biz.is_hidden ? (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Restore</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Hide</span>
                            </>
                          )}
                        </button>

                        {confirmDeleteId === biz.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDeleteBusiness(biz)}
                              className="rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[#222228] px-2 py-1 text-xs text-zinc-400"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(biz.id)}
                            aria-label={`Delete ${biz.name}`}
                            className="rounded-xl p-1.5 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: REPORTS */}
            {tab === 'reports' && (
              <div className="space-y-3">
                {reports.length === 0 ? (
                  <EmptyState
                    icon={<Flag className="h-5 w-5" />}
                    title="No open reports"
                    description="All campus listings are in good standing."
                  />
                ) : (
                  reports.map((rep) => {
                    const matchedBiz = businesses.find((b) => b.id === rep.business_id);
                    return (
                      <div
                        key={rep.id}
                        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#222228] bg-[#111114] p-4"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            {rep.business_slug ? (
                              <Link
                                to={`/b/${rep.business_slug}`}
                                className="text-sm font-semibold text-[#F4F4F5] hover:text-emerald-300"
                              >
                                {rep.business_name}
                              </Link>
                            ) : (
                              <span className="text-sm font-semibold text-zinc-300">
                                {rep.business_name}
                              </span>
                            )}
                            <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] text-rose-300">
                              {rep.reason.replace(/_/g, ' ')}
                            </span>
                            <span className="font-mono text-[11px] text-zinc-500">
                              {formatRelativeFreshness(rep.created_at)}
                            </span>
                          </div>
                          {rep.note && <p className="mt-1.5 text-xs text-zinc-300">“{rep.note}”</p>}
                        </div>

                        <div className="flex items-center gap-2">
                          {matchedBiz && !matchedBiz.is_hidden && (
                            <button
                              type="button"
                              onClick={() => void handleToggleHidden(matchedBiz)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                              Hide Listing
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDismissReport(rep.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#222228] bg-[#18181C] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 4: PRICING & PAYMENT SETTINGS */}
            {tab === 'settings' && (
              <form onSubmit={handleSaveSettings} className="space-y-6 max-w-2xl">
                {/* Founding Wave & Monetization Toggle */}
                <section className="rounded-2xl border border-[#222228] bg-[#111114] p-5 space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-[#F4F4F5]">
                      Founding Wave & Listing Fee Control
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Option A launch strategy: let the first wave of LUMS sellers list free, then
                      automatically (or manually) turn on Rs. {settings.listing_fee_pkr} per ad.
                    </p>
                  </div>

                  {/* Founding Slot Progress */}
                  <div className="rounded-xl border border-[#1E1E24] bg-[#0D0D10] p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">Founding Free Slots Claimed</span>
                      <span className="font-mono font-semibold text-emerald-300">
                        {foundingUsed} / {settings.founding_free_limit}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#1C1C22]">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all"
                        style={{
                          width: `${
                            settings.founding_free_limit > 0
                              ? Math.min(100, (foundingUsed / settings.founding_free_limit) * 100)
                              : 100
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#222228] bg-[#18181C]/60 p-3.5">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-[#F4F4F5]">
                        Charge Rs. {settings.listing_fee_pkr} for all new listings immediately
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Turn ON to require SadaPay/NayaPay payment screenshot immediately, overriding
                        remaining free slots.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.charging_enabled}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, charging_enabled: e.target.checked }))
                      }
                      className="h-5 w-5 accent-emerald-500 shrink-0"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#222228] bg-[#18181C]/60 p-3.5">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-[#F4F4F5]">
                        Auto-switch to paid mode once founding slots fill
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Automatically charges Rs. {settings.listing_fee_pkr} starting on listing #
                        {settings.founding_free_limit + 1}.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.auto_charge_after_limit}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          auto_charge_after_limit: e.target.checked,
                        }))
                      }
                      className="h-5 w-5 accent-emerald-500 shrink-0"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-1">
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Founding Free Slots
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={settings.founding_free_limit}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            founding_free_limit: Number(e.target.value) || 0,
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 font-mono text-sm text-[#F4F4F5] focus:border-[#34343D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Listing Fee (PKR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        value={settings.listing_fee_pkr}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            listing_fee_pkr: Number(e.target.value) || 0,
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 font-mono text-sm text-[#F4F4F5] focus:border-[#34343D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Max Shops / Account
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={settings.max_listings_per_seller}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            max_listings_per_seller: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 font-mono text-sm text-[#F4F4F5] focus:border-[#34343D] focus:outline-none"
                      />
                    </div>
                  </div>
                </section>

                {/* SadaPay / NayaPay Details */}
                <section className="rounded-2xl border border-[#222228] bg-[#111114] p-5 space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-[#F4F4F5]">
                      Payment Collection Account (Shown to Sellers)
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Enter your SadaPay, NayaPay, JazzCash, or EasyPaisa details so students can
                      transfer Rs. {settings.listing_fee_pkr} directly with 0% gateway fees.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Payment Method / Wallet
                      </label>
                      <input
                        type="text"
                        value={settings.payment_provider}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, payment_provider: e.target.value }))
                        }
                        placeholder="SadaPay / NayaPay"
                        className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 text-sm text-[#F4F4F5] focus:border-[#34343D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Account Holder Name
                      </label>
                      <input
                        type="text"
                        value={settings.payment_account_title}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            payment_account_title: e.target.value,
                          }))
                        }
                        placeholder="Huzaifa Imran"
                        className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 text-sm text-[#F4F4F5] focus:border-[#34343D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Account / Mobile Number
                      </label>
                      <input
                        type="text"
                        value={settings.payment_account_number}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            payment_account_number: e.target.value,
                          }))
                        }
                        placeholder="0300-1234567"
                        className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 font-mono text-sm text-[#F4F4F5] focus:border-[#34343D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                        Raast IBAN <span className="text-zinc-500">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={settings.payment_iban ?? ''}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, payment_iban: e.target.value }))
                        }
                        placeholder="PK00 SADA 0000 00..."
                        className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 font-mono text-xs text-[#F4F4F5] focus:border-[#34343D] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Admin WhatsApp for Fast Approval Pings{' '}
                      <span className="text-zinc-500">(optional)</span>
                    </label>
                    <input
                      type="tel"
                      value={settings.admin_whatsapp ?? ''}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, admin_whatsapp: e.target.value }))
                      }
                      placeholder="0300-1234567"
                      className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 font-mono text-sm text-[#F4F4F5] focus:border-[#34343D] focus:outline-none"
                    />
                  </div>
                </section>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-[#052E1E] hover:bg-[#14C98D] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Live Settings'}</span>
                </button>
              </form>
            )}
          </div>
        )}
      </main>

      {/* Payment Proof Lightbox */}
      {proofLightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setProofLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setProofLightboxUrl(null)}
            aria-label="Close payment screenshot"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#111114] text-zinc-200 hover:bg-[#18181C]"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={proofLightboxUrl}
            alt="Seller payment proof screenshot"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-2xl border border-[#222228] object-contain shadow-2xl"
          />
        </div>
      )}

      <Footer onDemoReset={() => void loadAll()} />
    </div>
  );
}
