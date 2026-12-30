-- Fantasy Playbook: Benachrichtigungen (Web Push). Einmal im Supabase-Dashboard unter SQL Editor
-- einfügen und ausführen (Thema 'lineup' ist für die geplante Aufstellungs-Warnung schon erlaubt). Mehrfaches Ausführen ist unproblematisch; draftroom_settings bleibt unberührt.
--
-- Die Tabellen sind für die Website selbst nicht lesbar (RLS ohne Policies). Sie darf nur ihr eigenes
-- Gerät an- und abmelden. Die Geräteliste liest nur scripts/send-push.mjs (GitHub Actions) mit einem
-- Zugangscode, der aus dem GitHub-Secret PUSH_PRIVATE_KEY abgeleitet wird; hier steht nur dessen Hash.

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  team text,
  topics text[] not null,
  site text not null default 'live',      -- 'live' oder 'test' (Testseite bekommt nie echte Meldungen)
  updated_at timestamptz not null default now()
);
create table if not exists public.push_log (
  key text primary key,                   -- z.B. 'recap-2026-16', schützt vor doppeltem Versand
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
alter table public.push_log enable row level security;
revoke all on public.push_subscriptions, public.push_log from anon, authenticated;

create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_team text, p_topics text[], p_site text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  -- Nur echte Push-Dienste (Chrome/Android, Firefox, Apple, Edge), damit der Versand nirgends sonst hingeht.
  if length(p_endpoint) > 1000 or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'
     or p_p256dh !~ '^[A-Za-z0-9_-]{87}$' or p_auth !~ '^[A-Za-z0-9_-]{22}$'
     or coalesce(length(p_team), 0) > 60 or p_site not in ('live', 'test')
     or coalesce(cardinality(p_topics), 0) = 0 or not p_topics <@ array['recap', 'trade', 'lineup'] then
    raise exception 'ungültige Anmeldung';
  end if;
  if (select count(*) from public.push_subscriptions) >= 200
     and not exists (select 1 from public.push_subscriptions where endpoint = p_endpoint) then
    raise exception 'zu viele Geräte';
  end if;
  insert into public.push_subscriptions as s (endpoint, p256dh, auth, team, topics, site, updated_at)
  values (p_endpoint, p_p256dh, p_auth, nullif(p_team, ''), p_topics, p_site, now())
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, team = excluded.team,
    topics = excluded.topics, site = excluded.site, updated_at = now();
end $$;

create or replace function public.push_unsubscribe(p_endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;

-- Interner Zugangscheck für die drei Versand-Funktionen darunter.
create or replace function public.push_check(p_token text)
returns void language plpgsql set search_path = '' as $$
begin
  if p_token is null or encode(sha256(convert_to(p_token, 'UTF8')), 'hex') <> '1845b80601a7b86db3d1d979800246a94ee0391f68151ff2531cc305fceb3764' then
    raise exception 'kein Zugriff';
  end if;
end $$;

create or replace function public.push_list(p_token text)
returns table (endpoint text, p256dh text, auth text, team text, topics text[], site text)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.push_check(p_token);
  return query select s.endpoint, s.p256dh, s.auth, s.team, s.topics, s.site from public.push_subscriptions s;
end $$;

create or replace function public.push_remove(p_token text, p_endpoint text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.push_check(p_token);
  delete from public.push_subscriptions s where s.endpoint = p_endpoint;
end $$;

-- Merkt sich die Anlässe und liefert nur die noch nie gemeldeten zurück. Beim allerersten Aufruf gilt
-- alles Bestehende als bekannt, damit niemand Meldungen über alte Recaps und Trades bekommt.
create or replace function public.push_claim(p_token text, p_keys text[])
returns setof text language plpgsql security definer set search_path = '' as $$
declare first_run boolean;
begin
  perform public.push_check(p_token);
  lock table public.push_log in exclusive mode;
  first_run := not exists (select 1 from public.push_log);
  if first_run then
    insert into public.push_log (key) select distinct unnest(p_keys) on conflict do nothing;
    return;
  end if;
  return query insert into public.push_log as l (key) select distinct unnest(p_keys) on conflict do nothing returning l.key;
end $$;

revoke execute on function public.push_check(text) from public, anon, authenticated;
revoke execute on function public.push_subscribe(text, text, text, text, text[], text), public.push_unsubscribe(text),
  public.push_list(text), public.push_remove(text, text), public.push_claim(text, text[]) from public;
grant execute on function public.push_subscribe(text, text, text, text, text[], text), public.push_unsubscribe(text),
  public.push_list(text), public.push_remove(text, text), public.push_claim(text, text[]) to anon;
