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
