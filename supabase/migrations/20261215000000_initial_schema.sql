create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  icon text not null default '📚',
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  meeting_number integer not null check (meeting_number > 0),
  title text not null,
  description text not null default '',
  link text,
  created_at timestamptz not null default now(),
  unique (program_id, meeting_number)
);

create index meetings_program_number_idx on public.meetings (program_id, meeting_number);

alter table public.programs enable row level security;
alter table public.profiles enable row level security;
alter table public.meetings enable row level security;

create or replace function public.is_admin()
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
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

grant select on public.programs, public.meetings to anon, authenticated;
grant insert, update, delete on public.programs, public.meetings to authenticated;
grant select on public.profiles to authenticated;

create policy "Programs are visible to everyone"
  on public.programs for select
  to anon, authenticated
  using (true);

create policy "Admins can insert programs"
  on public.programs for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update programs"
  on public.programs for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete programs"
  on public.programs for delete
  to authenticated
  using (public.is_admin());

create policy "Profiles are visible to their owner"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Meetings are visible to everyone"
  on public.meetings for select
  to anon, authenticated
  using (true);

create policy "Admins can insert meetings"
  on public.meetings for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update meetings"
  on public.meetings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete meetings"
  on public.meetings for delete
  to authenticated
  using (public.is_admin());

insert into public.programs (slug, name, description, icon)
values
  ('teknik-informatika', 'Teknik Informatika', 'Pemrograman, sistem, dan teknologi digital.', '💻'),
  ('sistem-informasi', 'Sistem Informasi', 'Teknologi informasi dan solusi proses bisnis.', '📊'),
  ('manajemen', 'Manajemen', 'Strategi, kepemimpinan, dan pengelolaan usaha.', '📈')
on conflict (slug) do nothing;

insert into public.meetings (program_id, meeting_number, title, description)
select programs.id, seed.meeting_number, seed.title, seed.description
from (
  values
    ('teknik-informatika', 1, 'Pengantar Pemrograman', 'Pengenalan konsep dasar pemrograman.'),
    ('teknik-informatika', 2, 'Algoritma dan Logika', 'Memahami logika dan penyusunan algoritma.'),
    ('teknik-informatika', 3, 'Dasar Pemrograman Web', 'Mengenal struktur dan teknologi web.'),
    ('sistem-informasi', 1, 'Konsep Sistem Informasi', 'Dasar sistem informasi dalam organisasi.'),
    ('sistem-informasi', 2, 'Analisis Proses Bisnis', 'Memetakan proses dan kebutuhan bisnis.'),
    ('sistem-informasi', 3, 'Pengantar Basis Data', 'Konsep data dan pengelolaannya.'),
    ('manajemen', 1, 'Dasar-Dasar Manajemen', 'Prinsip perencanaan dan pengelolaan.'),
    ('manajemen', 2, 'Perilaku Organisasi', 'Memahami perilaku individu dan tim.'),
    ('manajemen', 3, 'Pengantar Kewirausahaan', 'Peluang dan dasar membangun usaha.')
) as seed(program_slug, meeting_number, title, description)
join public.programs as programs on programs.slug = seed.program_slug
on conflict (program_id, meeting_number) do nothing;
