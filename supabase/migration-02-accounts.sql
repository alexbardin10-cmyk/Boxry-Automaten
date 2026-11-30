-- Boxry Automaten-Karte – Update 2: Kundenkonten und Betreiber (Mandanten)
-- In Supabase > SQL Editor einfügen und auf "Run" klicken. Kann gefahrlos
-- mehrfach ausgeführt werden.
--
-- Rollen:
--   Super-Admin  : E-Mail in public.admins (info@boxry.de) – darf alles
--   Betreiber    : Firma/Mandant in public.tenants; Mitglieder mit Rolle
--                  owner/admin dürfen die Automaten IHRES Betreibers pflegen
--   Kunde        : jedes registrierte Konto (E-Mail bestätigt) – Profil in public.profiles
--   Gast         : ohne Konto, wie bisher

-- ---------------------------------------------------------------- Kundenprofile
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (length(display_name) <= 60),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profile own read" on public.profiles;
create policy "profile own read" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profile own update" on public.profiles;
create policy "profile own update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Neues Konto -> Profil automatisch anlegen (Name aus der Registrierung)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profile für bereits vorhandene Konten nachtragen
insert into public.profiles (id, display_name)
  select id, '' from auth.users on conflict (id) do nothing;

-- ---------------------------------------------------------------- Betreiber (Mandanten)
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 80),
  created_at timestamptz not null default now()
);
create table if not exists public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('owner', 'admin', 'staff')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);
alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;

drop policy if exists "tenants read" on public.tenants;
create policy "tenants read" on public.tenants for select using (true);
drop policy if exists "tenants super admin" on public.tenants;
create policy "tenants super admin" on public.tenants for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "members own read" on public.tenant_members;
create policy "members own read" on public.tenant_members for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "members super admin" on public.tenant_members;
create policy "members super admin" on public.tenant_members for all using (public.is_admin()) with check (public.is_admin());

-- Automaten gehören einem Betreiber
alter table public.machines add column if not exists tenant_id uuid references public.tenants(id) on delete set null;

-- Darf der angemeldete Nutzer Automaten dieses Betreibers pflegen?
create or replace function public.can_manage_tenant(p_tenant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or (
    p_tenant is not null and exists (
      select 1 from public.tenant_members m
      where m.tenant_id = p_tenant and m.user_id = auth.uid() and m.role in ('owner', 'admin')
    )
  );
$$;
grant execute on function public.can_manage_tenant(uuid) to anon, authenticated;

-- Ist der Nutzer irgendwo Betreiber-Admin? (für Foto-Uploads)
create or replace function public.is_tenant_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.tenant_members m where m.user_id = auth.uid() and m.role in ('owner', 'admin')
  );
$$;
grant execute on function public.is_tenant_admin() to anon, authenticated;

-- Rolle des angemeldeten Nutzers für die App
create or replace function public.my_role() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'super_admin', public.is_admin(),
    'display_name', coalesce((select display_name from public.profiles where id = auth.uid()), ''),
    'tenants', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'role', m.role) order by t.name)
      from public.tenant_members m join public.tenants t on t.id = m.tenant_id
      where m.user_id = auth.uid()
    ), '[]'::jsonb)
  );
$$;
grant execute on function public.my_role() to authenticated;

-- Schreibrechte für Automaten: Super-Admin oder Admin des jeweiligen Betreibers
drop policy if exists "machines admin write" on public.machines;
drop policy if exists "machines insert" on public.machines;
drop policy if exists "machines update" on public.machines;
drop policy if exists "machines delete" on public.machines;
create policy "machines insert" on public.machines for insert with check (public.can_manage_tenant(tenant_id));
create policy "machines update" on public.machines for update using (public.can_manage_tenant(tenant_id)) with check (public.can_manage_tenant(tenant_id));
create policy "machines delete" on public.machines for delete using (public.can_manage_tenant(tenant_id));

-- Fotos: Super-Admin oder Betreiber-Admins
drop policy if exists "photos admin insert" on storage.objects;
create policy "photos admin insert" on storage.objects for insert with check (bucket_id = 'photos' and public.is_tenant_admin());
drop policy if exists "photos admin update" on storage.objects;
create policy "photos admin update" on storage.objects for update using (bucket_id = 'photos' and public.is_tenant_admin());
drop policy if exists "photos admin delete" on storage.objects;
create policy "photos admin delete" on storage.objects for delete using (bucket_id = 'photos' and public.is_tenant_admin());

-- ---------------------------------------------------------------- Boxry als erster Betreiber
insert into public.tenants (id, name)
  values ('00000000-0000-0000-0000-00000000b0c5', 'Boxry')
  on conflict (id) do nothing;

-- info@boxry.de wird Inhaber von Boxry
insert into public.tenant_members (tenant_id, user_id, role)
  select '00000000-0000-0000-0000-00000000b0c5', id, 'owner' from auth.users where lower(email) = 'info@boxry.de'
  on conflict do nothing;

-- Alle bisherigen Automaten gehören Boxry
update public.machines set tenant_id = '00000000-0000-0000-0000-00000000b0c5' where tenant_id is null;

-- ---------------------------------------------------------------- Neuen Betreiber anlegen (Beispiel, später)
-- 1. insert into public.tenants (name) values ('Firma XY') returning id;
-- 2. Die Person registriert sich in der App und bestätigt ihre E-Mail.
-- 3. insert into public.tenant_members (tenant_id, user_id, role)
--      select '<tenant-id>', id, 'admin' from auth.users where email = 'person@firma.de';
