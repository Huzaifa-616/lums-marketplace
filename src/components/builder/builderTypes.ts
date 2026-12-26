import type {
  Business,
  BusinessArchetype,
  BusinessCategory,
  BusinessStatus,
  CatalogItem,
  RateCardItem,
} from '../../types/marketplace';
import {
  getFoodDetails,
  getGoodsDetails,
  getServiceDetails,
} from '../../types/marketplace';

export interface BuilderFormState {
  // Step 1
  archetype: BusinessArchetype;
  category: BusinessCategory | string;
  name: string;
  slug: string;
  slugTouched: boolean;
  tagline: string;
  description: string;

  // Step 2
  price_min: string;
  price_label: string;
  priceLabelTouched: boolean;
  cover_image_url: string;
  gallery_urls: string[];

  // Goods-specific
  stock_status: 'In Stock' | 'Pre-Order';
  sizes: string[];
  catalog_items: CatalogItem[];

  // Food-specific
  cutoff_time: string;
  dietary_tags: string[];
  menu_items: CatalogItem[];

  // Service-specific
  rate_unit: string;
  delivery_mode: 'Digital' | 'Campus Pickup' | 'Both';
  rate_card: RateCardItem[];

  // Step 3
  status: BusinessStatus;
  turnaround_time: string;
  fulfillment_modes: string[];
  whatsapp_input: string;
  instagram_input: string;
}

export function createInitialBuilderState(): BuilderFormState {
  return {
    archetype: 'goods',
    category: 'Apparel',
    name: '',
    slug: '',
    slugTouched: false,
    tagline: '',
    description: '',
    price_min: '',
    price_label: '',
    priceLabelTouched: false,
    cover_image_url: '',
    gallery_urls: [],
    stock_status: 'In Stock',
    sizes: ['S', 'M', 'L', 'XL'],
    catalog_items: [{ name: '', price: '', note: '' }],
    cutoff_time: '',
    dietary_tags: ['Halal', 'Homemade'],
    menu_items: [{ name: '', price: '', note: '' }],
    rate_unit: 'per document',
    delivery_mode: 'Digital',
    rate_card: [{ service: '', price: '', turnaround: '' }],
    status: 'open',
    turnaround_time: '',
    fulfillment_modes: ['PDC Meetup'],
    whatsapp_input: '',
    instagram_input: '',
  };
}

export function hydrateBuilderFromBusiness(biz: Business): BuilderFormState {
  const base = createInitialBuilderState();
  const goods = biz.archetype === 'goods' ? getGoodsDetails(biz.details_json) : null;
  const food = biz.archetype === 'food' ? getFoodDetails(biz.details_json) : null;
  const service = biz.archetype === 'service' ? getServiceDetails(biz.details_json) : null;

  return {
    ...base,
    archetype: biz.archetype,
    category: biz.category,
    name: biz.name,
    slug: biz.slug,
    slugTouched: true,
    tagline: biz.tagline,
    description: biz.description ?? '',
    price_min: String(biz.price_min ?? ''),
    price_label: biz.price_label,
    priceLabelTouched: true,
    cover_image_url: biz.cover_image_url ?? '',
    gallery_urls: biz.gallery_urls ?? [],
    stock_status: goods?.stock_status ?? base.stock_status,
    sizes: goods?.sizes ?? base.sizes,
    catalog_items:
      goods && goods.catalog_items.length > 0 ? goods.catalog_items : base.catalog_items,
    cutoff_time: food?.cutoff_time ?? '',
    dietary_tags: food?.dietary_tags ?? [],
    menu_items: food && food.menu_items.length > 0 ? food.menu_items : base.menu_items,
    rate_unit: service?.rate_unit ?? base.rate_unit,
    delivery_mode: service?.delivery_mode ?? base.delivery_mode,
    rate_card: service && service.rate_card.length > 0 ? service.rate_card : base.rate_card,
    status: biz.status,
    turnaround_time: biz.turnaround_time ?? '',
    fulfillment_modes: biz.fulfillment_modes ?? [],
    whatsapp_input: biz.whatsapp_number ? `+${biz.whatsapp_number}` : '',
    instagram_input: biz.instagram_url ?? '',
  };
}
