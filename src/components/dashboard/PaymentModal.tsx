import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ImagePlus,
  MessageCircle,
  ShieldCheck,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { dataService } from '../../lib/dataService';
import { validatePakistaniWhatsApp } from '../../lib/whatsapp';
import type { AppSettings, Business } from '../../types/marketplace';

interface PaymentModalProps {
  business: Business | null;
  settings: AppSettings;
  onClose: () => void;
  onSubmitted: (updated: Business) => void;
}

export function PaymentModal({
  business,
  settings,
  onClose,
  onSubmitted,
}: PaymentModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [proofPath, setProofPath] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [reference, setReference] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!business) return;
    setProofPath(business.payment_proof_path ?? '');
    setReference(business.payment_reference ?? '');
    setPreviewUrl(null);
    setError(null);

    if (business.payment_proof_path) {
      void dataService
        .getPaymentProofSignedUrl(business.payment_proof_path)
        .then((url) => setPreviewUrl(url));
    }
  }, [business]);

  useEffect(() => {
    if (!business) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [business, onClose]);

  if (!business) return null;

  const feeAmount = business.payment_amount_pkr || settings.listing_fee_pkr || 100;

  const copyValue = async (label: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(label);
      showToast(`Copied ${label}`);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      showToast(val, 'info');
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a JPG, PNG, or WebP screenshot of your transfer receipt.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const localObjUrl = URL.createObjectURL(file);
      setPreviewUrl(localObjUrl);
      const uploadedPath = await dataService.uploadPaymentProof(user.id, file);
      setProofPath(uploadedPath);
      showToast('Payment screenshot uploaded!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Screenshot upload failed.');
      setPreviewUrl(null);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!proofPath.trim() && !reference.trim()) {
      setError('Please upload your payment screenshot or enter your transaction ID / sender name.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await dataService.submitPaymentProof(business.id, {
        payment_proof_path: proofPath || null,
        payment_reference: reference.trim() || null,
      });
      showToast('Payment proof submitted! Your listing will go live right after admin approval.');
      onSubmitted(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit payment proof.');
    } finally {
      setSubmitting(false);
    }
  };

  const adminWaNormalized = settings.admin_whatsapp
    ? validatePakistaniWhatsApp(settings.admin_whatsapp).normalized
    : null;
  const adminWaUrl = adminWaNormalized
    ? `https://wa.me/${adminWaNormalized}?text=${encodeURIComponent(
        `Salam! I just submitted the Rs. ${feeAmount} listing payment for "${business.name}" (${business.slug}) on LUMS Marketplace.`,
      )}`
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-lg rounded-2xl border border-[#222228] bg-[#111114] p-5 sm:p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#F4F4F5]">
                Activate "{business.name}"
              </h2>
              <p className="text-xs text-zinc-400">
                One-time listing fee · Verified manually within ~15 mins
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="rounded-lg p-1 text-zinc-500 hover:bg-[#18181C] hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step 1: Transfer Instructions */}
        <div className="mt-4 rounded-2xl border border-[#222228] bg-[#0D0D10] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Step 1 · Transfer Amount
            </span>
            <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-sm font-bold text-emerald-300">
              Rs. {feeAmount.toLocaleString('en-PK')}
            </span>
          </div>

          <div className="space-y-2 border-t border-[#1D1D23] pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">Method</span>
              <span className="font-medium text-zinc-200">{settings.payment_provider}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">Account Title</span>
              <span className="font-medium text-zinc-200">{settings.payment_account_title}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">Account / Number</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-semibold text-[#F4F4F5]">
                  {settings.payment_account_number}
                </span>
                <button
                  type="button"
                  onClick={() => void copyValue('account number', settings.payment_account_number)}
                  className="rounded-md border border-[#26262E] bg-[#18181C] p-1 text-zinc-300 hover:text-white"
                  aria-label="Copy account number"
                >
                  {copiedField === 'account number' ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>
            {settings.payment_iban && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-500">Raast IBAN</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] text-zinc-200 truncate max-w-[200px]">
                    {settings.payment_iban}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyValue('IBAN', settings.payment_iban!)}
                    className="rounded-md border border-[#26262E] bg-[#18181C] p-1 text-zinc-300 hover:text-white"
                    aria-label="Copy IBAN"
                  >
                    {copiedField === 'IBAN' ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Upload Receipt */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Step 2 · Upload Transfer Screenshot
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#2C2C35] bg-[#18181C] px-3.5 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:bg-[#202028]">
                <ImagePlus className="h-4 w-4 text-emerald-400" />
                <span>
                  {uploading
                    ? 'Uploading screenshot...'
                    : proofPath
                      ? 'Replace Screenshot'
                      : 'Upload Screenshot'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleFileChange(e)}
                  disabled={uploading}
                  className="hidden"
                />
              </label>

              {proofPath && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Stored privately for admin review
                </span>
              )}
            </div>

            {previewUrl && (
              <div className="relative mt-2 h-36 w-full overflow-hidden rounded-xl border border-[#222228] bg-[#09090B]">
                <img
                  src={previewUrl}
                  alt="Uploaded transfer receipt preview"
                  className="h-full w-full object-contain"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="payment-ref" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Transaction ID or Sender Account Name{' '}
              <span className="text-zinc-500">(helpful for fast verification)</span>
            </label>
            <input
              id="payment-ref"
              type="text"
              value={reference}
              onChange={(e) => {
                setReference(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. SadaPay from Ali Hassan · Ref #482910"
              className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 text-xs sm:text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting || uploading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-[#052E1E] transition-colors hover:bg-[#14C98D] disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              <span>{submitting ? 'Submitting...' : 'Submit Payment for Approval'}</span>
            </button>

            {adminWaUrl && (
              <a
                href={adminWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#26262E] bg-[#18181C] px-4 py-2 text-xs font-medium text-zinc-300 hover:border-[#34343D] hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                <span>Optional: Ping Admin on WhatsApp for Faster Approval</span>
              </a>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
