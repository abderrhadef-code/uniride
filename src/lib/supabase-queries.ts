export const schemaSql = `
create table if not exists profiles (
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

do $$
begin
  alter table if exists profiles drop constraint if exists profiles_role_check;
exception
  when undefined_object then null;
end
$$;

alter table if exists profiles add constraint profiles_role_check check (role in ('student', 'driver', 'professor', 'worker', 'admin'));

create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references profiles(id) on delete cascade,
  car_model text not null,
  license_plate text not null,
  car_image text,
  created_at timestamptz not null default now()
);

create table if not exists trips (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references profiles(id) on delete cascade,
  driver_name text not null,
  driver_rating numeric(3,2) not null default 0,
  car_model text not null,
  license_plate text not null,
  car_image text,
  start_location text not null,
  destination text not null,
  pickup_point text not null,
  departure_time timestamptz not null,
  available_seats integer not null check (available_seats >= 0),
  price_per_seat numeric(10,2) not null,
  route_notes text,
  pickup_latitude double precision,
  pickup_longitude double precision,
  destination_latitude double precision,
  destination_longitude double precision,
  live_driver_latitude double precision,
  live_driver_longitude double precision,
  trip_status text not null default 'scheduled' check (trip_status in ('scheduled', 'active', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references trips(id) on delete cascade,
  passenger_id uuid not null references profiles(id) on delete cascade,
  passenger_name text not null,
  booking_status text not null default 'pending' check (booking_status in ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references profiles(id) on delete cascade,
  receiver_id uuid not null references profiles(id) on delete cascade,
  trip_id uuid references trips(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_status text not null default 'unread' check (read_status in ('unread', 'read')),
  created_at timestamptz not null default now()
);

create table if not exists emergency_alerts (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references trips(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table vehicles enable row level security;
alter table trips enable row level security;
alter table bookings enable row level security;
alter table messages enable row level security;
alter table notifications enable row level security;
alter table emergency_alerts enable row level security;

create policy "Profiles can read their own row" on profiles for select using (auth.uid() = id);
create policy "Profiles can insert their own row" on profiles for insert with check (auth.uid() = id);
create policy "Profiles can update their own row" on profiles for update using (auth.uid() = id);
create policy "Admins can read profiles" on profiles for select using (exists (select 1 from profiles p where p.id = auth.uid() and (p.is_admin = true or p.role = 'admin')));
create policy "Admins can update profiles" on profiles for update using (exists (select 1 from profiles p where p.id = auth.uid() and (p.is_admin = true or p.role = 'admin'))) with check (exists (select 1 from profiles p where p.id = auth.uid() and (p.is_admin = true or p.role = 'admin')));
create policy "Drivers can manage vehicles" on vehicles for all using (auth.uid() = driver_id) with check (auth.uid() = driver_id);
create policy "Verified users can read trips" on trips for select using (exists (select 1 from profiles where profiles.id = auth.uid() and profiles.is_verified = true));
create policy "Drivers can manage own trips" on trips for insert with check (auth.uid() = driver_id);
create policy "Drivers can update own trips" on trips for update using (auth.uid() = driver_id) with check (auth.uid() = driver_id);
create policy "Passengers can read their bookings" on bookings for select using (auth.uid() = passenger_id or auth.uid() = (select driver_id from trips where trips.id = trip_id));
create policy "Passengers can create bookings" on bookings for insert with check (auth.uid() = passenger_id);
create policy "Trip members can read messages" on messages for select using (auth.uid() = sender_id or auth.uid() = receiver_id or auth.uid() = (select driver_id from trips where trips.id = trip_id));
create policy "Users can write their own messages" on messages for insert with check (auth.uid() = sender_id);
create policy "Users can read notifications" on notifications for select using (auth.uid() = user_id);
create policy "Users can create notifications" on notifications for insert with check (auth.uid() = user_id);
create policy "Users can update their notifications" on notifications for update using (auth.uid() = user_id);

create or replace function notify_admin_accounts(notification_title text, notification_body text)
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

grant execute on function notify_admin_accounts(text, text) to authenticated;

create policy "Users can create emergency alerts" on emergency_alerts for insert with check (auth.uid() = user_id);
create policy "Users can read their emergency alerts" on emergency_alerts for select using (auth.uid() = user_id);

create or replace function public.notify_trip_cancelled()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  affected_passengers record;
begin
  if new.trip_status <> 'cancelled' or old.trip_status = 'cancelled' then
    return new;
  end if;

  update public.bookings
  set booking_status = 'cancelled'
  where trip_id = new.id
    and booking_status <> 'cancelled';

  for affected_passengers in
    select distinct passenger_id
    from public.bookings
    where trip_id = new.id
  loop
    insert into public.notifications (
      user_id,
      title,
      body,
      read_status,
      created_at
    ) values (
      affected_passengers.passenger_id,
      'Trip cancelled',
      'The trip to ' || new.destination || ' has been cancelled by the driver.',
      'unread',
      now()
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists on_trip_cancelled_notify on trips;
create trigger on_trip_cancelled_notify
  after update of trip_status on trips
  for each row execute procedure public.notify_trip_cancelled();

create or replace function public.notify_booking_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  trip_record public.trips%rowtype;
  passenger_record public.profiles%rowtype;
begin
  select * into trip_record
  from public.trips
  where id = new.trip_id;

  if not found then
    return new;
  end if;

  select * into passenger_record
  from public.profiles
  where id = new.passenger_id;

  insert into public.notifications (
    user_id,
    title,
    body,
    read_status,
    created_at
  ) values (
    trip_record.driver_id,
    'New booking request',
    new.passenger_name || ' requested a seat on your trip to ' || trip_record.destination || '.',
    'unread',
    now()
  );

  insert into public.notifications (
    user_id,
    title,
    body,
    read_status,
    created_at
  ) values (
    new.passenger_id,
    'Booking sent',
    'Your booking request for ' || trip_record.destination || ' has been sent.',
    'unread',
    now()
  );

  return new;
end;
$$;

drop trigger if exists on_booking_created_notify on bookings;
create trigger on_booking_created_notify
  after insert on bookings
  for each row execute procedure public.notify_booking_created();

create or replace function public.notify_booking_accepted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  trip_record public.trips%rowtype;
begin
  if new.booking_status <> 'accepted' or old.booking_status = 'accepted' then
    return new;
  end if;

  select * into trip_record
  from public.trips
  where id = new.trip_id;

  if not found then
    return new;
  end if;

  insert into public.notifications (
    user_id,
    title,
    body,
    read_status,
    created_at
  ) values (
    new.passenger_id,
    'Booking accepted',
    'Your request for ' || trip_record.destination || ' has been accepted by the driver.',
    'unread',
    now()
  );

  return new;
end;
$$;

create or replace function public.notify_booking_cancelled()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  trip_record public.trips%rowtype;
begin
  if new.booking_status <> 'cancelled' or old.booking_status = 'cancelled' then
    return new;
  end if;

  select * into trip_record
  from public.trips
  where id = new.trip_id;

  if not found or trip_record.trip_status = 'cancelled' then
    return new;
  end if;

  insert into public.notifications (
    user_id,
    title,
    body,
    read_status,
    created_at
  ) values (
    trip_record.driver_id,
    'Booking cancelled',
    coalesce(new.passenger_name, 'Passenger') || ' cancelled their booking for ' || trip_record.destination || '.',
    'unread',
    now()
  );

  return new;
end;
$$;

drop trigger if exists on_booking_cancelled_notify on bookings;
create trigger on_booking_cancelled_notify
  after update of booking_status on bookings
  for each row execute procedure public.notify_booking_cancelled();

drop trigger if exists on_booking_accepted_notify on bookings;
create trigger on_booking_accepted_notify
  after update of booking_status on bookings
  for each row execute procedure public.notify_booking_accepted();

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
    coalesce((new.raw_user_meta_data->>'role')::text, 'student'),
    coalesce((new.raw_user_meta_data->>'is_admin')::boolean, coalesce((new.raw_user_meta_data->>'role')::text = 'admin', false)),
    nullif(new.raw_user_meta_data->>'university_id_image', ''),
    nullif(new.raw_user_meta_data->>'driver_license_image', ''),
    coalesce((new.raw_user_meta_data->>'is_verified')::boolean, coalesce((new.raw_user_meta_data->>'role')::text = 'admin', false)),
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
    driver_license_image = excluded.driver_license_image;

  return new;
end;
$$;

create or replace function public.sync_authenticated_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  user_record auth.users%rowtype;
  synced_profile public.profiles;
begin
  select * into user_record
  from auth.users
  where id = auth.uid();

  if not found then
    raise exception 'No authenticated user available';
  end if;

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
    user_record.id,
    coalesce(user_record.raw_user_meta_data->>'full_name', user_record.email),
    user_record.email,
    coalesce(user_record.raw_user_meta_data->>'phone', ''),
    coalesce(user_record.raw_user_meta_data->>'role', 'student'),
    coalesce((user_record.raw_user_meta_data->>'is_admin')::boolean, coalesce(user_record.raw_user_meta_data->>'role' = 'admin', false)),
    nullif(user_record.raw_user_meta_data->>'university_id_image', ''),
    nullif(user_record.raw_user_meta_data->>'driver_license_image', ''),
    coalesce((user_record.raw_user_meta_data->>'is_verified')::boolean, coalesce(user_record.raw_user_meta_data->>'role' = 'admin', false)),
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

  select * into synced_profile
  from public.profiles
  where id = auth.uid();

  return synced_profile;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
`;
