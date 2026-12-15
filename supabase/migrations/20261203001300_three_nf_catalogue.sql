-- The catalogue moves to the 3NF export: countries, locations and properties.
-- The buildings table is removed (its construction year and total floors now
-- live on each property), and property_types is removed too (the type is read
-- from the property title). listings stays as a thin table so swipes and
-- purchases keep a stable key.

drop view if exists public.listing_cards cascade;

delete from public.purchases;
delete from public.swipes;
delete from public.listings;

alter table public.listings drop constraint if exists listings_property_id_fkey;
drop index if exists public.listings_price_idx;
drop table if exists public.properties cascade;
drop table if exists public.buildings cascade;
drop table if exists public.property_types cascade;
drop table if exists public.locations;
drop table if exists public.countries;

create table public.countries (
  country_id text primary key,
  country text not null unique
);

create table public.locations (
  location_id text primary key,
  location text not null,
  country_id text not null references public.countries (country_id) on delete cascade
);

create table public.properties (
  property_id text primary key,
  title text not null,
  building_construction_year integer,
  building_total_floors integer,
  apartment_floor integer,
  apartment_rooms integer,
  apartment_bedrooms integer,
  apartment_bathrooms integer,
  apartment_total_area numeric(8, 1),
  apartment_living_area numeric(8, 1),
  price_in_usd numeric(12, 2) not null check (price_in_usd > 0),
  image text,
  url text,
  country_id text not null references public.countries (country_id),
  location_id text not null references public.locations (location_id)
);

alter table public.listings
  drop column if exists title,
  drop column if exists price_in_usd,
  drop column if exists image_url,
  drop column if exists listing_url;

alter table public.listings
  add constraint listings_property_fk foreign key (property_id)
  references public.properties (property_id) on delete cascade;

create index if not exists properties_country_idx on public.properties (country_id);
create index if not exists properties_location_idx on public.properties (location_id);
create index if not exists properties_price_idx on public.properties (price_in_usd);

-- RLS + policies --------------------------------------------------------------

alter table public.countries enable row level security;
alter table public.locations enable row level security;
alter table public.properties enable row level security;
alter table public.listings enable row level security;

drop policy if exists "countries are readable when signed in" on public.countries;
create policy "countries are readable when signed in" on public.countries
  for select to authenticated using (true);

drop policy if exists "locations are readable when signed in" on public.locations;
create policy "locations are readable when signed in" on public.locations
  for select to authenticated using (true);

drop policy if exists "properties are readable when signed in" on public.properties;
create policy "properties are readable when signed in" on public.properties
  for select to authenticated using (true);

drop policy if exists "listings are readable when signed in" on public.listings;
create policy "listings are readable when signed in" on public.listings
  for select to authenticated using (true);

drop policy if exists "signed-in users add countries" on public.countries;
create policy "signed-in users add countries" on public.countries
  for insert to authenticated with check (true);

drop policy if exists "signed-in users add locations" on public.locations;
create policy "signed-in users add locations" on public.locations
  for insert to authenticated with check (true);

drop policy if exists "signed-in users add properties" on public.properties;
create policy "signed-in users add properties" on public.properties
  for insert to authenticated with check (true);

drop policy if exists "signed-in users add listings" on public.listings;
create policy "signed-in users add listings" on public.listings
  for insert to authenticated with check (true);

drop policy if exists "admins edit countries" on public.countries;
create policy "admins edit countries" on public.countries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins remove countries" on public.countries;
create policy "admins remove countries" on public.countries
  for delete to authenticated using (public.is_admin());

drop policy if exists "admins edit locations" on public.locations;
create policy "admins edit locations" on public.locations
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins remove locations" on public.locations;
create policy "admins remove locations" on public.locations
  for delete to authenticated using (public.is_admin());

drop policy if exists "admins edit properties" on public.properties;
create policy "admins edit properties" on public.properties
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins remove properties" on public.properties;
create policy "admins remove properties" on public.properties
  for delete to authenticated using (public.is_admin());

drop policy if exists "admins edit listings" on public.listings;
create policy "admins edit listings" on public.listings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins remove listings" on public.listings;
create policy "admins remove listings" on public.listings
  for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.countries to authenticated;
grant select, insert, update, delete on public.locations to authenticated;
grant select, insert, update, delete on public.properties to authenticated;
grant select, insert, update, delete on public.listings to authenticated;

-- One card per listing: property + location + country, type read from title --

create or replace view public.listing_cards
with (security_invoker = true) as
select
  li.listing_id,
  li.property_id,
  p.title,
  p.price_in_usd,
  p.image as image_url,
  p.url as listing_url,
  p.country_id,
  p.location_id,
  c.country as country_name,
  l.location,
  p.building_construction_year as construction_year,
  p.building_total_floors as total_floors,
  p.apartment_floor as floor,
  p.apartment_rooms as rooms,
  p.apartment_bedrooms as bedrooms,
  p.apartment_bathrooms as bathrooms,
  p.apartment_total_area as total_area_m2,
  p.apartment_living_area as living_area_m2,
  case
    when p.title ilike 'studio apartment%' then 'Studio Apartment'
    when p.title ilike 'multilevel apartment%' then 'Multilevel Apartment'
    when p.title ilike 'penthouse%' then 'Penthouse'
    when p.title ilike 'apartment%' then 'Apartment'
    when p.title ilike 'villa%' then 'Villa'
    when p.title ilike 'house%' then 'House'
    when p.title ilike 'cottage%' then 'Cottage'
    when p.title ilike 'condo%' then 'Condo'
    else 'Apartment'
  end as type_name
from public.listings li
join public.properties p on p.property_id = li.property_id
join public.locations l on l.location_id = p.location_id
join public.countries c on c.country_id = p.country_id;

grant select on public.listing_cards to authenticated;

-- Deck query: respects preferences, skips swiped, sold and requested homes ----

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
    and not exists (
      select 1 from public.purchases sold
      where sold.listing_id = c.listing_id and sold.status = 'approved'
    )
    and not exists (
      select 1 from public.purchases mine
      where mine.user_id = auth.uid() and mine.listing_id = c.listing_id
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

-- Shortlist query: everything the caller swiped right on ----------------------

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

grant execute on function public.get_deck(integer) to authenticated;
grant execute on function public.get_matches() to authenticated;

-- Data from data/3NF_*.csv ---------------------------------------------------

insert into public.countries (country_id, country) values
  ('C001', 'Turkey'),
  ('C002', 'Thailand'),
  ('C003', 'Georgia'),
  ('C004', 'Montenegro'),
  ('C005', 'Northern Cyprus'),
  ('C006', 'Lithuania'),
  ('C007', 'Belarus'),
  ('C008', 'UAE'),
  ('C009', 'Czech Republic'),
  ('C010', 'Uzbekistan')
on conflict (country_id) do update set
  country = excluded.country;

insert into public.locations (location_id, location, country_id) values
  ('L001', 'Mediterranean Region, Turkey', 'C001'),
  ('L002', 'Kalkan, Mediterranean Region, Kas, Turkey', 'C001'),
  ('L003', 'Mediterranean Region, Antalya, Turkey', 'C001'),
  ('L004', 'Chon Buri Province, Pattaya, Thailand', 'C002'),
  ('L005', 'Abkhazia, Batumi, Georgia', 'C003'),
  ('L006', 'Yesiloez, Mediterranean Region, Alanya, Turkey', 'C001'),
  ('L007', 'Ratisevina-Suscepan-Trebesin, Herceg Novi, Montenegro', 'C004'),
  ('L008', 'Becici, Sveti Stefan, Budva Municipality, Montenegro', 'C004'),
  ('L009', 'Kyrenia, Girne (Kyrenia) District, Northern Cyprus', 'C005'),
  ('L010', 'Herceg Novi, Montenegro', 'C004'),
  ('L011', 'Vilnius County, Vilnius, Vilnius city municipality, Lithuania', 'C006'),
  ('L012', 'Minsk Region, Haranski sielski Saviet, Minsk District, Belarus', 'C007'),
  ('L013', 'UAE', 'C008'),
  ('L014', 'Prague, Czech Republic', 'C009'),
  ('L015', 'Tashkent, Chilanzar District, Uzbekistan', 'C010'),
  ('L016', 'Mediterranean Region, Sekerhane Mahallesi, Alanya, Turkey', 'C001'),
  ('L017', 'Podgorica, Podgorica Capital City, Montenegro', 'C004'),
  ('L018', 'Akarca, Central Anatolia Region, Turkey', 'C001'),
  ('L019', 'Budva, Bar, Bar Municipality, Montenegro', 'C004'),
  ('L020', 'Minsk, Belarus', 'C007'),
  ('L021', 'Phuket Province, Phuket, Thailand', 'C002'),
  ('L022', 'Dobrota, Kotor Municipality, Montenegro', 'C004'),
  ('L023', 'Kotor, Kotor Municipality, Montenegro', 'C004'),
  ('L024', 'Montenegro', 'C004'),
  ('L025', 'Risan, Kotor Municipality, Montenegro', 'C004'),
  ('L026', 'Cekmekoey, Marmara Region, Cekmekoey Askeri Boelge, Turkey', 'C001'),
  ('L027', 'Marmara Region, Istanbul, Turkey', 'C001'),
  ('L028', 'Aegean Region, Fethiye, Turkey', 'C001'),
  ('L029', 'Morinj, Kotor Municipality, Montenegro', 'C004'),
  ('L030', 'Mahmutlar, Mediterranean Region, Alanya, Turkey', 'C001'),
  ('L031', 'Tashkent, Yunusabad district, Uzbekistan', 'C010'),
  ('L032', 'Khanabad, Tashkent Region, Zangiota Tumani, Uzbekistan', 'C010'),
  ('L033', 'Bar, Bar Municipality, Montenegro', 'C004'),
  ('L034', 'Karakocali, Mediterranean Region, Alanya, Turkey', 'C001'),
  ('L035', 'Khanabad, Tashkent, Uzbekistan', 'C010'),
  ('L036', 'Yalci, Mediterranean Region, Alanya, Turkey', 'C001'),
  ('L037', 'KolaÅ¡in Municipality, Montenegro', 'C004'),
  ('L038', 'Boreti, Budva Municipality, Montenegro', 'C004'),
  ('L039', 'Mirzo Ulugbek district, Shaykhontohur Tumani, Uzbekistan', 'C010'),
  ('L040', 'Tashkent, Olmazor district, Uzbekistan', 'C010'),
  ('L041', 'Bahcelievler, Marmara Region, Turkey', 'C001'),
  ('L042', 'Kolasin, KolaÅ¡in Municipality, Montenegro', 'C004'),
  ('L043', 'Tivat, Tivat Municipality, Montenegro', 'C004'),
  ('L044', 'Rafailovici, Sveti Stefan, Budva Municipality, Montenegro', 'C004'),
  ('L045', 'Tashkent, Yashnabad District, Uzbekistan', 'C010'),
  ('L046', 'Marmara Region, Evliya Celebi Mahallesi, Turkey', 'C001'),
  ('L047', 'Payallar, Mediterranean Region, Alanya, Turkey', 'C001'),
  ('L048', 'Sustas, Bar Municipality, Montenegro', 'C004'),
  ('L049', 'Yokuslu, Southeastern Anatolia Region, Dicle, Turkey', 'C001'),
  ('L050', 'Przno, Sveti Stefan, Budva Municipality, Montenegro', 'C004'),
  ('L051', 'Prcanj, Kotor Municipality, Montenegro', 'C004'),
  ('L052', 'Tashkent, Chilanzar district, Uzbekistan', 'C010'),
  ('L053', 'Marmara Region, Turkey', 'C001'),
  ('L054', 'Ciplakli, Mediterranean Region, Alanya, Turkey', 'C001'),
  ('L055', 'Tashkent, Uzbekistan', 'C010'),
  ('L056', 'Mediterranean Region, Alanya, Turkey', 'C001'),
  ('L057', 'Sancaktepe, Marmara Region, Turkey', 'C001'),
  ('L058', 'Uemraniye, Marmara Region, Turkey', 'C001'),
  ('L059', 'Bahcelievler Mahallesi, Marmara Region, Turkey', 'C001'),
  ('L060', 'Radovici, Tivat Municipality, Montenegro', 'C004'),
  ('L061', 'Budva Municipality, Montenegro', 'C004'),
  ('L062', 'Yaylali, Mediterranean Region, Alanya, Turkey', 'C001')
on conflict (location_id) do update set
  location = excluded.location,
  country_id = excluded.country_id;

insert into public.properties (property_id, title, building_construction_year, building_total_floors, apartment_floor, apartment_rooms, apartment_bedrooms, apartment_bathrooms, apartment_total_area, apartment_living_area, price_in_usd, image, url, country_id, location_id) values
  ('P001', 'Apartment in Mediterranean Region, Turkey', 2023, 5, 1, 3, 2, 2, 120, 110, 315209, 'https://realting.com/uploads/bigSlider/ab3/888989d8c45280f0e1e17d633ee94.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1766770', 'C001', 'L001'),
  ('P002', 'Villa in Kalkan, Turkey', 2021, 2, 1, 3, 2, 2, 500, 480, 1108667, 'https://realting.com/uploads/bigSlider/87b/67960b9229216decf200460d37dca.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767446', 'C001', 'L002'),
  ('P003', 'Apartment in Antalya, Turkey', 2023, 5, 2, 2, 1, 1, 65, 60, 173211, 'https://realting.com/uploads/bigSlider/030/a115091710bbd90676afae0ffb1df.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1766776', 'C001', 'L003'),
  ('P004', 'Apartment in Pattaya, Thailand', 2020, 15, 5, 2, 1, 1, 50, 40, 99900, 'https://realting.com/uploads/bigSlider/e9a/e061e09c8544dd3e449393b82e3b8.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754337', 'C002', 'L004'),
  ('P005', 'Apartment in Pattaya, Thailand', 2026, 8, 3, 3, 2, 1, 45, 36, 67000, 'https://realting.com/uploads/bigSlider/453/aa2f3e8c7387dd5f91d4271ecc4e0.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754327', 'C002', 'L004'),
  ('P006', 'Apartment in Batumi, Georgia', 2026, 8, 4, 1, 1, 1, 28, 22, 35622, 'https://realting.com/uploads/bigSlider/16f/406c7a33e86a7ca2f5285bf817e47.webp', 'https://realting.com/property-for-sale/georgia/flatiko-llc/1765932', 'C003', 'L005'),
  ('P007', 'Apartment in Yesiloez, Turkey', 2007, 2, 3, 5, 4, 4, 245, 245, 274415, 'https://realting.com/uploads/bigSlider/9c8/6f1d74ccdc5e0d8153dbcbb49d147.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1732620', 'C001', 'L006'),
  ('P008', 'Studio Apartment in Pattaya, Thailand', 2026, 8, 2, 1, 1, 1, 29, 25, 44700, 'https://realting.com/uploads/bigSlider/b50/f4bbb75591310bcd8fa4a68e2564e.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754393', 'C002', 'L004'),
  ('P009', 'Apartment 1 bathroom in Ratisevina-Suscepan-Trebesin, Montenegro', 2015, 6, 4, 3, 2, 1, 74, 59, 168881, 'https://realting.com/uploads/bigSlider/dd6/fa8ca136c5c1.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1333002', 'C004', 'L007'),
  ('P010', 'Apartment in Becici, Montenegro', 2015, 16, 12, 2, 1, 1, 50, 40, 254404, 'https://realting.com/uploads/bigSlider/820/d3fabba126d2867aaba6a70a114d5.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1674799', 'C004', 'L008'),
  ('P011', 'Penthouse 1 bedroom in Kyrenia, Northern Cyprus', 2023, 1, 1, 2, 1, 2, 96, 86, 199268, 'https://realting.com/uploads/bigSlider/025/e2cc67847670bdedda8a544a3a9d2.webp', 'https://realting.com/property-for-sale/northern-cyprus/properties-and-partners/1721836', 'C005', 'L009'),
  ('P012', 'Apartment in Herceg Novi, Montenegro', 2015, 4, 4, 3, 2, 2, 48, 38, 297706, 'https://realting.com/uploads/bigSlider/18c/290243e0f845686631520ca403956.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1687621', 'C004', 'L010'),
  ('P013', 'house in Vilnius, Lithuania', 2023, 2, 1, 3, 2, 2, 312, 270, 693045, 'https://realting.com/uploads/bigSlider/505/e192ec009e647b593aec02ff65274.webp', 'https://realting.com/property-for-sale/lithuania/crew-estate/1584940', 'C006', 'L011'),
  ('P014', 'Cottage in Haranski sielski Saviet, Belarus', 2017, 3, 1, 3, 2, 2, 555, 481, 295000, 'https://realting.com/uploads/bigSlider/1c6/9af3546b68c741d16c5d0ec40a402.webp', 'https://realting.com/property-for-sale/belarus/ekspressnedvizhimost-rielt-roman/1684279', 'C007', 'L012'),
  ('P015', 'Studio Apartment in UAE, UAE', 2024, 6, 4, 1, 1, 1, 38, 38, 97930, 'https://realting.com/uploads/bigSlider/6e3/0b551cfb6bfe550b5a0f2fe96f10a.webp', 'https://realting.com/property-for-sale/united-arab-emirates/dda-real-estate/1733867', 'C008', 'L013'),
  ('P016', 'Apartment in Prague, Czech Republic', 2023, 4, 2, 4, 2, 1, 54, 54, 314990, 'https://realting.com/uploads/bigSlider/08e/1d546e282854c28aa0458723d10ee.webp', 'https://realting.com/property-for-sale/czech-republic/kv-property-s-r-o/1720630', 'C009', 'L014'),
  ('P017', 'Apartment in Tashkent, Uzbekistan', 2024, 4, 1, 2, 1, 1, 36, 29, 72000, 'https://realting.com/uploads/bigSlider/188/e572e268f2da2b07aebfba8610d7a.webp', 'https://realting.com/uzbekistan/property/1768138', 'C010', 'L015'),
  ('P018', 'Penthouse 3 bedrooms in Alanya, Turkey', 2022, 5, 5, 4, 3, 2, 150, 135, 260863, 'https://realting.com/uploads/bigSlider/66a/f86207a2b18ae3ca5308808b5066e.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1731560', 'C001', 'L016'),
  ('P019', 'Apartment in Pattaya, Thailand', 2021, 8, 6, 1, 1, 1, 25, 20, 42642, 'https://realting.com/uploads/bigSlider/d41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654716', 'C002', 'L004'),
  ('P020', 'Apartment in Pattaya, Thailand', 2021, 8, 6, 1, 1, 1, 25, 20, 42642, 'https://realting.com/uploads/bigSlider/d41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1674139', 'C002', 'L004'),
  ('P021', 'Apartment in Podgorica, Montenegro', 2015, 6, 2, 6, 5, 2, 128, 101, 228147, 'https://realting.com/uploads/bigSlider/879/830a99c33c5b7.webp', 'https://realting.com/property-for-sale/montenegro/athos/852234', 'C004', 'L017'),
  ('P022', 'Apartment in Akarca, Turkey', 2022, 5, 3, 3, 2, 2, 110, 87, 304177, 'https://realting.com/uploads/bigSlider/909/2f9e68462f5d7c5c23d27ba0f2504.webp', 'https://realting.com/property-for-sale/turkey/stay-property/1638198', 'C001', 'L018'),
  ('P023', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 1, 48, 38, 288036, 'https://realting.com/uploads/bigSlider/877/fad2272a68f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/298058', 'C004', 'L019'),
  ('P024', 'Apartment in Minsk, Belarus', 1955, 4, 4, 3, 2, 2, 72, 44, 122000, 'https://realting.com/uploads/bigSlider/d92/7f86997a514b043e5336faad30f3a.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768043', 'C007', 'L020'),
  ('P025', 'Apartment in Pattaya, Thailand', 2021, 8, 8, 1, 1, 1, 25, 20, 44809, 'https://realting.com/uploads/bigSlider/d41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654723', 'C002', 'L004'),
  ('P026', 'Apartment in Phuket, Thailand', 2021, 8, 4, 2, 1, 1, 35, 28, 46800, 'https://realting.com/uploads/bigSlider/1a1/ac0e1a76f6ddf4cd84929052f6706.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1518538', 'C002', 'L021'),
  ('P027', 'Apartment in Minsk, Belarus', 2013, 16, 2, 3, 2, 2, 100, 50, 159000, 'https://realting.com/uploads/bigSlider/0ea/d9cb8220ff1d8becfa66307a28bf6.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768046', 'C007', 'L020'),
  ('P028', 'Apartment in Pattaya, Thailand', 2021, 8, 7, 2, 1, 1, 22, 17, 38862, 'https://realting.com/uploads/bigSlider/943/9afc8fc93f786ce2bdffddae20c79.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1672102', 'C002', 'L004'),
  ('P029', 'Apartment in Becici, Montenegro', 2015, 6, 4, 3, 2, 1, 85, 67, 240211, 'https://realting.com/uploads/bigSlider/3ce/90e912c4bd23d.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297669', 'C004', 'L008'),
  ('P030', 'Apartment in Becici, Montenegro', 2015, 6, 4, 3, 2, 2, 88, 70, 210668, 'https://realting.com/uploads/bigSlider/aae/89167b59c60a3.webp', 'https://realting.com/property-for-sale/montenegro/estate-monte-group/1524052', 'C004', 'L008'),
  ('P031', 'Apartment in Dobrota, Montenegro', 2015, 6, 4, 3, 2, 2, 108, 86, 288036, 'https://realting.com/uploads/bigSlider/492/0235b454fb6b7.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1271895', 'C004', 'L022'),
  ('P032', 'Apartment in Kotor, Montenegro', 2015, 6, 4, 2, 1, 1, 78, 62, 263037, 'https://realting.com/uploads/bigSlider/e7c/c99b7204c6681b0c1b7c7168e22d7.webp', 'https://realting.com/property-for-sale/montenegro/westhill-property-d-o-o/1748046', 'C004', 'L023'),
  ('P033', 'Apartment in Becici, Montenegro', 2015, 6, 4, 3, 2, 2, 160, 127, 321731, 'https://realting.com/uploads/bigSlider/f10/ee6d903f83c41.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289454', 'C004', 'L008'),
  ('P034', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 3, 2, 2, 104, 82, 271732, 'https://realting.com/uploads/bigSlider/b14/e148aa6c79d33.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1524289', 'C004', 'L024'),
  ('P035', 'Apartment in Dobrota, Montenegro', 2015, 6, 4, 3, 2, 1, 101, 80, 286881, 'https://realting.com/uploads/bigSlider/052/740edcc3c36894368edc21623a431.webp', 'https://realting.com/property-for-sale/montenegro/vector-estate-montenegro/1760802', 'C004', 'L022'),
  ('P036', 'Apartment in Budva, Montenegro', 2018, 4, 4, 3, 2, 2, 89, 50, 258558, 'https://realting.com/uploads/bigSlider/73e/6d32408984ba34cb93071c325ded8.webp', 'https://realting.com/property-for-sale/montenegro/mnestate/1667409', 'C004', 'L019'),
  ('P037', 'Apartment in Podgorica, Montenegro', 2015, 6, 2, 6, 5, 2, 149, 118, 289126, 'https://realting.com/uploads/bigSlider/533/1f1e0cce78c07.webp', 'https://realting.com/property-for-sale/montenegro/athos/852071', 'C004', 'L017'),
  ('P038', 'Apartment in Risan, Montenegro', 2015, 1, 1, 3, 2, 3, 110, 87, 325426, 'https://realting.com/uploads/bigSlider/638/e92cb852247cf.webp', 'https://realting.com/property-for-sale/montenegro/value-one/122505', 'C004', 'L025'),
  ('P039', 'Apartment in Cekmekoey, Turkey', 2023, 5, 3, 3, 2, 1, 154, 122, 325547, 'https://realting.com/uploads/bigSlider/693/00ad73883b4c6c443a82295271dd4.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1758038', 'C001', 'L026'),
  ('P040', 'Apartment in Istanbul, Turkey', 2023, 5, 3, 3, 2, 2, 210, 166, 337000, 'https://realting.com/uploads/bigSlider/29c/8643985257cbf.webp', 'https://realting.com/property-for-sale/turkey/right-home-real-estate-consultancy/1273447', 'C001', 'L027'),
  ('P041', 'Villa in Fethiye, Turkey', 2024, 2, 1, 3, 2, 2, 220, 200, 239124, 'https://realting.com/uploads/bigSlider/73c/58d4d3505d179a07c4c55203cf442.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767952', 'C001', 'L028'),
  ('P042', 'Condo in Phuket, Thailand', 2021, 8, 5, 2, 1, 1, 31, 27, 50607, 'https://realting.com/uploads/bigSlider/dc0/1c93ef54243ab.webp', 'https://realting.com/property-for-sale/thailand/phuket-buy-house/768952', 'C002', 'L021'),
  ('P043', 'Condo in Phuket, Thailand', 2021, 8, 5, 2, 1, 1, 30, 26, 51545, 'https://realting.com/uploads/bigSlider/b33/1d52d0ea5241f.webp', 'https://realting.com/property-for-sale/thailand/phuket-buy-house/769625', 'C002', 'L021'),
  ('P044', 'Apartment in Pattaya, Thailand', 2021, 8, 1, 1, 1, 1, 25, 20, 37365, 'https://realting.com/uploads/bigSlider/d41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654708', 'C002', 'L004'),
  ('P045', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 1, 70, 55, 259721, 'https://realting.com/uploads/bigSlider/dab/5015aada4925b.webp', 'https://realting.com/property-for-sale/montenegro/victory-united-doo/1632634', 'C004', 'L019'),
  ('P046', 'Apartment in Herceg Novi, Montenegro', 2015, 6, 4, 2, 1, 1, 96, 76, 233690, 'https://realting.com/uploads/bigSlider/638/d853413dac46f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289424', 'C004', 'L010'),
  ('P047', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 90, 71, 307601, 'https://realting.com/uploads/bigSlider/9dc/36e466462646b.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1393812', 'C004', 'L019'),
  ('P048', 'Apartment in Herceg Novi, Montenegro', 2014, 6, 4, 3, 2, 2, 86, 68, 260863, 'https://realting.com/uploads/bigSlider/51c/4ab6355bc4e5c4e0385fc4cadcd90.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297987', 'C004', 'L010'),
  ('P049', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 4, 3, 2, 90, 71, 369556, 'https://realting.com/uploads/bigSlider/558/539d4a674ce5e01b7a639ac9f6759.webp', 'https://realting.com/property-for-sale/montenegro/mercury-group/1521756', 'C004', 'L024'),
  ('P050', 'Apartment in Budva, Montenegro', 2015, 6, 3, 3, 2, 1, 77, 61, 309775, 'https://realting.com/uploads/bigSlider/75a/98c999b84a633.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/1250091', 'C004', 'L019'),
  ('P051', 'Apartment in Morinj, Montenegro', 2015, 6, 4, 3, 2, 2, 92, 73, 273000, 'https://realting.com/uploads/bigSlider/377/e3ea594867bbe314dd82bf31a3a3c.webp', 'https://realting.com/property-for-sale/montenegro/first-realty/1696478', 'C004', 'L029'),
  ('P052', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 118, 93, 349100, 'https://realting.com/uploads/bigSlider/733/0d62c96534727.webp', 'https://realting.com/property-for-sale/montenegro/estate-monte-group/1275832', 'C004', 'L019'),
  ('P053', 'Apartment in Becici, Montenegro', 2015, 6, 4, 3, 2, 2, 90, 71, 260863, 'https://realting.com/uploads/bigSlider/142/04fc645b37ceb.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1632801', 'C004', 'L008'),
  ('P054', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 104, 82, 298905, 'https://realting.com/uploads/bigSlider/d43/427e0be8526cb.webp', 'https://realting.com/property-for-sale/montenegro/montbel-d-o-o/407873', 'C004', 'L019'),
  ('P055', 'Apartment in Mahmutlar, Turkey', 2023, 5, 3, 3, 2, 1, 96, 76, 309775, 'https://realting.com/uploads/bigSlider/bcd/8e88e3f62d1097988bb1a3a081e7b.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1707138', 'C001', 'L030'),
  ('P056', 'Apartment in Alanya, Turkey', 2023, 1, 1, 4, 3, 2, 140, 111, 331789, 'https://realting.com/uploads/bigSlider/b6b/1a949495e9293.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542534', 'C001', 'L016'),
  ('P057', 'Apartment in Tashkent, Uzbekistan', 2024, 10, 3, 3, 1, 2, 85, 67, 125000, 'https://realting.com/uploads/bigSlider/e16/5a5e5041323f18df6c469d1e1cf94.webp', 'https://realting.com/uzbekistan/property/1767950', 'C010', 'L031'),
  ('P058', 'Apartment in Khanabad, Uzbekistan', 2024, 6, 4, 2, 1, 1, 64, 51, 190000, 'https://realting.com/uploads/bigSlider/c78/3960b5dc3b1d7222a9e7c23f36dc6.webp', 'https://realting.com/uzbekistan/property/1767896', 'C010', 'L032'),
  ('P059', 'Apartment in Pattaya, Thailand', 2016, 20, 1, 1, 1, 1, 24, 19, 55000, 'https://realting.com/uploads/bigSlider/cfc/50d507a566115a016ae04d7ae7168.webp', 'https://realting.com/property-for-sale/thailand/rieltor-bez-granic/1716616', 'C002', 'L004'),
  ('P060', 'Apartment in Pattaya, Thailand', 2021, 8, 8, 1, 1, 1, 23, 18, 42437, 'https://realting.com/uploads/bigSlider/943/9afc8fc93f786ce2bdffddae20c79.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654724', 'C002', 'L004'),
  ('P061', 'Apartment in Pattaya, Thailand', 2021, 8, 8, 1, 1, 1, 24, 19, 42749, 'https://realting.com/uploads/bigSlider/a44/bade8edafe6952405bf9165e34985.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1674153', 'C002', 'L004'),
  ('P062', 'Apartment in Bar, Montenegro', 2015, 6, 4, 4, 3, 2, 100, 79, 237571, 'https://realting.com/uploads/bigSlider/4a4/236daad895667.webp', 'https://realting.com/property-for-sale/montenegro/vevi/1599401', 'C004', 'L033'),
  ('P063', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 71, 56, 222820, 'https://realting.com/uploads/bigSlider/4e8/952666c567633.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297553', 'C004', 'L019'),
  ('P064', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 80, 63, 228255, 'https://realting.com/uploads/bigSlider/53d/4cc4fcc9c0353.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289446', 'C004', 'L019'),
  ('P065', 'Apartment in Budva, Montenegro', 2015, 6, 4, 4, 3, 2, 104, 82, 259744, 'https://realting.com/uploads/bigSlider/3af/361011fdcc833.webp', 'https://realting.com/property-for-sale/montenegro/es35-com/1584792', 'C004', 'L019'),
  ('P066', 'Apartment in Herceg Novi, Montenegro', 2015, 6, 4, 3, 2, 2, 68, 54, 201200, 'https://realting.com/uploads/bigSlider/4d9/4b6c894d4547b.webp', 'https://realting.com/property-for-sale/montenegro/estate-monte-group/1237429', 'C004', 'L010'),
  ('P067', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 92, 73, 249993, 'https://realting.com/uploads/bigSlider/892/8e1d2dc6e4753.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/282644', 'C004', 'L019'),
  ('P068', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 100, 79, 253596, 'https://realting.com/uploads/bigSlider/024/c5df8b8cf8b061e22d115d59d7e13.webp', 'https://realting.com/property-for-sale/montenegro/recom/1739985', 'C004', 'L019'),
  ('P069', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 3, 2, 2, 180, 143, 233690, 'https://realting.com/uploads/bigSlider/ae5/18311db7a7883.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1606401', 'C004', 'L024'),
  ('P070', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 92, 73, 272200, 'https://realting.com/uploads/bigSlider/8c0/f2b4ef09594cb.webp', 'https://realting.com/property-for-sale/montenegro/estate-monte-group/1514878', 'C004', 'L019'),
  ('P071', 'Apartment in Karakocali, Turkey', 2023, 9, 3, 3, 2, 2, 110, 87, 290687, 'https://realting.com/uploads/bigSlider/d4d/330397234cfd.webp', 'https://realting.com/property-for-sale/turkey/zera-homes/1534240', 'C001', 'L034'),
  ('P072', 'Apartment in Tashkent, Uzbekistan', 2024, 9, 7, 2, 1, 1, 62, 49, 120000, 'https://realting.com/uploads/bigSlider/62f/ee1e7e0580ff613ec8669d0abe746.webp', 'https://realting.com/uzbekistan/property/1767732', 'C010', 'L015'),
  ('P073', 'Apartment in Khanabad, Uzbekistan', 2024, 9, 2, 2, 1, 1, 95, 75, 110000, 'https://realting.com/uploads/bigSlider/0e4/255979cdb7a320b32f1596d8a8978.webp', 'https://realting.com/uzbekistan/property/1764970', 'C010', 'L035'),
  ('P074', 'Apartment in Akarca, Turkey', 2021, 6, 2, 2, 1, 1, 55, 44, 314122, 'https://realting.com/uploads/bigSlider/2be/0d409826a26edde6c545638e7c2fb.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1750824', 'C001', 'L018'),
  ('P075', 'Studio Apartment in Pattaya, Thailand', 2021, 8, 1, 1, 1, 1, 23, 20, 44993, 'https://realting.com/uploads/bigSlider/186/d20401043314f337fbe4ecd0d68a1.webp', 'https://realting.com/property-for-sale/thailand/ilya/1754073', 'C002', 'L004'),
  ('P076', 'Apartment in Yalci, Turkey', 2023, 8, 5, 4, 3, 2, 150, 119, 227168, 'https://realting.com/uploads/bigSlider/8a6/38a34c36c0705be35e67858a62161.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1767857', 'C001', 'L036'),
  ('P077', 'Apartment in KolaÅ¡in Municipality, Montenegro', 2015, 6, 4, 3, 2, 2, 77, 61, 226238, 'https://realting.com/uploads/bigSlider/a18/9dd111bd66563.webp', 'https://realting.com/property-for-sale/montenegro/a-place-in-montenegro/794047', 'C004', 'L037'),
  ('P078', 'Apartment in Karakocali, Turkey', 2023, 4, 2, 3, 2, 2, 110, 87, 257602, 'https://realting.com/uploads/bigSlider/867/75e478ca9a4b50ce05ceb7355538e.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1767856', 'C001', 'L034'),
  ('P079', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 2, 1, 1, 64, 51, 197821, 'https://realting.com/uploads/bigSlider/c65/858ea38b0d477.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1583659', 'C004', 'L024'),
  ('P080', 'Apartment in Becici, Montenegro', 2015, 6, 4, 4, 2, 2, 87, 69, 249741, 'https://realting.com/uploads/bigSlider/95c/aaf3a830af087.webp', 'https://realting.com/property-for-sale/montenegro/es35-com/1574269', 'C004', 'L008'),
  ('P081', 'Apartment in Becici, Montenegro', 2015, 6, 4, 3, 2, 2, 54, 43, 255428, 'https://realting.com/uploads/bigSlider/a79/54cfa6010a2f8642afef69b742526.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1766251', 'C004', 'L008'),
  ('P082', 'Apartment in Herceg Novi, Montenegro', 2015, 6, 4, 3, 2, 2, 86, 68, 336948, 'https://realting.com/uploads/bigSlider/48a/76a6d03afd3507d4ead2fa30372ea.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1363640', 'C004', 'L010'),
  ('P083', 'Apartment in Becici, Montenegro', 2015, 6, 4, 3, 2, 2, 106, 84, 313600, 'https://realting.com/uploads/bigSlider/8b2/a91a5b338460b27b28e9487420bfa.webp', 'https://realting.com/property-for-sale/montenegro/estate-monte-group/1275831', 'C004', 'L008'),
  ('P084', 'Apartment in Boreti, Montenegro', 2014, 6, 4, 2, 1, 1, 51, 40, 228255, 'https://realting.com/uploads/bigSlider/cea/e6f748a0e1d496ab9d47efa7fabbc.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/569563', 'C004', 'L038'),
  ('P085', 'Apartment in Budva, Montenegro', 2015, 6, 4, 2, 1, 1, 47, 37, 271732, 'https://realting.com/uploads/bigSlider/c21/0befeb98baa55c27af2e81b407cac.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1741704', 'C004', 'L019'),
  ('P086', 'Apartment in Budva, Montenegro', 2015, 6, 1, 4, 3, 1, 100, 79, 284716, 'https://realting.com/uploads/bigSlider/ce1/3d8239a5ab1b1.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1519656', 'C004', 'L019'),
  ('P087', 'Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 16, 14, 3, 2, 2, 76, 60, 105261, 'https://realting.com/uploads/bigSlider/743/4b4fc6bc9e06882c4d18c8544f68c.webp', 'https://realting.com/uzbekistan/property/1760546', 'C010', 'L039'),
  ('P088', 'Apartment in Tashkent, Uzbekistan', 2024, 13, 12, 3, 2, 2, 81, 64, 121000, 'https://realting.com/uploads/bigSlider/c96/d7183205d77c93dffbdf06ddb53ea.webp', 'https://realting.com/uzbekistan/property/1766899', 'C010', 'L040'),
  ('P089', 'Apartment in Karakocali, Turkey', 2025, 11, 1, 2, 1, 1, 92, 50, 286406, 'https://realting.com/uploads/bigSlider/0ac/18e044aa8439305e319cddabf4654.webp', 'https://realting.com/property-for-sale/turkey/rpt/1745558', 'C001', 'L034'),
  ('P090', 'Apartment in Istanbul, Turkey', 2023, 5, 3, 1, 3, 3, 141, 112, 336000, 'https://realting.com/uploads/bigSlider/53a/8aa47ac325cb3.webp', 'https://realting.com/property-for-sale/turkey/trem-global/1272554', 'C001', 'L027'),
  ('P091', 'Apartment in Mahmutlar, Turkey', 2023, 11, 7, 3, 2, 2, 110, 87, 308855, 'https://realting.com/uploads/bigSlider/673/fc4940cc33867.webp', 'https://realting.com/property-for-sale/turkey/zera-homes/1630113', 'C001', 'L030'),
  ('P092', 'Apartment in Bahcelievler, Turkey', 2024, 13, 3, 2, 1, 1, 64, 43, 310861, 'https://realting.com/uploads/bigSlider/62b/7faabf4fb23cfe03596b5d3845960.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1728332', 'C001', 'L041'),
  ('P093', 'Apartment in Alanya, Turkey', 2023, 3, 3, 3, 2, 2, 80, 63, 273580, 'https://realting.com/uploads/bigSlider/46f/eaa0a56c6a42b.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1559458', 'C001', 'L016'),
  ('P094', 'Apartment in Mahmutlar, Turkey', 2023, 5, 3, 4, 3, 1, 132, 105, 282601, 'https://realting.com/uploads/bigSlider/312/89ae6ed28fa44ee062482cdb763e2.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1707143', 'C001', 'L030'),
  ('P095', 'Apartment in Kolasin, Montenegro', 2015, 6, 4, 2, 1, 1, 45, 36, 279647, 'https://realting.com/uploads/bigSlider/dac/94a2085df842deb0854332aa91507.webp', 'https://realting.com/property-for-sale/montenegro/leo-estate/1672847', 'C004', 'L042'),
  ('P096', 'Apartment in Alanya, Turkey', 2023, 3, 3, 3, 2, 2, 100, 79, 197909, 'https://realting.com/uploads/bigSlider/741/f8cd9e6823233.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1556281', 'C001', 'L016'),
  ('P097', 'Multilevel Apartments 3 bedrooms in Bar, Montenegro', 2015, 6, 5, 4, 3, 2, 95, 82, 271868, 'https://realting.com/uploads/bigSlider/da3/32baaf0608af4412e024c4e5b0e7f.webp', 'https://realting.com/property-for-sale/montenegro/peters-group-real-estate/1749586', 'C004', 'L033'),
  ('P098', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 100, 79, 268143, 'https://realting.com/uploads/bigSlider/3cc/cad191e186b59.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1272225', 'C004', 'L019'),
  ('P099', 'Apartment in Kotor, Montenegro', 2015, 6, 4, 3, 2, 2, 108, 86, 307601, 'https://realting.com/uploads/bigSlider/b43/bb26c8a516b916731f4eeae671eaa.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1363931', 'C004', 'L023'),
  ('P100', 'Apartment in Tivat, Montenegro', 2015, 6, 4, 1, 1, 1, 64, 64, 316296, 'https://realting.com/uploads/bigSlider/faf/fde9c77c0916be6ab9d1e9d1cbf23.webp', 'https://realting.com/property-for-sale/montenegro/vector-estate-montenegro/1760780', 'C004', 'L043'),
  ('P101', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 5, 4, 4, 168, 133, 303036, 'https://realting.com/uploads/bigSlider/392/d4425d4ccb59b.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1520407', 'C004', 'L024'),
  ('P102', 'Apartment in Rafailovici, Montenegro', 2015, 9, 6, 2, 1, 1, 44, 35, 214349, 'https://realting.com/uploads/bigSlider/6cb/0c99e5012b767.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1297116', 'C004', 'L044'),
  ('P103', 'Apartment in Rafailovici, Montenegro', 2015, 6, 4, 3, 2, 2, 85, 67, 271732, 'https://realting.com/uploads/bigSlider/fed/ecd8e26ada6ad89768084d2860944.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1363698', 'C004', 'L044'),
  ('P104', 'Apartment in Tashkent, Uzbekistan', 2024, 16, 4, 3, 2, 1, 79, 63, 93589, 'https://realting.com/uploads/bigSlider/777/ca9de5fd7cf6e84df2ba0b586f90f.webp', 'https://realting.com/uzbekistan/property/1760037', 'C010', 'L045'),
  ('P105', 'Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 10, 4, 2, 1, 1, 58, 46, 120000, 'https://realting.com/uploads/bigSlider/77b/f45d3fbac9a5f841ca06ca6f58e25.webp', 'https://realting.com/uzbekistan/property/1765320', 'C010', 'L039'),
  ('P106', 'Apartment in Tashkent, Uzbekistan', 2024, 8, 3, 3, 2, 2, 92, 73, 110000, 'https://realting.com/uploads/bigSlider/b9f/2f83efe28efc8ae9845ec4243e4f3.webp', 'https://realting.com/uzbekistan/property/1764568', 'C010', 'L045'),
  ('P107', 'Apartment in Alanya, Turkey', 2023, 11, 11, 3, 2, 2, 90, 71, 302685, 'https://realting.com/uploads/bigSlider/994/accd6213b3327.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1540067', 'C001', 'L016'),
  ('P108', 'Apartment in Mahmutlar, Turkey', 2023, 12, 12, 4, 3, 2, 105, 83, 290210, 'https://realting.com/uploads/bigSlider/4cc/332b4b2e5e463.webp', 'https://realting.com/property-for-sale/turkey/rieltor-bez-granic/1548462', 'C001', 'L030'),
  ('P109', 'Apartment in Alanya, Turkey', 2023, 3, 3, 2, 1, 1, 50, 40, 339135, 'https://realting.com/uploads/bigSlider/723/02d5acbe67423.webp', 'https://realting.com/property-for-sale/turkey/zera-homes/1488511', 'C001', 'L016'),
  ('P110', 'Apartment in Akarca, Turkey', 2023, 6, 2, 4, 3, 2, 150, 119, 251080, 'https://realting.com/uploads/bigSlider/8b7/95f4c281ebe8a7ba90a03592d9a41.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1750527', 'C001', 'L018'),
  ('P111', 'Apartment in Evliya Celebi Mahallesi, Turkey', 2023, 5, 3, 2, 1, 1, 96, 76, 305605, 'https://realting.com/uploads/bigSlider/e64/9a38b46239c57.webp', 'https://realting.com/property-for-sale/turkey/realty-group/1533929', 'C001', 'L046'),
  ('P112', 'Penthouse 2 bedrooms in Mahmutlar, Turkey', 2024, 9, 9, 3, 2, 2, 135, 117, 266297, 'https://realting.com/uploads/bigSlider/507/e328ef5e4492402092b9e6c2b8525.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1730828', 'C001', 'L030'),
  ('P113', 'Apartment in Alanya, Turkey', 2023, 2, 2, 3, 2, 2, 85, 67, 180447, 'https://realting.com/uploads/bigSlider/7a4/c0bd9be0342e3.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1538567', 'C001', 'L016'),
  ('P114', 'Apartment in Payallar, Turkey', 2023, 5, 3, 4, 3, 1, 110, 87, 210864, 'https://realting.com/uploads/bigSlider/352/82d3644545db6ad033022fd694e1d.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1707119', 'C001', 'L047'),
  ('P115', 'Apartment in Sustas, Montenegro', 2015, 6, 4, 3, 2, 2, 82, 65, 244559, 'https://realting.com/uploads/bigSlider/41c/a838a2d2d67ab972522d1383e3991.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1664428', 'C004', 'L048'),
  ('P116', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 4, 3, 2, 96, 76, 325970, 'https://realting.com/uploads/bigSlider/b4e/ce66cc2c21c35.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1151494', 'C004', 'L024'),
  ('P117', 'Apartment in Tivat, Montenegro', 2015, 6, 4, 1, 1, 1, 65, 65, 271732, 'https://realting.com/uploads/bigSlider/63a/0015775c4e569030a4a71536c0db4.webp', 'https://realting.com/property-for-sale/montenegro/vector-estate-montenegro/1760783', 'C004', 'L043'),
  ('P118', 'Apartment in Herceg Novi, Montenegro', 2015, 6, 4, 3, 2, 2, 80, 63, 236700, 'https://realting.com/uploads/bigSlider/674/e13ff17956ea76ebea48f7d51bf73.webp', 'https://realting.com/property-for-sale/montenegro/estate-monte-group/1570017', 'C004', 'L010'),
  ('P119', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 3, 2, 2, 71, 56, 293471, 'https://realting.com/uploads/bigSlider/09f/e7692a5aa119c41676651392fcf5c.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/705685', 'C004', 'L024'),
  ('P120', 'Apartment in Kotor, Montenegro', 2015, 6, 4, 4, 3, 3, 126, 100, 288036, 'https://realting.com/uploads/bigSlider/a18/da7a8b941057f.webp', 'https://realting.com/property-for-sale/montenegro/montbel-d-o-o/407938', 'C004', 'L023'),
  ('P121', 'Apartment in Tashkent, Uzbekistan', 2024, 16, 3, 2, 2, 1, 57, 45, 83864, 'https://realting.com/uploads/bigSlider/777/ca9de5fd7cf6e84df2ba0b586f90f.webp', 'https://realting.com/uzbekistan/property/1760160', 'C010', 'L045'),
  ('P122', 'Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 16, 14, 1, 1, 1, 69, 55, 91509, 'https://realting.com/uploads/bigSlider/743/4b4fc6bc9e06882c4d18c8544f68c.webp', 'https://realting.com/uzbekistan/property/1760496', 'C010', 'L039'),
  ('P123', 'Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 25, 8, 2, 1, 1, 52, 41, 125000, 'https://realting.com/uploads/bigSlider/2a2/dd8915af78bf474d0686581d75411.webp', 'https://realting.com/uzbekistan/property/1764714', 'C010', 'L039'),
  ('P124', 'Multilevel Apartments 4 rooms in Tashkent, Uzbekistan', 2024, 8, 1, 4, 3, 2, 96, 83, 115000, 'https://realting.com/uploads/bigSlider/8a4/481b41eb008fa222d21906b36e08c.webp', 'https://realting.com/uzbekistan/property/1767020', 'C010', 'L045'),
  ('P125', 'Apartment in Karakocali, Turkey', 2021, 5, 2, 2, 1, 1, 43, 34, 298905, 'https://realting.com/uploads/bigSlider/83d/3438cdcc93437.webp', 'https://realting.com/property-for-sale/turkey/liga-real-estate/1627413', 'C001', 'L034'),
  ('P126', 'Apartment in Antalya, Turkey', 2014, 5, 3, 3, 2, 1, 100, 75, 249993, 'https://realting.com/uploads/bigSlider/61d/0d8eed4322a149799f19558a0bb92.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1732159', 'C001', 'L003'),
  ('P127', 'Apartment in Alanya, Turkey', 2023, 4, 4, 6, 5, 1, 275, 218, 320147, 'https://realting.com/uploads/bigSlider/918/86556d98979b5.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542027', 'C001', 'L016'),
  ('P128', 'Apartment in Istanbul, Turkey', 2023, 5, 3, 1, 4, 4, 190, 151, 300000, 'https://realting.com/uploads/bigSlider/381/f6100c7c2fdc7.webp', 'https://realting.com/property-for-sale/turkey/trem-global/1272841', 'C001', 'L027'),
  ('P129', 'Apartment in Istanbul, Turkey', 2025, 14, 3, 2, 1, 1, 70, 55, 241298, 'https://realting.com/uploads/bigSlider/e10/1c882590db7f60b750b8fb2b7e3f9.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1751459', 'C001', 'L027'),
  ('P130', 'Apartment in Yokuslu, Turkey', 2023, 4, 4, 3, 2, 2, 70, 55, 178028, 'https://realting.com/uploads/bigSlider/85f/851f407d27678ac1853dba2fa8bcd.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1699765', 'C001', 'L049'),
  ('P131', 'Apartment in Alanya, Turkey', 2023, 3, 3, 3, 2, 2, 110, 87, 158751, 'https://realting.com/uploads/bigSlider/a5e/a497ce018a52f.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1540506', 'C001', 'L016'),
  ('P132', 'Apartment in Budva, Montenegro', 2015, 6, 2, 3, 2, 2, 61, 48, 216514, 'https://realting.com/uploads/bigSlider/2ae/926694e49e4e3.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1657318', 'C004', 'L019'),
  ('P133', 'Apartment in Przno, Montenegro', 2015, 6, 4, 2, 1, 1, 74, 59, 271732, 'https://realting.com/uploads/bigSlider/062/a43c2c8091736bc233ad1bdd31766.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1558432', 'C004', 'L050'),
  ('P134', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 68, 54, 271732, 'https://realting.com/uploads/bigSlider/7c1/a0c7eaad2e3c2e31c0487dde84eaf.webp', 'https://realting.com/property-for-sale/montenegro/estate-monte-group/1733856', 'C004', 'L019'),
  ('P135', 'Apartment in Bar, Montenegro', 2015, 6, 4, 3, 2, 2, 250, 198, 282601, 'https://realting.com/uploads/bigSlider/a75/57ddbfda00d72003662807b4274fa.webp', 'https://realting.com/property-for-sale/montenegro/zuma-real-estate-ltd/1363895', 'C004', 'L033'),
  ('P136', 'Apartment in KolaÅ¡in Municipality, Montenegro', 2015, 6, 4, 3, 2, 1, 60, 48, 308748, 'https://realting.com/uploads/bigSlider/7c0/507176cc8927f.webp', 'https://realting.com/property-for-sale/montenegro/a-place-in-montenegro/794031', 'C004', 'L037'),
  ('P137', 'Apartment in Prcanj, Montenegro', 2015, 6, 4, 3, 2, 3, 97, 77, 255739, 'https://realting.com/uploads/bigSlider/188/35cae6fc362e008f390897f312136.webp', 'https://realting.com/property-for-sale/montenegro/first-realty/1707506', 'C004', 'L051'),
  ('P138', 'Apartment in Budva, Montenegro', 2015, 6, 4, 2, 1, 1, 78, 62, 285862, 'https://realting.com/uploads/bigSlider/c6d/892435a13e5e3.webp', 'https://realting.com/property-for-sale/montenegro/westhill-property-d-o-o/1418927', 'C004', 'L019'),
  ('P139', 'Studio Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 9, 3, 1, 1, 1, 43, 37, 92767, 'https://realting.com/uploads/bigSlider/3aa/bc3983b62cd39c960adff8a58f963.webp', 'https://realting.com/uzbekistan/property/1717516', 'C010', 'L039'),
  ('P140', 'Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 16, 4, 3, 2, 2, 76, 60, 102397, 'https://realting.com/uploads/bigSlider/743/4b4fc6bc9e06882c4d18c8544f68c.webp', 'https://realting.com/uzbekistan/property/1760515', 'C010', 'L039'),
  ('P141', 'Apartment in Tashkent, Uzbekistan', 2023, 51, 4, 1, 1, 1, 33, 26, 48500, 'https://realting.com/uploads/bigSlider/255/3ad3e8a6258ab.webp', 'https://realting.com/uzbekistan/property/1463830', 'C010', 'L052'),
  ('P142', 'Apartment in Akarca, Turkey', 2023, 9, 7, 3, 2, 2, 120, 95, 274993, 'https://realting.com/uploads/bigSlider/2da/e309745a0673faf1726acf3e305ba.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1751244', 'C001', 'L018'),
  ('P143', 'Apartment in Marmara Region, Turkey', 2023, 5, 3, 2, 1, 1, 70, 55, 321900, 'https://realting.com/uploads/bigSlider/ae4/35080edeb3a33.webp', 'https://realting.com/property-for-sale/turkey/partners-global/809523', 'C001', 'L053'),
  ('P144', 'Apartment in Alanya, Turkey', 2023, 3, 3, 5, 4, 4, 185, 147, 291043, 'https://realting.com/uploads/bigSlider/2d4/556564daab507.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542315', 'C001', 'L016'),
  ('P145', 'Apartment in Karakocali, Turkey', 2022, 4, 3, 3, 2, 2, 95, 82, 288036, 'https://realting.com/uploads/bigSlider/67a/3b1bcaad4bb849a9568077f47e1ed.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1731875', 'C001', 'L034'),
  ('P146', 'Apartment in Alanya, Turkey', 2023, 4, 4, 3, 2, 2, 120, 95, 227013, 'https://realting.com/uploads/bigSlider/c46/099e4593c3ccf.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542114', 'C001', 'L016'),
  ('P147', 'Apartment in Alanya, Turkey', 2020, 4, 4, 3, 2, 1, 93, 75, 248071, 'https://realting.com/uploads/bigSlider/638/7b098678a9e27.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1584787', 'C001', 'L016'),
  ('P148', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 3, 2, 2, 79, 63, 211951, 'https://realting.com/uploads/bigSlider/539/1442b3bd7308f.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/125171', 'C004', 'L024'),
  ('P149', 'Apartment in Ciplakli, Turkey', 2023, 1, 1, 3, 2, 2, 75, 59, 178330, 'https://realting.com/uploads/bigSlider/174/8dcaf162c6497.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1538355', 'C001', 'L054'),
  ('P150', 'Apartment in Becici, Montenegro', 2015, 6, 4, 3, 2, 2, 62, 49, 188691, 'https://realting.com/uploads/bigSlider/072/01c81e70153bf01251ffbbad3d195.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1271694', 'C004', 'L008'),
  ('P151', 'Apartment in Morinj, Montenegro', 2015, 6, 4, 3, 2, 2, 89, 70, 286623, 'https://realting.com/uploads/bigSlider/e59/cbc4c0ec8cc93.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/282553', 'C004', 'L029'),
  ('P152', 'Apartment in Bar, Montenegro', 2015, 6, 4, 4, 3, 2, 196, 155, 315209, 'https://realting.com/uploads/bigSlider/a74/2bbb841e1a933.webp', 'https://realting.com/property-for-sale/montenegro/westhill-property-d-o-o/1532002', 'C004', 'L033'),
  ('P153', 'Apartment in Becici, Montenegro', 2015, 6, 4, 2, 1, 1, 79, 63, 249993, 'https://realting.com/uploads/bigSlider/a77/946b2b01b1a27.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289170', 'C004', 'L008'),
  ('P154', 'Apartment in Becici, Montenegro', 2015, 6, 5, 4, 3, 2, 101, 80, 286881, 'https://realting.com/uploads/bigSlider/7a2/c84aab32c8e57.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1297433', 'C004', 'L008'),
  ('P155', 'Studio Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 7, 4, 1, 1, 1, 43, 37, 92767, 'https://realting.com/uploads/bigSlider/422/f3b9757ec65f906c18dfb7e0b7ce5.webp', 'https://realting.com/uzbekistan/property/1719905', 'C010', 'L039'),
  ('P156', 'Apartment in Dobrota, Montenegro', 2015, 6, 4, 3, 2, 1, 76, 60, 244559, 'https://realting.com/uploads/bigSlider/a7a/1a77abc39868fd3f3b3d12aa96d9f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297549', 'C004', 'L022'),
  ('P157', 'Apartment in Tashkent, Uzbekistan', 2025, 11, 8, 2, 1, 1, 76, 44, 90021, 'https://realting.com/uploads/bigSlider/276/01134eae08447ec4b371b6f01f9c2.webp', 'https://realting.com/uzbekistan/property/1717476', 'C010', 'L015'),
  ('P158', 'Apartment in Tashkent, Uzbekistan', 2024, 8, 4, 2, 2, 2, 70, 55, 115000, 'https://realting.com/uploads/bigSlider/795/7d1d51cae5d62e8983d35891c9ba9.webp', 'https://realting.com/uzbekistan/property/1755744', 'C010', 'L055'),
  ('P159', 'Apartment in Tashkent, Uzbekistan', 2024, 9, 5, 2, 1, 1, 65, 51, 120000, 'https://realting.com/uploads/bigSlider/afe/ef07c195c8169e6c3c6e2c548ba56.webp', 'https://realting.com/uzbekistan/property/1757181', 'C010', 'L015'),
  ('P160', 'Apartment in Alanya, Turkey', 2014, 9, 8, 1, 2, 2, 130, 103, 294511, 'https://realting.com/uploads/bigSlider/2d2/2432d1d7ec0a1b88412b5badead02.webp', 'https://realting.com/property-for-sale/turkey/redtower-property/1747962', 'C001', 'L056'),
  ('P161', 'Apartment in Sancaktepe, Turkey', 2024, 12, 3, 3, 2, 1, 114, 90, 253254, 'https://realting.com/uploads/bigSlider/68f/330b0edc9a05762a1e2e15ba502e5.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1751196', 'C001', 'L057'),
  ('P162', 'Penthouse 2 bedrooms in Karakocali, Turkey', 2024, 6, 6, 3, 2, 2, 130, 110, 276080, 'https://realting.com/uploads/bigSlider/b86/723fda8ae1029a15381c5f89b811f.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1729980', 'C001', 'L034'),
  ('P163', 'Apartment in Ciplakli, Turkey', 2023, 4, 3, 3, 2, 1, 97, 77, 244559, 'https://realting.com/uploads/bigSlider/132/7f127af94122a6e7b816fbd492c2d.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1685141', 'C001', 'L054'),
  ('P164', 'Apartment in Marmara Region, Turkey', 2025, 15, 3, 2, 1, 1, 63, 49, 266297, 'https://realting.com/uploads/bigSlider/94e/d46c1e171420aab463f7231592c59.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1727617', 'C001', 'L053'),
  ('P165', 'Apartment in Ciplakli, Turkey', 2023, 6, 6, 2, 1, 1, 70, 55, 227013, 'https://realting.com/uploads/bigSlider/46c/b8cd9e121553b.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1552325', 'C001', 'L054'),
  ('P166', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 1, 98, 78, 196257, 'https://realting.com/uploads/bigSlider/70d/045ecb14c68ef.webp', 'https://realting.com/property-for-sale/montenegro/victory-united-doo/1627264', 'C004', 'L019'),
  ('P167', 'Apartment in Budva, Montenegro', 2015, 6, 4, 2, 2, 2, 90, 90, 199995, 'https://realting.com/uploads/bigSlider/6a4/febbc6e39839790a68e1365533b4e.webp', 'https://realting.com/property-for-sale/montenegro/vector-estate-montenegro/1760770', 'C004', 'L019'),
  ('P168', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 1, 76, 60, 183691, 'https://realting.com/uploads/bigSlider/8b6/bea137b88db63584608fc7d3c5154.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/1233353', 'C004', 'L019'),
  ('P169', 'Apartment in Budva, Montenegro', 2015, 6, 5, 3, 2, 2, 73, 58, 295310, 'https://realting.com/uploads/bigSlider/8c2/a374c003d70e73505085e4cd5be28.webp', 'https://realting.com/property-for-sale/montenegro/galeo-d-o-o/1522975', 'C004', 'L019'),
  ('P170', 'Apartment in Becici, Montenegro', 2023, 7, 4, 3, 2, 2, 75, 50, 292221, 'https://realting.com/uploads/bigSlider/c16/4556a93becf212694561b15462d32.webp', 'https://realting.com/property-for-sale/montenegro/mnestate/1668616', 'C004', 'L008'),
  ('P171', 'Apartment in Becici, Montenegro', 2015, 6, 6, 3, 2, 1, 84, 67, 322605, 'https://realting.com/uploads/bigSlider/48d/ef616c36c2d81.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1507445', 'C004', 'L008'),
  ('P172', 'Apartment in Budva, Montenegro', 2015, 6, 4, 2, 2, 2, 92, 92, 270645, 'https://realting.com/uploads/bigSlider/45d/aa5cbde416eda7f6ddd9221a57808.webp', 'https://realting.com/property-for-sale/montenegro/vector-estate-montenegro/1760797', 'C004', 'L019'),
  ('P173', 'Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 12, 6, 3, 2, 2, 81, 64, 86631, 'https://realting.com/uploads/bigSlider/e0e/7548247c3808f694ef69a96767591.webp', 'https://realting.com/uzbekistan/property/1760350', 'C010', 'L039'),
  ('P174', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 4, 3, 2, 103, 82, 260863, 'https://realting.com/uploads/bigSlider/4f6/abd67ba4e8d3ddeb12a698e70dd4c.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1676573', 'C004', 'L024'),
  ('P175', 'Apartment in Tashkent, Uzbekistan', 2024, 16, 11, 2, 1, 1, 62, 49, 84158, 'https://realting.com/uploads/bigSlider/777/ca9de5fd7cf6e84df2ba0b586f90f.webp', 'https://realting.com/uzbekistan/property/1760165', 'C010', 'L045'),
  ('P176', 'Apartment in Tashkent, Uzbekistan', 2023, 6, 1, 2, 1, 1, 54, 43, 111844, 'https://realting.com/uploads/bigSlider/597/c76facaa6a1d25dcc1566245a800d.webp', 'https://realting.com/uzbekistan/property/1759237', 'C010', 'L045'),
  ('P177', 'Apartment in Karakocali, Turkey', 2023, 4, 4, 4, 3, 2, 215, 170, 290687, 'https://realting.com/uploads/bigSlider/649/69c2db488fd83.webp', 'https://realting.com/property-for-sale/turkey/zera-homes/1594120', 'C001', 'L034'),
  ('P178', 'Apartment in Uemraniye, Turkey', 2024, 16, 3, 3, 2, 1, 92, 61, 296731, 'https://realting.com/uploads/bigSlider/bca/74277a22d775fa16b042a81eb4a43.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1726382', 'C001', 'L058'),
  ('P179', 'Apartment in Karakocali, Turkey', 2023, 1, 1, 4, 3, 2, 111, 88, 275168, 'https://realting.com/uploads/bigSlider/540/cfa4c5e919567.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1540352', 'C001', 'L034'),
  ('P180', 'Apartment in Alanya, Turkey', 2023, 1, 1, 3, 2, 2, 79, 63, 238655, 'https://realting.com/uploads/bigSlider/e39/1e60a6acc9473.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1538151', 'C001', 'L016'),
  ('P181', 'Apartment in Bahcelievler Mahallesi, Turkey', 2023, 5, 3, 3, 2, 2, 97, 77, 235863, 'https://realting.com/uploads/bigSlider/422/eb5976524b553f68cb342b76446f8.webp', 'https://realting.com/property-for-sale/turkey/deniz-estate/1634315', 'C001', 'L059'),
  ('P182', 'Apartment in Alanya, Turkey', 2023, 8, 2, 2, 1, 1, 50, 40, 235082, 'https://realting.com/uploads/bigSlider/167/c7f899093d191.webp', 'https://realting.com/property-for-sale/turkey/zera-homes/1526835', 'C001', 'L016'),
  ('P183', 'Apartment in Alanya, Turkey', 2023, 1, 1, 3, 2, 2, 110, 87, 206376, 'https://realting.com/uploads/bigSlider/5cf/3837c12cc8da1.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542225', 'C001', 'L016'),
  ('P184', 'Apartment in Budva, Montenegro', 2015, 6, 4, 3, 2, 2, 75, 59, 187495, 'https://realting.com/uploads/bigSlider/c1a/c19470b3be4d3.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289284', 'C004', 'L019'),
  ('P185', 'Apartment in Radovici, Montenegro', 2015, 6, 4, 3, 2, 2, 86, 68, 254400, 'https://realting.com/uploads/bigSlider/d6a/5a52aa85a38a7.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/1040616', 'C004', 'L060'),
  ('P186', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 3, 2, 2, 60, 48, 183821, 'https://realting.com/uploads/bigSlider/64e/6840a3946f3f9.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/527636', 'C004', 'L024'),
  ('P187', 'Apartment in Prcanj, Montenegro', 2015, 6, 4, 5, 4, 4, 270, 214, 298905, 'https://realting.com/uploads/bigSlider/63e/4c90f10393ff.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1272144', 'C004', 'L051'),
  ('P188', 'Apartment in Budva Municipality, Montenegro', 2015, 6, 7, 3, 2, 2, 78, 62, 327546, 'https://realting.com/uploads/bigSlider/42d/5292dc2583f4f.webp', 'https://realting.com/property-for-sale/montenegro/ms-invest/1002297', 'C004', 'L061'),
  ('P189', 'Apartment in Podgorica, Montenegro', 2015, 6, 5, 5, 4, 2, 111, 88, 270727, 'https://realting.com/uploads/bigSlider/b9e/8b09282aaa6d7.webp', 'https://realting.com/property-for-sale/montenegro/athos/852243', 'C004', 'L017'),
  ('P190', 'Apartment in Herceg Novi, Montenegro', 2015, 6, 4, 2, 1, 1, 86, 68, 254400, 'https://realting.com/uploads/bigSlider/d8c/d3fefd5be3cc64039b06a4ae5d732.webp', 'https://realting.com/property-for-sale/montenegro/estate-monte-group/1545602', 'C004', 'L010'),
  ('P191', 'Apartment in Tashkent, Uzbekistan', 2024, 15, 12, 3, 2, 2, 81, 64, 85603, 'https://realting.com/uploads/bigSlider/2ae/d374f489c2ab35d78e23a8c036c7a.webp', 'https://realting.com/uzbekistan/property/1760295', 'C010', 'L040'),
  ('P192', 'Apartment in Montenegro, Montenegro', 2015, 6, 4, 2, 1, 1, 74, 59, 265428, 'https://realting.com/uploads/bigSlider/443/d7a81965b23b5.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/407612', 'C004', 'L024'),
  ('P193', 'Apartment in Mirzo Ulugbek district, Uzbekistan', 2024, 16, 10, 3, 2, 2, 92, 73, 117369, 'https://realting.com/uploads/bigSlider/743/4b4fc6bc9e06882c4d18c8544f68c.webp', 'https://realting.com/uzbekistan/property/1760416', 'C010', 'L039'),
  ('P194', 'Apartment in Alanya, Turkey', 2017, 5, 1, 2, 1, 1, 65, 51, 271732, 'https://realting.com/uploads/bigSlider/c9f/eb6f76f038d4fa1a540dad96788fd.webp', 'https://realting.com/property-for-sale/turkey/liga-real-estate/1711425', 'C001', 'L016'),
  ('P195', 'Multilevel Apartments 2 bedrooms in Karakocali, Turkey', 2015, 4, 1, 1, 2, 2, 130, 113, 288793, 'https://realting.com/uploads/bigSlider/5ad/a0330898e3a28a3f78302ea6bdb6e.webp', 'https://realting.com/property-for-sale/turkey/redtower-property/1747957', 'C001', 'L034'),
  ('P196', 'Apartment in Yaylali, Turkey', 2023, 5, 3, 3, 2, 1, 70, 55, 234233, 'https://realting.com/uploads/bigSlider/6d3/a155b778d8da28a626c1e061fb7ca.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1685200', 'C001', 'L062'),
  ('P197', 'Apartment in Alanya, Turkey', 2023, 5, 3, 3, 2, 1, 130, 103, 245263, 'https://realting.com/uploads/bigSlider/f3c/81c0fe8230737.webp', 'https://realting.com/property-for-sale/turkey/dda-real-estate/1656840', 'C001', 'L056'),
  ('P198', 'Apartment in Yaylali, Turkey', 2023, 5, 2, 3, 2, 1, 150, 119, 303253, 'https://realting.com/uploads/bigSlider/f28/abd042e4e7d4e2a7ebd62a46ebe76.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1685330', 'C001', 'L062'),
  ('P199', 'Apartment in Alanya, Turkey', 2023, 9, 7, 3, 2, 2, 110, 87, 209234, 'https://realting.com/uploads/bigSlider/132/76b5a381e634c1408847c16cba394.webp', 'https://realting.com/property-for-sale/turkey/premium-real-estate-nsm/1750755', 'C001', 'L016')
on conflict (property_id) do update set
  title = excluded.title,
  building_construction_year = excluded.building_construction_year,
  building_total_floors = excluded.building_total_floors,
  apartment_floor = excluded.apartment_floor,
  apartment_rooms = excluded.apartment_rooms,
  apartment_bedrooms = excluded.apartment_bedrooms,
  apartment_bathrooms = excluded.apartment_bathrooms,
  apartment_total_area = excluded.apartment_total_area,
  apartment_living_area = excluded.apartment_living_area,
  price_in_usd = excluded.price_in_usd,
  image = excluded.image,
  url = excluded.url,
  country_id = excluded.country_id,
  location_id = excluded.location_id;

insert into public.listings (listing_id, property_id) values
  ('P001', 'P001'),
  ('P002', 'P002'),
  ('P003', 'P003'),
  ('P004', 'P004'),
  ('P005', 'P005'),
  ('P006', 'P006'),
  ('P007', 'P007'),
  ('P008', 'P008'),
  ('P009', 'P009'),
  ('P010', 'P010'),
  ('P011', 'P011'),
  ('P012', 'P012'),
  ('P013', 'P013'),
  ('P014', 'P014'),
  ('P015', 'P015'),
  ('P016', 'P016'),
  ('P017', 'P017'),
  ('P018', 'P018'),
  ('P019', 'P019'),
  ('P020', 'P020'),
  ('P021', 'P021'),
  ('P022', 'P022'),
  ('P023', 'P023'),
  ('P024', 'P024'),
  ('P025', 'P025'),
  ('P026', 'P026'),
  ('P027', 'P027'),
  ('P028', 'P028'),
  ('P029', 'P029'),
  ('P030', 'P030'),
  ('P031', 'P031'),
  ('P032', 'P032'),
  ('P033', 'P033'),
  ('P034', 'P034'),
  ('P035', 'P035'),
  ('P036', 'P036'),
  ('P037', 'P037'),
  ('P038', 'P038'),
  ('P039', 'P039'),
  ('P040', 'P040'),
  ('P041', 'P041'),
  ('P042', 'P042'),
  ('P043', 'P043'),
  ('P044', 'P044'),
  ('P045', 'P045'),
  ('P046', 'P046'),
  ('P047', 'P047'),
  ('P048', 'P048'),
  ('P049', 'P049'),
  ('P050', 'P050'),
  ('P051', 'P051'),
  ('P052', 'P052'),
  ('P053', 'P053'),
  ('P054', 'P054'),
  ('P055', 'P055'),
  ('P056', 'P056'),
  ('P057', 'P057'),
  ('P058', 'P058'),
  ('P059', 'P059'),
  ('P060', 'P060'),
  ('P061', 'P061'),
  ('P062', 'P062'),
  ('P063', 'P063'),
  ('P064', 'P064'),
  ('P065', 'P065'),
  ('P066', 'P066'),
  ('P067', 'P067'),
  ('P068', 'P068'),
  ('P069', 'P069'),
  ('P070', 'P070'),
  ('P071', 'P071'),
  ('P072', 'P072'),
  ('P073', 'P073'),
  ('P074', 'P074'),
  ('P075', 'P075'),
  ('P076', 'P076'),
  ('P077', 'P077'),
  ('P078', 'P078'),
  ('P079', 'P079'),
  ('P080', 'P080'),
  ('P081', 'P081'),
  ('P082', 'P082'),
  ('P083', 'P083'),
  ('P084', 'P084'),
  ('P085', 'P085'),
  ('P086', 'P086'),
  ('P087', 'P087'),
  ('P088', 'P088'),
  ('P089', 'P089'),
  ('P090', 'P090'),
  ('P091', 'P091'),
  ('P092', 'P092'),
  ('P093', 'P093'),
  ('P094', 'P094'),
  ('P095', 'P095'),
  ('P096', 'P096'),
  ('P097', 'P097'),
  ('P098', 'P098'),
  ('P099', 'P099'),
  ('P100', 'P100'),
  ('P101', 'P101'),
  ('P102', 'P102'),
  ('P103', 'P103'),
  ('P104', 'P104'),
  ('P105', 'P105'),
  ('P106', 'P106'),
  ('P107', 'P107'),
  ('P108', 'P108'),
  ('P109', 'P109'),
  ('P110', 'P110'),
  ('P111', 'P111'),
  ('P112', 'P112'),
  ('P113', 'P113'),
  ('P114', 'P114'),
  ('P115', 'P115'),
  ('P116', 'P116'),
  ('P117', 'P117'),
  ('P118', 'P118'),
  ('P119', 'P119'),
  ('P120', 'P120'),
  ('P121', 'P121'),
  ('P122', 'P122'),
  ('P123', 'P123'),
  ('P124', 'P124'),
  ('P125', 'P125'),
  ('P126', 'P126'),
  ('P127', 'P127'),
  ('P128', 'P128'),
  ('P129', 'P129'),
  ('P130', 'P130'),
  ('P131', 'P131'),
  ('P132', 'P132'),
  ('P133', 'P133'),
  ('P134', 'P134'),
  ('P135', 'P135'),
  ('P136', 'P136'),
  ('P137', 'P137'),
  ('P138', 'P138'),
  ('P139', 'P139'),
  ('P140', 'P140'),
  ('P141', 'P141'),
  ('P142', 'P142'),
  ('P143', 'P143'),
  ('P144', 'P144'),
  ('P145', 'P145'),
  ('P146', 'P146'),
  ('P147', 'P147'),
  ('P148', 'P148'),
  ('P149', 'P149'),
  ('P150', 'P150'),
  ('P151', 'P151'),
  ('P152', 'P152'),
  ('P153', 'P153'),
  ('P154', 'P154'),
  ('P155', 'P155'),
  ('P156', 'P156'),
  ('P157', 'P157'),
  ('P158', 'P158'),
  ('P159', 'P159'),
  ('P160', 'P160'),
  ('P161', 'P161'),
  ('P162', 'P162'),
  ('P163', 'P163'),
  ('P164', 'P164'),
  ('P165', 'P165'),
  ('P166', 'P166'),
  ('P167', 'P167'),
  ('P168', 'P168'),
  ('P169', 'P169'),
  ('P170', 'P170'),
  ('P171', 'P171'),
  ('P172', 'P172'),
  ('P173', 'P173'),
  ('P174', 'P174'),
  ('P175', 'P175'),
  ('P176', 'P176'),
  ('P177', 'P177'),
  ('P178', 'P178'),
  ('P179', 'P179'),
  ('P180', 'P180'),
  ('P181', 'P181'),
  ('P182', 'P182'),
  ('P183', 'P183'),
  ('P184', 'P184'),
  ('P185', 'P185'),
  ('P186', 'P186'),
  ('P187', 'P187'),
  ('P188', 'P188'),
  ('P189', 'P189'),
  ('P190', 'P190'),
  ('P191', 'P191'),
  ('P192', 'P192'),
  ('P193', 'P193'),
  ('P194', 'P194'),
  ('P195', 'P195'),
  ('P196', 'P196'),
  ('P197', 'P197'),
  ('P198', 'P198'),
  ('P199', 'P199')
on conflict (listing_id) do update set
  property_id = excluded.property_id;
