-- Código de barras en el escáner (radar 22-dic-2026 · Open Food Facts API v3, ODbL).
-- Caché propia: cada producto se consulta a OFF una sola vez (límite de 15 lecturas/min por IP del servidor).
create table if not exists public.alimentos_envasados (
  codigo text primary key check (codigo ~ '^\d{8,14}$'),
  encontrado boolean not null default true,         -- false = OFF no lo tiene (se reintenta después de 30 días)
  producto jsonb,                                    -- subconjunto del producto de OFF (nombre, marca, categorías, NOVA, nutrientes)
  fuente text not null default 'openfoodfacts',
  consultas int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.alimentos_envasados enable row level security;
drop policy if exists envasados_lectura on public.alimentos_envasados;
create policy envasados_lectura on public.alimentos_envasados for select to authenticated using (true);

-- Escritura solo por esta función (la llama /api/escaner con el token del socio, después de leer OFF)
create or replace function public.koach_envasado_guardar(p_codigo text, p_encontrado boolean, p_producto jsonb)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'no autenticado'; end if;
  if p_codigo !~ '^\d{8,14}$' then raise exception 'codigo invalido'; end if;
  if p_producto is not null and pg_column_size(p_producto) > 20000 then raise exception 'producto muy grande'; end if;
  insert into alimentos_envasados(codigo, encontrado, producto) values (p_codigo, p_encontrado, case when p_encontrado then p_producto end)
  on conflict (codigo) do update set encontrado = excluded.encontrado,
    producto = coalesce(excluded.producto, alimentos_envasados.producto), updated_at = now();
end $$;

create or replace function public.koach_envasado_leer(p_codigo text)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('encontrado', encontrado, 'producto', producto, 'vigente', encontrado or updated_at > now() - interval '30 days')
  from alimentos_envasados where codigo = p_codigo
$$;
create or replace function public.koach_envasado_uso(p_codigo text)
returns void language sql security definer set search_path to 'public' as $$
  update alimentos_envasados set consultas = consultas + 1 where codigo = p_codigo
$$;
revoke all on function public.koach_envasado_guardar(text, boolean, jsonb) from public, anon;
revoke all on function public.koach_envasado_leer(text) from public, anon;
revoke all on function public.koach_envasado_uso(text) from public, anon;
grant execute on function public.koach_envasado_guardar(text, boolean, jsonb) to authenticated;
grant execute on function public.koach_envasado_leer(text) to authenticated;
grant execute on function public.koach_envasado_uso(text) to authenticated;
