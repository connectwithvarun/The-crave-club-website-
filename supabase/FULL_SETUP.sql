-- ===== supabase/migrations/0001_initial_schema.sql =====
-- THE CRAVE CLUB â€” V3 Initial Database Schema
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


-- ===== supabase/migrations/0002_rls_and_storage.sql =====
-- THE CRAVE CLUB â€” V3 Row Level Security, Helper Functions & Storage Policies
-- Security principles:
-- 1. Never use deprecated auth.role() â€” always use TO anon / TO authenticated.
-- 2. Never read authorization roles from user_metadata.
-- 3. Security helper lives in non-exposed `private` schema.
-- 4. UPDATE policies always specify both USING and WITH CHECK.

create or replace function private.has_any_role(allowed_roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = (select auth.uid())
      and p.is_active = true
      and ur.role = any(allowed_roles)
  );
$$;

revoke all on function private.has_any_role(public.app_role[]) from public;
grant usage on schema private to authenticated;
grant execute on function private.has_any_role(public.app_role[]) to authenticated;

-- Convenience helper for public schema RPC if needed (still checks auth.uid())
create or replace function public.get_my_roles()
returns public.app_role[]
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(array_agg(role), '{}')
  from public.user_roles
  where user_id = (select auth.uid());
$$;

grant execute on function public.get_my_roles() to authenticated;

-- =============================================================================
-- ENABLE RLS ON ALL PUBLIC TABLES
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_item_variants enable row level security;
alter table public.addon_groups enable row level security;
alter table public.addons enable row level security;
alter table public.menu_item_addons enable row level security;
alter table public.combos enable row level security;
alter table public.combo_items enable row level security;
alter table public.media_assets enable row level security;
alter table public.website_pages enable row level security;
alter table public.website_sections enable row level security;
alter table public.navigation_links enable row level security;
alter table public.brand_settings enable row level security;
alter table public.store_settings enable row level security;
alter table public.ordering_platforms enable row level security;
alter table public.promotions enable row level security;
alter table public.reviews enable row level security;
alter table public.seo_settings enable row level security;
alter table public.pdf_menu_settings enable row level security;
alter table public.pdf_menu_versions enable row level security;
alter table public.content_revisions enable row level security;
alter table public.analytics_events enable row level security;
alter table public.audit_logs enable row level security;

-- =============================================================================
-- PROFILES & ROLES
-- =============================================================================
create policy "Users can view own profile or owner can view all"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.has_any_role(array['owner']::public.app_role[]));

create policy "Owner can update profiles"
  on public.profiles for update to authenticated
  using (private.has_any_role(array['owner']::public.app_role[]) or id = (select auth.uid()))
  with check (private.has_any_role(array['owner']::public.app_role[]) or id = (select auth.uid()));

create policy "Users can view own roles or owner can view all"
  on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or private.has_any_role(array['owner']::public.app_role[]));

create policy "Only owner can manage roles"
  on public.user_roles for all to authenticated
  using (private.has_any_role(array['owner']::public.app_role[]))
  with check (private.has_any_role(array['owner']::public.app_role[]));

-- =============================================================================
-- PUBLIC READ POLICIES (Published & active content only)
-- =============================================================================
create policy "Public read published categories"
  on public.categories for select to anon, authenticated
  using (
    (status = 'published' and is_enabled = true and deleted_at is null)
    or private.has_any_role(array['owner','manager','staff']::public.app_role[])
  );

create policy "Public read published menu items"
  on public.menu_items for select to anon, authenticated
  using (
    (status = 'published' and deleted_at is null)
    or private.has_any_role(array['owner','manager','staff']::public.app_role[])
  );

create policy "Public read variants"
  on public.menu_item_variants for select to anon, authenticated
  using (true);

create policy "Public read addon groups"
  on public.addon_groups for select to anon, authenticated
  using (true);

create policy "Public read addons"
  on public.addons for select to anon, authenticated
  using (true);

create policy "Public read menu item addons"
  on public.menu_item_addons for select to anon, authenticated
  using (true);

create policy "Public read published combos"
  on public.combos for select to anon, authenticated
  using (
    (status = 'published' and deleted_at is null)
    or private.has_any_role(array['owner','manager','staff']::public.app_role[])
  );

create policy "Public read combo items"
  on public.combo_items for select to anon, authenticated
  using (true);

create policy "Public read media assets"
  on public.media_assets for select to anon, authenticated
  using (true);

create policy "Public read published pages"
  on public.website_pages for select to anon, authenticated
  using (
    status = 'published'
    or private.has_any_role(array['owner','manager']::public.app_role[])
  );

create policy "Public read visible sections"
  on public.website_sections for select to anon, authenticated
  using (
    is_visible = true
    or private.has_any_role(array['owner','manager']::public.app_role[])
  );

create policy "Public read navigation links"
  on public.navigation_links for select to anon, authenticated
  using (
    is_visible = true
    or private.has_any_role(array['owner','manager']::public.app_role[])
  );

create policy "Public read brand settings"
  on public.brand_settings for select to anon, authenticated
  using (true);

create policy "Public read store settings"
  on public.store_settings for select to anon, authenticated
  using (true);

create policy "Public read ordering platforms"
  on public.ordering_platforms for select to anon, authenticated
  using (true);

create policy "Public read active promotions"
  on public.promotions for select to anon, authenticated
  using (
    (status = 'published' and is_active = true
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now()))
    or private.has_any_role(array['owner','manager']::public.app_role[])
  );

create policy "Public read approved reviews"
  on public.reviews for select to anon, authenticated
  using (
    is_approved = true
    or private.has_any_role(array['owner','manager']::public.app_role[])
  );

create policy "Public read seo settings"
  on public.seo_settings for select to anon, authenticated
  using (true);

create policy "Public read pdf menu settings"
  on public.pdf_menu_settings for select to anon, authenticated
  using (true);

create policy "Public read pdf menu versions"
  on public.pdf_menu_versions for select to anon, authenticated
  using (true);

-- =============================================================================
-- ADMIN WRITE POLICIES (Role-based)
-- =============================================================================
-- Categories: Owner & Manager
create policy "Owner and manager manage categories"
  on public.categories for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

-- Menu Items: Owner & Manager full; Staff can update availability via RPC/update
create policy "Owner and manager insert menu items"
  on public.menu_items for insert to authenticated
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Authorized update menu items"
  on public.menu_items for update to authenticated
  using (private.has_any_role(array['owner','manager','staff']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager','staff']::public.app_role[]));

create policy "Owner and manager delete menu items"
  on public.menu_items for delete to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]));

-- Variants, Add-ons, Combos: Owner & Manager
create policy "Owner and manager manage variants"
  on public.menu_item_variants for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage addon groups"
  on public.addon_groups for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage addons"
  on public.addons for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage menu item addons"
  on public.menu_item_addons for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage combos"
  on public.combos for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage combo items"
  on public.combo_items for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

-- Media: Owner & Manager
create policy "Owner and manager manage media assets"
  on public.media_assets for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

-- Website CMS & Brand Settings: Owner & Manager for sections/nav; Owner for brand/store critical settings
create policy "Owner and manager manage website pages"
  on public.website_pages for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage website sections"
  on public.website_sections for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage navigation"
  on public.navigation_links for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Only owner manages brand settings"
  on public.brand_settings for all to authenticated
  using (private.has_any_role(array['owner']::public.app_role[]))
  with check (private.has_any_role(array['owner']::public.app_role[]));

create policy "Only owner manages store settings"
  on public.store_settings for all to authenticated
  using (private.has_any_role(array['owner']::public.app_role[]))
  with check (private.has_any_role(array['owner']::public.app_role[]));

create policy "Owner and manager manage ordering platforms"
  on public.ordering_platforms for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage promotions"
  on public.promotions for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage reviews"
  on public.reviews for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage seo settings"
  on public.seo_settings for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager manage pdf settings"
  on public.pdf_menu_settings for all to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]))
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager insert pdf versions"
  on public.pdf_menu_versions for insert to authenticated
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

-- Content Revisions: Owner & Manager
create policy "Owner and manager view revisions"
  on public.content_revisions for select to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]));

create policy "Owner and manager create revisions"
  on public.content_revisions for insert to authenticated
  with check (private.has_any_role(array['owner','manager']::public.app_role[]));

-- Analytics: Public insert (privacy-safe), Owner & Manager read
create policy "Anyone can record analytics event"
  on public.analytics_events for insert to anon, authenticated
  with check (true);

create policy "Owner and manager read analytics"
  on public.analytics_events for select to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]));

-- Audit logs: Append-only for authorized staff/managers/owner, read by owner/manager
create policy "Authorized users append audit logs"
  on public.audit_logs for insert to authenticated
  with check (private.has_any_role(array['owner','manager','staff']::public.app_role[]));

create policy "Owner and manager read audit logs"
  on public.audit_logs for select to authenticated
  using (private.has_any_role(array['owner','manager']::public.app_role[]));

-- =============================================================================
-- STORAGE BUCKET & POLICIES (`crave-media`)
-- Upsert requires INSERT + SELECT + UPDATE
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'crave-media',
  'crave-media',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp','image/svg+xml','application/pdf']
)
on conflict (id) do nothing;

create policy "Public read crave-media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'crave-media');

create policy "Owner and manager upload crave-media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'crave-media'
    and private.has_any_role(array['owner','manager']::public.app_role[])
  );

create policy "Owner and manager update crave-media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'crave-media'
    and private.has_any_role(array['owner','manager']::public.app_role[])
  )
  with check (
    bucket_id = 'crave-media'
    and private.has_any_role(array['owner','manager']::public.app_role[])
  );

create policy "Owner and manager delete crave-media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'crave-media'
    and private.has_any_role(array['owner','manager']::public.app_role[])
  );


-- ===== supabase/migrations/0003_functions.sql =====
-- THE CRAVE CLUB â€” V3 Database Triggers & Helper Functions

create or replace function private.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Apply updated_at triggers
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles','categories','menu_items','menu_item_variants','addon_groups',
    'addons','combos','media_assets','website_pages','website_sections',
    'navigation_links','brand_settings','store_settings','ordering_platforms',
    'promotions','reviews','seo_settings','pdf_menu_settings'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', tbl);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function private.handle_updated_at()',
      tbl
    );
  end loop;
end $$;

-- Automatically create a profile row when a new auth user is invited/created.
-- Note: Does NOT grant any role automatically (prevents public signup privilege escalation).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Explicit schema & table grants for Supabase Data API compatibility
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant insert on public.analytics_events to anon;


-- ===== supabase/seed.sql =====
-- THE CRAVE CLUB â€” Repeatable Idempotent Database Seed
-- Exact colors sampled from reference image:
--   Primary bright red: #D51519
--   Warm ivory cream:   #FFF9E7
--   Deep black:         #000000
--
-- Pre-launch mode: No fabricated address, phone, reviews, or delivery URLs.

-- 1. Brand Settings
insert into public.brand_settings (
  singleton_key, brand_name, tagline, primary_red, warm_cream, deep_black, display_font, body_font
) values (
  'default', 'THE CRAVE CLUB', 'YOUR CRAVINGS. OUR OBSESSION.', '#D51519', '#FFF9E7', '#000000', 'Anton', 'DM Sans'
) on conflict (singleton_key) do nothing;

-- 2. Store Settings (Pre-launch)
insert into public.store_settings (
  singleton_key, cafe_name, launch_status, city, state, announcement_text
) values (
  'default',
  'THE CRAVE CLUB',
  'pre_launch',
  'Gurugram',
  'Haryana',
  'COMING SOON TO GURUGRAM â€” BIG BITES. BOLD FLAVOURS. ZERO BORING FOOD.'
) on conflict (singleton_key) do nothing;

-- 3. Ordering Platforms (Disabled until owner configures real URLs)
insert into public.ordering_platforms (platform_key, display_name, button_label, message_template, is_enabled, display_order)
values
  ('swiggy', 'Swiggy', 'ORDER ON SWIGGY', null, false, 1),
  ('zomato', 'Zomato', 'ORDER ON ZOMATO', null, false, 2),
  ('whatsapp', 'WhatsApp', 'ORDER ON WHATSAPP', 'Hi The Crave Club! I''d like to place an order.', false, 3)
on conflict (platform_key) do nothing;

-- 4. PDF Menu Settings
insert into public.pdf_menu_settings (singleton_key, title, filename, page_headings)
values (
  'default',
  'THE CRAVE CLUB MENU',
  'The-Crave-Club-Menu.pdf',
  '{
    "page1": "FEED YOUR CRAVINGS",
    "page2": "SLICE & SPICE",
    "page3": "BITE INTO HAPPINESS",
    "page4": "SIP HAPPENS",
    "page5": "CHILL & INDULGE",
    "page6": "JOIN THE CLUB"
  }'::jsonb
) on conflict (singleton_key) do nothing;

-- 5. Categories (all 12)
insert into public.categories (name, slug, tagline, description, image_url, display_order, is_enabled, is_signature_collection, status)
values
  ('The Bun Club', 'the-bun-club', 'BIG. SMASHED. CRISPY.', 'Toasted brioche buns stacked high with crispy patties, molten cheese and bold house sauces.', '/images/crave-monster-burger.jpg', 1, true, false, 'published'),
  ('The Slice Club', 'the-slice-club', 'MELTY. CRUSTY. CHEESY.', 'Stone-baked pizzas available in 7-inch solo and 10-inch shareable sizes.', '/images/category-pizza.jpg', 2, true, false, 'published'),
  ('The Momo Club', 'the-momo-club', 'STEAMED. FRIED. TANDOORI.', 'Plump dumplings served with fiery red chilli-garlic chutney. Veg, Paneer & Chicken.', '/images/category-momos.jpg', 3, true, false, 'published'),
  ('The Fry Club', 'the-fry-club', 'GOLDEN. CRUNCHY. LOADED.', 'Crispy fries dusted with bold spices or drowned in molten cheese sauce & jalapenos.', '/images/crave-loaded-fries.jpg', 4, true, false, 'published'),
  ('The Pasta Club', 'the-pasta-club', 'CREAMY. SAUCY. COMFORT.', 'Slow-simmered sauces tossed with penne, roasted garlic, olives and parmesan.', '/images/category-pizza.jpg', 5, true, false, 'published'),
  ('The Snack Club', 'the-snack-club', 'GRILLED. WRAPPED. TOASTED.', 'Crunchy club sandwiches, stuffed wraps and grab-and-go bites for every mood.', '/images/crave-monster-burger.jpg', 6, true, false, 'published'),
  ('The Brew Club', 'the-brew-club', 'HOT. ICED. CAFFEINATED.', 'Bold espresso brews, creamy lattes and frosty cold coffees.', '/images/crave-monster-shake.jpg', 7, true, false, 'published'),
  ('The Shake Club', 'the-shake-club', 'THICK. DRIPPING. INDULGENT.', 'Spoon-thick diner shakes blended with real ice cream, fudge and crushed cookies.', '/images/crave-monster-shake.jpg', 8, true, false, 'published'),
  ('The Chill Club', 'the-chill-club', 'FIZZY. CITRUS. REFRESHING.', 'Vibrant mocktails and ice-cold coolers made to cut through the heat.', '/images/crave-sunset-cooler.jpg', 9, true, false, 'published'),
  ('The Sweet Club', 'the-sweet-club', 'WARM. GOOEY. SWEET.', 'Rich chocolate brownies, lava cakes and indulgent desserts.', '/images/crave-monster-shake.jpg', 10, true, false, 'published'),
  ('The Crave Box', 'the-crave-box', 'MORE FOOD. MORE MOOD.', 'Value-packed combo boxes built for solo binges, date nights and squad feasts.', '/images/crave-monster-burger.jpg', 11, true, false, 'published'),
  ('The Club Exclusives', 'the-club-exclusives', 'SIGNATURE OBSESSIONS.', 'Our four house legends â€” crafted big, bold and unmistakably The Crave Club.', '/images/crave-monster-burger.jpg', 12, true, true, 'published')
on conflict (slug) do nothing;

-- 6. Add-on Groups & Add-ons
insert into public.addon_groups (name, description, is_required, max_selections, display_order)
values
  ('Make It A Meal', 'Upgrade any burger with crispy fries and a chilled soft drink.', false, 2, 1),
  ('Pasta Protein Add-ons', 'Load up your pasta bowl with extra goodness.', false, 2, 2)
on conflict (name) do nothing;

insert into public.addons (addon_group_id, name, price_paise, dietary, is_available, display_order)
select id, 'Fries & Soft Drink Upgrade', 9900, 'veg', true, 1
from public.addon_groups where name = 'Make It A Meal'
on conflict do nothing;

insert into public.addons (addon_group_id, name, price_paise, dietary, is_available, display_order)
select id, 'Extra Cheddar Slice', 3000, 'veg', true, 2
from public.addon_groups where name = 'Make It A Meal'
on conflict do nothing;

insert into public.addons (addon_group_id, name, price_paise, dietary, is_available, display_order)
select id, 'Grilled Paneer', 5000, 'veg', true, 1
from public.addon_groups where name = 'Pasta Protein Add-ons'
on conflict do nothing;

insert into public.addons (addon_group_id, name, price_paise, dietary, is_available, display_order)
select id, 'Roasted Chicken', 7000, 'non_veg', true, 2
from public.addon_groups where name = 'Pasta Protein Add-ons'
on conflict do nothing;

-- 7. Menu Items (Sampled from prompt + 4 exact signature products)
insert into public.menu_items (category_id, name, slug, short_description, description, price_paise, dietary, image_url, allergens, portion_size, is_available, is_featured, is_signature, display_order, status, published_at)
select c.id, v.name, v.slug, v.short_desc, v.full_desc, v.price_paise, v.dietary::public.dietary_type, v.image_url, v.allergens, v.portion_size, true, v.is_featured, v.is_signature, v.display_order, 'published', now()
from (values
  ('the-bun-club', 'Crave Monster Burger', 'crave-monster-burger', 'Double stacked crispy patty, double melted cheddar, house crave sauce & pickles.', 'Our signature towering burger with double golden crispy patties, dripping cheddar cheese, caramelized onions, crisp lettuce, tangy pickles and smoky Crave sauce on a toasted sesame brioche bun.', 24900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '1 Double Burger', true, true, 1),
  ('the-bun-club', 'Classic Crispy Crunch Burger', 'classic-crispy-crunch-burger', 'Spiced herb potato patty, crisp iceberg, red onion and creamy mayo.', 'Everyday comfort done right with a super-crunchy golden herb patty, cool lettuce, juicy tomato and house tangy mayo.', 9900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '1 Regular Burger', false, false, 2),
  ('the-bun-club', 'Peri Peri Paneer Crunch', 'peri-peri-paneer-crunch', 'Crispy peri-peri paneer slab, jalapeno slaw and smoky chipotle drizzle.', 'Thick cottage cheese steak coated in crunchy cornflakes, dusted in fiery peri-peri and stacked with cool slaw.', 17900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '1 Regular Burger', false, false, 3),
  ('the-bun-club', 'Nashville Fire Chicken Burger', 'nashville-fire-chicken-burger', 'Crispy buttermilk chicken glazed in hot chilli oil with dill pickles.', 'Juicy fried chicken fillet dipped in bold cayenne butter glaze, balanced with crunchy pickles and cool garlic aioli.', 21900, 'non_veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy','Egg'], '1 Regular Burger', true, false, 4),
  ('the-slice-club', 'OG Margherita', 'og-margherita', 'Slow-cooked tomato sauce, mozzarella & fresh basil.', 'Simple, bold and blistered golden with extra stretchy mozzarella and fragrant sweet basil.', 17900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], '7-inch / 10-inch', false, false, 1),
  ('the-slice-club', 'Crave Loaded Farmhouse', 'crave-loaded-farmhouse', 'Bell peppers, onions, sweet corn, mushrooms, olives & jalapenos.', 'Every crunchy veggie favourite piled over rich tomato sauce and a generous layer of bubbling cheese.', 22900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], '7-inch / 10-inch', true, false, 2),
  ('the-slice-club', 'Smoky Tandoori Paneer Pizza', 'smoky-tandoori-paneer-pizza', 'Char-grilled paneer cubes, red paprika, spiced onions & mint drizzle.', 'Gurugram favourite: smoky marinated paneer over cheesy crust with fiery red paprika.', 24900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], '7-inch / 10-inch', false, false, 3),
  ('the-slice-club', 'BBQ Chicken Overdose', 'bbq-chicken-overdose', 'Hickory BBQ chicken, caramelized onion, jalapenos & mozzarella.', 'Sweet, smoky and savory chicken chunks with a molten cheese pull on every slice.', 27900, 'non_veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], '7-inch / 10-inch', false, false, 4),
  ('the-momo-club', 'Classic Steamed Momos', 'classic-steamed-momos', 'Soft pleated dumplings served piping hot with spicy red chutney.', '6 pieces of juicy hand-pleated momos served alongside our house fiery tomato-garlic chutney.', 10900, 'veg', '/images/category-momos.jpg', array['Gluten'], '6 pcs', false, false, 1),
  ('the-momo-club', 'Kurkure Crispy Momos', 'kurkure-crispy-momos', 'Ultra-crunchy golden coating with chaat masala & fiery dip.', '6 pieces dipped in seasoned batter and crunch-fried golden brown.', 13900, 'veg', '/images/category-momos.jpg', array['Gluten','Dairy'], '6 pcs', true, false, 2),
  ('the-momo-club', 'Smoky Tandoori Momos', 'smoky-tandoori-momos', 'Char-grilled in spiced yogurt marinade, tossed in butter & herbs.', '6 smoky, buttery momos finished with lime, sesame and fiery chutney.', 14900, 'veg', '/images/category-momos.jpg', array['Gluten','Dairy'], '6 pcs', false, false, 3),
  ('the-fry-club', 'Crave Loaded Fries', 'crave-loaded-fries', 'Golden crispy fries drowned in molten cheddar, jalapenos & chilli drizzle.', 'Our legendary fry boat piled high with crisp golden fries, warm cheddar cheese sauce, sliced jalapenos, crispy garlic crunch, spicy red drizzle and fresh spring onions.', 15900, 'veg', '/images/crave-loaded-fries.jpg', array['Dairy'], 'Shareable Boat', true, true, 1),
  ('the-fry-club', 'Classic Salted Fries', 'classic-salted-fries', 'Crisp double-fried golden batons with flaky sea salt.', 'Always hot, always crunchy. Served with tomato ketchup.', 9900, 'veg', '/images/crave-loaded-fries.jpg', array[]::text[], 'Regular', false, false, 2),
  ('the-fry-club', 'Peri Peri Shake-Shake Fries', 'peri-peri-shake-shake-fries', 'Crispy fries tossed generously in tangy peri-peri spice.', 'Bold, punchy, addictive heat with a side of cool cheese dip.', 11900, 'veg', '/images/crave-loaded-fries.jpg', array[]::text[], 'Regular', false, false, 3),
  ('the-pasta-club', 'Fiery Red Arrabiata', 'fiery-red-arrabiata', 'Spicy garlic tomato sauce, olives, herbs & toasted garlic bread.', 'Penne tossed in vibrant chili-garlic tomato sauce with sweet basil and parmesan.', 18900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], 'Full Bowl', false, false, 1),
  ('the-pasta-club', 'Silky White Alfredo', 'silky-white-alfredo', 'Velvety butter-cream sauce, roasted garlic, sweet corn & herbs.', 'Rich, dreamy white sauce penne topped with melted cheese and oregano.', 19900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], 'Full Bowl', false, false, 2),
  ('the-pasta-club', 'Signature Pink Sauce Pasta', 'signature-pink-sauce-pasta', 'Best of both worlds: tangy tomato meets silky cream with parmesan.', 'Balanced, creamy and irresistible. Add grilled paneer or roasted chicken.', 21900, 'veg', '/images/category-pizza.jpg', array['Gluten','Dairy'], 'Full Bowl', true, false, 3),
  ('the-snack-club', 'Triple Decker Club Sandwich', 'triple-decker-club-sandwich', 'Grilled layers of veggies, cheddar, herb mayo & crunchy slaw.', 'Crispy golden toasted bread stacked three tiers high for serious hunger.', 14900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '4 Triangles', false, false, 1),
  ('the-snack-club', 'Smoky Paneer Tikka Wrap', 'smoky-paneer-tikka-wrap', 'Spiced paneer tikka, crunchy onions, mint chutney & grilled tortilla.', 'Warm, flaky grilled wrap packed tight with bold north-Indian cafe flavours.', 16900, 'veg', '/images/crave-monster-burger.jpg', array['Gluten','Dairy'], '1 Large Wrap', false, false, 2),
  ('the-brew-club', 'Crave Classic Cold Coffee', 'crave-classic-cold-coffee', 'Bold espresso blended creamy with chilled milk & dark cocoa dusting.', 'Smooth, frothy and refreshing â€” your afternoon pick-me-up.', 12900, 'veg', '/images/crave-monster-shake.jpg', array['Dairy'], '350 ml', false, false, 1),
  ('the-brew-club', 'Hot Hazelnut Latte', 'hot-hazelnut-latte', 'Double shot espresso, velvety steamed milk & roasted hazelnut.', 'Comforting, nutty and aromatic in every sip.', 13900, 'veg', '/images/crave-monster-shake.jpg', array['Dairy'], '250 ml', false, false, 2),
  ('the-shake-club', 'Crave Monster Shake', 'crave-monster-shake', 'Thick Belgian chocolate freakshake with brownie chunk & fudge drip.', 'Our signature dessert-in-a-glass: ultra-thick dark chocolate cookie shake crowned with whipped cream, warm brownie bite and fudge ganache.', 22900, 'veg', '/images/crave-monster-shake.jpg', array['Gluten','Dairy'], '400 ml Tall Glass', true, true, 1),
  ('the-shake-club', 'Crunchy Oreo Fudge Shake', 'crunchy-oreo-fudge-shake', 'Crushed cookies spun with thick vanilla gelato & chocolate swirl.', 'Rich, nostalgic and packed with crunchy cookie bits.', 17900, 'veg', '/images/crave-monster-shake.jpg', array['Gluten','Dairy'], '350 ml', false, false, 2),
  ('the-chill-club', 'Crave Sunset Cooler', 'crave-sunset-cooler', 'Layered ruby grenadine, sparkling citrus, orange wheel & fresh mint.', 'Our signature glowing sunset mocktail: crisp fizz, tangy orange citrus, deep berry sweetness and crushed ice.', 14900, 'veg', '/images/crave-sunset-cooler.jpg', array[]::text[], '350 ml Tall Glass', true, true, 1),
  ('the-chill-club', 'Fresh Mint Lime Mojito', 'fresh-mint-lime-mojito', 'Muddled fresh mint, zesty lime wedges & sparkling soda.', 'Crisp, icy and effortlessly refreshing.', 11900, 'veg', '/images/crave-sunset-cooler.jpg', array[]::text[], '350 ml', false, false, 2),
  ('the-sweet-club', 'Warm Brownie & Ice Cream', 'warm-brownie-ice-cream', 'Fudgy chocolate walnut brownie topped with cold vanilla scoop.', 'Served warm with bubbling hot chocolate ganache drizzle.', 16900, 'veg', '/images/crave-monster-shake.jpg', array['Gluten','Dairy','Nuts'], '1 Bowl', true, false, 1),
  ('the-sweet-club', 'Molten Choco Lava Cake', 'molten-choco-lava-cake', 'Crisp dark cocoa sponge hiding a rich molten chocolate center.', 'Baked fresh so every spoonful oozes warm chocolate.', 12900, 'veg', '/images/crave-monster-shake.jpg', array['Gluten','Dairy'], '1 Piece', false, false, 2)
) as v(cat_slug, name, slug, short_desc, full_desc, price_paise, dietary, image_url, allergens, portion_size, is_featured, is_signature, display_order)
join public.categories c on c.slug = v.cat_slug
on conflict (slug) do nothing;

-- 8. Combos (6 Crave Boxes)
insert into public.combos (name, slug, description, price_paise, dietary, image_url, badge_text, is_available, is_featured, display_order, status)
values
  ('Solo Crave Box', 'solo-crave-box', 'Classic Crispy Crunch Burger + Classic Salted Fries + Mint Lime Mojito', 24900, 'veg', '/images/crave-monster-burger.jpg', 'BEST FOR ONE', true, true, 1, 'published'),
  ('Monster Obsession Box', 'monster-obsession-box', 'Crave Monster Burger + Crave Loaded Fries + Crave Sunset Cooler', 44900, 'veg', '/images/crave-loaded-fries.jpg', 'SIGNATURE BOX', true, true, 2, 'published'),
  ('Slice & Spice Duo', 'slice-and-spice-duo', '7-inch Farmhouse Pizza + Kurkure Crispy Momos (Veg) + Cold Coffee', 41900, 'veg', '/images/category-pizza.jpg', 'FAN FAVOURITE', true, false, 3, 'published'),
  ('Date Night Crave Box', 'date-night-crave-box', '2x Burgers + 1x Crave Loaded Fries + 2x Crave Sunset Coolers', 59900, 'veg', '/images/crave-sunset-cooler.jpg', 'FOR TWO', true, true, 4, 'published'),
  ('Pasta & Shake Comfort Box', 'pasta-and-shake-comfort-box', 'Signature Pink Sauce Pasta + Peri Peri Fries + Oreo Fudge Shake', 42900, 'veg', '/images/category-pizza.jpg', 'MOOD BOOSTER', true, false, 5, 'published'),
  ('Squad Feast Party Box', 'squad-feast-party-box', '10-inch Pizza + 2x Burgers + Tandoori Momos + Loaded Fries + 4 Drinks', 109900, 'veg', '/images/category-momos.jpg', 'FEED THE SQUAD', true, true, 6, 'published')
on conflict (slug) do nothing;

-- 9. Homepage Page & Sections
insert into public.website_pages (slug, title, description, status, published_at)
values ('home', 'The Crave Club â€” Gurugram', 'Your Cravings. Our Obsession.', 'published', now())
on conflict (slug) do nothing;

insert into public.website_sections (page_id, section_key, section_type, label, is_visible, display_order, draft_content, published_content, published_at)
select p.id, s.section_key, s.section_type, s.label, true, s.display_order, s.content::jsonb, s.content::jsonb, now()
from public.website_pages p,
(values
  ('hero', 'hero', 'Hero Storefront', 1, '{"title_top":"THE","title_main":"CRAVE CLUB","tagline":"YOUR CRAVINGS. OUR OBSESSION.","primary_cta":"EXPLORE MENU","secondary_cta":"ORDER NOW"}'),
  ('marquee', 'marquee', 'Scrolling Marquee', 2, '{"text":"BIG BITES. BOLD FLAVOURS. ZERO BORING FOOD."}'),
  ('categories', 'categories', 'Food Category Showcase', 3, '{"heading":"READY FOR A FLAVOR ADVENTURE?","subheading":"Dive into bold tastes and playful bites crafted just for you."}'),
  ('signatures', 'signatures', 'Signature Products', 4, '{"heading":"NOT JUST FOOD. AN OBSESSION."}'),
  ('collage', 'collage', 'Lifestyle Collage', 5, '{"phrase":"CRAVINGS WELCOME HERE."}'),
  ('combos', 'combos', 'The Crave Box Combos', 6, '{"heading":"MORE FOOD. MORE MOOD."}'),
  ('about', 'about', 'About The Brand', 7, '{"heading":"LIFE''S TOO SHORT FOR BORING FOOD.","body":"The Crave Club is built for people who take their cravings seriously. From crispy burgers and cheesy pizzas to loaded fries, refreshing coolers and indulgent shakes, we''re here to make every bite worth coming back for."}'),
  ('reviews', 'reviews', 'Customer Reviews', 8, '{"heading":"REAL TALK FROM REAL FOODIES","empty_message":"THE CLUB IS JUST GETTING STARTED."}'),
  ('ordering', 'ordering', 'Online Ordering', 9, '{"heading":"HUNGRY YET?"}'),
  ('location', 'location', 'Find Us', 10, '{"heading":"COMING SOON TO GURUGRAM."}')
) as s(section_key, section_type, label, display_order, content)
where p.slug = 'home'
on conflict (page_id, section_key) do nothing;

-- 10. Navigation Links
insert into public.navigation_links (location, label, href, badge_text, is_external, is_visible, display_order)
select v.location, v.label, v.href, v.badge_text, false, true, v.display_order
from (values
  ('overlay', 'Home', '/', null, 1),
  ('overlay', 'Explore Menu', '/menu', 'FULL MENU', 2),
  ('overlay', 'Club Exclusives', '/menu?category=the-club-exclusives', 'HOT', 3),
  ('overlay', 'Crave Box', '/#crave-box', 'COMBOS', 4),
  ('overlay', 'About Us', '/#about', null, 5),
  ('overlay', 'Find Us', '/#find-us', 'GURUGRAM', 6),
  ('overlay', 'Order Online', '/#order', null, 7)
) as v(location, label, href, badge_text, display_order)
where not exists (select 1 from public.navigation_links limit 1);

-- 11. SEO Defaults
insert into public.seo_settings (page_slug, meta_title, meta_description, og_title, og_description)
values
  ('home', 'THE CRAVE CLUB â€” Gurugram | Your Cravings. Our Obsession.', 'Affordable-premium fast-food cafÃ© in Gurugram. Burgers, stone-baked pizzas, loaded fries, momos, thick shakes & coolers.', 'THE CRAVE CLUB â€” Gurugram', 'Big bites. Bold flavours. Zero boring food.'),
  ('menu', 'Menu â€” THE CRAVE CLUB | What Are You Craving?', 'Browse the complete menu of The Crave Club Gurugram with INR prices, sizes, variants, combos and downloadable PDF menu.', 'Menu â€” THE CRAVE CLUB', 'Explore burgers, pizzas, momos, fries, shakes & Crave Box combos.')
on conflict (page_slug) do nothing;


-- Restrict account activation and menu changes without rewriting existing rows.
alter policy "Owner can update profiles" on public.profiles
  using (private.has_any_role(array['owner']::public.app_role[]))
  with check (private.has_any_role(array['owner']::public.app_role[]));

-- RLS checks who can update a row. Check the final fields after updated_at runs.
create or replace function private.check_menu_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user = 'authenticated'
     and not private.has_any_role(array['owner','manager']::public.app_role[])
     and (not private.has_any_role(array['staff']::public.app_role[])
          or (to_jsonb(new) - 'is_available' - 'updated_at')
             is distinct from (to_jsonb(old) - 'is_available' - 'updated_at')) then
    raise exception 'Staff can only change menu availability' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists check_menu_update on public.menu_items;
create trigger check_menu_update after update on public.menu_items
  for each row execute function private.check_menu_update();

-- Record future admin changes in the same transaction as the business row.
-- Existing activity and business records are left intact.
begin;

drop policy if exists "Authorized users append audit logs" on public.audit_logs;
revoke insert, update, delete, truncate on public.audit_logs from anon, authenticated;

create or replace function private.record_admin_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  email_address text;
  prior jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  current_row jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  subject jsonb := case when tg_op = 'DELETE' then prior else current_row end;
  entity text := tg_table_name;
  event text := case tg_op when 'INSERT' then 'created' when 'DELETE' then 'deleted' else 'updated' end;
  label text;
  fields text[];
  changes jsonb;
begin
  -- Skip background maintenance and seed writes. Record role grants by SQL as system actions.
  if tg_table_schema = 'storage' then
    if subject ->> 'bucket_id' is distinct from 'crave-media' then return null; end if;
    entity := 'media_files';
    if tg_op = 'INSERT' then event := 'uploaded'; end if;
  end if;
  if actor is null and entity not in ('user_roles','media_files') then return null; end if;
  if actor is not null then
    select p.email into email_address from public.profiles p where p.id = actor;
    if not found then actor := null; end if;
  end if;

  -- Only keep field names for free text, contact details, links and JSON documents.
  select array_agg(k order by k),
    jsonb_object_agg(k, jsonb_build_array(prior -> k, current_row -> k)) filter (
      where k in ('price_paise','promo_price_paise','status','is_available','is_enabled',
                  'is_approved','is_active','is_visible','display_order','role','launch_status',
                  'is_signature','is_featured','dietary','starts_at','ends_at')
    )
    into fields, changes
    from jsonb_object_keys(prior || current_row) as keys(k)
    where k not in ('updated_at','updated_by','published_at','id','created_at')
      and prior -> k is distinct from current_row -> k;
  if tg_op = 'UPDATE' and fields is null then return null; end if;

  label := case entity
    when 'user_roles' then subject ->> 'user_id'
    when 'reviews' then null
    when 'profiles' then null
    else coalesce(subject ->> 'name', subject ->> 'label', subject ->> 'display_name',
                  subject ->> 'title', subject ->> 'brand_name', subject ->> 'cafe_name')
  end;
  if entity = 'user_roles' then
    event := case tg_op when 'INSERT' then 'granted' when 'DELETE' then 'revoked' else 'changed' end;
  elsif tg_op = 'UPDATE' then
    event := case
      when prior ->> 'deleted_at' is null and current_row ->> 'deleted_at' is not null then 'archived'
      when prior ->> 'deleted_at' is not null and current_row ->> 'deleted_at' is null then 'restored'
      when entity = 'website_sections' and current_row ? 'published_at'
        and (prior -> 'published_at') is distinct from (current_row -> 'published_at') then 'published'
      when 'status' = any(fields) and current_row ->> 'status' = 'published' then 'published'
      when 'is_approved' = any(fields) then case when (current_row ->> 'is_approved')::boolean then 'approved' else 'hidden' end
      when 'price_paise' = any(fields) or 'promo_price_paise' = any(fields) then 'changed price'
      when 'is_available' = any(fields) then case when (current_row ->> 'is_available')::boolean then 'marked available' else 'marked sold out' end
      else 'updated' end;
  end if;

  insert into public.audit_logs(actor_id, actor_email, action, entity_type, entity_id, details)
  values (actor, email_address, event, entity, subject ->> 'id',
    jsonb_strip_nulls(jsonb_build_object('label', left(label, 120),
      'fields', case when tg_op = 'UPDATE' then fields end, 'changes', changes)));
  return null;
end;
$$;

revoke all on function private.record_admin_change() from public, anon, authenticated;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'user_roles','categories','menu_items','menu_item_variants','addon_groups','addons',
    'menu_item_addons','combos','combo_items','media_assets','website_pages','website_sections',
    'navigation_links','brand_settings','store_settings','ordering_platforms','promotions',
    'reviews','seo_settings','pdf_menu_settings','pdf_menu_versions','content_revisions'
  ] loop
    execute format('drop trigger if exists record_admin_change on public.%I', tbl);
    execute format('create trigger record_admin_change after insert or update or delete on public.%I
      for each row execute function private.record_admin_change()', tbl);
  end loop;
end $$;

-- Exclude automatic profile creation during account registration.
drop trigger if exists record_admin_change on public.profiles;
create trigger record_admin_change after update on public.profiles
  for each row execute function private.record_admin_change();

-- Project uploads go directly to the bucket, outside public.media_assets.
do $$
begin
  if to_regclass('storage.objects') is not null then
    drop trigger if exists record_crave_media_change on storage.objects;
    create trigger record_crave_media_change after insert or update or delete on storage.objects
      for each row execute function private.record_admin_change();
  end if;
end $$;

commit;
