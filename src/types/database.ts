export type AppRole = "owner" | "manager" | "staff";
export type ContentStatus = "draft" | "published" | "archived";
export type DietaryType = "veg" | "non_veg" | "egg";
export type LaunchMode = "pre_launch" | "live";
export type MediaCollection =
  | "logos"
  | "hero"
  | "food"
  | "categories"
  | "offers"
  | "menu_artwork"
  | "packaging"
  | "lifestyle";

export interface CategoryRecord {
  updated_at?: string;
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_enabled: boolean;
  is_signature_collection: boolean;
  deleted_at?: string | null;
  status: ContentStatus;
}

export interface MenuItemVariantRecord {
  id: string;
  menu_item_id: string;
  group_name: string;
  name: string;
  price_paise: number;
  dietary: DietaryType | null;
  is_default: boolean;
  is_available: boolean;
  display_order: number;
}

export interface AddonRecord {
  id: string;
  addon_group_id: string;
  name: string;
  price_paise: number;
  dietary: DietaryType;
  is_available: boolean;
  display_order: number;
}

export interface AddonGroupRecord {
  id: string;
  name: string;
  description: string | null;
  is_required: boolean;
  max_selections: number;
  display_order: number;
  addons?: AddonRecord[];
}

export interface MenuItemRecord {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  price_paise: number;
  promo_price_paise: number | null;
  dietary: DietaryType;
  image_url: string | null;
  additional_images: string[];
  allergens: string[];
  portion_size: string | null;
  is_available: boolean;
  is_featured: boolean;
  is_signature: boolean;
  display_order: number;
  status: ContentStatus;
  deleted_at?: string | null;
  variants?: MenuItemVariantRecord[];
  addon_groups?: AddonGroupRecord[];
  updated_at?: string;
}

export interface ComboItemRecord {
  id: string;
  combo_id: string;
  menu_item_id: string | null;
  variant_id: string | null;
  label_override: string;
  quantity: number;
  display_order: number;
}

export interface ComboRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_paise: number;
  promo_price_paise: number | null;
  dietary: DietaryType;
  image_url: string | null;
  badge_text: string | null;
  is_available: boolean;
  is_featured: boolean;
  display_order: number;
  status: ContentStatus;
  deleted_at?: string | null;
  items?: ComboItemRecord[];
}

export interface BrandSettingsRecord {
  id: string;
  brand_name: string;
  tagline: string;
  primary_red: string;
  warm_cream: string;
  deep_black: string;
  display_font: string;
  body_font: string;
  primary_logo_url: string | null;
  secondary_logo_url: string | null;
  favicon_url: string | null;
  og_image_url: string | null;
}

export interface StoreSettingsRecord {
  id: string;
  cafe_name: string;
  launch_status: LaunchMode;
  address_line: string | null;
  city: string;
  state: string;
  pin_code: string | null;
  phone: string | null;
  email: string | null;
  google_maps_url: string | null;
  opening_hours: Record<string, string>;
  holiday_note: string | null;
  temporary_closure_message: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  youtube_url?: string | null;
  announcement_text: string | null;
}

export interface OrderingPlatformRecord {
  id: string;
  platform_key: string;
  display_name: string;
  url: string | null;
  whatsapp_number: string | null;
  message_template: string | null;
  button_label: string;
  is_enabled: boolean;
  display_order: number;
}

export interface PromotionRecord {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  banner_image_url: string | null;
  promo_code: string | null;
  cta_label: string | null;
  cta_url: string | null;
  placement: "announcement" | "homepage" | "menu" | "popup";
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  display_order: number;
  status: ContentStatus;
}

export interface ReviewRecord {
  id: string;
  customer_name: string;
  quote: string;
  rating: number | null;
  source: string | null;
  card_theme: "red" | "black";
  is_approved: boolean;
  is_featured: boolean;
  display_order: number;
}

export interface WebsiteSectionRecord {
  updated_at?: string;
  id: string;
  page_id: string;
  section_key: string;
  section_type: string;
  label: string;
  is_visible: boolean;
  display_order: number;
  layout_variant: string;
  draft_content: Record<string, unknown>;
  published_content: Record<string, unknown>;
  has_unpublished_changes: boolean;
  published_at: string | null;
}

export interface NavigationLinkRecord {
  id: string;
  location: "header" | "overlay" | "footer";
  label: string;
  href: string;
  badge_text: string | null;
  is_external: boolean;
  is_visible: boolean;
  display_order: number;
}

export interface MediaAssetRecord {
  id: string;
  filename: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  collection: MediaCollection;
  created_at: string;
}

export interface PublicSitePayload {
  brand: BrandSettingsRecord;
  store: StoreSettingsRecord;
  categories: CategoryRecord[];
  menuItems: MenuItemRecord[];
  addonGroups: AddonGroupRecord[];
  combos: ComboRecord[];
  orderingPlatforms: OrderingPlatformRecord[];
  promotions: PromotionRecord[];
  reviews: ReviewRecord[];
  sections: WebsiteSectionRecord[];
  navLinks: NavigationLinkRecord[];
  dataSource: "supabase" | "seed";
}
