import { createSeedBusinesses } from '../data/seedBusinesses';
import { compressImageToBlob, compressImageToDataUrl } from './imageUtils';
import { generateUniqueSlug } from './slug';
import { isSupabaseConfigured, supabase } from './supabase';
import {
  computeFoundingWave,
  DEFAULT_APP_SETTINGS,
  type AppSettings,
  type ApprovalStatus,
  type Business,
  type BusinessInput,
  type BusinessStatus,
  type FoundingWaveInfo,
  type ListingReport,
  type ReportReason,
  type SellerProfile,
} from '../types/marketplace';

const STORAGE_KEY_BUSINESSES = 'lums_marketplace_businesses_v1';
const STORAGE_KEY_REPORTS = 'lums_marketplace_reports_v1';
const STORAGE_KEY_SETTINGS = 'lums_marketplace_settings_v1';

function normalizeDemoBusiness(b: Partial<Business>): Business {
  return {
    approval_status: 'approved',
    is_founding: false,
    payment_amount_pkr: 0,
    payment_proof_path: null,
    payment_reference: null,
    payment_submitted_at: null,
    rejection_reason: null,
    ...b,
  } as Business;
}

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
    return (parsed as Partial<Business>[]).map(normalizeDemoBusiness);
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

function readDemoSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(DEFAULT_APP_SETTINGS));
      return DEFAULT_APP_SETTINGS;
    }
    return { ...DEFAULT_APP_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

function writeDemoSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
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
    approval_status: (row.approval_status as ApprovalStatus) ?? 'approved',
    is_founding: Boolean(row.is_founding),
    payment_amount_pkr: Number(row.payment_amount_pkr ?? 0),
    payment_proof_path: (row.payment_proof_path as string | null) ?? null,
    payment_reference: (row.payment_reference as string | null) ?? null,
    payment_submitted_at: (row.payment_submitted_at as string | null) ?? null,
    rejection_reason: (row.rejection_reason as string | null) ?? null,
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

  async getAppSettings(): Promise<AppSettings> {
    if (!supabase) {
      return readDemoSettings();
    }
    const { data, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_APP_SETTINGS;
    }
    return { ...DEFAULT_APP_SETTINGS, ...(data as Partial<AppSettings>) };
  },

  async updateAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    if (!supabase) {
      const next: AppSettings = {
        ...readDemoSettings(),
        ...patch,
        id: 1,
        updated_at: new Date().toISOString(),
      };
      writeDemoSettings(next);
      return next;
    }

    const cleanPatch: Record<string, unknown> = {};
    if (patch.charging_enabled !== undefined) cleanPatch.charging_enabled = patch.charging_enabled;
    if (patch.auto_charge_after_limit !== undefined)
      cleanPatch.auto_charge_after_limit = patch.auto_charge_after_limit;
    if (patch.founding_free_limit !== undefined)
      cleanPatch.founding_free_limit = Math.max(0, Math.round(patch.founding_free_limit));
    if (patch.listing_fee_pkr !== undefined)
      cleanPatch.listing_fee_pkr = Math.max(0, Math.round(patch.listing_fee_pkr));
    if (patch.max_listings_per_seller !== undefined)
      cleanPatch.max_listings_per_seller = Math.max(1, Math.round(patch.max_listings_per_seller));
    if (patch.payment_provider !== undefined)
      cleanPatch.payment_provider = patch.payment_provider.trim() || 'SadaPay / NayaPay';
    if (patch.payment_account_title !== undefined)
      cleanPatch.payment_account_title = patch.payment_account_title.trim();
    if (patch.payment_account_number !== undefined)
      cleanPatch.payment_account_number = patch.payment_account_number.trim();
    if (patch.payment_iban !== undefined)
      cleanPatch.payment_iban = patch.payment_iban?.trim() || null;
    if (patch.admin_whatsapp !== undefined)
      cleanPatch.admin_whatsapp = patch.admin_whatsapp?.trim() || null;

    const { data, error } = await supabase
      .from('app_settings')
      .update(cleanPatch)
      .eq('id', 1)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return { ...DEFAULT_APP_SETTINGS, ...(data as Partial<AppSettings>) };
  },

  async getFoundingWaveInfo(): Promise<FoundingWaveInfo> {
    const settings = await this.getAppSettings();

    if (!supabase) {
      const foundingUsed = readDemoBusinesses().filter((b) => b.is_founding).length;
      return computeFoundingWave(settings, foundingUsed);
    }

    const { data, count } = await supabase
      .from('businesses')
      .select('id', { count: 'exact' })
      .eq('is_founding', true);

    return computeFoundingWave(settings, count ?? data?.length ?? 0);
  },

  async listBusinesses(): Promise<Business[]> {
    if (!supabase) {
      return readDemoBusinesses().filter(
        (b) => !b.is_hidden && b.approval_status === 'approved',
      );
    }

    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('is_hidden', false)
      .eq('approval_status', 'approved')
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
      const settings = readDemoSettings();
      if (owner.role !== 'admin') {
        const ownedCount = all.filter(
          (b) => b.owner_id === owner.id && b.approval_status !== 'rejected',
        ).length;
        if (ownedCount >= settings.max_listings_per_seller) {
          throw new Error(
            `Each @lums.edu.pk account can list up to ${settings.max_listings_per_seller} businesses. Delete an existing listing or contact admin.`,
          );
        }
      }

      const wave = computeFoundingWave(
        settings,
        all.filter((b) => b.is_founding).length,
      );
      const needsPay = owner.role !== 'admin' && wave.requiresPaymentNow;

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
        approval_status: needsPay ? 'pending_payment' : 'approved',
        is_founding: !needsPay && owner.role !== 'admin',
        payment_amount_pkr: needsPay ? settings.listing_fee_pkr : 0,
        payment_proof_path: null,
        payment_reference: null,
        payment_submitted_at: null,
        rejection_reason: null,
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

  async submitPaymentProof(
    businessId: string,
    payload: { payment_proof_path?: string | null; payment_reference?: string | null },
  ): Promise<Business> {
    const proofPath = payload.payment_proof_path?.trim() || null;
    const reference = payload.payment_reference?.trim() || null;
    if (!proofPath && !reference) {
      throw new Error('Upload your payment screenshot or enter the transaction ID.');
    }

    if (!supabase) {
      const all = readDemoBusinesses();
      const idx = all.findIndex((b) => b.id === businessId);
      if (idx === -1) throw new Error('Listing not found.');
      const updated: Business = {
        ...all[idx],
        approval_status: 'pending_review',
        payment_proof_path: proofPath ?? all[idx].payment_proof_path,
        payment_reference: reference ?? all[idx].payment_reference,
        payment_submitted_at: new Date().toISOString(),
        rejection_reason: null,
        updated_at: new Date().toISOString(),
      };
      const next = [...all];
      next[idx] = updated;
      writeDemoBusinesses(next);
      return updated;
    }

    const { data, error } = await supabase
      .from('businesses')
      .update({
        approval_status: 'pending_review',
        payment_proof_path: proofPath,
        payment_reference: reference,
      })
      .eq('id', businessId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const row = data as Record<string, unknown>;
    const badges = await fetchSellerBadgeMap([String(row.owner_id)]);
    return mapSupabaseBusiness(row, badges);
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

  async uploadPaymentProof(ownerId: string, file: File): Promise<string> {
    if (!supabase) {
      return compressImageToDataUrl(file, 960, 0.78);
    }

    const { blob, ext, mime } = await compressImageToBlob(file, 1280, 0.82);
    const objectPath = `${ownerId}/proof-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

    const { error } = await supabase.storage
      .from('payment-proofs')
      .upload(objectPath, blob, {
        contentType: mime,
        upsert: false,
      });

    if (error) throw new Error(error.message);
    return objectPath;
  },

  async getPaymentProofSignedUrl(path: string | null | undefined): Promise<string | null> {
    if (!path) return null;
    if (path.startsWith('data:') || path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    if (!supabase) return path;

    const { data, error } = await supabase.storage
      .from('payment-proofs')
      .createSignedUrl(path, 3600);

    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  },

  // --- ADMIN OPERATIONS ---
  async adminListAllBusinesses(): Promise<Business[]> {
    if (!supabase) {
      return readDemoBusinesses().sort(
        (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
      );
    }

    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Record<string, unknown>[];
    const badges = await fetchSellerBadgeMap(rows.map((r) => String(r.owner_id)));
    return rows.map((r) => mapSupabaseBusiness(r, badges));
  },

  async adminApproveBusiness(businessId: string): Promise<Business> {
    if (!supabase) {
      const all = readDemoBusinesses();
      const idx = all.findIndex((b) => b.id === businessId);
      if (idx === -1) throw new Error('Listing not found.');
      const updated: Business = {
        ...all[idx],
        approval_status: 'approved',
        rejection_reason: null,
        is_hidden: false,
        updated_at: new Date().toISOString(),
      };
      const next = [...all];
      next[idx] = updated;
      writeDemoBusinesses(next);
      return updated;
    }

    const { data, error } = await supabase
      .from('businesses')
      .update({
        approval_status: 'approved',
        rejection_reason: null,
        is_hidden: false,
      })
      .eq('id', businessId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const row = data as Record<string, unknown>;
    const badges = await fetchSellerBadgeMap([String(row.owner_id)]);
    return mapSupabaseBusiness(row, badges);
  },

  async adminRejectBusiness(businessId: string, reason: string): Promise<Business> {
    const cleanReason = reason.trim() || 'Payment proof could not be verified. Please re-upload.';
    if (!supabase) {
      const all = readDemoBusinesses();
      const idx = all.findIndex((b) => b.id === businessId);
      if (idx === -1) throw new Error('Listing not found.');
      const updated: Business = {
        ...all[idx],
        approval_status: 'rejected',
        rejection_reason: cleanReason,
        updated_at: new Date().toISOString(),
      };
      const next = [...all];
      next[idx] = updated;
      writeDemoBusinesses(next);
      return updated;
    }

    const { data, error } = await supabase
      .from('businesses')
      .update({
        approval_status: 'rejected',
        rejection_reason: cleanReason,
      })
      .eq('id', businessId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const row = data as Record<string, unknown>;
    const badges = await fetchSellerBadgeMap([String(row.owner_id)]);
    return mapSupabaseBusiness(row, badges);
  },

  async adminToggleFeatured(businessId: string, isFeatured: boolean): Promise<Business> {
    if (!supabase) {
      const all = readDemoBusinesses();
      const idx = all.findIndex((b) => b.id === businessId);
      if (idx === -1) throw new Error('Listing not found.');
      const updated = { ...all[idx], is_featured: isFeatured, updated_at: new Date().toISOString() };
      const next = [...all];
      next[idx] = updated;
      writeDemoBusinesses(next);
      return updated;
    }

    const { data, error } = await supabase
      .from('businesses')
      .update({ is_featured: isFeatured })
      .eq('id', businessId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const row = data as Record<string, unknown>;
    const badges = await fetchSellerBadgeMap([String(row.owner_id)]);
    return mapSupabaseBusiness(row, badges);
  },

  async adminToggleHidden(businessId: string, isHidden: boolean): Promise<Business> {
    if (!supabase) {
      const all = readDemoBusinesses();
      const idx = all.findIndex((b) => b.id === businessId);
      if (idx === -1) throw new Error('Listing not found.');
      const updated = { ...all[idx], is_hidden: isHidden, updated_at: new Date().toISOString() };
      const next = [...all];
      next[idx] = updated;
      writeDemoBusinesses(next);
      return updated;
    }

    const { data, error } = await supabase
      .from('businesses')
      .update({ is_hidden: isHidden })
      .eq('id', businessId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const row = data as Record<string, unknown>;
    const badges = await fetchSellerBadgeMap([String(row.owner_id)]);
    return mapSupabaseBusiness(row, badges);
  },

  async adminListReports(): Promise<ListingReport[]> {
    if (!supabase) {
      const raw = localStorage.getItem(STORAGE_KEY_REPORTS);
      const list: ListingReport[] = raw ? JSON.parse(raw) : [];
      const bizMap = new Map(readDemoBusinesses().map((b) => [b.id, b]));
      return list.map((rep) => {
        const b = bizMap.get(rep.business_id);
        return {
          ...rep,
          business_name: b?.name ?? 'Deleted Listing',
          business_slug: b?.slug,
          business_hidden: b?.is_hidden,
        };
      });
    }

    const { data, error } = await supabase
      .from('reports')
      .select('*, businesses(name, slug, is_hidden)')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      const biz = r.businesses as { name?: string; slug?: string; is_hidden?: boolean } | null;
      return {
        id: String(r.id),
        business_id: String(r.business_id),
        business_name: biz?.name ?? 'Unknown Listing',
        business_slug: biz?.slug,
        business_hidden: biz?.is_hidden,
        reason: r.reason as ReportReason,
        note: (r.note as string | null) ?? null,
        created_at: String(r.created_at),
      };
    });
  },

  async adminDismissReport(reportId: string): Promise<void> {
    if (!supabase) {
      const raw = localStorage.getItem(STORAGE_KEY_REPORTS);
      const list: ListingReport[] = raw ? JSON.parse(raw) : [];
      localStorage.setItem(
        STORAGE_KEY_REPORTS,
        JSON.stringify(list.filter((r) => r.id !== reportId)),
      );
      return;
    }

    const { error } = await supabase.from('reports').delete().eq('id', reportId);
    if (error) throw new Error(error.message);
  },

  resetDemoData(): Business[] {
    const seeded = createSeedBusinesses();
    writeDemoBusinesses(seeded);
    writeDemoSettings(DEFAULT_APP_SETTINGS);
    localStorage.removeItem(STORAGE_KEY_REPORTS);
    return seeded;
  },
};
