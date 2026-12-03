-- RLS decides which rows a signed-in user sees; these grants decide whether they
-- may touch the table at all. A missing grant shows up in the app as
-- "permission denied for table ...", which is what broke the post-login boot.

grant usage on schema public to authenticated;
grant select on public.property_types to authenticated;
grant select on public.buildings to authenticated;
grant select on public.properties to authenticated;
grant select on public.listings to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.preferences to authenticated;
grant select, insert, update, delete on public.swipes to authenticated;
grant select on public.listing_cards to authenticated;
grant execute on function public.get_deck(integer) to authenticated;
grant execute on function public.get_matches() to authenticated;
