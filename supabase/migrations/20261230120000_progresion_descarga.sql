-- Progresión de carga: descarga −10% tras dos caídas seguidas del e1RM y tope de subida +10% (radar 21-dic-2026, GymAdapt)
CREATE OR REPLACE FUNCTION public.koach_historial_cargas(p_socio uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with ok as (
    select sr.ejercicio_id, r.id reg, r.fecha, coalesce(r.sesion_nombre, sp.objetivo, sp.nombre) sesion, sr.peso, sr.reps, sr.seg, sr.bloque_id,
           nullif(regexp_replace(coalesce(sr.reps,''),'[^0-9.]','','g'),'')::numeric reps_n
    from set_registros sr join sesiones_registro r on r.id=sr.registro_id left join sesiones_protocolo sp on sp.id=r.sesion_protocolo_id
    where r.socio_id=p_socio and r.estado<>'anulada' and sr.completado and sr.ejercicio_id is not null
      and (public.es_staff() or p_socio = auth.uid())
    union all
    select c.ejercicio_id, coalesce(c.sesion_registro_id, c.id) reg, (c.created_at at time zone 'America/Santiago')::date fecha, 'HISTORIAL' sesion,
           c.peso_kg, c.reps_realizadas::text, null::int, null::uuid,
           nullif(regexp_replace(coalesce(c.reps_realizadas::text,''),'[^0-9.]','','g'),'')::numeric
    from cargas c
    where c.socio_id=p_socio and c.ejercicio_id is not null and c.peso_kg is not null
      and (public.es_staff() or p_socio = auth.uid())
      and not exists (select 1 from set_registros s2 where s2.socio_id=p_socio and s2.ejercicio_id=c.ejercicio_id and s2.completado)
  ), por_ses as (
    select distinct on (ejercicio_id, reg) ejercicio_id, reg, fecha, sesion, peso, reps, reps_n, seg,
      (count(*) over (partition by ejercicio_id, reg))::int sets_hechos,
      (select b.sets from bloques b where b.id=ok.bloque_id)::int sets_obj
    from ok order by ejercicio_id, reg, peso desc nulls last, reps_n desc nulls last, seg desc nulls last
  ), hist0 as (
    select ejercicio_id, jsonb_agg(jsonb_build_object('fecha',fecha,'sesion',sesion,'peso',peso,'reps',reps,'seg',seg,'sets',sets_hechos,'sets_obj',sets_obj) order by fecha desc) h,
           (array_agg(peso order by fecha desc))[1] ref_peso, (array_agg(reps_n order by fecha desc))[1] ref_reps,
           (array_agg(sets_hechos order by fecha desc))[1] ref_sets, (array_agg(sets_obj order by fecha desc))[1] ref_sets_obj,
           (public.koach_hoy() - max(fecha)) dias,
           -- e1RM (Epley) de la mejor serie de las últimas 3 sesiones, de la más reciente a la más antigua
           (array_agg(case when peso > 0 and reps_n between 1 and 20 then peso*(1+reps_n/30.0) end order by fecha desc)
              filter (where peso > 0 and reps_n between 1 and 20))[1:3] e1
    from por_ses group by ejercicio_id
  ), hist as (
    -- Descarga: dos caídas seguidas del e1RM (s3 > s2 > s1) → próxima carga −10% (regla GymAdapt). Tope de subida +10%.
    select h0.*, coalesce(cardinality(h0.e1) = 3 and h0.e1[1] < h0.e1[2] and h0.e1[2] < h0.e1[3], false) descarga
    from hist0 h0
  ), mejor as (
    select distinct on (ejercicio_id) ejercicio_id, jsonb_build_object('fecha',fecha,'peso',peso,'reps',reps) m
    from por_ses where peso is not null order by ejercicio_id, peso desc, reps_n desc nulls last, fecha desc
  ), sug as (
    select h.ejercicio_id, jsonb_object_agg(rr::text, floor(least(h.ref_peso * 1.10 * (1 + h.ref_reps/30.0) / (1 + rr/30.0),
             (case when h.dias > 56 or h.descarga then 0.9 else 1 end) *
             (case when rr = h.ref_reps then (case when h.descarga then h.ref_peso else public.carga_sugerida_siguiente(h.ref_peso, coalesce(h.ref_sets,0), coalesce(h.ref_sets_obj,h.ref_sets,0)) end)
                   else public.calcular_epley(h.ref_peso, h.ref_reps::int) / (1 + rr/30.0) end)) / 2.5 + 0.0001) * 2.5) m
    from hist h cross join generate_series(1,20) rr
    where h.ref_peso is not null and h.ref_reps between 1 and 20 and abs(rr - h.ref_reps) <= 6 and h.dias <= 182
    group by h.ejercicio_id
  )
  select coalesce(jsonb_object_agg(h.ejercicio_id, jsonb_build_object(
      'ultimo', h.h->0, 'mejor', m.m, 'dias', h.dias,
      'hist', (select jsonb_agg(x) from (select jsonb_array_elements(h.h) x limit 8) z),
      'sug_por_reps', s.m,
      'sugerida', (s.m->>(h.ref_reps::int::text))::numeric,
      'descarga', coalesce(h.descarga, false))), '{}'::jsonb)
  from hist h left join mejor m on m.ejercicio_id=h.ejercicio_id left join sug s on s.ejercicio_id=h.ejercicio_id
$function$;
