-- Fantasy Playbook: Tippspiel. Braucht supabase/liga.sql (Liga-Code), das zuerst ausgeführt sein muss.
-- Einmal pro Saison im Supabase-Dashboard unter SQL Editor ausführen, sobald unten die Tippschlüsse stehen.
-- Mehrfaches Ausführen ist unproblematisch: Tipps bleiben erhalten, andere Tabellen unberührt.
--
-- Die Tabellen sind für die Website nicht direkt erreichbar (RLS ohne Policies). Der Server prüft den Tippschluss
-- mit seiner eigenen Uhr und gibt fremde Tipps erst danach heraus. Die Punkte rechnet die Seite (tippspiel.html).

create table if not exists public.liga_tip_weeks (
  season int not null,
  week int not null check (week between 1 and 18),
  closes_at timestamptz not null,         -- Kickoff des ersten NFL-Spiels der Woche
  primary key (season, week)
);
create table if not exists public.liga_tips (
  site text not null,
  season int not null,
  week int not null,
  team text not null,
  picks jsonb not null,                   -- { "HEIMID-GASTID": "HOME" oder "AWAY" }
  joker text,                             -- "HEIMID-GASTID" oder null
  updated_at timestamptz not null default now(),
  primary key (site, season, week, team),
  foreign key (season, week) references public.liga_tip_weeks (season, week)
);
alter table public.liga_tip_weeks enable row level security;
alter table public.liga_tips enable row level security;
revoke all on public.liga_tip_weeks, public.liga_tips from anon, authenticated;

-- ---------- Tippschlüsse ----------
-- Der NFL-Spielplan 2027 erscheint voraussichtlich im Mai 2027. Dann je Woche eine Zeile eintragen, Zeit mit Zeitzone
-- von New York, und die Striche davor entfernen. Verschiebt die NFL ein Spiel: Zeit ändern und nochmals ausführen.
-- insert into public.liga_tip_weeks (season, week, closes_at) values
--   (2027, 1, '2027-09-09 20:20 America/New_York'),   -- Beispiel, Zeit noch nicht bekannt
--   (2027, 2, '2027-09-16 20:15 America/New_York')    -- Beispiel, Zeit noch nicht bekannt
-- on conflict (season, week) do update set closes_at = excluded.closes_at;

-- ---------- Lesen ----------
-- Für alle: Tippschlüsse der Saison und die Tipps der Wochen, deren Tippschluss vorbei ist.
create or replace function public.liga_tips_list(p_site text, p_season int)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'weeks', (select coalesce(jsonb_object_agg(w.week, w.closes_at), '{}') from public.liga_tip_weeks w where w.season = p_season),
    'tips', (select coalesce(jsonb_agg(jsonb_build_array(t.team, t.week, t.picks, t.joker)), '[]')
      from public.liga_tips t join public.liga_tip_weeks w on w.season = t.season and w.week = t.week
      where t.site = p_site and t.season = p_season and w.closes_at <= now()));
$$;

-- Eigene Tipps, auch der offenen Wochen.
create or replace function public.liga_tips_mine(p_site text, p_team text, p_code text, p_season int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.liga_check(p_site, p_team, p_code);
  return (select coalesce(jsonb_agg(jsonb_build_array(t.week, t.picks, t.joker)), '[]')
    from public.liga_tips t where t.site = p_site and t.season = p_season and t.team = p_team);
end $$;

-- ---------- Tippen: ersetzt den ganzen Tipp des Teams für diese Woche ----------
create or replace function public.liga_tip(p_site text, p_team text, p_code text, p_season int, p_week int, p_picks jsonb, p_joker text)
returns void language plpgsql security definer set search_path = '' as $$
declare closes timestamptz;
begin
  perform public.liga_check(p_site, p_team, p_code);
  if p_picks is null or jsonb_typeof(p_picks) <> 'object' or p_joker !~ '^\d{1,2}-\d{1,2}$' then
    raise exception 'Tipp ungültig';
  end if;
  if (select count(*) from jsonb_object_keys(p_picks)) > 5
     or exists (select 1 from jsonb_each(p_picks) e where e.key !~ '^\d{1,2}-\d{1,2}$' or e.value not in ('"HOME"', '"AWAY"')) then
    raise exception 'Tipp ungültig';
  end if;
  select w.closes_at into closes from public.liga_tip_weeks w where w.season = p_season and w.week = p_week for share;
  if closes is null or clock_timestamp() >= closes then raise exception 'Tippschluss vorbei'; end if;
  insert into public.liga_tips as t (site, season, week, team, picks, joker)
  values (p_site, p_season, p_week, p_team, p_picks, p_joker)
  on conflict (site, season, week, team) do update set picks = excluded.picks, joker = excluded.joker, updated_at = now();
end $$;

-- ---------- Zugriff für die Website ----------
revoke execute on function public.liga_tips_list(text, int), public.liga_tips_mine(text, text, text, int),
  public.liga_tip(text, text, text, int, int, jsonb, text) from public;
grant execute on function public.liga_tips_list(text, int), public.liga_tips_mine(text, text, text, int),
  public.liga_tip(text, text, text, int, int, jsonb, text) to anon;

select season as "Saison", week as "Woche", closes_at at time zone 'Europe/Zurich' as "Tippschluss (Schweiz)"
from public.liga_tip_weeks order by season, week;
