-- KOACH · base de datos de salud para la app nativa (Apple Salud / Health Connect / dispositivos)
-- APLICADA en Supabase el 25-dic-2026 tras prueba revertible en verde (idempotencia, aislamiento, staff solo lee, anon bloqueado, validaciones, purga).
-- Se crea vacía: la web no escribe aquí. La app nativa la llena por fases (pasos, kcal, sueño, FC, entrenamientos).
-- Principios: resumen diario (no muestras crudas), una fila por socio·día·fuente, escrituras idempotentes,
-- el socio solo ve y escribe lo suyo, el staff solo lee (roles definidos abajo), todo se borra con la cuenta.
-- RUN CLUB sigue en public.carreras (ya existe, mismo patrón ext_id).

-- 1) Teléfonos del socio: token de push nativo (FCM / APNs). push_subs queda para el push web.
create table if not exists public.dispositivos (
  id           uuid primary key default gen_random_uuid(),
  perfil_id    uuid not null references public.profiles(id) on delete cascade,
  plataforma   text not null check (plataforma in ('ios','android')),
  push_token   text,
  app_version  text,
  os_version   text,
  modelo       text,
  creado_at    timestamptz not null default now(),
  visto_at     timestamptz not null default now()
);
create unique index if not exists dispositivos_token_unico on public.dispositivos (push_token) where push_token is not null;
create index if not exists dispositivos_perfil on public.dispositivos (perfil_id);

-- 2) Conexiones de salud: qué fuente autorizó el socio, qué permisos y hasta dónde se sincronizó
create table if not exists public.salud_conexiones (
  perfil_id       uuid not null references public.profiles(id) on delete cascade,
  fuente          text not null check (fuente in ('healthkit','health_connect','banda')),
  permisos        text[] not null default '{}',
  estado          text not null default 'activa' check (estado in ('activa','revocada')),
  conectada_at    timestamptz not null default now(),
  revocada_at     timestamptz,
  ultima_sync_at  timestamptz,
  cursor          text,            -- ancla / token de cambios de la fuente para sincronizar solo lo nuevo
  primary key (perfil_id, fuente)
);

-- 3) Resumen diario por fuente (lo que la app muestra y el motor usa). fecha = día local del socio.
create table if not exists public.salud_diario (
  perfil_id            uuid not null references public.profiles(id) on delete cascade,
  fecha                date not null,
  fuente               text not null check (fuente in ('healthkit','health_connect','banda','koach')),
  pasos                integer  check (pasos between 0 and 200000),
  distancia_m          integer  check (distancia_m between 0 and 500000),
  kcal_activas         integer  check (kcal_activas between 0 and 15000),
  kcal_basales         integer  check (kcal_basales between 0 and 6000),
  minutos_activos      smallint check (minutos_activos between 0 and 1440),
  sueno_min            smallint check (sueno_min between 0 and 1440),
  sueno_profundo_min   smallint check (sueno_profundo_min between 0 and 1440),
  sueno_rem_min        smallint check (sueno_rem_min between 0 and 1440),
  sueno_ligero_min     smallint check (sueno_ligero_min between 0 and 1440),
  sueno_despierto_min  smallint check (sueno_despierto_min between 0 and 1440),
  fc_reposo            smallint check (fc_reposo between 20 and 220),
  vfc_ms               numeric(6,1) check (vfc_ms between 0 and 500),
  actualizado_at       timestamptz not null default now(),
  primary key (perfil_id, fecha, fuente),
  check (fecha between date '2020-01-01' and (now() at time zone 'America/Santiago')::date + 1)
);

-- 4) Entrenamientos que vienen de otras apps o relojes (no carreras: esas van a public.carreras)
create table if not exists public.salud_entrenamientos (
  id           uuid primary key default gen_random_uuid(),
  perfil_id    uuid not null references public.profiles(id) on delete cascade,
  fuente       text not null check (fuente in ('healthkit','health_connect','banda','koach')),
  ext_id       text not null,
  tipo         text not null,
  inicio       timestamptz not null,
  fin          timestamptz not null,
  kcal         integer  check (kcal between 0 and 15000),
  distancia_m  integer  check (distancia_m between 0 and 500000),
  fc_prom      smallint check (fc_prom between 20 and 250),
  fc_max       smallint check (fc_max between 20 and 250),
  app_origen   text,
  creado_at    timestamptz not null default now(),
  check (fin >= inicio and fin - inicio <= interval '24 hours'),
  unique (perfil_id, fuente, ext_id)
);
create index if not exists salud_entrenamientos_perfil_inicio on public.salud_entrenamientos (perfil_id, inicio desc);

-- Lectura del staff: datos de salud = datos sensibles (Ley 21.719). Decisión de Matías (25-dic-2026): todo el equipo
-- (admin, koach, recepción, nutricionista) puede leerlos. Para restringir, cambiar solo esta función.
create or replace function public.salud_staff_lee() returns boolean
language sql stable security definer set search_path = public
as $$ select public.es_staff() $$;
revoke execute on function public.salud_staff_lee() from public, anon;
grant execute on function public.salud_staff_lee() to authenticated;

alter table public.dispositivos         enable row level security;
alter table public.salud_conexiones     enable row level security;
alter table public.salud_diario         enable row level security;
alter table public.salud_entrenamientos enable row level security;

-- El socio: lee, crea, actualiza y borra solo lo suyo
do $$ declare t text; begin
  foreach t in array array['dispositivos','salud_conexiones','salud_diario','salud_entrenamientos'] loop
    execute format('drop policy if exists %1$s_propio_select on public.%1$s', t);
    execute format('drop policy if exists %1$s_propio_insert on public.%1$s', t);
    execute format('drop policy if exists %1$s_propio_update on public.%1$s', t);
    execute format('drop policy if exists %1$s_propio_delete on public.%1$s', t);
    execute format('create policy %1$s_propio_select on public.%1$s for select to authenticated using (perfil_id = (select auth.uid()))', t);
    execute format('create policy %1$s_propio_insert on public.%1$s for insert to authenticated with check (perfil_id = (select auth.uid()))', t);
    execute format('create policy %1$s_propio_update on public.%1$s for update to authenticated using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()))', t);
    execute format('create policy %1$s_propio_delete on public.%1$s for delete to authenticated using (perfil_id = (select auth.uid()))', t);
  end loop;
end $$;

-- El staff con permiso: solo lectura de salud (los tokens de push no los ve nadie del staff)
drop policy if exists salud_diario_staff_select on public.salud_diario;
create policy salud_diario_staff_select on public.salud_diario for select to authenticated using ((select public.salud_staff_lee()));
drop policy if exists salud_entrenamientos_staff_select on public.salud_entrenamientos;
create policy salud_entrenamientos_staff_select on public.salud_entrenamientos for select to authenticated using ((select public.salud_staff_lee()));
drop policy if exists salud_conexiones_staff_select on public.salud_conexiones;
create policy salud_conexiones_staff_select on public.salud_conexiones for select to authenticated using ((select public.salud_staff_lee()));

revoke all on public.dispositivos, public.salud_conexiones, public.salud_diario, public.salud_entrenamientos from anon;

-- Eliminación de cuenta: la cuenta se anonimiza (pagos y entrenamientos quedan sin nombre), pero los datos
-- de salud y los dispositivos se borran completos. Solo admin o la service role (función eliminar-cuenta).
create or replace function public.salud_purgar_socio(p_perfil uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare n_d int; n_e int; n_c int; n_x int; n_r int;
begin
  if coalesce(auth.role(), '') <> 'service_role' and not public.es_admin() then
    raise exception 'solo admin' using errcode = '42501';
  end if;
  delete from public.salud_diario         where perfil_id = p_perfil; get diagnostics n_d = row_count;
  delete from public.salud_entrenamientos where perfil_id = p_perfil; get diagnostics n_e = row_count;
  delete from public.salud_conexiones     where perfil_id = p_perfil; get diagnostics n_c = row_count;
  delete from public.dispositivos         where perfil_id = p_perfil; get diagnostics n_x = row_count;
  delete from public.carreras             where perfil_id = p_perfil; get diagnostics n_r = row_count;
  return jsonb_build_object('diario', n_d, 'entrenamientos', n_e, 'conexiones', n_c, 'dispositivos', n_x, 'carreras', n_r);
end $$;
revoke all on function public.salud_purgar_socio(uuid) from public, anon, authenticated;
grant execute on function public.salud_purgar_socio(uuid) to authenticated, service_role;

comment on table public.salud_diario is 'Resumen diario de salud por socio, día y fuente (Apple Salud / Health Connect / bandas / cálculo KOACH). Escritura idempotente: upsert por (perfil_id, fecha, fuente).';
comment on table public.salud_entrenamientos is 'Entrenamientos de otras apps o relojes. Idempotente por (perfil_id, fuente, ext_id). Las carreras van en public.carreras.';
comment on table public.salud_conexiones is 'Qué fuente de salud autorizó el socio, permisos vigentes y punto de sincronización.';
comment on table public.dispositivos is 'Teléfonos del socio con la app nativa y su token de push (FCM/APNs).';
