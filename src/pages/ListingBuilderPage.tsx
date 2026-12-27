import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Rocket, Sparkles, Store, Wallet } from 'lucide-react';
import {
  createInitialBuilderState,
  hydrateBuilderFromBusiness,
  type BuilderFormState,
} from '../components/builder/builderTypes';
import { StepIdentity } from '../components/builder/StepIdentity';
import { StepDetails } from '../components/builder/StepDetails';
import { StepLogistics } from '../components/builder/StepLogistics';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../lib/dataService';
import { normalizeInstagramInput, validatePakistaniWhatsApp } from '../lib/whatsapp';
import type { BusinessDetails, BusinessInput, FoundingWaveInfo } from '../types/marketplace';

const STEPS = [
  { id: 1, title: 'Identity & Type' },
  { id: 2, title: 'Pricing & Details' },
  { id: 3, title: 'Logistics & Reach-Out' },
] as const;

export function ListingBuilderPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditMode = Boolean(id);

  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<BuilderFormState>(createInitialBuilderState);
  const [waveInfo, setWaveInfo] = useState<FoundingWaveInfo | null>(null);
  const [ownedActiveCount, setOwnedActiveCount] = useState(0);
  const [loadingExisting, setLoadingExisting] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      dataService.getFoundingWaveInfo(),
      dataService.listBusinessesByOwner(user.id),
    ]).then(([wave, owned]) => {
      if (!active) return;
      setWaveInfo(wave);
      setOwnedActiveCount(owned.filter((b) => b.approval_status !== 'rejected').length);
    });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!id) {
      setForm(createInitialBuilderState());
      setStep(1);
      setStepError(null);
      setLoadingExisting(false);
      return;
    }
    let active = true;
    setLoadingExisting(true);
    setStep(1);
    setStepError(null);
    dataService
      .getBusinessById(id)
      .then((existing) => {
        if (!active) return;
        if (!existing) {
          showToast('Listing not found.', 'error');
          navigate('/dashboard', { replace: true });
          return;
        }
        if (user && existing.owner_id !== user.id && user.role !== 'admin') {
          showToast('You can only edit your own listings.', 'error');
          navigate('/dashboard', { replace: true });
          return;
        }
        setForm(hydrateBuilderFromBusiness(existing));
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });

    return () => {
      active = false;
    };
  }, [id, user, navigate, showToast]);

  if (!authLoading && !user) {
    return <Navigate to="/auth" replace />;
  }

  const atLimitForNew =
    !isEditMode &&
    user?.role !== 'admin' &&
    waveInfo !== null &&
    ownedActiveCount >= waveInfo.settings.max_listings_per_seller;

  const updateForm = (patch: Partial<BuilderFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    if (stepError) setStepError(null);
  };

  const validateStep = (targetStep: 1 | 2 | 3): string | null => {
    if (targetStep === 1) {
      if (!form.name.trim()) return 'Please enter your business name.';
      if (!form.tagline.trim()) return 'Please write a short 1-line tagline.';
      if (!form.category.trim()) return 'Please choose a category.';
    }
    if (targetStep === 2) {
      if (!form.price_min.trim() || Number.isNaN(Number(form.price_min))) {
        return 'Please enter a starting numeric price (e.g. 250).';
      }
      if (!form.price_label.trim()) {
        return 'Please enter a display price label (e.g. Rs. 250/report).';
      }
    }
    if (targetStep === 3) {
      const wa = validatePakistaniWhatsApp(form.whatsapp_input);
      if (form.whatsapp_input.trim() && wa.error) {
        return wa.error;
      }
      const ig = normalizeInstagramInput(form.instagram_input);
      if (!wa.normalized && !ig.url) {
        return 'Please enter at least one contact method (WhatsApp number or Instagram handle).';
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setStep((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublish = async () => {
    if (!user) return;
    for (const s of [1, 2, 3] as const) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setStepError(err);
        return;
      }
    }

    const wa = validatePakistaniWhatsApp(form.whatsapp_input);
    const ig = normalizeInstagramInput(form.instagram_input);

    let detailsJson: BusinessDetails;
    if (form.archetype === 'goods') {
      detailsJson = {
        stock_status: form.stock_status,
        sizes: form.sizes,
        catalog_items: form.catalog_items
          .filter((item) => item.name.trim() && item.price.trim())
          .map((item) => ({
            name: item.name.trim(),
            price: item.price.trim(),
            note: item.note?.trim() || undefined,
          })),
      };
    } else if (form.archetype === 'food') {
      detailsJson = {
        cutoff_time: form.cutoff_time.trim() || undefined,
        dietary_tags: form.dietary_tags,
        menu_items: form.menu_items
          .filter((item) => item.name.trim() && item.price.trim())
          .map((item) => ({
            name: item.name.trim(),
            price: item.price.trim(),
            note: item.note?.trim() || undefined,
          })),
      };
    } else {
      detailsJson = {
        rate_unit: form.rate_unit.trim() || 'per item',
        delivery_mode: form.delivery_mode,
        rate_card: form.rate_card
          .filter((row) => row.service.trim() && row.price.trim())
          .map((row) => ({
            service: row.service.trim(),
            price: row.price.trim(),
            turnaround: row.turnaround?.trim() || undefined,
          })),
      };
    }

    const coverUrl = form.cover_image_url.trim() || null;
    const cleanedGallery = Array.from(
      new Set([coverUrl, ...form.gallery_urls].map((u) => (u ?? '').trim()).filter(Boolean)),
    );
    const payload: BusinessInput = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      tagline: form.tagline.trim(),
      description: form.description.trim() || null,
      archetype: form.archetype,
      category: form.category,
      price_min: Number(form.price_min) || 0,
      price_label: form.price_label.trim(),
      status: form.status,
      turnaround_time: form.turnaround_time.trim() || null,
      fulfillment_modes:
        form.fulfillment_modes.length > 0 ? form.fulfillment_modes : ['PDC Meetup'],
      whatsapp_number: wa.normalized,
      instagram_url: ig.url,
      cover_image_url: coverUrl,
      gallery_urls: cleanedGallery,
      details_json: detailsJson,
    };

    setSubmitting(true);
    try {
      const saved =
        isEditMode && id
          ? await dataService.updateBusiness(id, payload)
          : await dataService.createBusiness(user, payload);

      if (saved.approval_status === 'pending_payment') {
        showToast(
          `Listing saved! Complete the Rs. ${saved.payment_amount_pkr} transfer to publish live.`,
          'info',
        );
        navigate(`/dashboard?pay=${saved.id}`, { replace: true });
        return;
      }

      showToast(
        isEditMode
          ? `Updated "${saved.name}" successfully!`
          : saved.is_founding
            ? `"${saved.name}" is now live on LUMS Marketplace (Free Founding Seller)!`
            : `"${saved.name}" is now live on LUMS Marketplace!`,
      );
      navigate(`/b/${saved.slug}`, { replace: true });
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Failed to save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingExisting) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 animate-pulse space-y-4">
        <div className="h-8 w-56 rounded bg-[#18181C]" />
        <div className="h-96 rounded-2xl bg-[#111114]" />
      </div>
    );
  }

  if (atLimitForNew && waveInfo) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-14">
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title={`Listing limit reached (${ownedActiveCount}/${waveInfo.settings.max_listings_per_seller})`}
          description={`To keep the campus directory spam-free, each @lums.edu.pk account can list up to ${waveInfo.settings.max_listings_per_seller} businesses. Edit or delete an existing shop from your dashboard to add a new one.`}
          action={
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Go to Dashboard
            </Link>
          }
        />
      </main>
    );
  }

  const willNeedPayment =
    !isEditMode && user?.role !== 'admin' && Boolean(waveInfo?.requiresPaymentNow);

  return (
    <main className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-10">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
        <span className="font-mono text-xs text-zinc-500">Step {step} of 3</span>
      </div>

      <div className="mt-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#F4F4F5] sm:text-3xl">
          {isEditMode ? `Edit ${form.name || 'Listing'}` : 'List Your Campus Business'}
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Your form adapts to whether you sell goods, food, or on-demand services.
        </p>
      </div>

      {/* Wave / Fee Callout on New Listing */}
      {!isEditMode && waveInfo && (
        <div className="mt-4">
          {willNeedPayment ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <Wallet className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                One-time listing fee:{' '}
                <strong className="font-mono">Rs. {waveInfo.settings.listing_fee_pkr}</strong> via{' '}
                {waveInfo.settings.payment_provider}. You’ll upload the transfer screenshot right
                after Step 3.
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                <strong>Free Founding Wave:</strong> Publish free right now (
                {waveInfo.freeSlotsRemaining > 0
                  ? `${waveInfo.freeSlotsRemaining} free slots remaining`
                  : 'free mode active'}
                ) — goes live immediately!
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3-Step Visual Stepper */}
      <nav aria-label="Listing progress" className="mt-6 grid grid-cols-3 gap-2">
        {STEPS.map((s) => {
          const isCurrent = step === s.id;
          const isCompleted = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step) {
                  setStep(s.id as 1 | 2 | 3);
                  setStepError(null);
                } else if (s.id > step) {
                  const err = validateStep(step);
                  if (!err) setStep(s.id as 1 | 2 | 3);
                  else setStepError(err);
                }
              }}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-all ${
                isCurrent
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-[#F4F4F5]'
                  : isCompleted
                    ? 'border-[#2A2A32] bg-[#141418] text-zinc-200 hover:border-[#34343D]'
                    : 'border-[#1E1E24] bg-[#111114] text-zinc-500'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                  isCurrent
                    ? 'bg-emerald-400 text-[#052E1E]'
                    : isCompleted
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-[#1D1D24] text-zinc-500'
                }`}
              >
                {isCompleted ? <Check className="h-3 w-3" /> : s.id}
              </span>
              <span className="truncate text-xs font-medium">{s.title}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Step Card */}
      <div className="mt-6 rounded-2xl border border-[#222228] bg-[#111114] p-5 sm:p-6">
        {step === 1 && <StepIdentity form={form} updateForm={updateForm} />}
        {step === 2 && <StepDetails form={form} updateForm={updateForm} />}
        {step === 3 && <StepLogistics form={form} updateForm={updateForm} />}

        {stepError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {stepError}
          </div>
        )}

        {/* Footer Navigation Buttons */}
        <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#1D1D23] pt-5">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3) : prev));
                setStepError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#26262E] bg-[#18181C] px-4 py-2.5 text-xs sm:text-sm font-medium text-zinc-200 hover:border-[#34343D]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>
          ) : (
            <Link
              to="/dashboard"
              className="rounded-xl border border-[#222228] px-4 py-2.5 text-xs sm:text-sm font-medium text-zinc-400 hover:text-zinc-200"
            >
              Cancel
            </Link>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#09090B] transition-colors hover:bg-zinc-200"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handlePublish()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#052E1E] shadow-lg shadow-emerald-500/20 transition-all hover:bg-[#14C98D] disabled:opacity-50"
            >
              {willNeedPayment ? <Wallet className="h-4 w-4" /> : <Rocket className="h-4 w-4" />}
              <span>
                {submitting
                  ? 'Saving...'
                  : isEditMode
                    ? 'Save Changes'
                    : willNeedPayment
                      ? `Save & Pay Rs. ${waveInfo?.settings.listing_fee_pkr ?? 100}`
                      : 'Publish Storefront Free'}
              </span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
