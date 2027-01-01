-- CCC New Glory International: Supabase schema and Row Level Security
-- Run this entire file in Supabase Dashboard > SQL Editor.
-- First create your initial admin user in Authentication > Users. Then set the matching email below
-- in the bootstrap statement at the end, or run the supplied INSERT with that user's auth.users id.

create extension if not exists pgcrypto;

create table if not exists public.administrators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'admin' check (role in ('owner','admin','editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.is_church_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (
  select 1 from public.administrators
  where user_id = auth.uid() and is_active = true
); $$;

revoke all on function public.is_church_admin() from public;
grant execute on function public.is_church_admin() to anon, authenticated;

create table if not exists public.church_information (
  id uuid primary key default gen_random_uuid(),
  church_name text not null default 'CCC New Glory International',
  address text not null default '51, Adisa Akintoye Street, Ketu, Lagos State, Nigeria',
  description text, phone text, whatsapp text, email text,
  facebook_url text, instagram_url text, youtube_url text, logo_url text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.shepherd_information (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Prophet Tijesuni Adenuga',
  title text default 'Shepherd, CCC New Glory International',
  biography text, ministry_information text, photo_url text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(), title text not null, description text,
  event_date timestamptz not null, venue text, flyer_url text,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.sermons (
  id uuid primary key default gen_random_uuid(), title text not null, preacher text,
  description text, youtube_url text, thumbnail_url text, sermon_date date,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(), title text not null, category text,
  image_url text not null, alt_text text,
display_order integer not null default 0,
is_published boolean not null default false,
created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(), title text not null, body text not null,
  is_important boolean not null default false, is_published boolean not null default false,
  expires_at date, created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.service_schedules (
    id uuid primary key default gen_random_uuid(), name text not null, day_of_week text,
    recurrence_rule text not null default 'weekly',
    start_time time, end_time time, description text,
    is_published boolean not null default false, created_by uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.livestream_information (
  id uuid primary key default gen_random_uuid(), title text not null default 'CCC New Glory International',
  youtube_url text, status text not null default 'OFFLINE' check (status in ('LIVE','OFFLINE','UPCOMING')),
  starts_at timestamptz, description text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(), sender_name text not null,
  email text not null, subject text not null, message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
  action text not null, table_name text not null, record_id uuid,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;

do $$ declare t text; begin
  foreach t in array array['church_information','shepherd_information','events','sermons','gallery_images','announcements','service_schedules','livestream_information'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

alter table public.administrators enable row level security;
alter table public.church_information enable row level security;
alter table public.shepherd_information enable row level security;
alter table public.events enable row level security;
alter table public.sermons enable row level security;
alter table public.gallery_images enable row level security;
alter table public.announcements enable row level security;
alter table public.service_schedules enable row level security;
alter table public.livestream_information enable row level security;
alter table public.contact_messages enable row level security;
alter table public.activity_logs enable row level security;

-- Public read only for published content. Church and shepherd profiles are public.
create policy "admins read own administrator record" on public.administrators for select to authenticated using (user_id = auth.uid());
create policy "admins manage administrators" on public.administrators for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());

create policy "public read church information" on public.church_information for select to anon, authenticated using (true);
create policy "admins manage church information" on public.church_information for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());
create policy "public read shepherd information" on public.shepherd_information for select to anon, authenticated using (true);
create policy "admins manage shepherd information" on public.shepherd_information for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());

create policy "public read published events" on public.events for select to anon, authenticated using (is_published = true or public.is_church_admin());
create policy "admins manage events" on public.events for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());
create policy "public read published sermons" on public.sermons for select to anon, authenticated using (is_published = true or public.is_church_admin());
create policy "admins manage sermons" on public.sermons for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());
create policy "public read published gallery" on public.gallery_images for select to anon, authenticated using (is_published = true or public.is_church_admin());
create policy "admins manage gallery" on public.gallery_images for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());
create policy "public read published announcements" on public.announcements for select to anon, authenticated using (is_published = true or public.is_church_admin());
create policy "admins manage announcements" on public.announcements for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());
create policy "public read published service schedules" on public.service_schedules for select to anon, authenticated using (is_published = true or public.is_church_admin());
create policy "admins manage service schedules" on public.service_schedules for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());
create policy "public read livestream" on public.livestream_information for select to anon, authenticated using (true);
create policy "admins manage livestream" on public.livestream_information for all to authenticated using (public.is_church_admin()) with check (public.is_church_admin());

-- Anyone may submit a contact form, but only administrators may read or manage messages.
create policy "public submit contact messages" on public.contact_messages for insert to anon, authenticated with check (
  length(trim(sender_name)) between 1 and 100 and
  length(trim(email)) between 3 and 254 and
  length(trim(subject)) between 1 and 160 and
  length(trim(message)) between 1 and 5000
);
create policy "admins read contact messages" on public.contact_messages for select to authenticated using (public.is_church_admin());
create policy "admins update contact messages" on public.contact_messages for update to authenticated using (public.is_church_admin()) with check (public.is_church_admin());
create policy "admins delete contact messages" on public.contact_messages for delete to authenticated using (public.is_church_admin());
create policy "admins read activity logs" on public.activity_logs for select to authenticated using (public.is_church_admin());
create policy "admins insert activity logs" on public.activity_logs for insert to authenticated with check (public.is_church_admin());

-- Storage: public image delivery, admin-only uploads and deletes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('church-media','church-media',true,8388608,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

create policy "public view church media" on storage.objects for select to anon, authenticated using (bucket_id = 'church-media');
create policy "admins upload church media" on storage.objects for insert to authenticated with check (bucket_id = 'church-media' and public.is_church_admin());
create policy "admins update church media" on storage.objects for update to authenticated using (bucket_id = 'church-media' and public.is_church_admin()) with check (bucket_id = 'church-media' and public.is_church_admin());
create policy "admins delete church media" on storage.objects for delete to authenticated using (bucket_id = 'church-media' and public.is_church_admin());

-- Record administrator activity for the dashboard's recent activity feed.
create or replace function public.log_church_admin_activity()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  changed_id uuid;
  action_name text;
begin
  if auth.uid() is not null and public.is_church_admin() then
    if tg_op = 'DELETE' then
      changed_id := old.id;
      action_name := 'deleted';
    elsif tg_op = 'INSERT' then
      changed_id := new.id;
      action_name := 'created';
    else
      changed_id := new.id;
      action_name := 'updated';
    end if;
    insert into public.activity_logs(actor_id, action, table_name, record_id)
    values (auth.uid(), action_name, tg_table_name, changed_id);
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$;

do $$ declare t text; begin
  foreach t in array array['church_information','shepherd_information','events','sermons','gallery_images','announcements','service_schedules','livestream_information','contact_messages'] loop
    execute format('drop trigger if exists log_church_admin_activity on public.%I', t);
    execute format('create trigger log_church_admin_activity after insert or update or delete on public.%I for each row execute function public.log_church_admin_activity()', t);
  end loop;
end $$;

-- Bootstrap: after creating the first user in Authentication > Users, run:
-- insert into public.administrators (user_id, display_name, role)
-- select id, 'Church Administrator', 'owner' from auth.users where email = 'YOUR_ADMIN_EMAIL';
