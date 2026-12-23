-- c389 · SHOP en el Dashboard: venta presencial, validación por código y entrega firmada por un koach.
-- Aditivo: columnas nuevas en mm_pedidos, tabla del equipo que entrega y RPCs solo para staff (admin/recepcion/coach).

alter table public.mm_pedidos
  add column if not exists pago_tipo text,          -- online | presencial
  add column if not exists voucher text,            -- n° de voucher / boleta / comprobante (presencial)
  add column if not exists vendido_por text,        -- koach que hizo la venta presencial
  add column if not exists vendido_cuenta uuid references public.profiles(id),
  add column if not exists entrega_koach text,      -- koach que entregó (nombre)
  add column if not exists entrega_firma text,      -- firma dibujada (PNG data URL)
  add column if not exists entrega_nota text;

alter table public.mm_pedidos drop constraint if exists mm_pedidos_medio_pago_check;
alter table public.mm_pedidos add constraint mm_pedidos_medio_pago_check
  check (medio_pago = any (array['flow','creditos','debito','credito','efectivo','transferencia']));
alter table public.mm_pedidos drop constraint if exists mm_pedidos_pago_tipo_check;
alter table public.mm_pedidos add constraint mm_pedidos_pago_tipo_check check (pago_tipo is null or pago_tipo in ('online','presencial'));
update public.mm_pedidos set pago_tipo = 'online' where pago_tipo is null and medio_pago = 'flow';

create table if not exists public.koach_equipo (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  activo boolean not null default true,
  orden int not null default 100,
  created_at timestamptz not null default now()
);
alter table public.koach_equipo enable row level security;
drop policy if exists keq_leer on public.koach_equipo;
create policy keq_leer on public.koach_equipo for select using ((select public.es_staff()));
insert into public.koach_equipo(nombre, orden) values
  ('Matías Jason',10),('Andrea',20),('Camilo Rubilar',30),('Jonathan',40),('Matías Flores',50),('Osvaldo',60),('Ricardo',70),('Valentina',80)
on conflict (nombre) do nothing;

create or replace function public.shop_staff_ok() returns boolean language sql stable security definer set search_path to 'public'
as $$ select coalesce(public.koach_rol() in ('admin','coach','recepcion'), false) $$;

-- Lista de pedidos del Shop (últimos p_dias)
create or replace function public.shop_admin_pedidos(p_dias int default 90) returns json
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not shop_staff_ok() then raise exception 'sin_permiso'; end if;
  return (select coalesce(json_agg(x order by x.creado desc), '[]'::json) from (
    select p.id, p.codigo_retiro codigo, p.estado, p.total, p.created_at creado, p.pagado_at pagado, p.retirado_at retirado,
      coalesce(p.pago_tipo, case when p.medio_pago='flow' then 'online' end) pago_tipo, p.medio_pago, p.voucher, p.flow_order orden,
      p.vendido_por, p.entrega_koach, p.entrega_firma, p.entrega_nota, ep.nombre entrego_cuenta,
      coalesce(p.comprador->>'nombre', trim(coalesce(s.nombre,'')||' '||coalesce(s.apellido,''))) comprador,
      coalesce(p.comprador->>'telefono', s.telefono) telefono, p.comprador->>'email' email,
      p.socio_id is not null socio, coalesce(p.comprador->>'origen', case when p.socio_id is not null then 'app' end) origen,
      (select coalesce(json_agg(json_build_object('nombre', m.nombre, 'variante', i.variante, 'cantidad', i.cantidad, 'precio', i.precio_unit)), '[]'::json)
         from mm_pedido_items i join mm_productos m on m.id = i.producto_id where i.pedido_id = p.id) items
    from mm_pedidos p left join profiles s on s.id = p.socio_id left join profiles ep on ep.id = p.entregado_por
    where p.canal = 'shop' and p.created_at > now() - make_interval(days => greatest(1, least(coalesce(p_dias,90), 730)))
  ) x);
end $$;

-- Entrega validada: código correcto, pedido pagado, koach y firma obligatorios. Hora = momento del registro.
create or replace function public.shop_admin_entregar(p_id uuid, p_codigo text, p_koach text, p_firma text, p_nota text default null) returns json
language plpgsql security definer set search_path to 'public' as $$
declare p mm_pedidos;
begin
  if not shop_staff_ok() then raise exception 'sin_permiso'; end if;
  select * into p from mm_pedidos where id = p_id and canal = 'shop' for update;
  if not found then raise exception 'pedido_no_encontrado'; end if;
  if upper(regexp_replace(coalesce(p_codigo,''),'\s','','g')) <> upper(p.codigo_retiro) then raise exception 'codigo_no_coincide'; end if;
  if p.estado = 'retirado' then raise exception 'ya_entregado'; end if;
  if p.estado <> 'pagado' then raise exception 'pedido_no_pagado'; end if;
  if not exists(select 1 from koach_equipo where nombre = p_koach and activo) then raise exception 'falta_koach'; end if;
  if coalesce(p_firma,'') !~ '^data:image/png;base64,' or length(p_firma) < 800 then raise exception 'falta_firma'; end if;
  if length(p_firma) > 400000 then raise exception 'firma_muy_grande'; end if;
  update mm_pedidos set estado = 'retirado', retirado_at = now(), entregado_por = auth.uid(), entrega_koach = p_koach,
    entrega_firma = p_firma, entrega_nota = nullif(left(trim(coalesce(p_nota,'')),200),'') where id = p_id;
  return json_build_object('ok', true, 'retirado', now());
end $$;

-- Venta presencial: productos, comprador, método, voucher y koach obligatorios. Queda pagada; puede entregarse en el acto (con firma).
create or replace function public.shop_admin_venta(p_items jsonb, p_socio uuid, p_nombre text, p_telefono text, p_metodo text,
  p_voucher text, p_vendedor text, p_entregar boolean default true, p_firma text default null) returns json
language plpgsql security definer set search_path to 'public' as $$
declare pr record; it jsonb; q int; v_ped uuid; v_cod text; v_total int := 0; v_nom text; v_tel text;
begin
  if not shop_staff_ok() then raise exception 'sin_permiso'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'carrito_vacio'; end if;
  if p_metodo not in ('debito','credito','efectivo','transferencia') then raise exception 'falta_metodo'; end if;
  if length(trim(coalesce(p_voucher,''))) < 3 then raise exception 'falta_voucher'; end if;
  if not exists(select 1 from koach_equipo where nombre = p_vendedor and activo) then raise exception 'falta_koach'; end if;
  if p_socio is not null then
    select trim(coalesce(nombre,'')||' '||coalesce(apellido,'')), telefono into v_nom, v_tel from profiles where id = p_socio;
    if not found then raise exception 'socio_no_encontrado'; end if;
  else
    v_nom := left(trim(coalesce(p_nombre,'')),80); v_tel := left(trim(coalesce(p_telefono,'')),20);
    if length(v_nom) < 3 then raise exception 'falta_nombre'; end if;
    if length(regexp_replace(v_tel,'\D','','g')) < 8 then raise exception 'telefono_no_valido'; end if;
  end if;
  if coalesce(p_entregar,true) and (coalesce(p_firma,'') !~ '^data:image/png;base64,' or length(p_firma) < 800) then raise exception 'falta_firma'; end if;
  loop
    v_cod := 'K-' || lpad((floor(random()*9000)+1000)::int::text, 4, '0');
    exit when not exists(select 1 from mm_pedidos where codigo_retiro = v_cod);
  end loop;
  insert into mm_pedidos(socio_id, canal, estado, total, medio_pago, pago_tipo, voucher, vendido_por, vendido_cuenta, codigo_retiro, comprador, pagado_at)
    values (p_socio, 'shop', 'pagado', 0, p_metodo, 'presencial', left(trim(p_voucher),40), p_vendedor, auth.uid(), v_cod,
      case when p_socio is null then jsonb_build_object('nombre', v_nom, 'telefono', v_tel, 'origen', 'presencial') end, now())
    returning id into v_ped;
  for it in select * from jsonb_array_elements(p_items) loop
    select * into pr from mm_productos where id = (it->>'id')::uuid and canal = 'shop' and activo;
    if not found then raise exception 'producto_no_disponible'; end if;
    q := greatest(1, least(50, coalesce((it->>'cantidad')::int, 1)));
    if pr.stock_control then
      if pr.stock < q then raise exception 'sin_stock'; end if;
      update mm_productos set stock = stock - q where id = pr.id;
    end if;
    insert into mm_pedido_items(pedido_id, producto_id, cantidad, precio_unit, variante)
      values (v_ped, pr.id, q, pr.precio, nullif(left(it->>'variante',40), ''));
    v_total := v_total + q * pr.precio;
  end loop;
  update mm_pedidos set total = v_total where id = v_ped;
  if coalesce(p_entregar,true) then
    update mm_pedidos set estado = 'retirado', retirado_at = now(), entregado_por = auth.uid(), entrega_koach = p_vendedor, entrega_firma = p_firma where id = v_ped;
  end if;
  return json_build_object('id', v_ped, 'codigo', v_cod, 'total', v_total);
end $$;

-- Equipo que vende/entrega: solo admin edita
create or replace function public.shop_admin_koach(p_nombre text, p_activo boolean default true) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce(koach_rol(),'') <> 'admin' then raise exception 'sin_permiso'; end if;
  if length(trim(coalesce(p_nombre,''))) < 2 then raise exception 'falta_nombre'; end if;
  insert into koach_equipo(nombre, activo) values (trim(p_nombre), coalesce(p_activo,true))
    on conflict (nombre) do update set activo = excluded.activo;
end $$;

revoke all on function public.shop_admin_pedidos(int), public.shop_admin_entregar(uuid,text,text,text,text),
  public.shop_admin_venta(jsonb,uuid,text,text,text,text,text,boolean,text), public.shop_admin_koach(text,boolean), public.shop_staff_ok() from public, anon;
grant execute on function public.shop_admin_pedidos(int), public.shop_admin_entregar(uuid,text,text,text,text),
  public.shop_admin_venta(jsonb,uuid,text,text,text,text,text,boolean,text), public.shop_admin_koach(text,boolean), public.shop_staff_ok() to authenticated;

-- c389b · sin firma: la entrega y la venta solo exigen el koach (la firma ya no se pide ni se guarda)
