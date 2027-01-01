-- THE CRAVE CLUB — V3 Initial Database Schema
-- Uses integer paise for all monetary values (never floating-point).
-- Requires PostgreSQL 15+ (standard on Supabase).

create extension if not exists "pgcrypto";
create schema if not exists private;

-- =============================================================================
-- ENUMS
-- =============================================================================
do $$ begin
  create type public.app_role as enum ('owner', 'manager', 'staff');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.content_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dietary_type as enum ('veg', 'non_veg', 'egg');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.launch_mode as enum ('pre_launch', 'live');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.media_collection as enum (
    'logos',
    'hero',
    'food',
    'categories',
    'offers',
    'menu_artwork',
    'packaging',
    'lifestyle'
  );
exception when duplicate_object then null; end $$;

-- =============================================================================
-- PROFILES & ROLES (Authorization never uses user_metadata)
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null default 'staff',
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- =============================================================================
-- MENU STRUCTURE
-- =============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  tagline text,
  description text,
  image_url text,
  display_order integer not null default 0,
  is_enabled boolean not null default true,
  is_signature_collection boolean not null default false,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  slug text not null unique,
  short_description text,
  description text,
  price_paise integer not null check (price_paise >= 0),
  promo_price_paise integer check (promo_price_paise is null or promo_price_paise >= 0),
  dietary public.dietary_type not null default 'veg',
  image_url text,
  additional_images text[] not null default '{}',
  allergens text[] not null default '{}',
  portion_size text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  is_signature boolean not null default false,
  display_order integer not null default 0,
  status public.content_status not null default 'published',
  draft_payload jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.menu_item_variants (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  group_name text not null default 'Size',
  name text not null,
  price_paise integer not null check (price_paise >= 0),
  dietary public.dietary_type,
  is_default boolean not null default false,
  is_available boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addon_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  is_required boolean not null default false,
  max_selections integer not null default 5,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.addons (
  id uuid primary key default gen_random_uuid(),
  addon_group_id uuid not null references public.addon_groups (id) on delete cascade,
  name text not null,
  price_paise integer not null check (price_paise >= 0),
  dietary public.dietary_type not null default 'veg',
  is_available boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_item_addons (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  addon_group_id uuid not null references public.addon_groups (id) on delete cascade,
  unique (menu_item_id, addon_group_id)
);

-- =============================================================================
-- COMBOS (THE CRAVE BOX)
-- =============================================================================
create table if not exists public.combos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  price_paise integer not null check (price_paise >= 0),
  promo_price_paise integer check (promo_price_paise is null or promo_price_paise >= 0),
  dietary public.dietary_type not null default 'veg',
  image_url text,
  badge_text text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  display_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.combo_items (
  id uuid primary key default gen_random_uuid(),
  combo_id uuid not null references public.combos (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete set null,
  variant_id uuid references public.menu_item_variants (id) on delete set null,
  label_override text not null,
  quantity integer not null default 1 check (quantity > 0),
  display_order integer not null default 0
);

-- =============================================================================
-- MEDIA LIBRARY
-- =============================================================================
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  storage_path text not null unique,
  public_url text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  width integer,
  height integer,
  alt_text text,
  collection public.media_collection not null default 'food',
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- WEBSITE CMS, NAVIGATION, BRAND, STORE & ORDERING
-- =============================================================================
create table if not exists public.website_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  status public.content_status not null default 'published',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.website_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.website_pages (id) on delete cascade,
  section_key text not null,
  section_type text not null,
  label text not null,
  is_visible boolean not null default true,
  display_order integer not null default 0,
  layout_variant text not null default 'default',
  draft_content jsonb not null default '{}'::jsonb,
  published_content jsonb not null default '{}'::jsonb,
  has_unpublished_changes boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (page_id, section_key)
);

create table if not exists public.navigation_links (
  id uuid primary key default gen_random_uuid(),
  location text not null default 'overlay' check (location in ('header', 'overlay', 'footer')),
  label text not null,
  href text not null,
  badge_text text,
  is_external boolean not null default false,
  is_visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'default' check (singleton_key = 'default'),
  brand_name text not null default 'THE CRAVE CLUB',
  tagline text not null default 'YOUR CRAVINGS. OUR OBSESSION.',
  primary_red text not null default '#D91414',
  warm_cream text not null default '#FCF8E5',
  deep_black text not null default '#080808',
  display_font text not null default 'Anton',
  body_font text not null default 'DM Sans',
  primary_logo_url text,
  secondary_logo_url text,
  favicon_url text,
  og_image_url text,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'default' check (singleton_key = 'default'),
  cafe_name text not null default 'THE CRAVE CLUB',
  launch_status public.launch_mode not null default 'pre_launch',
  address_line text,
  city text not null default 'Gurugram',
  state text not null default 'Haryana',
  pin_code text,
  phone text,
  email text,
  google_maps_url text,
  opening_hours jsonb not null default '{}'::jsonb,
  holiday_note text,
  temporary_closure_message text,
  instagram_url text,
  facebook_url text,
  youtube_url text,
  announcement_text text,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ordering_platforms (
  id uuid primary key default gen_random_uuid(),
  platform_key text not null unique,
  display_name text not null,
  url text,
  whatsapp_number text,
  message_template text,
  button_label text not null default 'ORDER NOW',
  is_enabled boolean not null default false,
  display_order integer not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- PROMOTIONS, REVIEWS & SEO
-- =============================================================================
create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  banner_image_url text,
  promo_code text,
  cta_label text,
  cta_url text,
  placement text not null default 'menu' check (placement in ('announcement', 'homepage', 'menu', 'popup')),
  featured_item_ids uuid[] not null default '{}',
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  display_order integer not null default 0,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  quote text not null,
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  source text,
  card_theme text not null default 'red' check (card_theme in ('red', 'black')),
  is_approved boolean not null default false,
  is_featured boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.seo_settings (
  id uuid primary key default gen_random_uuid(),
  page_slug text not null unique,
  meta_title text not null,
  meta_description text,
  og_title text,
  og_description text,
  og_image_url text,
  no_index boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- PDF MENU, REVISIONS, ANALYTICS & AUDIT LOGS
-- =============================================================================
create table if not exists public.pdf_menu_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'default' check (singleton_key = 'default'),
  title text not null default 'THE CRAVE CLUB MENU',
  filename text not null default 'The-Crave-Club-Menu.pdf',
  page_headings jsonb not null default '{}'::jsonb,
  layout_style text not null default 'retro-poster',
  show_dietary_badges boolean not null default true,
  show_descriptions boolean not null default true,
  auto_expand_pages boolean not null default true,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.pdf_menu_versions (
  id uuid primary key default gen_random_uuid(),
  version_number integer not null unique,
  label text,
  storage_path text,
  public_url text,
  config_snapshot jsonb not null default '{}'::jsonb,
  item_count integer not null default 0,
  published_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid,
  summary text not null,
  snapshot jsonb not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (
    event_type in (
      'page_view',
      'menu_view',
      'category_click',
      'menu_search',
      'product_view',
      'pdf_download',
      'swiggy_click',
      'zomato_click',
      'whatsapp_click'
    )
  ),
  path text,
  label text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- INDEXES
-- =============================================================================
create index if not exists idx_menu_items_category on public.menu_items (category_id);
create index if not exists idx_menu_items_status on public.menu_items (status, is_available) where deleted_at is null;
create index if not exists idx_menu_items_signature on public.menu_items (is_signature) where deleted_at is null;
create index if not exists idx_variants_item on public.menu_item_variants (menu_item_id);
create index if not exists idx_addons_group on public.addons (addon_group_id);
create index if not exists idx_combo_items_combo on public.combo_items (combo_id);
create index if not exists idx_sections_page on public.website_sections (page_id, display_order);
create index if not exists idx_analytics_type_created on public.analytics_events (event_type, created_at desc);
create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);
create index if not exists idx_revisions_entity on public.content_revisions (entity_type, entity_id, created_at desc);
