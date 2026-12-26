import { CheckCircle2, MapPin, MessageCircle, Shield } from 'lucide-react';
import { InstagramIcon } from '../ui/BrandIcons';
import { FULFILLMENT_OPTIONS } from '../../types/marketplace';
import {
  buildWhatsAppUrl,
  normalizeInstagramInput,
  validatePakistaniWhatsApp,
} from '../../lib/whatsapp';
import { StatusSegmentedSwitch } from '../ui/StatusBadge';
import type { BuilderFormState } from './builderTypes';

interface StepLogisticsProps {
  form: BuilderFormState;
  updateForm: (patch: Partial<BuilderFormState>) => void;
}

export function StepLogistics({ form, updateForm }: StepLogisticsProps) {
  const waValidation = validatePakistaniWhatsApp(form.whatsapp_input);
  const igNormalized = normalizeInstagramInput(form.instagram_input);
  const sampleWaUrl = waValidation.normalized
    ? buildWhatsAppUrl(waValidation.normalized, form.name || 'Your Business')
    : null;

  const toggleFulfillment = (mode: string) => {
    const exists = form.fulfillment_modes.includes(mode);
    updateForm({
      fulfillment_modes: exists
        ? form.fulfillment_modes.filter((m) => m !== mode)
        : [...form.fulfillment_modes, mode],
    });
  };

  return (
    <div className="space-y-6">
      {/* Status & Turnaround */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-zinc-300 mb-2">
            Initial Availability Status
          </label>
          <StatusSegmentedSwitch
            value={form.status}
            onChange={(status) => updateForm({ status })}
          />
          <p className="mt-1.5 text-[11px] text-zinc-500">
            You can switch this to Paused anytime in 1 tap from your dashboard.
          </p>
        </div>

        <div>
          <label htmlFor="turnaround-step3" className="block text-xs font-medium text-zinc-300 mb-2">
            Typical Turnaround / Response Time
          </label>
          <input
            id="turnaround-step3"
            type="text"
            value={form.turnaround_time}
            onChange={(e) => updateForm({ turnaround_time: e.target.value })}
            placeholder="e.g. 15 MIN, 45 mins, Same Day, 3–5 days"
            className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3.5 font-mono text-xs sm:text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
          />
        </div>
      </div>

      {/* Campus Fulfillment Multi-Select */}
      <div>
        <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-2.5">
          <MapPin className="h-3.5 w-3.5 text-emerald-400" />
          <span>Campus Fulfillment Modes</span>
        </label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {FULFILLMENT_OPTIONS.map((mode) => {
            const selected = form.fulfillment_modes.includes(mode);
            return (
              <button
                key={mode}
                type="button"
                onClick={() => toggleFulfillment(mode)}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition-all ${
                  selected
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
                    : 'border-[#222228] bg-[#18181C]/60 text-zinc-400 hover:border-[#34343D] hover:text-zinc-200'
                }`}
              >
                <span>{mode}</span>
                <span
                  className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                    selected
                      ? 'border-emerald-400 bg-emerald-400 text-[#052E1E]'
                      : 'border-zinc-600'
                  }`}
                >
                  {selected && <CheckCircle2 className="h-3 w-3" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reach-Out Channels (Privacy-first: WhatsApp, Instagram, or both) */}
      <div className="rounded-2xl border border-[#222228] bg-[#0D0D10] p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <h3 className="text-xs sm:text-sm font-semibold text-[#F4F4F5]">
              Direct Contact Channels
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Provide WhatsApp, Instagram, or both (at least one required). Prefer not to share
              your personal phone number? You can list with Instagram DMs only.
            </p>
          </div>
        </div>

        {/* WhatsApp Input */}
        <div>
          <label
            htmlFor="whatsapp-number"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-1.5"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
            <span>WhatsApp Number (Pakistan)</span>
          </label>
          <input
            id="whatsapp-number"
            type="tel"
            value={form.whatsapp_input}
            onChange={(e) => updateForm({ whatsapp_input: e.target.value })}
            placeholder="0300-1234567 or +923001234567"
            className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3.5 font-mono text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
          />

          {waValidation.error && (
            <p className="mt-1.5 text-xs text-rose-400">{waValidation.error}</p>
          )}

          {waValidation.normalized && (
            <div className="mt-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-medium text-emerald-300">
                  Normalized: {waValidation.display}
                </span>
                <span className="font-mono text-[11px] text-emerald-200/75">
                  wa.me/{waValidation.normalized}
                </span>
              </div>
              {sampleWaUrl && (
                <p className="text-[11px] text-zinc-300">
                  Pre-filled buyer message:{' '}
                  <span className="italic text-zinc-400">
                    “Salam! I found {form.name || 'Your Business'} on the LUMS Marketplace and
                    wanted to ask about your offerings.”
                  </span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Instagram Input */}
        <div>
          <label
            htmlFor="instagram-handle"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-1.5"
          >
            <InstagramIcon className="h-3.5 w-3.5 text-zinc-300" />
            <span>Instagram Handle or URL</span>
          </label>
          <input
            id="instagram-handle"
            type="text"
            value={form.instagram_input}
            onChange={(e) => updateForm({ instagram_input: e.target.value })}
            placeholder="@yourshop.lums or https://instagram.com/yourshop.lums"
            className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
          />
          {igNormalized.url && (
            <p className="mt-1.5 font-mono text-[11px] text-zinc-400">
              Links to <span className="text-zinc-200">{igNormalized.url}</span> ({igNormalized.handle})
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
