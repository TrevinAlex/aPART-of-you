-- aPART-of-you · Supabase schema
-- Matches the supplied export: why.csv (property_types), aint.csv (buildings),
-- tell.csv (properties), pleaseee.csv (listings).
-- Run this first, then seed.sql, in the Supabase SQL editor.

create extension if not exists pgcrypto;

-- 1. Reference tables, exactly as exported ------------------------------------

create table if not exists public.property_types (
  property_type_id integer primary key,
  type_name text not null unique
);

create table if not exists public.buildings (
  building_id text primary key,
  country_name text not null,
  region text,
  city text,
  location text,
  construction_year integer,
  total_floors integer
);

create table if not exists public.properties (
  property_id text primary key,
  building_id text not null references public.buildings (building_id) on delete cascade,
  property_type_id integer not null references public.property_types (property_type_id),
  floor integer,
  rooms integer,
  bedrooms integer,
  bathrooms integer,
  total_area_m2 numeric(8, 1),
  living_area_m2 numeric(8, 1)
);

create table if not exists public.listings (
  listing_id text primary key,
  property_id text not null unique references public.properties (property_id) on delete cascade,
  title text not null,
  price_in_usd numeric(12, 2) not null check (price_in_usd > 0),
  image_url text,
  listing_url text,
  created_at timestamptz not null default now()
);

create index if not exists properties_building_idx on public.properties (building_id);
create index if not exists listings_price_idx on public.listings (price_in_usd);

-- 2. App tables ----------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

-- One row per person: the filter the deck is built from.
create table if not exists public.preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  country_name text not null default 'Any country',
  min_price numeric(12, 2) not null default 0,
  max_price numeric(12, 2) not null default 1200000,
  min_bedrooms integer not null default 0,
  types text[] not null default '{}',
  move_in text,
  updated_at timestamptz not null default now(),
  constraint preferences_budget_order check (min_price < max_price)
);

-- Every like and pass.
create table if not exists public.swipes (
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id text not null references public.listings (listing_id) on delete cascade,
  direction text not null check (direction in ('like', 'pass')),
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index if not exists swipes_user_direction_idx on public.swipes (user_id, direction);

-- 3. The query the app reads: one card per listing, all four tables joined -----

create or replace view public.listing_cards
with (security_invoker = true) as
select
  l.listing_id,
  l.property_id,
  l.title,
  l.price_in_usd,
  l.image_url,
  l.listing_url,
  b.building_id,
  b.country_name,
  b.region,
  b.city,
  b.construction_year,
  b.total_floors,
  p.property_type_id,
  t.type_name,
  p.floor,
  p.rooms,
  p.bedrooms,
  p.bathrooms,
  p.total_area_m2,
  p.living_area_m2
from public.listings l
join public.properties p on p.property_id = l.property_id
join public.buildings b on b.building_id = p.building_id
join public.property_types t on t.property_type_id = p.property_type_id;

-- 4. Deck query: respects the caller's preferences, skips what they've swiped --

create or replace function public.get_deck(p_limit integer default 60)
returns setof public.listing_cards
language sql
stable
security invoker
set search_path = public
as $$
  select c.*
  from public.listing_cards c
  left join public.preferences pr on pr.user_id = auth.uid()
  where not exists (
      select 1 from public.swipes s
      where s.user_id = auth.uid() and s.listing_id = c.listing_id
    )
    and (
      pr.country_name is null
      or pr.country_name = 'Any country'
      or c.country_name = pr.country_name
    )
    and c.price_in_usd >= coalesce(pr.min_price, 0)
    and c.price_in_usd <= coalesce(pr.max_price, 1200000)
    and coalesce(c.bedrooms, 0) >= coalesce(pr.min_bedrooms, 0)
    and (
      pr.types is null
      or cardinality(pr.types) = 0
      or c.type_name = any (pr.types)
    )
  order by c.listing_id
  limit greatest(1, least(coalesce(p_limit, 60), 500));
$$;

-- 5. Shortlist query: everything the caller swiped right on --------------------

create or replace function public.get_matches()
returns setof public.listing_cards
language sql
stable
security invoker
set search_path = public
as $$
  select c.*
  from public.swipes s
  join public.listing_cards c on c.listing_id = s.listing_id
  where s.user_id = auth.uid() and s.direction = 'like'
  order by s.created_at desc;
$$;

-- 6. Row level security --------------------------------------------------------

alter table public.property_types enable row level security;
alter table public.buildings enable row level security;
alter table public.properties enable row level security;
alter table public.listings enable row level security;
alter table public.profiles enable row level security;
alter table public.preferences enable row level security;
alter table public.swipes enable row level security;

drop policy if exists "catalogue is readable when signed in" on public.property_types;
create policy "catalogue is readable when signed in" on public.property_types
  for select to authenticated using (true);

drop policy if exists "buildings are readable when signed in" on public.buildings;
create policy "buildings are readable when signed in" on public.buildings
  for select to authenticated using (true);

drop policy if exists "properties are readable when signed in" on public.properties;
create policy "properties are readable when signed in" on public.properties
  for select to authenticated using (true);

drop policy if exists "listings are readable when signed in" on public.listings;
create policy "listings are readable when signed in" on public.listings
  for select to authenticated using (true);

drop policy if exists "people manage their own profile" on public.profiles;
create policy "people manage their own profile" on public.profiles
  for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "people manage their own preferences" on public.preferences;
create policy "people manage their own preferences" on public.preferences
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "people manage their own swipes" on public.swipes;
create policy "people manage their own swipes" on public.swipes
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select on public.listing_cards to authenticated;
grant execute on function public.get_deck(integer) to authenticated;
grant execute on function public.get_matches() to authenticated;

-- 7. Create a profile row for every new signup --------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
