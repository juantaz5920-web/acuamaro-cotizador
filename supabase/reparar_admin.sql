-- =====================================================================
-- Acuamaro — dejar una cuenta como ÚNICO administrador.
-- Úsalo solo si al entrar te dice que tu cuenta "no tiene acceso".
-- 1) Cambia el correo de abajo por el tuyo (deja las comillas).
-- 2) Supabase → SQL Editor → New query → pega → Run.
-- =====================================================================
do $$
declare
  correo text := lower('ESCRIBE_TU_CORREO_AQUI');
  uid uuid;
begin
  select id into uid from auth.users where lower(email) = correo;
  if uid is null then
    raise exception 'No existe una cuenta con el correo %. Créala primero en Authentication → Users → Add user.', correo;
  end if;
  -- quita cualquier otro administrador y deja esta cuenta como el único
  delete from public.miembros where rol = 'admin' and email <> correo;
  delete from public.miembros where user_id = uid and email <> correo;
  insert into public.miembros (email, user_id, rol)
  values (correo, uid, 'admin')
  on conflict (email) do update set user_id = excluded.user_id, rol = 'admin';
  raise notice 'Listo: % es el administrador.', correo;
end $$;
