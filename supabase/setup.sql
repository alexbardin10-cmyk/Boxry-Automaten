-- Boxry Automaten-Karte: komplette Einrichtung (Schema + Startdaten). In Supabase > SQL Editor einfügen und auf Run klicken.
-- Boxry Automaten-Karte: Datenbank-Schema für Supabase
-- Gäste brauchen kein Konto. Jedes Gerät hat eine zufällige, geheime Geräte-ID
-- (128 Bit). Bewertungen und Stimmen laufen über Funktionen, die diese ID
-- prüfen, damit niemand fremde Bewertungen ändern kann. Die Geräte-ID ist
-- nie öffentlich lesbar.
-- Schreiben von Automaten, Fotos und Angebot: nur Admins (Tabelle admins).

-- ---------------------------------------------------------------- Admins
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
-- keine Policies: von außen weder lesbar noch schreibbar

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------- Automaten
create table if not exists public.machines (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.machines enable row level security;
drop policy if exists "machines read" on public.machines;
create policy "machines read" on public.machines for select using (true);
drop policy if exists "machines admin write" on public.machines;
create policy "machines admin write" on public.machines for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- Einstellungen (QR-Angebot)
create table if not exists public.settings (
  key text primary key,
  value jsonb not null
);
alter table public.settings enable row level security;
drop policy if exists "settings read" on public.settings;
create policy "settings read" on public.settings for select using (true);
drop policy if exists "settings admin write" on public.settings;
create policy "settings admin write" on public.settings for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- Bewertungen
create table if not exists public.ratings (
  machine_id text not null references public.machines(id) on delete cascade,
  device_id text not null check (length(device_id) >= 20),
  stars smallint not null check (stars between 1 and 5),
  text text not null default '' check (length(text) <= 1000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  primary key (machine_id, device_id)
);
alter table public.ratings enable row level security;
-- keine direkten Policies für Gäste: Lesen über die Ansicht, Schreiben über Funktionen
drop policy if exists "ratings admin delete" on public.ratings;
create policy "ratings admin delete" on public.ratings for delete using (public.is_admin());

create or replace view public.reviews_public with (security_invoker = false) as
  select machine_id, stars, text, created_at, edited_at,
         md5(device_id) as author  -- anonymes Kürzel, nicht umkehrbar
  from public.ratings;
grant select on public.reviews_public to anon, authenticated;

create or replace function public.upsert_rating(p_machine text, p_device text, p_stars int, p_text text)
returns boolean language plpgsql security definer set search_path = public as $$
declare existed boolean;
begin
  if length(p_device) < 20 then raise exception 'invalid device'; end if;
  select exists(select 1 from ratings where machine_id = p_machine and device_id = p_device) into existed;
  insert into ratings (machine_id, device_id, stars, text)
    values (p_machine, p_device, greatest(1, least(5, p_stars)), left(coalesce(p_text, ''), 1000))
  on conflict (machine_id, device_id) do update
    set stars = excluded.stars, text = excluded.text, edited_at = now();
  return existed;
end $$;

create or replace function public.delete_rating(p_machine text, p_device text)
returns void language sql security definer set search_path = public as $$
  delete from ratings where machine_id = p_machine and device_id = p_device;
$$;

grant execute on function public.upsert_rating(text, text, int, text) to anon, authenticated;
grant execute on function public.delete_rating(text, text) to anon, authenticated;

-- ---------------------------------------------------------------- Produktwünsche
create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  product text not null check (length(product) between 2 and 80),
  machine_id text references public.machines(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.wish_votes (
  wish_id uuid not null references public.wishes(id) on delete cascade,
  device_id text not null check (length(device_id) >= 20),
  created_at timestamptz not null default now(),
  primary key (wish_id, device_id)
);
alter table public.wishes enable row level security;
alter table public.wish_votes enable row level security;
drop policy if exists "wishes read" on public.wishes;
create policy "wishes read" on public.wishes for select using (true);
drop policy if exists "wishes admin delete" on public.wishes;
create policy "wishes admin delete" on public.wishes for delete using (public.is_admin());

create or replace view public.wishes_public with (security_invoker = false) as
  select w.id, w.product, w.machine_id, w.created_at, count(v.device_id)::int as votes
  from public.wishes w left join public.wish_votes v on v.wish_id = w.id
  group by w.id;
grant select on public.wishes_public to anon, authenticated;

create or replace function public.add_wish(p_product text, p_machine text, p_device text)
returns uuid language plpgsql security definer set search_path = public as $$
declare wid uuid;
begin
  if length(p_device) < 20 then raise exception 'invalid device'; end if;
  select id into wid from wishes
    where lower(product) = lower(trim(p_product)) and coalesce(machine_id, '') = coalesce(nullif(p_machine, ''), '')
    limit 1;
  if wid is null then
    insert into wishes (product, machine_id) values (left(trim(p_product), 80), nullif(p_machine, '')) returning id into wid;
  end if;
  insert into wish_votes (wish_id, device_id) values (wid, p_device) on conflict do nothing;
  return wid;
end $$;

create or replace function public.toggle_vote(p_wish uuid, p_device text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if length(p_device) < 20 then raise exception 'invalid device'; end if;
  if exists (select 1 from wish_votes where wish_id = p_wish and device_id = p_device) then
    delete from wish_votes where wish_id = p_wish and device_id = p_device;
    delete from wishes w where w.id = p_wish and not exists (select 1 from wish_votes v where v.wish_id = w.id);
  else
    insert into wish_votes (wish_id, device_id) values (p_wish, p_device);
  end if;
end $$;

-- Was hat dieses Gerät selbst bewertet / gewählt?
create or replace function public.my_activity(p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'ratings', coalesce((select jsonb_agg(jsonb_build_object('machine_id', machine_id, 'stars', stars, 'text', text)) from ratings where device_id = p_device), '[]'::jsonb),
    'votes', coalesce((select jsonb_agg(wish_id) from wish_votes where device_id = p_device), '[]'::jsonb),
    'author', md5(p_device)
  );
$$;

grant execute on function public.add_wish(text, text, text) to anon, authenticated;
grant execute on function public.toggle_vote(uuid, text) to anon, authenticated;
grant execute on function public.my_activity(text) to anon, authenticated;

-- ---------------------------------------------------------------- Fotos (Storage)
insert into storage.buckets (id, name, public)
  values ('photos', 'photos', true)
  on conflict (id) do update set public = true;
drop policy if exists "photos read" on storage.objects;
create policy "photos read" on storage.objects for select using (bucket_id = 'photos');
drop policy if exists "photos admin insert" on storage.objects;
create policy "photos admin insert" on storage.objects for insert with check (bucket_id = 'photos' and public.is_admin());
drop policy if exists "photos admin update" on storage.objects;
create policy "photos admin update" on storage.objects for update using (bucket_id = 'photos' and public.is_admin());
drop policy if exists "photos admin delete" on storage.objects;
create policy "photos admin delete" on storage.objects for delete using (bucket_id = 'photos' and public.is_admin());

-- ---------------------------------------------------------------- Admin festlegen
insert into public.admins (email) values ('info@boxry.de') on conflict do nothing;

-- Startdaten: Beispielautomat Pineapple Park und QR-Beispielangebot
insert into public.machines (id, data) values ('pineapple-park', '{"name":"Pineapple Park","category":"kombi","street":"Arnulfstraße 195","zip":"80634","city":"München","country":"DE","lat":48.14405,"lng":11.52638,"locationHint":{"en":"In the entrance area, right next to the cloakroom","de":"Im Eingangsbereich, direkt neben der Garderobe"},"description":{"en":"Our first location. Cold drinks, energy drinks and snacks for sports and events at Pineapple Park.","de":"Unser erster Standort. Kalte Getränke, Energy und Snacks für Sport und Events im Pineapple Park."},"hours":{"mon":{"o":"10:00","c":"22:00"},"tue":{"o":"10:00","c":"22:00"},"wed":{"o":"10:00","c":"22:00"},"thu":{"o":"10:00","c":"22:00"},"fri":{"o":"10:00","c":"22:00"},"sat":{"o":"10:00","c":"22:00"},"sun":{"o":"10:00","c":"22:00"}},"vendonId":"","photos":[],"products":[{"id":"p1","group":"drinks","name":"Coca-Cola","size":"0,5 l","price":2.5},{"id":"p2","group":"drinks","name":"Coca-Cola Zero","size":"0,5 l","price":2.5},{"id":"p3","group":"drinks","name":"Fanta Orange","size":"0,5 l","price":2.5},{"id":"p4","group":"drinks","name":"Gerolsteiner Naturell","size":"0,5 l","price":1.8},{"id":"p5","group":"drinks","name":"Red Bull","size":"0,25 l","price":3},{"id":"p6","group":"drinks","name":"Monster Energy Ultra","size":"0,5 l","price":3.2},{"id":"p7","group":"drinks","name":"Powerade Mountain Blast","size":"0,5 l","price":2.8},{"id":"p8","group":"snacks","name":"Snickers","size":"50 g","price":1.8},{"id":"p9","group":"snacks","name":"Twix","size":"50 g","price":1.8},{"id":"p10","group":"snacks","name":"Kinder Bueno","size":"43 g","price":1.9},{"id":"p11","group":"snacks","name":"Haribo Goldbären","size":"100 g","price":2},{"id":"p12","group":"snacks","name":"Pringles Original","size":"40 g","price":2.2},{"id":"p13","group":"protein","name":"ESN Designer Bar Crunchy","size":"45 g","price":3.5},{"id":"p14","group":"protein","name":"Barebells Salty Peanut","size":"55 g","price":3.5},{"id":"p15","group":"protein","name":"Multipower Protein Shake","size":"0,5 l","price":3.9}]}'::jsonb) on conflict (id) do nothing;
insert into public.settings (key, value) values ('offer', '{"title":{"en":"10% off your next snack","de":"10 % auf deinen nächsten Snack"},"sub":{"en":"Valid at all Boxry machines","de":"Gültig an allen Boxry Automaten"},"code":"BOXRY10"}'::jsonb) on conflict (key) do nothing;
