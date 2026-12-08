-- =====================================================================
-- Acuamaro Peces y Acuarios — base de datos compartida (Supabase)
-- Cópialo completo en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar más de una vez sin dañar los datos.
-- =====================================================================

-- Personas autorizadas a usar la app. El primer usuario que entra queda como administrador.
create table if not exists public.miembros (
  email  text primary key check (email = lower(email)),
  nombre text not null default '',
  rol    text not null default 'vendedor' check (rol in ('admin','vendedor')),
  creado timestamptz not null default now()
);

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

-- ---------- funciones de permisos ----------
create or replace function public.mi_correo() returns text
  language sql stable set search_path = public as
$$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.es_miembro() returns boolean
  language sql stable security definer set search_path = public as
$$ select mi_correo() <> '' and exists (select 1 from miembros where email = mi_correo()) $$;

create or replace function public.es_admin() returns boolean
  language sql stable security definer set search_path = public as
$$ select mi_correo() <> '' and exists (select 1 from miembros where email = mi_correo() and rol = 'admin') $$;

-- La pantalla de entrada pregunta si ya existe el administrador (no revela nada más).
create or replace function public.hay_admin() returns boolean
  language sql stable security definer set search_path = public as
$$ select exists (select 1 from miembros where rol = 'admin') $$;

-- Si todavía no hay nadie registrado, quien la llama queda como administrador.
create or replace function public.reclamar_admin() returns boolean
  language plpgsql security definer set search_path = public as
$$
begin
  if mi_correo() = '' then return false; end if;
  lock table miembros in exclusive mode;
  if not exists (select 1 from miembros) then
    insert into miembros (email, rol) values (mi_correo(), 'admin');
  end if;
  return es_admin();
end
$$;

create or replace function public.siguiente_numero() returns text
  language plpgsql security definer set search_path = public as
$$
begin
  if not es_miembro() then raise exception 'No autorizado'; end if;
  return 'COT-' || lpad(nextval('cot_numero')::text, 4, '0');
end
$$;

-- Al subir cotizaciones antiguas, la numeración sigue después de la más alta.
create or replace function public.ajustar_numeracion(desde int) returns void
  language plpgsql security definer set search_path = public as
$$
declare actual bigint;
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  if desde is null or desde < 1 then return; end if;
  select case when is_called then last_value else 0 end into actual from cot_numero;
  if desde > actual then perform setval('cot_numero', desde, true); end if;
end
$$;

revoke all on function public.reclamar_admin(), public.siguiente_numero(), public.ajustar_numeracion(int) from public, anon;
grant execute on function public.hay_admin() to anon, authenticated;
grant execute on function public.reclamar_admin(), public.siguiente_numero(), public.ajustar_numeracion(int) to authenticated;

-- ---------- reglas de acceso ----------
alter table public.miembros     enable row level security;
alter table public.config       enable row level security;
alter table public.cotizaciones enable row level security;

drop policy if exists miembros_ver      on public.miembros;
drop policy if exists miembros_agregar  on public.miembros;
drop policy if exists miembros_cambiar  on public.miembros;
drop policy if exists miembros_quitar   on public.miembros;
create policy miembros_ver     on public.miembros for select to authenticated using (es_miembro());
-- Solo el administrador da acceso, y solo puede crear colaboradores: nunca otro administrador.
create policy miembros_agregar on public.miembros for insert to authenticated with check (es_admin() and rol = 'vendedor');
create policy miembros_cambiar on public.miembros for update to authenticated using (es_admin())
  with check (es_admin() and (rol = 'vendedor' or email = mi_correo()));
create policy miembros_quitar  on public.miembros for delete to authenticated using (es_admin() and email <> mi_correo());

drop policy if exists config_ver     on public.config;
drop policy if exists config_crear   on public.config;
drop policy if exists config_cambiar on public.config;
create policy config_ver     on public.config for select to authenticated using (es_miembro());
create policy config_crear   on public.config for insert to authenticated with check (es_admin());
create policy config_cambiar on public.config for update to authenticated using (es_admin()) with check (es_admin());

drop policy if exists cot_ver      on public.cotizaciones;
drop policy if exists cot_crear    on public.cotizaciones;
drop policy if exists cot_cambiar  on public.cotizaciones;
drop policy if exists cot_eliminar on public.cotizaciones;
create policy cot_ver      on public.cotizaciones for select to authenticated using (es_miembro());
create policy cot_crear    on public.cotizaciones for insert to authenticated with check (es_miembro());
create policy cot_cambiar  on public.cotizaciones for update to authenticated using (es_miembro()) with check (es_miembro());
create policy cot_eliminar on public.cotizaciones for delete to authenticated using (es_admin());

grant select, insert, update, delete on public.miembros, public.config, public.cotizaciones to authenticated;
grant usage on sequence public.cot_numero to authenticated;
