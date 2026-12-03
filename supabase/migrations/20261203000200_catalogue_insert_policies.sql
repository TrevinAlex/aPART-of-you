-- The app adds homes from the \"Add home\" screen, so signed-in users need
-- INSERT on the catalogue tables. RLS decides which rows; these grants decide
-- whether the role may write to the table at all — without them the insert
-- comes back as \"permission denied for table ...\".

grant insert on public.buildings to authenticated;
grant insert on public.properties to authenticated;
grant insert on public.listings to authenticated;

drop policy if exists "signed-in users add buildings" on public.buildings;
create policy "signed-in users add buildings" on public.buildings
  for insert to authenticated with check (true);

drop policy if exists "signed-in users add properties" on public.properties;
create policy "signed-in users add properties" on public.properties
  for insert to authenticated with check (true);

drop policy if exists "signed-in users add listings" on public.listings;
create policy "signed-in users add listings" on public.listings
  for insert to authenticated with check (true);
