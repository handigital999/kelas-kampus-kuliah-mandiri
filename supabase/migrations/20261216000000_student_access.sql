alter table public.profiles
  add column is_active boolean not null default true;

create or replace function public.can_access_portal()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and is_active
      and role in ('student', 'admin')
  );
$$;

revoke all on function public.can_access_portal() from public;
grant execute on function public.can_access_portal() to authenticated;

drop policy "Programs are visible to everyone" on public.programs;
drop policy "Meetings are visible to everyone" on public.meetings;
di su
create policy "Programs are available to active accounts"
  on public.programs for select
  to authenticated
  using (public.can_access_portal());

create policy "Meetings are available to active accounts"
  on public.meetings for select
  to authenticated
  using (public.can_access_portal());

revoke select on public.programs, public.meetings from anon;
grant select on public.programs, public.meetings to authenticated;
