export type BusinessArchetype = 'goods' | 'food' | 'service';

export type BusinessStatus = 'open' | 'preorder' | 'paused';

export type BusinessCategory =
  | 'Food & Snacks'
  | 'Apparel'
  | 'Printing & Docs'
  | 'Tutoring'
  | 'Creative & Tech'
  | 'Thrift & Pre-loved'
  | 'Other';

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
  'Food & Snacks',
  'Apparel',
  'Printing & Docs',
  'Tutoring',
  'Creative & Tech',
  'Thrift & Pre-loved',
  'Other',
];

export const FULFILLMENT_OPTIONS = [
  'Hostel Delivery',
  'PDC Meetup',
  'REDC / Academic Block',
  'Digital Delivery',
] as const;

export type FulfillmentMode = (typeof FULFILLMENT_OPTIONS)[number];

export const COMMON_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'] as const;

export const DIETARY_TAG_OPTIONS = [
  'Halal',
  'Homemade',
  'Vegetarian',
  'Eggless Option',
  'Freshly Baked',
  'Late Night',
] as const;

export interface CatalogItem {
  name: string;
  price: string;
  note?: string;
}

export interface RateCardItem {
  service: string;
  price: string;
  turnaround?: string;
}

export interface GoodsDetails {
  stock_status: 'In Stock' | 'Pre-Order';
  sizes: string[];
  catalog_items: CatalogItem[];
}

export interface FoodDetails {
  cutoff_time?: string;
  menu_items: CatalogItem[];
  dietary_tags?: string[];
}

export interface ServiceDetails {
  rate_unit: string;
  rate_card: RateCardItem[];
  delivery_mode: 'Digital' | 'Campus Pickup' | 'Both';
}

export type BusinessDetails = GoodsDetails | FoodDetails | ServiceDetails;

export interface SellerProfile {
  id: string;
  full_name: string;
  lums_email: string;
  is_verified: boolean;
  role: 'seller' | 'admin';
  created_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  owner_name?: string;
  owner_verified?: boolean;
  slug: string;
  name: string;
  tagline: string;
  description?: string | null;
  archetype: BusinessArchetype;
  category: BusinessCategory | string;
  price_min: number;
  price_label: string;
  status: BusinessStatus;
  turnaround_time?: string | null;
  fulfillment_modes: string[];
  whatsapp_number?: string | null;
  instagram_url?: string | null;
  cover_image_url?: string | null;
  gallery_urls: string[];
  details_json: BusinessDetails | Record<string, unknown>;
  lead_clicks: number;
  is_featured: boolean;
  is_hidden?: boolean;
  created_at: string;
  updated_at: string;
}

export interface BusinessInput {
  name: string;
  slug?: string;
  tagline: string;
  description?: string | null;
  archetype: BusinessArchetype;
  category: BusinessCategory | string;
  price_min: number;
  price_label: string;
  status: BusinessStatus;
  turnaround_time?: string | null;
  fulfillment_modes: string[];
  whatsapp_number?: string | null;
  instagram_url?: string | null;
  cover_image_url?: string | null;
  gallery_urls: string[];
  details_json: BusinessDetails;
}

export type ReportReason =
  | 'inactive_or_closed'
  | 'wrong_contact'
  | 'spam_or_fake'
  | 'policy_violation';

export interface ListingReport {
  id: string;
  business_id: string;
  reason: ReportReason;
  note?: string;
  created_at: string;
}

// Type-safe detail extractors
export function getGoodsDetails(details: Business['details_json']): GoodsDetails {
  const raw = (details ?? {}) as Partial<GoodsDetails>;
  return {
    stock_status: raw.stock_status === 'Pre-Order' ? 'Pre-Order' : 'In Stock',
    sizes: Array.isArray(raw.sizes) ? raw.sizes : [],
    catalog_items: Array.isArray(raw.catalog_items) ? raw.catalog_items : [],
  };
}

export function getFoodDetails(details: Business['details_json']): FoodDetails {
  const raw = (details ?? {}) as Partial<FoodDetails>;
  return {
    cutoff_time: typeof raw.cutoff_time === 'string' ? raw.cutoff_time : '',
    menu_items: Array.isArray(raw.menu_items) ? raw.menu_items : [],
    dietary_tags: Array.isArray(raw.dietary_tags) ? raw.dietary_tags : [],
  };
}

export function getServiceDetails(details: Business['details_json']): ServiceDetails {
  const raw = (details ?? {}) as Partial<ServiceDetails>;
  return {
    rate_unit: typeof raw.rate_unit === 'string' ? raw.rate_unit : 'per item',
    rate_card: Array.isArray(raw.rate_card) ? raw.rate_card : [],
    delivery_mode:
      raw.delivery_mode === 'Digital' ||
      raw.delivery_mode === 'Campus Pickup' ||
      raw.delivery_mode === 'Both'
        ? raw.delivery_mode
        : 'Both',
  };
}

export function getSearchableItemsText(business: Business): string {
  const parts: string[] = [
    business.name,
    business.tagline,
    business.description ?? '',
    business.category,
    business.price_label,
    business.turnaround_time ?? '',
    ...business.fulfillment_modes,
  ];

  if (business.archetype === 'goods') {
    const d = getGoodsDetails(business.details_json);
    parts.push(d.stock_status, ...d.sizes);
    for (const item of d.catalog_items) {
      parts.push(item.name, item.price, item.note ?? '');
    }
  } else if (business.archetype === 'food') {
    const d = getFoodDetails(business.details_json);
    parts.push(d.cutoff_time ?? '', ...(d.dietary_tags ?? []));
    for (const item of d.menu_items) {
      parts.push(item.name, item.price, item.note ?? '');
    }
  } else {
    const d = getServiceDetails(business.details_json);
    parts.push(d.rate_unit, d.delivery_mode);
    for (const item of d.rate_card) {
      parts.push(item.service, item.price, item.turnaround ?? '');
    }
  }

  return parts.join(' ').toLowerCase();
}
