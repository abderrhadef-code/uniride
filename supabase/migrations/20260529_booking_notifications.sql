-- Booking notifications persistence for Supabase.
-- Apply this migration so booking creation and acceptance write notification rows into public.notifications.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_status text not null default 'unread' check (read_status in ('unread', 'read')),
  created_at timestamptz not null default now()
);

alter table public.bookings
  add column if not exists passenger_name text;

update public.bookings
set passenger_name = coalesce(passenger_name, passenger_id::text)
where passenger_name is null;

alter table public.bookings
  alter column passenger_name set not null;

alter table public.notifications enable row level security;

drop policy if exists "Users can read notifications" on public.notifications;
drop policy if exists "Users can create notifications" on public.notifications;
drop policy if exists "Users can update their notifications" on public.notifications;

create policy "Users can read notifications"
  on public.notifications
  for select
  using (auth.uid() = user_id);

create policy "Users can create notifications"
  on public.notifications
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their notifications"
  on public.notifications
  for update
  using (auth.uid() = user_id);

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

drop trigger if exists on_trip_cancelled_notify on public.trips;
create trigger on_trip_cancelled_notify
  after update of trip_status on public.trips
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

drop trigger if exists on_booking_created_notify on public.bookings;
create trigger on_booking_created_notify
  after insert on public.bookings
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

drop trigger if exists on_booking_cancelled_notify on public.bookings;
create trigger on_booking_cancelled_notify
  after update of booking_status on public.bookings
  for each row execute procedure public.notify_booking_cancelled();

drop trigger if exists on_booking_accepted_notify on public.bookings;
create trigger on_booking_accepted_notify
  after update of booking_status on public.bookings
  for each row execute procedure public.notify_booking_accepted();
