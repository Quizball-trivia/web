-- Staging/production prerequisite for the web teaser. No player profile changes.
-- The client may only claim once for its own Quizball account.
set local lock_timeout = '3s';
create table public.season3_trailer_impressions (
  user_id uuid primary key references public.users(id) on delete cascade,
  claimed_at timestamptz not null default now()
);
alter table public.season3_trailer_impressions enable row level security;
revoke all on public.season3_trailer_impressions from public, anon, authenticated;

create function public.claim_season3_trailer(player_id uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  viewer uuid;
begin
  -- The login subject and the player ID differ. A stale tab must never claim for another player.
  select i.user_id into viewer from public.user_identities i
    where i.provider = 'supabase' and i.subject = auth.uid()::text;
  if viewer is null or viewer is distinct from player_id then
    return null;
  end if;
  if now() >= timestamptz '2026-12-21 00:00:00+04' then
    return false;
  end if;
  insert into public.season3_trailer_impressions(user_id)
    values (viewer) on conflict (user_id) do nothing;
  return found;
end
$$;
revoke all on function public.claim_season3_trailer(uuid) from public, anon, authenticated;
grant execute on function public.claim_season3_trailer(uuid) to authenticated;
