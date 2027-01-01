-- THE CRAVE CLUB — V3 Database Triggers & Helper Functions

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
