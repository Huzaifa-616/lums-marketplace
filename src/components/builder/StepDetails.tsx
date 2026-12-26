import { useState, type ChangeEvent } from 'react';
import { ImagePlus, Link as LinkIcon, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { COMMON_SIZES, DIETARY_TAG_OPTIONS } from '../../types/marketplace';
import { dataService } from '../../lib/dataService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ServiceCoverArt } from '../cards/ServiceCoverArt';
import { StatusBadge } from '../ui/StatusBadge';
import type { BuilderFormState } from './builderTypes';

interface StepDetailsProps {
  form: BuilderFormState;
  updateForm: (patch: Partial<BuilderFormState>) => void;
}

export function StepDetails({ form, updateForm }: StepDetailsProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [previewImgFailed, setPreviewImgFailed] = useState(false);

  const handlePriceMinChange = (raw: string) => {
    const numeric = raw.replace(/[^\d]/g, '');
    const patch: Partial<BuilderFormState> = { price_min: numeric };
    if (!form.priceLabelTouched && numeric) {
      const formatted = Number(numeric).toLocaleString('en-PK');
      patch.price_label =
        form.archetype === 'service' ? `Rs. ${formatted}` : `From Rs. ${formatted}`;
    }
    updateForm(patch);
  };

  const toggleSize = (size: string) => {
    const exists = form.sizes.includes(size);
    updateForm({
      sizes: exists ? form.sizes.filter((s) => s !== size) : [...form.sizes, size],
    });
  };

  const toggleDietary = (tag: string) => {
    const exists = form.dietary_tags.includes(tag);
    updateForm({
      dietary_tags: exists
        ? form.dietary_tags.filter((t) => t !== tag)
        : [...form.dietary_tags, tag],
    });
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, or WebP).', 'error');
      return;
    }
    const existingGallery = Array.from(
      new Set([form.cover_image_url, ...form.gallery_urls].map((u) => u.trim()).filter(Boolean)),
    );
    if (existingGallery.length >= 4) {
      showToast('Maximum 4 photos per storefront. Remove one to add another.', 'info');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const url = await dataService.uploadBusinessImage(user.id, file);
      setPreviewImgFailed(false);
      const nextGallery = [...existingGallery, url];
      updateForm({
        cover_image_url: form.cover_image_url.trim() ? form.cover_image_url : url,
        gallery_urls: nextGallery,
      });
      showToast(
        form.cover_image_url.trim()
          ? 'Added gallery photo!'
          : 'Cover photo compressed and ready!',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removeGalleryPhoto = (urlToRemove: string) => {
    const remaining = Array.from(
      new Set([form.cover_image_url, ...form.gallery_urls].map((u) => u.trim()).filter(Boolean)),
    ).filter((u) => u !== urlToRemove);
    updateForm({
      cover_image_url: remaining[0] ?? '',
      gallery_urls: remaining,
    });
  };

  const showCoverPhoto = Boolean(form.cover_image_url.trim()) && !previewImgFailed;

  return (
    <div className="space-y-6">
      {/* Pricing Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="price-min" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Starting Price (PKR number) <span className="text-rose-400">*</span>
          </label>
          <div className="flex h-10 items-center overflow-hidden rounded-xl border border-[#222228] bg-[#18181C] focus-within:border-[#34343D]">
            <span className="border-r border-[#222228] bg-[#111114] px-3 font-mono text-xs text-zinc-400">
              Rs.
            </span>
            <input
              id="price-min"
              type="text"
              inputMode="numeric"
              value={form.price_min}
              onChange={(e) => handlePriceMinChange(e.target.value)}
              placeholder="250"
              className="h-full w-full bg-transparent px-3 font-mono text-sm text-[#F4F4F5] placeholder:text-zinc-600 focus:outline-none"
            />
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            Used for “Under Rs. 500” filter and price sorting.
          </p>
        </div>

        <div>
          <label htmlFor="price-label" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Display Price Label <span className="text-rose-400">*</span>
          </label>
          <input
            id="price-label"
            type="text"
            value={form.price_label}
            onChange={(e) =>
              updateForm({ price_label: e.target.value, priceLabelTouched: true })
            }
            placeholder={
              form.archetype === 'service'
                ? 'e.g. Rs. 250/report or Rs. 15/page'
                : 'e.g. From Rs. 350 or Rs. 3,200'
            }
            className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3.5 font-mono text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
          />
        </div>
      </div>

      {/* ARCHETYPE-SPECIFIC SECTION */}
      {form.archetype === 'goods' && (
        <div className="space-y-5 rounded-2xl border border-[#222228] bg-[#0D0D10] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-2">
                Inventory Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['In Stock', 'Pre-Order'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateForm({ stock_status: mode })}
                    className={`rounded-xl border py-2 text-xs font-medium transition-colors ${
                      form.stock_status === mode
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                        : 'border-[#222228] bg-[#18181C] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-2">
                Available Sizes <span className="text-zinc-500">(optional)</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_SIZES.map((size) => {
                  const active = form.sizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => toggleSize(size)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors ${
                        active
                          ? 'border-white bg-white text-[#09090B] font-semibold'
                          : 'border-[#222228] bg-[#18181C] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Catalog Row Builder */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200">
                Catalog Items <span className="font-normal text-zinc-500">(searchable by buyers)</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  updateForm({
                    catalog_items: [...form.catalog_items, { name: '', price: '', note: '' }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A32] bg-[#18181C] px-2.5 py-1 text-xs font-medium text-emerald-300 hover:border-emerald-500/40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>
            <div className="space-y-2.5">
              {form.catalog_items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12 rounded-xl border border-[#1E1E24] bg-[#111114] p-2.5"
                >
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => {
                      const next = [...form.catalog_items];
                      next[idx] = { ...next[idx], name: e.target.value };
                      updateForm({ catalog_items: next });
                    }}
                    placeholder="Item name (e.g. 400gsm Black Hoodie)"
                    className="sm:col-span-5 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={item.price}
                    onChange={(e) => {
                      const next = [...form.catalog_items];
                      next[idx] = { ...next[idx], price: e.target.value };
                      updateForm({ catalog_items: next });
                    }}
                    placeholder="Rs. 3,200"
                    className="sm:col-span-3 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 font-mono text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={item.note ?? ''}
                    onChange={(e) => {
                      const next = [...form.catalog_items];
                      next[idx] = { ...next[idx], note: e.target.value };
                      updateForm({ catalog_items: next });
                    }}
                    placeholder="Note (fabric, fit)"
                    className="sm:col-span-3 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Remove row"
                    disabled={form.catalog_items.length <= 1}
                    onClick={() =>
                      updateForm({
                        catalog_items: form.catalog_items.filter((_, i) => i !== idx),
                      })
                    }
                    className="sm:col-span-1 flex h-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {form.archetype === 'food' && (
        <div className="space-y-5 rounded-2xl border border-[#222228] bg-[#0D0D10] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cutoff-time" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Order Cutoff Time <span className="text-zinc-500">(optional)</span>
              </label>
              <input
                id="cutoff-time"
                type="text"
                value={form.cutoff_time}
                onChange={(e) => updateForm({ cutoff_time: e.target.value })}
                placeholder="e.g. Order before 9:30 PM for hostel delivery"
                className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 text-xs sm:text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-2">
                Dietary / Prep Tags
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DIETARY_TAG_OPTIONS.map((tag) => {
                  const active = form.dietary_tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleDietary(tag)}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                        active
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-[#222228] bg-[#18181C] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Menu Builder */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200">
                Menu Items <span className="font-normal text-zinc-500">(searchable by buyers)</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  updateForm({
                    menu_items: [...form.menu_items, { name: '', price: '', note: '' }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A32] bg-[#18181C] px-2.5 py-1 text-xs font-medium text-emerald-300 hover:border-emerald-500/40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Menu Item
              </button>
            </div>
            <div className="space-y-2.5">
              {form.menu_items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12 rounded-xl border border-[#1E1E24] bg-[#111114] p-2.5"
                >
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => {
                      const next = [...form.menu_items];
                      next[idx] = { ...next[idx], name: e.target.value };
                      updateForm({ menu_items: next });
                    }}
                    placeholder="Dish / Snack (e.g. Fudge Brownie)"
                    className="sm:col-span-5 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={item.price}
                    onChange={(e) => {
                      const next = [...form.menu_items];
                      next[idx] = { ...next[idx], price: e.target.value };
                      updateForm({ menu_items: next });
                    }}
                    placeholder="Rs. 350"
                    className="sm:col-span-3 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 font-mono text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={item.note ?? ''}
                    onChange={(e) => {
                      const next = [...form.menu_items];
                      next[idx] = { ...next[idx], note: e.target.value };
                      updateForm({ menu_items: next });
                    }}
                    placeholder="Portion / spice note"
                    className="sm:col-span-3 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Remove menu row"
                    disabled={form.menu_items.length <= 1}
                    onClick={() =>
                      updateForm({
                        menu_items: form.menu_items.filter((_, i) => i !== idx),
                      })
                    }
                    className="sm:col-span-1 flex h-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {form.archetype === 'service' && (
        <div className="space-y-5 rounded-2xl border border-[#222228] bg-[#0D0D10] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="rate-unit" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Pricing Unit
              </label>
              <input
                id="rate-unit"
                type="text"
                value={form.rate_unit}
                onChange={(e) => updateForm({ rate_unit: e.target.value })}
                placeholder="per report / page / hr"
                className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 text-xs sm:text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="service-turnaround" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Turnaround Badge
              </label>
              <input
                id="service-turnaround"
                type="text"
                value={form.turnaround_time}
                onChange={(e) => updateForm({ turnaround_time: e.target.value })}
                placeholder="e.g. 15 MIN / Same Day"
                className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3 font-mono text-xs sm:text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Delivery Mode
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#222228] bg-[#111114] p-1">
                {(['Digital', 'Campus Pickup', 'Both'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateForm({ delivery_mode: mode })}
                    className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                      form.delivery_mode === mode
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {mode === 'Campus Pickup' ? 'Campus' : mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Rate Card Builder */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200">
                Service Rate Card <span className="font-normal text-zinc-500">(searchable by buyers)</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  updateForm({
                    rate_card: [...form.rate_card, { service: '', price: '', turnaround: '' }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A32] bg-[#18181C] px-2.5 py-1 text-xs font-medium text-emerald-300 hover:border-emerald-500/40"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Rate Row
              </button>
            </div>
            <div className="space-y-2.5">
              {form.rate_card.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-12 rounded-xl border border-[#1E1E24] bg-[#111114] p-2.5"
                >
                  <input
                    type="text"
                    value={row.service}
                    onChange={(e) => {
                      const next = [...form.rate_card];
                      next[idx] = { ...next[idx], service: e.target.value };
                      updateForm({ rate_card: next });
                    }}
                    placeholder="Service (e.g. Turnitin Similarity + AI Check)"
                    className="sm:col-span-5 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={row.price}
                    onChange={(e) => {
                      const next = [...form.rate_card];
                      next[idx] = { ...next[idx], price: e.target.value };
                      updateForm({ rate_card: next });
                    }}
                    placeholder="Rs. 250"
                    className="sm:col-span-3 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 font-mono text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={row.turnaround ?? ''}
                    onChange={(e) => {
                      const next = [...form.rate_card];
                      next[idx] = { ...next[idx], turnaround: e.target.value };
                      updateForm({ rate_card: next });
                    }}
                    placeholder="15 mins"
                    className="sm:col-span-3 h-9 rounded-lg border border-[#222228] bg-[#18181C] px-2.5 font-mono text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Remove rate row"
                    disabled={form.rate_card.length <= 1}
                    onClick={() =>
                      updateForm({
                        rate_card: form.rate_card.filter((_, i) => i !== idx),
                      })
                    }
                    className="sm:col-span-1 flex h-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cover Image Upload / URL + Live Carbon Card Preview */}
      <div className="grid grid-cols-1 gap-5 rounded-2xl border border-[#222228] bg-[#0D0D10] p-4 sm:grid-cols-12 sm:p-5">
        <div className="sm:col-span-7 space-y-3.5">
          <div>
            <h3 className="text-xs font-semibold text-zinc-200">
              Cover Visual <span className="font-normal text-zinc-500">(optional for services)</span>
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Upload a photo or paste a URL. Leave blank to use an auto-generated Carbon Minimal
              typographic card — ideal for printing, Turnitin, or tutoring.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#2C2C35] bg-[#18181C] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#3D3D4A] hover:bg-[#202027]">
              <ImagePlus className="h-4 w-4 text-emerald-400" />
              <span>
                {uploading
                  ? 'Compressing...'
                  : form.cover_image_url
                    ? 'Add Gallery Photo'
                    : 'Upload Photo'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleImageFileChange(e)}
                disabled={uploading}
                className="hidden"
              />
            </label>

            {form.cover_image_url && (
              <button
                type="button"
                onClick={() => updateForm({ cover_image_url: '', gallery_urls: [] })}
                className="inline-flex items-center gap-1 rounded-xl border border-[#222228] px-3 py-2 text-xs text-zinc-400 hover:border-rose-500/30 hover:text-rose-300"
              >
                <X className="h-3.5 w-3.5" />
                Use Typographic Card Instead
              </button>
            )}
          </div>

          <div className="relative">
            <LinkIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={form.cover_image_url.startsWith('data:') ? '' : form.cover_image_url}
              onChange={(e) => {
                setPreviewImgFailed(false);
                const val = e.target.value;
                const extra = form.gallery_urls.filter((u) => u !== form.cover_image_url);
                updateForm({
                  cover_image_url: val,
                  gallery_urls: val.trim() ? [val.trim(), ...extra] : extra,
                });
              }}
              placeholder={
                form.cover_image_url.startsWith('data:')
                  ? 'Uploaded local image attached (compressed)'
                  : 'Or paste a cover image URL (https://...)'
              }
              className="h-9 w-full rounded-xl border border-[#222228] bg-[#18181C] pl-8 pr-3 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
            />
          </div>

          {/* Multi-photo strip if more than 1 photo */}
          {(() => {
            const allPhotos = Array.from(
              new Set(
                [form.cover_image_url, ...form.gallery_urls]
                  .map((u) => u.trim())
                  .filter(Boolean),
              ),
            );
            if (allPhotos.length === 0) return null;
            return (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {allPhotos.map((photoUrl, idx) => (
                  <div
                    key={`${photoUrl.slice(0, 32)}-${idx}`}
                    className={`group relative h-12 w-16 overflow-hidden rounded-lg border ${
                      photoUrl === form.cover_image_url
                        ? 'border-emerald-400'
                        : 'border-[#222228]'
                    }`}
                  >
                    <button
                      type="button"
                      title="Set as cover photo"
                      onClick={() => updateForm({ cover_image_url: photoUrl })}
                      className="h-full w-full"
                    >
                      <img
                        src={photoUrl}
                        alt={`Upload ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => removeGalleryPhoto(photoUrl)}
                      className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/80 text-zinc-200 hover:bg-rose-500"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>

        {/* Live 4:3 Preview */}
        <div className="sm:col-span-5">
          <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            <Sparkles className="h-3 w-3 text-emerald-400" />
            Live Feed Card Preview
          </p>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#222228] bg-[#111114]">
            {showCoverPhoto ? (
              <img
                src={form.cover_image_url}
                alt="Live cover preview"
                onError={() => setPreviewImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <ServiceCoverArt
                name={form.name || 'Your Business'}
                category={form.category}
                archetype={form.archetype}
                priceLabel={form.price_label || 'Rs. 250'}
                turnaroundTime={form.turnaround_time || null}
                detailsJson={{
                  rate_unit: form.rate_unit,
                  delivery_mode: form.delivery_mode,
                  rate_card: form.rate_card,
                }}
              />
            )}
            <div className="absolute top-2 left-2">
              <StatusBadge status={form.status} size="sm" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
