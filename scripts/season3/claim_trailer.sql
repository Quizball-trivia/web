-- Staging/production prerequisite for the web teaser. No player profile changes.
-- The client may only claim once for its own Supabase identity.
set local lock_timeout = '3s';
create table public.season3_trailer_impressions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  claimed_at timestamptz not null default now()
);
alter table public.season3_trailer_impressions enable row level security;
revoke all on public.season3_trailer_impressions from public, anon, authenticated;

create function public.claim_season3_trailer() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
begin
  if viewer is null or now() >= timestamptz '2026-12-21 00:00:00+04' then
    return false;
  end if;
  insert into public.season3_trailer_impressions(user_id)
    values (viewer) on conflict (user_id) do nothing;
  return found;
end
$$;
revoke all on function public.claim_season3_trailer() from public, anon, authenticated;
grant execute on function public.claim_season3_trailer() to authenticated;
