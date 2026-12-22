-- KOACH · Shop público: link de compra de un producto sin entrar a la app (pago con Flow).
-- Pedidos "invitado": socio_id null + datos del comprador. Solo agrega; no cambia pedidos existentes.

alter table mm_pedidos alter column socio_id drop not null;
alter table mm_pedidos add column if not exists comprador jsonb;   -- {nombre,email,telefono}
alter table mm_pedidos drop constraint if exists mm_pedidos_socio_o_comprador;
alter table mm_pedidos add constraint mm_pedidos_socio_o_comprador check (socio_id is not null or comprador is not null);

insert into config_pagos(clave, valor) values ('shop_aviso', jsonb_build_object('telefono','+56991336272','nota','A quién avisa por WhatsApp una venta del Shop web'))
on conflict (clave) do nothing;

-- Catálogo público completo (campos de vitrina; sin filtrar por edad: eso se confirma al pagar)
create or replace function public.shop_catalogo_publico()
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
    'id', p.id, 'nombre', p.nombre, 'gancho', p.gancho, 'descripcion', p.descripcion, 'precio', p.precio, 'imagen', p.imagen_url,
    'categoria', p.categoria, 'marca', p.marca, 'formato', p.formato, 'dato', p.dato, 'beneficios', p.beneficios,
    'enfoque', p.enfoque, 'tabla', p.tabla, 'alergenos', p.alergenos, 'variantes', p.variantes, 'adulto', p.adulto,
    'destacado', p.destacado, 'disponible', (not p.stock_control or p.stock > 0)) order by p.orden, p.nombre), '[]'::json)
  from mm_productos p where p.canal = 'shop' and p.activo
$$;

-- Crea un pedido de invitado con el carrito (pendiente de pago). Precios siempre desde la base, nunca del navegador.
-- p_items: [{id, cantidad, variante}]
create or replace function public.shop_pedido_publico(p_items jsonb, p_nombre text, p_email text, p_telefono text, p_mayor_edad boolean default false)
returns json language plpgsql security definer set search_path = public as $$
declare pr record; it jsonb; q int; v_ped uuid; v_cod text; v_total int := 0; v_mail text := lower(trim(coalesce(p_email,'')));
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'carrito_vacio'; end if;
  if jsonb_array_length(p_items) > 20 then raise exception 'carrito_muy_grande'; end if;
  if length(trim(coalesce(p_nombre,''))) < 3 then raise exception 'falta_nombre'; end if;
  if v_mail !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then raise exception 'email_no_valido'; end if;
  if length(regexp_replace(coalesce(p_telefono,''),'\D','','g')) < 8 then raise exception 'telefono_no_valido'; end if;
  -- freno simple contra abuso: máx. 5 pedidos sin pagar por correo en 1 hora
  if (select count(*) from mm_pedidos where socio_id is null and comprador->>'email' = v_mail
        and estado = 'pendiente_pago' and created_at > now() - interval '1 hour') >= 5 then raise exception 'demasiados_intentos'; end if;
  loop
    v_cod := 'K-' || lpad((floor(random()*9000)+1000)::int::text, 4, '0');
    exit when not exists(select 1 from mm_pedidos where codigo_retiro = v_cod);
  end loop;
  insert into mm_pedidos(socio_id, canal, estado, total, medio_pago, codigo_retiro, comprador)
    values (null, 'shop', 'pendiente_pago', 0, 'flow', v_cod,
      jsonb_build_object('nombre', left(trim(p_nombre),80), 'email', v_mail, 'telefono', left(trim(p_telefono),20), 'origen', 'web'))
    returning id into v_ped;
  for it in select * from jsonb_array_elements(p_items) loop
    select * into pr from mm_productos where id = (it->>'id')::uuid and canal = 'shop' and activo;
    if not found then raise exception 'producto_no_disponible'; end if;
    if pr.adulto and not coalesce(p_mayor_edad,false) then raise exception 'producto_solo_adultos'; end if;
    q := greatest(1, least(20, coalesce((it->>'cantidad')::int, 1)));
    if pr.stock_control and pr.stock < q then raise exception 'sin_stock'; end if;
    insert into mm_pedido_items(pedido_id, producto_id, cantidad, precio_unit, variante)
      values (v_ped, pr.id, q, pr.precio, nullif(left(it->>'variante',40), ''));
    v_total := v_total + q * pr.precio;
  end loop;
  update mm_pedidos set total = v_total where id = v_ped;
  return json_build_object('id', v_ped, 'codigo', v_cod, 'total', v_total);
end $$;

-- Estado de un pedido de invitado (para la página de vuelta del pago). El id es un uuid imposible de adivinar.
create or replace function public.shop_pedido_publico_estado(p_id uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('estado', p.estado, 'codigo', p.codigo_retiro, 'total', p.total,
    'nombre', split_part(p.comprador->>'nombre',' ',1),
    'items', (select json_agg(json_build_object('producto', m.nombre, 'cantidad', i.cantidad, 'variante', i.variante)) from mm_pedido_items i join mm_productos m on m.id = i.producto_id where i.pedido_id = p.id))
  from mm_pedidos p where p.id = p_id and p.socio_id is null
$$;

revoke all on function public.shop_catalogo_publico() from public;
revoke all on function public.shop_pedido_publico(jsonb,text,text,text,boolean) from public;
revoke all on function public.shop_pedido_publico_estado(uuid) from public;
grant execute on function public.shop_catalogo_publico() to anon, authenticated;
grant execute on function public.shop_pedido_publico(jsonb,text,text,text,boolean) to anon, authenticated;
grant execute on function public.shop_pedido_publico_estado(uuid) to anon, authenticated;

-- Aviso por WhatsApp al club cuando se paga una venta del link (plantilla mensaje_equipo, vía envios_programados)
create or replace function public.shop_aviso_venta_publica()
returns trigger language plpgsql security definer set search_path = public as $$
declare tel text; det text;
begin
  if new.socio_id is null and new.estado = 'pagado' and old.estado is distinct from 'pagado' then
    select valor->>'telefono' into tel from config_pagos where clave = 'shop_aviso';
    if tel is null then return new; end if;
    select string_agg(m.nombre || coalesce(' '||i.variante,'') || ' x' || i.cantidad, ', ') into det from mm_pedido_items i join mm_productos m on m.id = i.producto_id where i.pedido_id = new.id;
    insert into envios_programados(telefono, saludo, cuerpo, comunicado, enviar_at)
    values (tel, 'Matías', 'Venta del Shop web pagada con Flow: ' || coalesce(det,'') || ' · $' || replace(to_char(new.total,'FM999,999,999'),',','.') ||
      ' · ' || coalesce(new.comprador->>'nombre','') || ' · ' || coalesce(new.comprador->>'telefono','') || ' · código de retiro ' || coalesce(new.codigo_retiro,''),
      'shop_venta_web', now());
  end if;
  return new;
end $$;
drop trigger if exists trg_shop_aviso_venta_publica on mm_pedidos;
create trigger trg_shop_aviso_venta_publica after update of estado on mm_pedidos for each row execute function public.shop_aviso_venta_publica();

-- c388 · ticket de compra: el estado devuelve fecha, n° de orden y por ítem gancho, enfoque, imagen y precio
create or replace function public.shop_pedido_publico_estado(p_id uuid) returns json
language sql stable security definer set search_path to 'public' as $$
  select json_build_object('estado', p.estado, 'codigo', p.codigo_retiro, 'total', p.total,
    'nombre', split_part(p.comprador->>'nombre',' ',1),
    'fecha', coalesce(p.pagado_at, p.created_at), 'orden', p.flow_order,
    'items', (select json_agg(json_build_object('producto', m.nombre, 'cantidad', i.cantidad, 'variante', i.variante,
        'precio', i.precio_unit, 'gancho', m.gancho, 'enfoque', m.enfoque, 'imagen', m.imagen_url, 'marca', m.marca, 'formato', m.formato))
      from mm_pedido_items i join mm_productos m on m.id = i.producto_id where i.pedido_id = p.id))
  from mm_pedidos p where p.id = p_id and p.socio_id is null
$$;

-- c388e · el ticket también sirve a pedidos de socios (canal shop): nombre del perfil y bandera socio
-- (ver definición aplicada en producción: where p.canal='shop', left join profiles)
