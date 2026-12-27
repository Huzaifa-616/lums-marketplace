import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDownUp,
  Clock,
  LayoutGrid,
  MapPin,
  Rows2,
  Search,
  Sparkles,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import { BusinessCard } from '../components/cards/BusinessCard';
import { Footer } from '../components/layout/Footer';
import { EmptyState } from '../components/ui/EmptyState';
import { dataService } from '../lib/dataService';
import {
  BUSINESS_CATEGORIES,
  getSearchableItemsText,
  getServiceDetails,
  type Business,
  type FoundingWaveInfo,
} from '../types/marketplace';

type SortOption = 'active' | 'price_asc' | 'popular';

interface QuickFilters {
  openNow: boolean;
  under500: boolean;
  sameDay: boolean;
  hostelDelivery: boolean;
}

const STATUS_RANK: Record<Business['status'], number> = {
  open: 0,
  preorder: 1,
  paused: 2,
};

function isInstantOrSameDay(business: Business): boolean {
  const turnaround = (business.turnaround_time ?? '').toLowerCase();
  if (/min|instant|same|today|hr|hour/i.test(turnaround)) return true;
  if (business.archetype === 'service') {
    const details = getServiceDetails(business.details_json);
    if (details.delivery_mode === 'Digital') return true;
  }
  return false;
}

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [waveInfo, setWaveInfo] = useState<FoundingWaveInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const query = searchParams.get('q') ?? '';
  const selectedCategory = searchParams.get('cat') ?? 'All';
  const [sortBy, setSortBy] = useState<SortOption>('active');
  const [mobileCols, setMobileCols] = useState<1 | 2>(2);
  const [quickFilters, setQuickFilters] = useState<QuickFilters>({
    openNow: false,
    under500: false,
    sameDay: false,
    hostelDelivery: false,
  });

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, wave] = await Promise.all([
        dataService.listBusinesses(),
        dataService.getFoundingWaveInfo(),
      ]);
      setBusinesses(list);
      setWaveInfo(wave);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load marketplace listings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBusinesses();
  }, [loadBusinesses]);

  const setQuery = (val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set('q', val);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const setCategory = (cat: string) => {
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('cat');
    else next.set('cat', cat);
    setSearchParams(next, { replace: true });
  };

  const toggleQuick = (key: keyof QuickFilters) => {
    setQuickFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeFilterCount =
    (query.trim() ? 1 : 0) +
    (selectedCategory !== 'All' ? 1 : 0) +
    Object.values(quickFilters).filter(Boolean).length;

  const clearAllFilters = () => {
    setSearchParams({}, { replace: true });
    setQuickFilters({
      openNow: false,
      under500: false,
      sameDay: false,
      hostelDelivery: false,
    });
  };

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    counts.set('All', businesses.length);
    for (const b of businesses) {
      counts.set(b.category, (counts.get(b.category) ?? 0) + 1);
    }
    return counts;
  }, [businesses]);

  const openCount = useMemo(
    () => businesses.filter((b) => b.status === 'open').length,
    [businesses],
  );

  const filteredBusinesses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const tokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

    const matches = businesses.filter((b) => {
      if (selectedCategory !== 'All' && b.category !== selectedCategory) return false;
      if (quickFilters.openNow && b.status !== 'open') return false;
      if (quickFilters.under500 && b.price_min > 500) return false;
      if (quickFilters.sameDay && !isInstantOrSameDay(b)) return false;
      if (
        quickFilters.hostelDelivery &&
        !b.fulfillment_modes.some((m) => m.toLowerCase().includes('hostel'))
      ) {
        return false;
      }

      if (tokens.length > 0) {
        const haystack = getSearchableItemsText(b);
        return tokens.every((tok) => haystack.includes(tok));
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'price_asc') {
        if (a.price_min !== b.price_min) return a.price_min - b.price_min;
        return STATUS_RANK[a.status] - STATUS_RANK[b.status];
      }
      if (sortBy === 'popular') {
        if (b.lead_clicks !== a.lead_clicks) return b.lead_clicks - a.lead_clicks;
        return STATUS_RANK[a.status] - STATUS_RANK[b.status];
      }
      // Active First (Default)
      const rankDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
      if (rankDiff !== 0) return rankDiff;
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return Date.parse(b.updated_at) - Date.parse(a.updated_at);
    });
  }, [businesses, query, selectedCategory, quickFilters, sortBy]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      {/* Compact Editorial Hero Strip */}
      <section className="relative overflow-hidden border-b border-[#1D1D23] bg-[#0B0B0E] bg-dot-grid-subtle">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[34rem] -translate-x-1/2 rounded-full bg-emerald-500/8 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#222228] bg-[#111114]/90 px-3 py-1 text-[11px] font-mono text-zinc-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>{openCount} open right now</span>
                <span className="text-zinc-600">·</span>
                <span className="text-zinc-400">{businesses.length} verified LUMS shops</span>
              </div>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-4xl">
                Student businesses across LUMS,{' '}
                <span className="text-zinc-400">one tap away.</span>
              </h1>
              <p className="mt-2 text-sm text-[#A1A1AA] sm:text-[15px]">
                Hoodies, late-night brownies, Turnitin reports, hostel printing & tutoring.
                Browse freely and message sellers directly on WhatsApp or Instagram.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              {waveInfo && !waveInfo.requiresPaymentNow && waveInfo.freeSlotsRemaining > 0 ? (
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/15"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>
                    <strong>Founding Wave:</strong> {waveInfo.freeSlotsRemaining} free seller slots
                    left →
                  </span>
                </Link>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <span>Run a side hustle at LUMS?</span>
                  <Link
                    to="/auth"
                    className="font-semibold text-[#F4F4F5] underline decoration-zinc-600 underline-offset-4 hover:decoration-emerald-400"
                  >
                    Create a storefront →
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Search Bar */}
          <div className="mt-5 md:hidden relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hoodies, brownies, Turnitin, printing..."
              aria-label="Search campus businesses"
              className="h-11 w-full rounded-xl border border-[#222228] bg-[#18181C] pl-10 pr-9 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Explore Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 sm:px-6 sm:pt-7">
        {/* Category Pills Horizontal Rail */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {(['All', ...BUSINESS_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            const count = categoryCounts.get(cat) ?? 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs sm:text-[13px] font-medium transition-all ${
                  active
                    ? 'border-white bg-white text-[#09090B]'
                    : 'border-[#222228] bg-[#111114] text-zinc-300 hover:border-[#34343D] hover:text-white'
                }`}
              >
                <span>{cat}</span>
                {count > 0 && (
                  <span
                    className={`font-mono text-[10px] ${
                      active ? 'text-zinc-600' : 'text-zinc-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Quick Filters + Sort + Mobile Column Toggle */}
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleQuick('openNow')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                quickFilters.openNow
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#222228] bg-[#111114] text-zinc-400 hover:border-[#34343D] hover:text-zinc-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  quickFilters.openNow ? 'bg-emerald-400' : 'bg-zinc-500'
                }`}
              />
              <span>Open Now</span>
            </button>

            <button
              type="button"
              onClick={() => toggleQuick('under500')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                quickFilters.under500
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#222228] bg-[#111114] text-zinc-400 hover:border-[#34343D] hover:text-zinc-200'
              }`}
            >
              <Tag className="h-3 w-3" />
              <span>Under Rs. 500</span>
            </button>

            <button
              type="button"
              onClick={() => toggleQuick('sameDay')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                quickFilters.sameDay
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#222228] bg-[#111114] text-zinc-400 hover:border-[#34343D] hover:text-zinc-200'
              }`}
            >
              <Zap className="h-3 w-3" />
              <span>Instant / Same-Day</span>
            </button>

            <button
              type="button"
              onClick={() => toggleQuick('hostelDelivery')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                quickFilters.hostelDelivery
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#222228] bg-[#111114] text-zinc-400 hover:border-[#34343D] hover:text-zinc-200'
              }`}
            >
              <MapPin className="h-3 w-3" />
              <span>Hostel Delivery</span>
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs text-zinc-400 hover:text-white"
              >
                <X className="h-3 w-3" />
                <span>Clear ({activeFilterCount})</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            {/* Result Count */}
            <span className="font-mono text-[11px] text-zinc-500">
              {filteredBusinesses.length}{' '}
              {filteredBusinesses.length === 1 ? 'listing' : 'listings'}
            </span>

            <div className="flex items-center gap-2">
              {/* Sort Select */}
              <div className="relative inline-flex items-center">
                <ArrowDownUp className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-500" />
                <select
                  aria-label="Sort businesses"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-8 appearance-none rounded-xl border border-[#222228] bg-[#111114] pl-8 pr-7 text-xs font-medium text-zinc-200 focus:border-[#34343D] focus:outline-none"
                >
                  <option value="active" className="bg-[#111114] text-[#F4F4F5]">
                    Active First
                  </option>
                  <option value="price_asc" className="bg-[#111114] text-[#F4F4F5]">
                    Price: Low to High
                  </option>
                  <option value="popular" className="bg-[#111114] text-[#F4F4F5]">
                    Most Popular
                  </option>
                </select>
              </div>

              {/* Mobile 2-col / 1-col toggle */}
              <div className="inline-flex sm:hidden rounded-xl border border-[#222228] bg-[#111114] p-0.5">
                <button
                  type="button"
                  onClick={() => setMobileCols(2)}
                  aria-label="2-column grid"
                  className={`rounded-lg p-1.5 transition-colors ${
                    mobileCols === 2 ? 'bg-[#222228] text-white' : 'text-zinc-500'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileCols(1)}
                  aria-label="1-column list"
                  className={`rounded-lg p-1.5 transition-colors ${
                    mobileCols === 1 ? 'bg-[#222228] text-white' : 'text-zinc-500'
                  }`}
                >
                  <Rows2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mt-6 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {/* Loading Skeleton Grid */}
        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-[#222228] bg-[#111114] animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#18181C]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 w-2/3 rounded bg-[#1F1F25]" />
                  <div className="h-3 w-full rounded bg-[#18181C]" />
                  <div className="h-3 w-1/2 rounded bg-[#18181C]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredBusinesses.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="No matching campus businesses"
              description={
                query.trim()
                  ? `We couldn't find anything matching "${query.trim()}" with your active filters.`
                  : 'Try toggling off a quick filter or switching categories.'
              }
              action={
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
                >
                  Reset Filters
                </button>
              }
            />
          </div>
        ) : (
          <div
            className={`mt-6 grid gap-3 sm:gap-5 ${
              mobileCols === 2 ? 'grid-cols-2' : 'grid-cols-1'
            } sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4`}
          >
            {filteredBusinesses.map((business) => (
              <BusinessCard
                key={business.id}
                business={business}
                compact={mobileCols === 2}
              />
            ))}
          </div>
        )}

        {/* Quick Search Hints Footer Strip */}
        {!loading && businesses.length > 0 && !query && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Popular campus searches:
            </span>
            {['Turnitin', 'brownie', 'hoodie', 'printing', 'MATH 101', 'cold brew'].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="rounded-lg border border-[#222228] bg-[#111114] px-2.5 py-1 font-mono text-[11px] text-zinc-400 transition-colors hover:border-[#34343D] hover:text-zinc-200"
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </main>

      <Footer onDemoReset={() => void loadBusinesses()} />
    </div>
  );
}
