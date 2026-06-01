-- Apply this in Supabase SQL editor if new registrations do not create a row in public.profiles.
-- It makes profile creation happen automatically when auth.users receives a new user.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text not null,
  role text not null check (role in ('student', 'driver', 'professor', 'worker', 'admin')),
  is_admin boolean not null default false,
  university_id_image text,
  driver_license_image text,
  is_verified boolean not null default false,
  rating numeric(3,2) not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists driver_license_image text;

alter table public.profiles enable row level security;

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles(id) on delete cascade,
  car_model text not null,
  license_plate text not null,
  car_image text,
  created_at timestamptz not null default now()
);

alter table if exists public.trips
  add column if not exists car_image text;

create unique index if not exists vehicles_driver_id_key
  on public.vehicles (driver_id);

alter table public.vehicles enable row level security;

create or replace function public.is_admin_user()
returns boolean
language sql
security definer
set search_path = public, auth
as $$
  select coalesce(
    (
      select (u.raw_user_meta_data->>'is_admin')::boolean
      from auth.users u
      where u.id = auth.uid()
    ),
    false
  )
  or coalesce(
    (
      select (u.raw_user_meta_data->>'role') = 'admin'
      from auth.users u
      where u.id = auth.uid()
    ),
    false
  );
$$;

grant execute on function public.is_admin_user() to authenticated;

drop policy if exists "Profiles can read their own row" on public.profiles;
drop policy if exists "Profiles can insert their own row" on public.profiles;
drop policy if exists "Profiles can update their own row" on public.profiles;
drop policy if exists "Admins can read profiles" on public.profiles;
drop policy if exists "Admins can update profiles" on public.profiles;
drop policy if exists "Drivers can manage own vehicles" on public.vehicles;
drop policy if exists "Admins can read vehicles" on public.vehicles;

create policy "Profiles can read their own row"
  on public.profiles
  for select
  using (auth.uid() = id);

create policy "Profiles can insert their own row"
  on public.profiles
  for insert
  with check (auth.uid() = id);

create policy "Profiles can update their own row"
  on public.profiles
  for update
  using (auth.uid() = id);

create policy "Admins can read profiles"
  on public.profiles
  for select
  using (public.is_admin_user());

create policy "Admins can update profiles"
  on public.profiles
  for update
  using (public.is_admin_user())
  with check (public.is_admin_user());

create policy "Drivers can manage own vehicles"
  on public.vehicles
  for all
  using (auth.uid() = driver_id)
  with check (auth.uid() = driver_id);

create policy "Admins can read vehicles"
  on public.vehicles
  for select
  using (public.is_admin_user());

create or replace function public.notify_admin_accounts(notification_title text, notification_body text)
returns integer
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  inserted_count integer := 0;
begin
  insert into public.notifications (user_id, title, body, read_status, created_at)
  select p.id, notification_title, notification_body, 'unread', now()
  from public.profiles p
  where p.is_admin = true or p.role = 'admin';

  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  return inserted_count;
end;
$$;

grant execute on function public.notify_admin_accounts(text, text) to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    email,
    phone,
    role,
    is_admin,
    university_id_image,
    driver_license_image,
    is_verified,
    rating,
    created_at
  ) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.email,
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'role', 'student'),
    coalesce((new.raw_user_meta_data->>'is_admin')::boolean, coalesce((new.raw_user_meta_data->>'role') = 'admin', false)),
    nullif(new.raw_user_meta_data->>'university_id_image', ''),
    nullif(new.raw_user_meta_data->>'driver_license_image', ''),
    coalesce((new.raw_user_meta_data->>'is_verified')::boolean, coalesce((new.raw_user_meta_data->>'role') = 'admin', false)),
    0,
    now()
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    email = excluded.email,
    phone = excluded.phone,
    role = excluded.role,
    is_admin = excluded.is_admin,
    university_id_image = excluded.university_id_image,
    driver_license_image = excluded.driver_license_image,
    is_verified = excluded.is_verified;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.list_pending_profiles()
returns setof public.profiles
language sql
security definer
set search_path = public
as $$
  select p.*
  from public.profiles p
  where p.is_verified = false
    and p.role <> 'admin'
  order by p.created_at desc;
$$;

grant execute on function public.list_pending_profiles() to authenticated;

create or replace function public.set_profile_verification(target_profile_id uuid, target_is_verified boolean)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_profile public.profiles;
begin
  if not exists (
    select 1 where public.is_admin_user()
  ) then
    raise exception 'Admin access required';
  end if;

  update public.profiles
  set is_verified = target_is_verified
  where id = target_profile_id
  returning * into updated_profile;

  if not found then
    raise exception 'Profile not found';
  end if;

  return updated_profile;
end;
$$;

grant execute on function public.set_profile_verification(uuid, boolean) to authenticated;

-- Backfill any existing auth users that were created before the trigger existed.
insert into public.profiles (
  id,
  full_name,
  email,
  phone,
  role,
  is_admin,
  university_id_image,
  driver_license_image,
  is_verified,
  rating,
  created_at
)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', u.email),
  u.email,
  coalesce(u.raw_user_meta_data->>'phone', ''),
  coalesce(u.raw_user_meta_data->>'role', 'student'),
  coalesce((u.raw_user_meta_data->>'is_admin')::boolean, coalesce((u.raw_user_meta_data->>'role') = 'admin', false)),
  nullif(u.raw_user_meta_data->>'university_id_image', ''),
  nullif(u.raw_user_meta_data->>'driver_license_image', ''),
  coalesce((u.raw_user_meta_data->>'is_verified')::boolean, coalesce((u.raw_user_meta_data->>'role') = 'admin', false)),
  0,
  coalesce(u.created_at, now())
from auth.users u
where not exists (
  select 1
  from public.profiles p
  where p.id = u.id
);
