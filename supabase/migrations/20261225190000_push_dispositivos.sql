-- Push nativo (FCM / APNs): registrar y olvidar el token del teléfono del socio.
-- Un token pertenece a un solo teléfono: si otra cuenta entra en ese teléfono, el token pasa a la nueva cuenta.
create or replace function public.koach_push_registrar(
  p_token text, p_plataforma text, p_app_version text default null,
  p_os_version text default null, p_modelo text default null)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'sin sesión'; end if;
  if p_token is null or length(p_token) < 20 or length(p_token) > 4096 then raise exception 'token inválido'; end if;
  if p_plataforma not in ('ios','android') then raise exception 'plataforma inválida'; end if;
  delete from dispositivos where push_token = p_token and perfil_id <> uid;
  update dispositivos set plataforma = p_plataforma, app_version = left(p_app_version,40),
         os_version = left(p_os_version,40), modelo = left(p_modelo,80), visto_at = now()
   where push_token = p_token and perfil_id = uid;
  if not found then
    insert into dispositivos (perfil_id, plataforma, push_token, app_version, os_version, modelo)
    values (uid, p_plataforma, p_token, left(p_app_version,40), left(p_os_version,40), left(p_modelo,80));
  end if;
end $$;

create or replace function public.koach_push_olvidar(p_token text)
returns void language sql security definer set search_path = public as $$
  delete from dispositivos where push_token = p_token and perfil_id = auth.uid();
$$;

revoke all on function public.koach_push_registrar(text,text,text,text,text) from public, anon;
revoke all on function public.koach_push_olvidar(text) from public, anon;
grant execute on function public.koach_push_registrar(text,text,text,text,text) to authenticated;
grant execute on function public.koach_push_olvidar(text) to authenticated;
