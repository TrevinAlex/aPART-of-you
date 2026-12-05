-- Admin console: a small flag on the profile plus the write access the console
-- needs. The app reads listings through public.listing_cards, which is backed by
-- buildings → properties → listings, so an edit or delete touches those tables.

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- Reads the caller's flag without tripping profile RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- Bootstrap: every account that exists when this migration runs becomes an
-- admin, so the owner can sign in to the console immediately. Accounts created
-- afterwards are ordinary users. To promote another account later:
--   update public.profiles set is_admin = true
--   where id = (select id from auth.users where email = 'someone@example.com');
update public.profiles set is_admin = true where is_admin = false;

grant update, delete on public.buildings to authenticated;
grant update, delete on public.properties to authenticated;
grant update, delete on public.listings to authenticated;

drop policy if exists "admins edit buildings" on public.buildings;
create policy "admins edit buildings" on public.buildings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins remove buildings" on public.buildings;
create policy "admins remove buildings" on public.buildings
  for delete to authenticated
  using (public.is_admin());

drop policy if exists "admins edit properties" on public.properties;
create policy "admins edit properties" on public.properties
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins remove properties" on public.properties;
create policy "admins remove properties" on public.properties
  for delete to authenticated
  using (public.is_admin());

drop policy if exists "admins edit listings" on public.listings;
create policy "admins edit listings" on public.listings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins remove listings" on public.listings;
create policy "admins remove listings" on public.listings
  for delete to authenticated
  using (public.is_admin());
