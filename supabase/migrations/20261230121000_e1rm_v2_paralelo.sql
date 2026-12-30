-- e1RM v2 en paralelo (radar 27-dic-2026 · arXiv 2603.17495). NO reemplaza a Epley en la app:
-- la fórmula infla cargas livianas y no está validada contra 1RM medido. Se mide su consistencia
-- con datos reales del club y se decide con evidencia (re-correr koach_e1rm_comparacion en ~4 semanas).
create or replace function public.koach_e1rm_v2(p_peso numeric, p_reps int)
returns numeric language sql immutable set search_path to 'public' as $$
  select case when p_peso is null or p_reps is null or p_peso < 5 or p_reps < 1 or p_reps > 30 then null
              when p_reps = 1 then round(p_peso, 1)
              else round((p_peso * (1 + power(p_reps - 1, 0.85) / (-2.55 + 4.58 * ln(p_peso))))::numeric, 1) end
$$;

-- Consistencia: CV del e1RM de la mejor serie por sesión, por socio·ejercicio·mes (≥3 sesiones, ≥2 reps distintas).
-- Menor CV = estimación más estable entre combinaciones peso×reps de la misma persona. Solo staff.
create or replace function public.koach_e1rm_comparacion(p_desde date default (current_date - 90))
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare r jsonb;
begin
  if not public.es_staff() then raise exception 'Sin permiso'; end if;
  with s as (
    select sx.socio_id, sx.ejercicio_id, sx.registro_id, r.fecha, sx.peso, nullif(substring(sx.reps from '\d+'),'')::int rp
    from set_registros sx join sesiones_registro r on r.id = sx.registro_id
    where sx.completado and sx.peso >= 5 and r.estado::text <> 'anulada' and r.fecha >= p_desde
  ), f as (
    select *, peso*(1+rp/30.0) ep, public.koach_e1rm_v2(peso, rp) v2 from s where rp between 1 and 15
  ), top as (
    select distinct on (registro_id, ejercicio_id) * from f order by registro_id, ejercicio_id, ep desc
  ), g as (
    select stddev(ep)/avg(ep) cv_ep, stddev(v2)/avg(v2) cv_v2
    from top group by socio_id, ejercicio_id, date_trunc('month', fecha)
    having count(*) >= 3 and count(distinct rp) >= 2
  )
  select jsonb_build_object('desde', p_desde, 'grupos', count(*),
    'cv_epley', round(avg(cv_ep)::numeric, 4), 'cv_v2', round(avg(cv_v2)::numeric, 4),
    'mejora_pct', round((1 - avg(cv_v2)/nullif(avg(cv_ep),0))::numeric * 100, 1),
    'grupos_donde_v2_es_mejor_pct', round(avg((cv_v2 < cv_ep)::int)::numeric * 100, 1))
  into r from g;
  return r;
end $$;
revoke all on function public.koach_e1rm_comparacion(date) from public, anon;
grant execute on function public.koach_e1rm_comparacion(date) to authenticated;
