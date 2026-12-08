-- =====================================================================
-- Acuamaro Peces y Acuarios — base de datos compartida (Supabase)
-- Cópialo completo en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar más de una vez sin dañar los datos, y actualiza
-- automáticamente una instalación de la versión anterior.
-- =====================================================================

-- ---------- tablas ----------
-- Personas autorizadas. El acceso se ata a la cuenta (user_id), no solo al correo.
create table if not exists public.miembros (
  email  text primary key check (email = lower(email)),
  nombre text not null default '',
  rol    text not null default 'vendedor' check (rol in ('admin','vendedor')),
  creado timestamptz not null default now()
);
alter table public.miembros add column if not exists user_id uuid;
create unique index if not exists miembros_user_id on public.miembros (user_id);

-- Precios, ganancias, logo y datos del negocio (una sola fila, compartida).
create table if not exists public.config (
  id              int primary key default 1 check (id = 1),
  data            jsonb not null default '{}'::jsonb,
  actualizado     timestamptz not null default now(),
  actualizado_por text
);

-- Bitácora de cotizaciones.
create table if not exists public.cotizaciones (
  id              text primary key,
  numero          text not null,
  cliente         text not null default '',
  total           numeric not null default 0,
  estado          text not null default 'Pendiente' check (estado in ('Pendiente','Aprobada','Rechazada')),
  data            jsonb not null,
  creado_por      text,
  creado          timestamptz not null default now(),
  actualizado     timestamptz not null default now(),
  actualizado_por text
);
create index if not exists cotizaciones_creado on public.cotizaciones (creado desc);

-- Numeración consecutiva compartida: COT-0001, COT-0002…
create sequence if not exists public.cot_numero;

-- ---------- limpieza de la versión anterior ----------
drop policy if exists miembros_ver      on public.miembros;
drop policy if exists miembros_agregar  on public.miembros;
drop policy if exists miembros_cambiar  on public.miembros;
drop policy if exists miembros_quitar   on public.miembros;
drop policy if exists config_ver        on public.config;
drop policy if exists config_crear      on public.config;
drop policy if exists config_cambiar    on public.config;
drop policy if exists cot_ver           on public.cotizaciones;
drop policy if exists cot_crear         on public.cotizaciones;
drop policy if exists cot_cambiar       on public.cotizaciones;
drop policy if exists cot_eliminar      on public.cotizaciones;
drop function if exists public.es_miembro();
drop function if exists public.es_admin();
drop function if exists public.mi_correo();

-- ---------- funciones internas de permisos (esquema privado, no visible en la API) ----------
create schema if not exists acuamaro_priv;
revoke all on schema acuamaro_priv from public;
grant usage on schema acuamaro_priv to authenticated;

create or replace function acuamaro_priv.es_miembro() returns boolean
  language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.miembros where user_id = (select auth.uid())) $$;

create or replace function acuamaro_priv.es_admin() returns boolean
  language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.miembros where user_id = (select auth.uid()) and rol = 'admin') $$;

revoke all on function acuamaro_priv.es_miembro(), acuamaro_priv.es_admin() from public, anon;
grant execute on function acuamaro_priv.es_miembro(), acuamaro_priv.es_admin() to authenticated;

-- ---------- funciones que usa la app ----------
-- La pantalla de entrada pregunta si ya existe el administrador (no revela nada más).
create or replace function public.hay_admin() returns boolean
  language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.miembros where rol = 'admin') $$;

-- Si todavía no hay nadie, quien la llama queda como único administrador.
-- También ata al administrador creado con la versión anterior (sin user_id) a su cuenta.
create or replace function public.reclamar_admin() returns boolean
  language plpgsql security definer set search_path = '' as
$$
declare
  uid  uuid := (select auth.uid());
  mail text := lower(coalesce((select auth.jwt()) ->> 'email', ''));
begin
  if uid is null or mail = '' then return false; end if;
  lock table public.miembros in exclusive mode;
  if not exists (select 1 from public.miembros) then
    insert into public.miembros (email, user_id, rol) values (mail, uid, 'admin');
  else
    update public.miembros set user_id = uid
     where email = mail and rol = 'admin' and user_id is null;
  end if;
  return acuamaro_priv.es_admin();
end
$$;

create or replace function public.siguiente_numero() returns text
  language plpgsql security definer set search_path = '' as
$$
begin
  if not acuamaro_priv.es_miembro() then raise exception 'No autorizado'; end if;
  return 'COT-' || lpad(nextval('public.cot_numero')::text, 4, '0');
end
$$;

-- Al subir cotizaciones antiguas, la numeración sigue después de la más alta.
create or replace function public.ajustar_numeracion(desde int) returns void
  language plpgsql security definer set search_path = '' as
$$
declare actual bigint;
begin
  if not acuamaro_priv.es_admin() then raise exception 'No autorizado'; end if;
  if desde is null or desde < 1 then return; end if;
  select case when is_called then last_value else 0 end into actual from public.cot_numero;
  if desde > actual then perform setval('public.cot_numero', desde, true); end if;
end
$$;

revoke all on function public.hay_admin(), public.reclamar_admin(), public.siguiente_numero(), public.ajustar_numeracion(int) from public, anon;
grant execute on function public.hay_admin() to anon, authenticated;
grant execute on function public.reclamar_admin(), public.siguiente_numero(), public.ajustar_numeracion(int) to authenticated;

-- ---------- reglas de acceso ----------
alter table public.miembros     enable row level security;
alter table public.config       enable row level security;
alter table public.cotizaciones enable row level security;

-- Solo el administrador da acceso, y solo puede crear colaboradores: nunca otro administrador.
create policy miembros_ver     on public.miembros for select to authenticated using ((select acuamaro_priv.es_miembro()));
create policy miembros_agregar on public.miembros for insert to authenticated
  with check ((select acuamaro_priv.es_admin()) and rol = 'vendedor' and user_id is not null);
create policy miembros_cambiar on public.miembros for update to authenticated
  using ((select acuamaro_priv.es_admin()))
  with check ((select acuamaro_priv.es_admin()) and (rol = 'vendedor' or user_id = (select auth.uid())));
create policy miembros_quitar  on public.miembros for delete to authenticated
  using ((select acuamaro_priv.es_admin()) and user_id is distinct from (select auth.uid()));

create policy config_ver     on public.config for select to authenticated using ((select acuamaro_priv.es_miembro()));
create policy config_crear   on public.config for insert to authenticated with check ((select acuamaro_priv.es_admin()));
create policy config_cambiar on public.config for update to authenticated
  using ((select acuamaro_priv.es_admin())) with check ((select acuamaro_priv.es_admin()));

create policy cot_ver      on public.cotizaciones for select to authenticated using ((select acuamaro_priv.es_miembro()));
create policy cot_crear    on public.cotizaciones for insert to authenticated with check ((select acuamaro_priv.es_miembro()));
create policy cot_cambiar  on public.cotizaciones for update to authenticated
  using ((select acuamaro_priv.es_miembro())) with check ((select acuamaro_priv.es_miembro()));
create policy cot_eliminar on public.cotizaciones for delete to authenticated using ((select acuamaro_priv.es_admin()));

-- Solo usuarios con sesión pueden tocar las tablas; las reglas de arriba deciden qué filas.
revoke all on public.miembros, public.config, public.cotizaciones from anon;
revoke all on sequence public.cot_numero from anon, authenticated;
grant select, insert, update, delete on public.miembros, public.config, public.cotizaciones to authenticated;
