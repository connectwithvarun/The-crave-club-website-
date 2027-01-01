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
