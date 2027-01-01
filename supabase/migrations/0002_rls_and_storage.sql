-- THE CRAVE CLUB — V3 Row Level Security, Helper Functions & Storage Policies
-- Security principles:
-- 1. Never use deprecated auth.role() — always use TO anon / TO authenticated.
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
grant usage on schema private to anon, authenticated;
grant execute on function private.has_any_role(public.app_role[]) to anon, authenticated;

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
