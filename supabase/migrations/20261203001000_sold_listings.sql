-- A home can be bought once. The second buyer gets a unique violation, which
-- the app turns into "Uh oh, looks like someone got to it first."
-- Sold homes are hidden from the deck, the user catalogue and the admin table.

-- Keep one purchase per listing before the unique constraint goes on.
delete from public.purchases p
where p.ctid not in (
  select distinct on (listing_id) ctid
  from public.purchases
  order by listing_id, bought_at, ctid
);

alter table public.purchases drop constraint if exists purchases_listing_unique;
alter table public.purchases add constraint purchases_listing_unique unique (listing_id);

-- Every signed-in user may learn which listings are sold, without seeing who
-- bought them. The buyer's own rows already come from `purchases` directly.
create or replace function public.bought_listing_ids()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select listing_id from public.purchases;
$$;

revoke all on function public.bought_listing_ids() from public;
grant execute on function public.bought_listing_ids() to authenticated;

-- The deck now skips anything sold, not just the caller's own purchases.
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
      where sold.listing_id = c.listing_id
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
