-- Fantasy Playbook: Liga-Code, Reaktionen und Abstimmungen. Einmal im Supabase-Dashboard unter SQL Editor
-- einfügen und ausführen. Mehrfaches Ausführen ist unproblematisch: Codes, Stimmen und Reaktionen bleiben
-- erhalten, andere Tabellen bleiben unberührt. Zum Schluss erscheint die Liste mit dem Code jedes Teams.
--
-- Die Tabellen sind für die Website nicht direkt erreichbar (RLS ohne Policies). Alles läuft über die
-- Funktionen darunter, und jedes Schreiben braucht den Code des Teams (liga_check). Weitere gemeinsame
-- Funktionen der Liga, z.B. das Tippspiel, sollen denselben Code nutzen und kommen als eigener Abschnitt dazu.
-- site ist 'live' oder 'test': Was auf der Testseite passiert, erscheint nie auf der echten Seite.
--
-- Code vergessen: select * from public.liga_codes;
-- Neuer Code:     update public.liga_codes set code = upper(left(gen_random_uuid()::text, 8)) where team = 'TM06';

-- ---------- Liga-Code ----------
create table if not exists public.liga_codes (
  team text primary key,
  code text not null
);
alter table public.liga_codes enable row level security;
revoke all on public.liga_codes from anon, authenticated;

insert into public.liga_codes (team, code)
select t, upper(left(gen_random_uuid()::text, 8))
from unnest(array['Apukalypse Now', 'Buhaaner', 'Hopp Schwiiz', 'Queen of Chaos', 'Run CMC',
  'Saints of Anarchy', 'Sherlock Mahomes', 'TM06', 'Tackleberry Finn', 'Zurich City Ravens']) as t
on conflict (team) do nothing;

create or replace function public.liga_login(p_team text, p_code text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.liga_codes c where c.team = p_team and c.code = p_code);
$$;

-- Bricht ab, wenn der Code nicht zum Team passt. Erste Zeile jeder Funktion, die etwas speichert.
create or replace function public.liga_check(p_site text, p_team text, p_code text)
returns void language plpgsql stable set search_path = '' as $$
begin
  if p_site is null or p_site not in ('live', 'test') then raise exception 'site ungültig'; end if;
  if not public.liga_login(p_team, p_code) then raise exception 'liga-code'; end if;
end $$;

-- ---------- Reaktionen: höchstens eine pro Team und Text ----------
create table if not exists public.liga_reactions (
  site text not null,
  item text not null,                     -- Saison und Sprungziel, z.B. '2026-game-recap-16-1-6'
  team text not null,
  emoji text not null,
  updated_at timestamptz not null default now(),
  primary key (site, item, team)
);
alter table public.liga_reactions enable row level security;
revoke all on public.liga_reactions from anon, authenticated;

create or replace function public.liga_reactions_list(p_site text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(r.item, r.team, r.emoji) order by r.updated_at), '[]')
  from public.liga_reactions r where r.site = p_site;
$$;

-- p_emoji null nimmt die Reaktion zurück.
create or replace function public.liga_react(p_site text, p_team text, p_code text, p_item text, p_emoji text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.liga_check(p_site, p_team, p_code);
  if p_emoji is null then
    delete from public.liga_reactions where site = p_site and item = p_item and team = p_team;
    return;
  end if;
  if p_emoji not in ('🔥', '😂', '💀') or p_item is null
     or p_item !~ '^20\d\d-(game-recap|week-recap|season-recap|tx-item|tx-col)-[A-Za-z0-9-]{1,80}$' then
    raise exception 'Reaktion ungültig';
  end if;
  insert into public.liga_reactions as r (site, item, team, emoji) values (p_site, p_item, p_team, p_emoji)
  on conflict (site, item, team) do update set emoji = excluded.emoji, updated_at = now();
end $$;

-- ---------- Abstimmungen ----------
create table if not exists public.liga_polls (
  id uuid primary key default gen_random_uuid(),
  site text not null,
  question text not null,
  options text[] not null,
  multi boolean not null,                 -- mehrere Antworten erlaubt
  closes_at timestamptz,                  -- null: offen, bis jemand sie beendet
  created_by text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.liga_votes (
  poll_id uuid not null references public.liga_polls (id) on delete cascade,
  team text not null,
  choices int[] not null,                 -- Positionen in options, ab 0
  updated_at timestamptz not null default now(),
  primary key (poll_id, team)
);
alter table public.liga_polls enable row level security;
alter table public.liga_votes enable row level security;
revoke all on public.liga_polls, public.liga_votes from anon, authenticated;

create or replace function public.liga_polls_list(p_site text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'question', p.question, 'options', p.options, 'multi', p.multi,
    'closes_at', p.closes_at, 'open', p.closes_at is null or p.closes_at > now(),
    'created_by', p.created_by, 'created_at', p.created_at,
    'votes', (select coalesce(jsonb_object_agg(v.team, v.choices), '{}') from public.liga_votes v where v.poll_id = p.id)
  ) order by p.created_at desc), '[]')
  from public.liga_polls p where p.site = p_site;
$$;

create or replace function public.liga_poll_create(p_site text, p_team text, p_code text, p_question text,
  p_options text[], p_multi boolean, p_closes_at timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  perform public.liga_check(p_site, p_team, p_code);
  if p_question is null or length(trim(p_question)) not between 3 and 140
     or coalesce(cardinality(p_options), 0) not between 2 and 8
     or exists (select 1 from unnest(p_options) o where o is null or length(trim(o)) not between 1 and 80)
     or (select count(distinct lower(trim(o))) from unnest(p_options) o) <> cardinality(p_options)
     or p_closes_at <= now() then
    raise exception 'Abstimmung ungültig';
  end if;
  if (select count(*) from public.liga_polls p where p.site = p_site and (p.closes_at is null or p.closes_at > now())) >= 20 then
    raise exception 'zu viele offene Abstimmungen';
  end if;
  insert into public.liga_polls (site, question, options, multi, closes_at, created_by)
  values (p_site, trim(p_question), array(select trim(o) from unnest(p_options) with ordinality as x(o, n) order by n),
    coalesce(p_multi, false), p_closes_at, p_team)
  returning id into new_id;
  return new_id;
end $$;

-- Leere p_choices nehmen die Stimme zurück.
create or replace function public.liga_poll_vote(p_site text, p_team text, p_code text, p_poll uuid, p_choices int[])
returns void language plpgsql security definer set search_path = '' as $$
declare poll public.liga_polls;
begin
  perform public.liga_check(p_site, p_team, p_code);
  select * into poll from public.liga_polls p where p.id = p_poll and p.site = p_site for share;
  if not found then raise exception 'Abstimmung fehlt'; end if;
  if poll.closes_at <= now() then raise exception 'Abstimmung beendet'; end if;
  if coalesce(cardinality(p_choices), 0) = 0 then
    delete from public.liga_votes v where v.poll_id = p_poll and v.team = p_team;
    return;
  end if;
  if exists (select 1 from unnest(p_choices) c where c is null or c < 0 or c >= cardinality(poll.options))
     or (select count(distinct c) from unnest(p_choices) c) <> cardinality(p_choices)
     or (cardinality(p_choices) > 1 and not poll.multi) then
    raise exception 'Stimme ungültig';
  end if;
  insert into public.liga_votes as v (poll_id, team, choices) values (p_poll, p_team, p_choices)
  on conflict (poll_id, team) do update set choices = excluded.choices, updated_at = now();
end $$;

-- Beenden darf nur, wer die Abstimmung gestartet hat. Hat sonst noch niemand abgestimmt, verschwindet sie ganz.
create or replace function public.liga_poll_end(p_site text, p_team text, p_code text, p_poll uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.liga_check(p_site, p_team, p_code);
  perform 1 from public.liga_polls p where p.id = p_poll and p.site = p_site and p.created_by = p_team for update;
  if not found then raise exception 'nur eigene Abstimmungen'; end if;
  if exists (select 1 from public.liga_votes v where v.poll_id = p_poll and v.team <> p_team) then
    update public.liga_polls p set closes_at = now() where p.id = p_poll and (p.closes_at is null or p.closes_at > now());
  else
    delete from public.liga_polls p where p.id = p_poll;
  end if;
end $$;

-- ---------- Zugriff für die Website ----------
revoke execute on function public.liga_check(text, text, text) from public, anon, authenticated;
revoke execute on function public.liga_login(text, text), public.liga_reactions_list(text),
  public.liga_react(text, text, text, text, text), public.liga_polls_list(text),
  public.liga_poll_create(text, text, text, text, text[], boolean, timestamptz),
  public.liga_poll_vote(text, text, text, uuid, int[]), public.liga_poll_end(text, text, text, uuid) from public;
grant execute on function public.liga_login(text, text), public.liga_reactions_list(text),
  public.liga_react(text, text, text, text, text), public.liga_polls_list(text),
  public.liga_poll_create(text, text, text, text, text[], boolean, timestamptz),
  public.liga_poll_vote(text, text, text, uuid, int[]), public.liga_poll_end(text, text, text, uuid) to anon;

-- Diese Liste an die Liga verteilen, jedem Team nur den eigenen Code.
select team as "Team", code as "Liga-Code" from public.liga_codes order by team;
