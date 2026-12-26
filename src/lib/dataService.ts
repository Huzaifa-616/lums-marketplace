import { createSeedBusinesses } from '../data/seedBusinesses';
import { compressImageToBlob, compressImageToDataUrl } from './imageUtils';
import { generateUniqueSlug } from './slug';
import { isSupabaseConfigured, supabase } from './supabase';
import type {
  Business,
  BusinessInput,
  BusinessStatus,
  ListingReport,
  ReportReason,
  SellerProfile,
} from '../types/marketplace';

const STORAGE_KEY_BUSINESSES = 'lums_marketplace_businesses_v1';
const STORAGE_KEY_REPORTS = 'lums_marketplace_reports_v1';

function readDemoBusinesses(): Business[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BUSINESSES);
    if (!raw) {
      const seeded = createSeedBusinesses();
      localStorage.setItem(STORAGE_KEY_BUSINESSES, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = createSeedBusinesses();
      localStorage.setItem(STORAGE_KEY_BUSINESSES, JSON.stringify(seeded));
      return seeded;
    }
    return parsed as Business[];
  } catch {
    return createSeedBusinesses();
  }
}

function writeDemoBusinesses(list: Business[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_BUSINESSES, JSON.stringify(list));
  } catch (err) {
    console.warn('Could not persist demo businesses to localStorage:', err);
    throw new Error(
      'Browser storage is full. Try using smaller images or an external image URL.',
    );
  }
}

function mapSupabaseBusiness(
  row: Record<string, unknown>,
  badgeMap?: Map<string, { full_name: string; is_verified: boolean }>,
): Business {
  const ownerId = String(row.owner_id ?? '');
  const badge = badgeMap?.get(ownerId);
  return {
    id: String(row.id),
    owner_id: ownerId,
    owner_name: badge?.full_name ?? 'LUMS Student',
    owner_verified: badge?.is_verified ?? true,
    slug: String(row.slug),
    name: String(row.name),
    tagline: String(row.tagline),
    description: (row.description as string | null) ?? null,
    archetype: row.archetype as Business['archetype'],
    category: String(row.category),
    price_min: Number(row.price_min ?? 0),
    price_label: String(row.price_label),
    status: row.status as BusinessStatus,
    turnaround_time: (row.turnaround_time as string | null) ?? null,
    fulfillment_modes: Array.isArray(row.fulfillment_modes)
      ? (row.fulfillment_modes as string[])
      : [],
    whatsapp_number: (row.whatsapp_number as string | null) ?? null,
    instagram_url: (row.instagram_url as string | null) ?? null,
    cover_image_url: (row.cover_image_url as string | null) ?? null,
    gallery_urls: Array.isArray(row.gallery_urls) ? (row.gallery_urls as string[]) : [],
    details_json: (row.details_json as Business['details_json']) ?? {},
    lead_clicks: Number(row.lead_clicks ?? 0),
    is_featured: Boolean(row.is_featured),
    is_hidden: Boolean(row.is_hidden),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

async function fetchSellerBadgeMap(
  ownerIds: string[],
): Promise<Map<string, { full_name: string; is_verified: boolean }>> {
  const map = new Map<string, { full_name: string; is_verified: boolean }>();
  if (!supabase || ownerIds.length === 0) return map;

  const uniqueIds = Array.from(new Set(ownerIds));
  const { data } = await supabase
    .from('public_seller_badges')
    .select('id, full_name, is_verified')
    .in('id', uniqueIds);

  if (Array.isArray(data)) {
    for (const row of data) {
      map.set(String(row.id), {
        full_name: String(row.full_name ?? 'LUMS Student'),
        is_verified: Boolean(row.is_verified),
      });
    }
  }
  return map;
}

export const dataService = {
  isDemoMode(): boolean {
    return !isSupabaseConfigured;
  },

  async listBusinesses(): Promise<Business[]> {
    if (!supabase) {
      return readDemoBusinesses().filter((b) => !b.is_hidden);
    }

    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('is_hidden', false)
      .order('is_featured', { ascending: false })
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Record<string, unknown>[];
    const badges = await fetchSellerBadgeMap(rows.map((r) => String(r.owner_id)));
    return rows.map((r) => mapSupabaseBusiness(r, badges));
  },

  async getBusinessBySlug(slug: string): Promise<Business | null> {
    if (!supabase) {
      const all = readDemoBusinesses();
      return all.find((b) => b.slug.toLowerCase() === slug.toLowerCase()) ?? null;
    }

    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as Record<string, unknown>;
    const badges = await fetchSellerBadgeMap([String(row.owner_id)]);
    return mapSupabaseBusiness(row, badges);
  },

  async getBusinessById(id: string): Promise<Business | null> {
    if (!supabase) {
      const all = readDemoBusinesses();
      return all.find((b) => b.id === id) ?? null;
    }

    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as Record<string, unknown>;
    const badges = await fetchSellerBadgeMap([String(row.owner_id)]);
    return mapSupabaseBusiness(row, badges);
  },

  async listBusinessesByOwner(ownerId: string): Promise<Business[]> {
    if (!supabase) {
      return readDemoBusinesses()
        .filter((b) => b.owner_id === ownerId)
        .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
    }

    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('owner_id', ownerId)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Record<string, unknown>[];
    const badges = await fetchSellerBadgeMap([ownerId]);
    return rows.map((r) => mapSupabaseBusiness(r, badges));
  },

  async createBusiness(owner: SellerProfile, input: BusinessInput): Promise<Business> {
    const now = new Date().toISOString();

    if (!supabase) {
      const all = readDemoBusinesses();
      const slug = generateUniqueSlug(
        input.slug?.trim() || input.name,
        all.map((b) => b.slug),
      );

      const created: Business = {
        id: `biz-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)}`,
        owner_id: owner.id,
        owner_name: owner.full_name,
        owner_verified: owner.is_verified,
        slug,
        name: input.name.trim(),
        tagline: input.tagline.trim(),
        description: input.description?.trim() || null,
        archetype: input.archetype,
        category: input.category,
        price_min: Math.max(0, Math.round(input.price_min)),
        price_label: input.price_label.trim(),
        status: input.status,
        turnaround_time: input.turnaround_time?.trim() || null,
        fulfillment_modes: input.fulfillment_modes,
        whatsapp_number: input.whatsapp_number || null,
        instagram_url: input.instagram_url || null,
        cover_image_url: input.cover_image_url || null,
        gallery_urls: input.gallery_urls,
        details_json: input.details_json,
        lead_clicks: 0,
        is_featured: false,
        is_hidden: false,
        created_at: now,
        updated_at: now,
      };

      writeDemoBusinesses([created, ...all]);
      return created;
    }

    // Fetch existing slugs matching prefix to avoid collisions
    const candidateBase = generateUniqueSlug(input.slug?.trim() || input.name, []);
    const { data: similarSlugs } = await supabase
      .from('businesses')
      .select('slug')
      .ilike('slug', `${candidateBase}%`);

    const finalSlug = generateUniqueSlug(
      input.slug?.trim() || input.name,
      (similarSlugs ?? []).map((r) => String(r.slug)),
    );

    const payload = {
      owner_id: owner.id,
      slug: finalSlug,
      name: input.name.trim(),
      tagline: input.tagline.trim(),
      description: input.description?.trim() || null,
      archetype: input.archetype,
      category: input.category,
      price_min: Math.max(0, Math.round(input.price_min)),
      price_label: input.price_label.trim(),
      status: input.status,
      turnaround_time: input.turnaround_time?.trim() || null,
      fulfillment_modes: input.fulfillment_modes,
      whatsapp_number: input.whatsapp_number || null,
      instagram_url: input.instagram_url || null,
      cover_image_url: input.cover_image_url || null,
      gallery_urls: input.gallery_urls,
      details_json: input.details_json,
    };

    const { data, error } = await supabase
      .from('businesses')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapSupabaseBusiness(
      data as Record<string, unknown>,
      new Map([[owner.id, { full_name: owner.full_name, is_verified: owner.is_verified }]]),
    );
  },

  async updateBusiness(id: string, input: Partial<BusinessInput>): Promise<Business> {
    if (!supabase) {
      const all = readDemoBusinesses();
      const idx = all.findIndex((b) => b.id === id);
      if (idx === -1) throw new Error('Business not found.');

      const existing = all[idx];
      const nextSlug =
        input.slug && input.slug !== existing.slug
          ? generateUniqueSlug(
              input.slug,
              all.map((b) => b.slug),
              existing.slug,
            )
          : existing.slug;

      const updated: Business = {
        ...existing,
        ...input,
        slug: nextSlug,
        name: input.name !== undefined ? input.name.trim() : existing.name,
        tagline: input.tagline !== undefined ? input.tagline.trim() : existing.tagline,
        price_min:
          input.price_min !== undefined
            ? Math.max(0, Math.round(input.price_min))
            : existing.price_min,
        updated_at: new Date().toISOString(),
      };

      const nextList = [...all];
      nextList[idx] = updated;
      writeDemoBusinesses(nextList);
      return updated;
    }

    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.tagline !== undefined) patch.tagline = input.tagline.trim();
    if (input.description !== undefined) patch.description = input.description?.trim() || null;
    if (input.archetype !== undefined) patch.archetype = input.archetype;
    if (input.category !== undefined) patch.category = input.category;
    if (input.price_min !== undefined) patch.price_min = Math.max(0, Math.round(input.price_min));
    if (input.price_label !== undefined) patch.price_label = input.price_label.trim();
    if (input.status !== undefined) patch.status = input.status;
    if (input.turnaround_time !== undefined)
      patch.turnaround_time = input.turnaround_time?.trim() || null;
    if (input.fulfillment_modes !== undefined) patch.fulfillment_modes = input.fulfillment_modes;
    if (input.whatsapp_number !== undefined) patch.whatsapp_number = input.whatsapp_number || null;
    if (input.instagram_url !== undefined) patch.instagram_url = input.instagram_url || null;
    if (input.cover_image_url !== undefined) patch.cover_image_url = input.cover_image_url || null;
    if (input.gallery_urls !== undefined) patch.gallery_urls = input.gallery_urls;
    if (input.details_json !== undefined) patch.details_json = input.details_json;
    if (input.slug !== undefined && input.slug.trim()) patch.slug = input.slug.trim();

    const { data, error } = await supabase
      .from('businesses')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const row = data as Record<string, unknown>;
    const badges = await fetchSellerBadgeMap([String(row.owner_id)]);
    return mapSupabaseBusiness(row, badges);
  },

  async updateBusinessStatus(id: string, status: BusinessStatus): Promise<Business> {
    return this.updateBusiness(id, { status });
  },

  async deleteBusiness(id: string): Promise<void> {
    if (!supabase) {
      const all = readDemoBusinesses();
      writeDemoBusinesses(all.filter((b) => b.id !== id));
      return;
    }

    const { error } = await supabase.from('businesses').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async incrementLeadClick(id: string): Promise<number | null> {
    if (!supabase) {
      const all = readDemoBusinesses();
      const idx = all.findIndex((b) => b.id === id);
      if (idx === -1) return null;
      const updated = { ...all[idx], lead_clicks: all[idx].lead_clicks + 1 };
      const next = [...all];
      next[idx] = updated;
      writeDemoBusinesses(next);
      return updated.lead_clicks;
    }

    const { error } = await supabase.rpc('increment_lead_click', { business_id: id });
    if (error) {
      console.warn('Lead click RPC failed:', error.message);
      return null;
    }
    return null;
  },

  async submitReport(businessId: string, reason: ReportReason, note?: string): Promise<void> {
    if (!supabase) {
      const raw = localStorage.getItem(STORAGE_KEY_REPORTS);
      const list: ListingReport[] = raw ? JSON.parse(raw) : [];
      list.unshift({
        id: `rep-${Date.now().toString(36)}`,
        business_id: businessId,
        reason,
        note: note?.trim() || undefined,
        created_at: new Date().toISOString(),
      });
      localStorage.setItem(STORAGE_KEY_REPORTS, JSON.stringify(list));
      return;
    }

    const { error } = await supabase.from('reports').insert({
      business_id: businessId,
      reason,
      note: note?.trim() || null,
    });
    if (error) throw new Error(error.message);
  },

  async uploadBusinessImage(ownerId: string, file: File): Promise<string> {
    if (!supabase) {
      return compressImageToDataUrl(file, 960, 0.8);
    }

    const { blob, ext, mime } = await compressImageToBlob(file, 1280, 0.84);
    const fileName = `${ownerId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('business-images')
      .upload(fileName, blob, {
        contentType: mime,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw new Error(uploadError.message);

    const { data } = supabase.storage.from('business-images').getPublicUrl(fileName);
    return data.publicUrl;
  },

  resetDemoData(): Business[] {
    const seeded = createSeedBusinesses();
    writeDemoBusinesses(seeded);
    return seeded;
  },
};
