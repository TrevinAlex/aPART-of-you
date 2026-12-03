-- Every added home must upload a photo. They go to one public bucket capped at
-- 2 MB and limited to the image types the form accepts.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-photos',
  'listing-photos',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "signed-in users upload listing photos" on storage.objects;
create policy "signed-in users upload listing photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'listing-photos');

drop policy if exists "listing photos are readable" on storage.objects;
create policy "listing photos are readable" on storage.objects
  for select using (bucket_id = 'listing-photos');
