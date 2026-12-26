import { useEffect, useState, type FormEvent } from 'react';
import { Flag, X } from 'lucide-react';
import { dataService } from '../../lib/dataService';
import type { ReportReason } from '../../types/marketplace';
import { useToast } from '../../context/ToastContext';

interface ReportModalProps {
  businessId: string;
  businessName: string;
  open: boolean;
  onClose: () => void;
}

const REASONS: { value: ReportReason; label: string; hint: string }[] = [
  {
    value: 'inactive_or_closed',
    label: 'Inactive or no longer taking orders',
    hint: 'Seller stopped replying or graduated',
  },
  {
    value: 'wrong_contact',
    label: 'Broken WhatsApp or Instagram link',
    hint: 'Number or handle doesn’t work',
  },
  {
    value: 'spam_or_fake',
    label: 'Spam, duplicate, or misleading',
    hint: 'Not a genuine LUMS student business',
  },
  {
    value: 'policy_violation',
    label: 'Inappropriate or prohibited content',
    hint: 'Violates campus community guidelines',
  },
];

export function ReportModal({ businessId, businessName, open, onClose }: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>('inactive_or_closed');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await dataService.submitReport(businessId, reason, note);
      showToast('Report submitted. Thanks for keeping LUMS Marketplace accurate.');
      setNote('');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not submit report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#222228] bg-[#111114] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#222228] bg-[#18181C] text-zinc-300">
              <Flag className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#F4F4F5]">Report listing</h3>
              <p className="text-xs text-zinc-400">{businessName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-zinc-500 hover:bg-[#18181C] hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="space-y-2">
            {REASONS.map((item) => (
              <label
                key={item.value}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                  reason === item.value
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-[#222228] bg-[#18181C]/60 hover:border-[#34343D]'
                }`}
              >
                <input
                  type="radio"
                  name="report-reason"
                  value={item.value}
                  checked={reason === item.value}
                  onChange={() => setReason(item.value)}
                  className="mt-0.5 accent-emerald-500"
                />
                <div>
                  <p className="text-xs font-medium text-[#F4F4F5]">{item.label}</p>
                  <p className="text-[11px] text-zinc-400">{item.hint}</p>
                </div>
              </label>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Optional details
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything helpful for moderators..."
              className="w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 py-2 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#222228] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-[#18181C]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-zinc-200 disabled:opacity-50"
            >
              {submitting ? 'Sending...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
