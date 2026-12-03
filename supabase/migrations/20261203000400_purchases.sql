-- Buying a home is recorded here rather than in swipes: starting the deck over
-- deletes swipes, but a bought home must never come back while swiping.

create table if not exists public.purchases (
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id text not null references public.listings (listing_id) on delete cascade,
  bought_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index if not exists purchases_user_idx on public.purchases (user_id);

alter table public.purchases enable row level security;

drop policy if exists "people manage their own purchases" on public.purchases;
create policy "people manage their own purchases" on public.purchases
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.purchases to authenticated;

-- The deck query now skips what the caller has swiped *and* what they've bought.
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
      select 1 from public.purchases pu
      where pu.user_id = auth.uid() and pu.listing_id = c.listing_id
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
