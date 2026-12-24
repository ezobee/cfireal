export interface SiteSettings {
  event_name: string;
  event_theme: string;
  event_subtitle: string;
  jamsummit_eyebrow: string;
  jamsummit_hero_title: string;
  jamsummit_hero_subtitle: string;
  jamsummit_hero_cta: string;
  jamsummit_hero_image_url: string;
  jamsummit_hero_video_url?: string;
  event_date_wat: string;
  venue: string;
  service_times: string;
  registration_open: number | boolean;
  preorder_cutoff_wat: string;
  preorders_closed: number | boolean;
  pickup_location: string;
  pickup_window: string;
  whatsapp_group_url: string;
  merch_contact_whatsapp: string;
  contact_email: string;
  instagram_url: string;
  youtube_url: string;
  telegram_url: string;
  config_version: number;
}

export interface MerchItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  price_ngn: number;
  sizes: string[];
  colors: string[];
  image_url: string;
  expected_pickup_date: string;
  is_preorder: boolean;
  is_visible: boolean;
  sort_order: number;
}

export interface Executive {
  id: number;
  name: string;
  role: string;
  bio: string;
  photo_url: string;
  contact_url: string;
  sort_order: number;
  is_visible?: boolean;
}

export interface MediaItem {
  id: number;
  album_id: number;
  title: string;
  media_type: 'image' | 'video';
  thumbnail_url: string;
  full_url: string;
  poster_url?: string;
  r2_key?: string;
  mime_type?: string;
  duration_seconds?: number;
  file_size_bytes?: number;
  sort_order?: number;
}

export type MediaCategory =
  | 'Flyers'
  | 'Past Editions'
  | 'Worship Nights'
  | 'Recaps'
  | 'Videos';

export interface MediaAlbum {
  id: number;
  slug: string;
  title: string;
  category: MediaCategory;
  description: string;
  cover_url: string;
  is_visible: boolean;
  sort_order?: number;
  items: MediaItem[];
}

export interface BootstrapPayload {
  configVersion: number;
  settings: SiteSettings;
  copy: Record<string, string>;
  merch: MerchItem[];
  executives: Executive[];
  albums: MediaAlbum[];
}

export interface CartItem {
  key: string;
  merchItemId: number;
  name: string;
  size: string;
  color: string;
  unitPriceNgn: number;
  quantity: number;
}

export interface PreorderOrderSummary {
  id: number;
  order_code: string;
  buyer_name: string;
  buyer_phone: string;
  buyer_email?: string;
  total_ngn: number;
  payment_method: 'BANK_TRANSFER' | 'WHATSAPP';
  payment_reference?: string;
  payment_receipt_url?: string;
  payment_receipt_name?: string;
  status: 'PENDING' | 'PAID' | 'READY' | 'PICKED UP';
  created_at: string;
}

export interface BatchSummaryRow {
  item_name: string;
  size: string;
  color: string;
  total_quantity: number;
}
