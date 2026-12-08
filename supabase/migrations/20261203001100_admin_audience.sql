-- Admin warnings: before an edit or delete, the console asks which people are
-- already attached to a listing (saved it or bought it) so the admin can tell
-- them. Emails live in auth.users, which RLS hides, so this runs as the owner
-- and refuses anyone who is not an admin.

create or replace function public.listing_audience(p_listing_id text)
returns table (email text, full_name text, reason text)
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    u.email::text,
    coalesce(p.full_name, '')::text,
    case when pu.user_id is not null then 'bought' else 'saved' end::text
  from (
    select s.user_id
    from public.swipes s
    where s.listing_id = p_listing_id and s.direction = 'like'
    union
    select pc.user_id
    from public.purchases pc
    where pc.listing_id = p_listing_id
  ) people
  join auth.users u on u.id = people.user_id
  left join public.profiles p on p.id = people.user_id
  left join public.purchases pu
    on pu.user_id = people.user_id and pu.listing_id = p_listing_id
  where public.is_admin()
  order by u.email;
$$;

grant execute on function public.listing_audience(text) to authenticated;
