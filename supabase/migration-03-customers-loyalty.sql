-- Boxry Automaten-Karte – Update 3: Kundenübersicht und Treue-Status
-- In Supabase > SQL Editor einfügen und auf "Run" klicken. Kann gefahrlos
-- mehrfach ausgeführt werden. Setzt Update 2 (Kundenkonten) voraus.

-- ---------------------------------------------------------------- Käufe
-- Ein Eintrag = ein Kauf eines Kunden. Später trägt die Vendon-Anbindung
-- die Käufe automatisch ein (source = 'vendon'); bis dahin pflegt der Admin sie.
create table if not exists public.purchases (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  machine_id text references public.machines(id) on delete set null,
  source text not null default 'manual' check (source in ('manual', 'vendon')),
  created_at timestamptz not null default now()
);
create index if not exists purchases_user_idx on public.purchases(user_id);
alter table public.purchases enable row level security;
drop policy if exists "purchases own read" on public.purchases;
create policy "purchases own read" on public.purchases for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "purchases admin write" on public.purchases;
create policy "purchases admin write" on public.purchases for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- Status-Stufen
-- Liegen in settings (key 'loyalty') und sind in der App als Admin änderbar.
insert into public.settings (key, value) values ('loyalty', '{
  "tiers": [
    {"id": "bronze", "name": "Bronze", "min": 10,  "discount": 10, "perk": ""},
    {"id": "silver", "name": "Silber", "min": 50,  "discount": 25, "perk": ""},
    {"id": "gold",   "name": "Gold",   "min": 150, "discount": 25, "perk": "Gratisprodukt"}
  ]
}'::jsonb) on conflict (key) do nothing;

-- ---------------------------------------------------------------- Für Kunden
create or replace function public.my_loyalty() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('purchases', (select count(*) from public.purchases where user_id = auth.uid()));
$$;
grant execute on function public.my_loyalty() to authenticated;

-- ---------------------------------------------------------------- Für den Admin
-- Nur Super-Admin (info@boxry.de) sieht Kundendaten.
create or replace function public.admin_customer_stats() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return jsonb_build_object(
    'total',      (select count(*) from auth.users),
    'confirmed',  (select count(*) from auth.users where email_confirmed_at is not null),
    'active_30d', (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
    'new_7d',     (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'purchases',  (select count(*) from public.purchases)
  );
end $$;
grant execute on function public.admin_customer_stats() to authenticated;

create or replace function public.admin_customers(p_search text default '', p_limit int default 50, p_offset int default 0)
returns table (id uuid, name text, email text, created_at timestamptz, last_sign_in_at timestamptz, confirmed boolean, purchases bigint)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return query
    select u.id, coalesce(p.display_name, '')::text, u.email::text, u.created_at, u.last_sign_in_at,
           (u.email_confirmed_at is not null),
           (select count(*) from public.purchases x where x.user_id = u.id)
    from auth.users u left join public.profiles p on p.id = u.id
    where coalesce(p_search, '') = ''
       or p.display_name ilike '%' || p_search || '%'
       or u.email ilike '%' || p_search || '%'
    order by u.created_at desc
    limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end $$;
grant execute on function public.admin_customers(text, int, int) to authenticated;

-- Käufe hinzufügen (p_count > 0) oder die letzten wieder entfernen (p_count < 0)
create or replace function public.admin_adjust_purchases(p_user uuid, p_count int) returns bigint
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_count > 0 then
    insert into public.purchases (user_id, source) select p_user, 'manual' from generate_series(1, least(p_count, 500));
  elsif p_count < 0 then
    delete from public.purchases where id in (
      select id from public.purchases where user_id = p_user order by created_at desc, id desc limit -p_count);
  end if;
  return (select count(*) from public.purchases where user_id = p_user);
end $$;
grant execute on function public.admin_adjust_purchases(uuid, int) to authenticated;
