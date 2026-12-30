-- RUN CLUB · congelamientos de racha (radar 26-dic-2026, estudio Mobbin/Duolingo: 2 congelamientos > 1).
-- Una semana incumplida NO corta la racha si: la semana anterior sí se cumplió (semana aislada),
-- el socio estaba inscrito esa semana y no se usaron ya 2 congelamientos en ese mes. La semana congelada no suma.
-- Automático, sin tabla: se calcula igual para todos y siempre da el mismo resultado. ESTRICTOS no se toca.
create or replace function public._run_racha_det(u uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare sem date := public._run_sem(now()); w date; r int := 0; cong date[] := '{}'; mes date; i int := 0;
begin
  w := case when public._run_semana_ok(u, sem) then sem else sem - 7 end;
  loop
    i := i + 1; exit when i > 260;   -- tope de seguridad: 5 años
    if public._run_semana_ok(u, w) then
      r := r + 1; w := w - 7;
    else
      mes := date_trunc('month', w)::date;
      if public._run_nivel_en(u, w) is not null and public._run_semana_ok(u, w - 7)
         and (select count(*) from unnest(cong) c where date_trunc('month', c)::date = mes) < 2 then
        cong := cong || w; w := w - 7;
      else exit;
      end if;
    end if;
  end loop;
  return jsonb_build_object('racha', r, 'congeladas', to_jsonb(cong),
    'usados_mes', (select count(*) from unnest(cong) c where date_trunc('month', c)::date = date_trunc('month', sem)::date),
    'max_mes', 2);
end $$;

create or replace function public._run_racha(u uuid)
returns integer language sql stable security definer set search_path to 'public' as $$
  select (public._run_racha_det(u)->>'racha')::int
$$;

-- Estado del socio: suma el detalle de congelamientos (para mostrarlos en la tarjeta)
create or replace function public.club_run_estado()
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare yo uuid := auth.uid(); sem date := public._run_sem(now()); n text; d timestamptz; v_racha int; v_det jsonb;
  mes date := date_trunc('month', (now() at time zone 'America/Santiago'))::date;
begin
  if yo is null then return null; end if;
  select nivel, desde into n, d from club_run_niveles where socio_id=yo order by desde desc limit 1;
  v_det := public._run_racha_det(yo);
  v_racha := (v_det->>'racha')::int;
  return jsonb_build_object(
    'inscrito', n is not null, 'nivel', n,
    'meta', public._run_freq(n), 'min_km', public._run_min(n)/1000.0,
    'hechas', case when n is null then 0 else public._run_hechas(yo, sem, n) end,
    'racha_semanas', v_racha,
    'congelamientos', jsonb_build_object('semanas', v_det->'congeladas', 'usados_mes', (v_det->>'usados_mes')::int, 'max_mes', 2),
    'puede_subir', n is not null and n <> 'avanzado' and v_racha >= 4 and (sem - public._run_sem(d)) >= 21,
    'carreras', (select count(*) from carreras where perfil_id=yo and valida),
    'km_total', (select round(coalesce(sum(distancia_m),0)/1000.0,1) from carreras where perfil_id=yo and valida),
    'km_mes', (select round(coalesce(sum(distancia_m),0)/1000.0,1) from carreras where perfil_id=yo and valida and (inicio at time zone 'America/Santiago')::date >= mes),
    'inscritos', (select jsonb_build_object('basico', count(*) filter (where nivel='basico'), 'intermedio', count(*) filter (where nivel='intermedio'), 'avanzado', count(*) filter (where nivel='avanzado'))
       from (select distinct on (socio_id) socio_id, nivel from club_run_niveles order by socio_id, desde desc) x),
    'ranking', (with base as (select distinct on (socio_id) socio_id, nivel from club_run_niveles order by socio_id, desde desc),
       calc as (select b.socio_id, b.nivel, public._run_racha(b.socio_id) racha,
         (select coalesce(sum(distancia_m),0) from carreras c where c.perfil_id=b.socio_id and c.valida) m from base b),
       rk as (select *, row_number() over (order by calc.racha desc, calc.m desc) pos from calc)
       select coalesce(jsonb_agg(jsonb_build_object('pos',rk.pos,'nombre',public._club_nombre(rk.socio_id),'avatar',p.avatar_path,'nivel',rk.nivel,
         'racha',rk.racha,'km',round(rk.m/1000.0,1),'yo',rk.socio_id=yo) order by rk.pos),'[]'::jsonb)
       from rk join profiles p on p.id=rk.socio_id where rk.pos <= 10 or rk.socio_id=yo));
end $function$;
