-- Buying now asks first: a user requests a home, an admin confirms it, and only
-- then does the home count as sold and leave every catalogue and deck.

alter table public.purchases
  add column if not exists status text not null default 'pending';
alter table public.purchases
  add column if not exists requested_at timestamptz not null default now();
alter table public.purchases
  add column if not exists decided_at timestamptz;

-- Everything bought before this migration is already a done deal.
update public.purchases set status = 'approved' where status <> 'approved';

alter table public.purchases drop constraint if exists purchases_status_check;
alter table public.purchases add constraint purchases_status_check
  check (status in ('pending', 'approved', 'rejected'));

-- One approved purchase per listing. Several people may ask at the same time;
-- approving one turns the others down.
alter table public.purchases drop constraint if exists purchases_listing_unique;
create unique index if not exists purchases_one_approved
  on public.purchases (listing_id) where status = 'approved';

-- Users may only read and cancel their own rows. Status changes belong to an
-- admin, so there is no update policy for them.
drop policy if exists "people manage their own purchases" on public.purchases;
drop policy if exists "people read their own purchases" on public.purchases;
drop policy if exists "people ask to buy" on public.purchases;
drop policy if exists "people cancel their own pending" on public.purchases;
drop policy if exists "admins decide purchases" on public.purchases;

create policy "people read their own purchases" on public.purchases
  for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

create policy "people ask to buy" on public.purchases
  for insert to authenticated
  with check (auth.uid() = user_id and status = 'pending');

create policy "people cancel their own pending" on public.purchases
  for delete to authenticated
  using (auth.uid() = user_id and status = 'pending');

create policy "admins decide purchases" on public.purchases
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Asking to buy. Returns 'sold' when someone else already owns the home,
-- 'pending' when the request is in, so the app can word the toast.
create or replace function public.request_purchase(p_listing_id text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;

  if not exists (select 1 from public.listings where listing_id = p_listing_id) then
    return 'missing';
  end if;

  if exists (
    select 1 from public.purchases
    where listing_id = p_listing_id and status = 'approved'
  ) then
    return 'sold';
  end if;

  insert into public.purchases (user_id, listing_id, status, requested_at, decided_at)
  values (auth.uid(), p_listing_id, 'pending', now(), null)
  on conflict (user_id, listing_id) do update
    set status = 'pending', requested_at = now(), decided_at = null;

  return 'pending';
end
$$;

revoke all on function public.request_purchase(text) from public;
grant execute on function public.request_purchase(text) to authenticated;

-- Admin queue: who asked for which home, oldest first.
create or replace function public.purchase_requests()
returns table (
  listing_id text,
  user_id uuid,
  email text,
  full_name text,
  requested_at timestamptz
)
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    p.listing_id,
    p.user_id,
    u.email::text,
    coalesce(pr.full_name, '')::text,
    p.requested_at
  from public.purchases p
  join auth.users u on u.id = p.user_id
  left join public.profiles pr on pr.id = p.user_id
  where p.status = 'pending' and public.is_admin()
  order by p.requested_at;
$$;

revoke all on function public.purchase_requests() from public;
grant execute on function public.purchase_requests() to authenticated;

-- Admin decision. Returns 'approved', 'rejected', 'sold' or 'missing'.
create or replace function public.decide_purchase(
  p_user_id uuid,
  p_listing_id text,
  p_approve boolean
)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can confirm a purchase.';
  end if;

  if p_approve then
    if exists (
      select 1 from public.purchases
      where listing_id = p_listing_id and status = 'approved' and user_id <> p_user_id
    ) then
      return 'sold';
    end if;

    update public.purchases
      set status = 'approved', decided_at = now()
      where user_id = p_user_id and listing_id = p_listing_id and status = 'pending';
    if not found then
      return 'missing';
    end if;

    -- The home is taken, so everyone else still waiting gets a no.
    update public.purchases
      set status = 'rejected', decided_at = now()
      where listing_id = p_listing_id and status = 'pending';

    return 'approved';
  end if;

  update public.purchases
    set status = 'rejected', decided_at = now()
    where user_id = p_user_id and listing_id = p_listing_id and status = 'pending';
  if not found then
    return 'missing';
  end if;

  return 'rejected';
end
$$;

revoke all on function public.decide_purchase(uuid, text, boolean) from public;
grant execute on function public.decide_purchase(uuid, text, boolean) to authenticated;

-- Only approved purchases count as sold.
create or replace function public.bought_listing_ids()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select listing_id from public.purchases where status = 'approved';
$$;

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

-- The admin warning now includes people still waiting for a yes.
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
    case
      when pu.status = 'approved' then 'bought'
      when pu.status = 'pending' then 'asked'
      else 'saved'
    end::text
  from (
    select s.user_id
    from public.swipes s
    where s.listing_id = p_listing_id and s.direction = 'like'
    union
    select pc.user_id
    from public.purchases pc
    where pc.listing_id = p_listing_id and pc.status in ('pending', 'approved')
  ) people
  join auth.users u on u.id = people.user_id
  left join public.profiles p on p.id = people.user_id
  left join public.purchases pu
    on pu.user_id = people.user_id
    and pu.listing_id = p_listing_id
    and pu.status in ('pending', 'approved')
  where public.is_admin()
  order by u.email;
$$;
