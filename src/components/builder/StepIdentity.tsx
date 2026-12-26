import { Coffee, Package, Sparkles } from 'lucide-react';
import { BUSINESS_CATEGORIES, type BusinessArchetype } from '../../types/marketplace';
import { slugify } from '../../lib/slug';
import type { BuilderFormState } from './builderTypes';

interface StepIdentityProps {
  form: BuilderFormState;
  updateForm: (patch: Partial<BuilderFormState>) => void;
}

const ARCHETYPES: {
  value: BusinessArchetype;
  title: string;
  examples: string;
  defaultCategory: string;
  Icon: typeof Package;
}[] = [
  {
    value: 'goods',
    title: 'Physical Goods',
    examples: 'Hoodies, apparel, thrift, merch, electronics, accessories',
    defaultCategory: 'Apparel',
    Icon: Package,
  },
  {
    value: 'food',
    title: 'Food & Snacks',
    examples: 'Brownies, homemade meals, cold brew, late-night hostel snacks',
    defaultCategory: 'Food & Snacks',
    Icon: Coffee,
  },
  {
    value: 'service',
    title: 'On-Demand Service',
    examples: 'Turnitin checks, printing & binding, tutoring, design, editing',
    defaultCategory: 'Printing & Docs',
    Icon: Sparkles,
  },
];

export function StepIdentity({ form, updateForm }: StepIdentityProps) {
  const handleArchetypeSelect = (arch: BusinessArchetype, defaultCat: string) => {
    if (arch === form.archetype) return;
    const patch: Partial<BuilderFormState> = { archetype: arch, category: defaultCat };
    if (
      arch === 'service' &&
      form.fulfillment_modes.length === 1 &&
      form.fulfillment_modes[0] === 'PDC Meetup'
    ) {
      patch.fulfillment_modes = ['Digital Delivery'];
    }
    updateForm(patch);
  };

  const handleNameChange = (name: string) => {
    const patch: Partial<BuilderFormState> = { name };
    if (!form.slugTouched) {
      patch.slug = slugify(name);
    }
    updateForm(patch);
  };

  return (
    <div className="space-y-6">
      {/* Archetype Picker */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 font-mono mb-3">
          1. What kind of business is this?
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {ARCHETYPES.map(({ value, title, examples, defaultCategory, Icon }) => {
            const selected = form.archetype === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => handleArchetypeSelect(value, defaultCategory)}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                  selected
                    ? 'border-emerald-500/60 bg-emerald-500/10 ring-1 ring-emerald-500/30'
                    : 'border-[#222228] bg-[#18181C]/60 hover:border-[#34343D] hover:bg-[#18181C]'
                }`}
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                    selected
                      ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                      : 'border-[#26262E] bg-[#111114] text-zinc-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#F4F4F5]">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{examples}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Pills */}
      <div>
        <label className="block text-xs font-medium text-zinc-300 mb-2">
          Category <span className="text-rose-400">*</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {BUSINESS_CATEGORIES.map((cat) => {
            const active = form.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => updateForm({ category: cat })}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-white bg-white text-[#09090B]'
                    : 'border-[#222228] bg-[#18181C] text-zinc-300 hover:border-[#34343D]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Business Name & Auto Slug */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="biz-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Business Name <span className="text-rose-400">*</span>
          </label>
          <input
            id="biz-name"
            type="text"
            required
            maxLength={60}
            value={form.name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder={
              form.archetype === 'food'
                ? 'e.g. Midnight Crumb'
                : form.archetype === 'service'
                  ? 'e.g. QuickCheck Turnitin'
                  : 'e.g. Nocturne Threads'
            }
            className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="biz-slug" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Storefront URL Slug
          </label>
          <div className="flex h-10 items-center overflow-hidden rounded-xl border border-[#222228] bg-[#18181C] focus-within:border-[#34343D]">
            <span className="border-r border-[#222228] bg-[#111114] px-2.5 font-mono text-[11px] text-zinc-500">
              /b/
            </span>
            <input
              id="biz-slug"
              type="text"
              value={form.slug}
              onChange={(e) =>
                updateForm({ slug: slugify(e.target.value), slugTouched: true })
              }
              placeholder="your-business-name"
              className="h-full w-full bg-transparent px-2.5 font-mono text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Tagline */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="biz-tagline" className="text-xs font-medium text-zinc-300">
            1-Line Tagline <span className="text-rose-400">*</span>
          </label>
          <span className="font-mono text-[11px] text-zinc-500">
            {form.tagline.length}/110
          </span>
        </div>
        <input
          id="biz-tagline"
          type="text"
          required
          maxLength={110}
          value={form.tagline}
          onChange={(e) => updateForm({ tagline: e.target.value })}
          placeholder={
            form.archetype === 'service'
              ? 'e.g. Official non-repository Turnitin Similarity + AI reports in 15 mins'
              : form.archetype === 'food'
                ? 'e.g. Warm fudgy brownies & brookies delivered to M/F hostels'
                : 'e.g. Heavyweight 400gsm oversized hoodies with tonal embroidery'
          }
          className="h-10 w-full rounded-xl border border-[#222228] bg-[#18181C] px-3.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
        />
      </div>

      {/* Longer Description */}
      <div>
        <label htmlFor="biz-desc" className="block text-xs font-medium text-zinc-300 mb-1.5">
          Full Description <span className="text-zinc-500">(optional)</span>
        </label>
        <textarea
          id="biz-desc"
          rows={3}
          maxLength={600}
          value={form.description}
          onChange={(e) => updateForm({ description: e.target.value })}
          placeholder="Tell LUMS students what makes your product or service great, how pickup/delivery works, or bundle deals..."
          className="w-full rounded-xl border border-[#222228] bg-[#18181C] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#34343D] focus:outline-none"
        />
      </div>
    </div>
  );
}
