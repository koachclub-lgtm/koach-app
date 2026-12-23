/* c389 · SHOP en el Dashboard (coach.html, vista vShop)
   Ventas del Shop (app, web y presencial) · validar por código de retiro · entregar con koach + firma + hora ·
   venta presencial con método de pago y n° de voucher. Todos los datos son obligatorios (los exige también la base). */
;(function(){
const S = { rows: [], f: 'entregar', q: '', cat: null, eq: [], carro: [], v: null, ent: null }
const $ = id => document.getElementById(id)
const E = t => (typeof plEsc === 'function' ? plEsc(t) : String(t == null ? '' : t))
const pesos = n => '$' + Number(n || 0).toLocaleString('es-CL')
const p2 = n => String(n).padStart(2, '0')
const fh = d => { if (!d) return '—'; const x = new Date(d); return p2(x.getDate()) + '.' + p2(x.getMonth() + 1) + ' · ' + p2(x.getHours()) + ':' + p2(x.getMinutes()) }
const MET = { debito: 'DÉBITO', credito: 'CRÉDITO', efectivo: 'EFECTIVO', transferencia: 'TRANSFERENCIA', flow: 'FLOW', creditos: 'CRÉDITOS KOACH' }
const VOU = { debito: 'N° DE VOUCHER', credito: 'N° DE VOUCHER', efectivo: 'N° DE BOLETA', transferencia: 'N° DE COMPROBANTE' }
const ERR = { codigo_no_coincide: 'El código no coincide con este pedido', ya_entregado: 'Este pedido ya fue entregado', pedido_no_pagado: 'El pedido no está pagado: no se puede entregar',
  falta_koach: 'Elige el koach', falta_firma: 'Falta la firma', falta_voucher: 'Falta el n° de voucher / comprobante', falta_metodo: 'Elige el método de pago',
  falta_nombre: 'Falta el nombre del comprador', telefono_no_valido: 'Teléfono no válido', carrito_vacio: 'Agrega al menos un producto', sin_stock: 'Sin stock suficiente',
  producto_no_disponible: 'Un producto ya no está disponible', sin_permiso: 'Tu cuenta no tiene permiso para el Shop', socio_no_encontrado: 'Socio no encontrado' }
const msg = e => { const m = String((e && e.message) || e || ''); const k = Object.keys(ERR).find(k => m.includes(k)); return k ? ERR[k] : m }
const esAdmin = () => !!(window.C && C.yo && C.yo.role === 'admin')

const CSS = `
#vShop .ksaK{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 12px}
#vShop .ksaK div{border:1px solid var(--koach-border);border-radius:12px;padding:10px 12px;background:var(--koach-surface)}
#vShop .ksaK b{display:block;font:700 18px var(--font-mono);color:var(--koach-ink)}
#vShop .ksaK span{font:500 8.5px var(--font-mono);letter-spacing:.1em;color:var(--koach-text-secondary)}
#vShop .ksaBar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}
#vShop .ksaVal{flex:1 1 260px;display:flex;border:1.5px solid var(--koach-ink);border-radius:12px;overflow:hidden;background:var(--koach-surface)}
#vShop .ksaVal input{flex:1;min-width:0;border:0;background:none;padding:12px 14px;font:700 16px var(--font-mono);letter-spacing:.12em;text-transform:uppercase;color:var(--koach-ink);outline:none}
#vShop .ksaVal button,.ksaBtn{border:0;background:var(--koach-ink);color:#F4F3F0;font:700 10px var(--font-mono);letter-spacing:.12em;padding:0 16px;cursor:pointer;min-height:44px}
.ksaBtn{border-radius:12px}
.ksaBtn--l{background:transparent;color:var(--koach-ink);border:1px solid var(--koach-border-strong)}
.ksaBtn[disabled]{opacity:.35;cursor:not-allowed}
#vShop .ksaQ{width:100%;margin:0 0 10px;padding:10px 12px;border:1px solid var(--koach-border-strong);border-radius:10px;background:var(--koach-control);font:500 13px var(--font-display)}
.ksaRow{display:grid;grid-template-columns:86px 1fr auto;gap:12px;align-items:start;padding:12px;border:1px solid var(--koach-border);border-radius:12px;background:var(--koach-surface);margin-bottom:8px}
.ksaRow .cod{font:700 15px var(--font-mono);letter-spacing:.06em;color:var(--koach-ink)}
.ksaRow .cod small{display:block;font-weight:500;font-size:8.5px;letter-spacing:.08em;color:var(--koach-text-secondary);margin-top:4px}
.ksaRow .who{font:700 14px var(--font-display);color:var(--koach-ink)}
.ksaRow .who i{font-style:normal;font:500 8px var(--font-mono);letter-spacing:.1em;border:1px solid var(--koach-border-strong);border-radius:99px;padding:2px 7px;margin-left:6px;vertical-align:2px}
.ksaRow .its{font:400 12px/1.4 var(--font-display);color:var(--koach-text-secondary);margin-top:3px}
.ksaRow .pg{font:500 9px/1.5 var(--font-mono);letter-spacing:.06em;color:var(--koach-text-secondary);margin-top:6px;text-transform:uppercase}
.ksaRow .pg b{color:var(--koach-ink);font-weight:700}
.ksaRow .der{text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:8px}
.ksaRow .tot{font:700 14px var(--font-mono);color:var(--koach-ink)}
.ksaSt{white-space:nowrap;font:700 8.5px var(--font-mono);letter-spacing:.1em;border-radius:99px;padding:4px 9px;border:1px solid var(--koach-ink);color:var(--koach-ink)}
.ksaSt--ent{background:var(--koach-ink);color:#F4F3F0}
.ksaSt--pen{border-color:#FF4200;color:#FF4200}
.ksaSt--ok{border-color:var(--koach-border-strong);color:var(--koach-text-secondary)}
.ksaFi{height:34px;max-width:110px;border:1px solid var(--koach-border);border-radius:6px;background:#fff;cursor:zoom-in}
.ksaRow .d{display:none}
@media (min-width:1024px){.ksaRow .d{display:block}.ksaRow .m{display:none}.ksaRow .acc.d{display:block}}
.ksaRow .ent{grid-column:2/4;display:flex;align-items:center;gap:10px;border-top:1px dashed var(--koach-border-strong);padding-top:8px;font:500 9px var(--font-mono);letter-spacing:.06em;color:var(--koach-text-secondary);text-transform:uppercase}
.ksaRow .ent b{color:var(--koach-ink)}
.ksaF{display:flex;flex-direction:column;gap:6px;margin:0 0 14px}
.ksaF>label{font:700 9px var(--font-mono);letter-spacing:.12em;color:var(--koach-ink)}
.ksaF>label em{font-style:normal;color:#FF4200}
.ksaF input[type=text],.ksaF input[type=tel],.ksaF select{padding:11px 12px;border:1px solid var(--koach-border-strong);border-radius:10px;background:var(--koach-control);font:500 14px var(--font-display);color:var(--koach-ink);width:100%}
.ksaF input.mono{font:700 15px var(--font-mono);letter-spacing:.1em;text-transform:uppercase}
.ksaCh{display:flex;flex-wrap:wrap;gap:6px}
.ksaCh button{font:500 10px var(--font-mono);letter-spacing:.06em;border:1px solid var(--koach-border-strong);background:var(--koach-control);color:var(--koach-ink);border-radius:99px;padding:9px 12px;min-height:38px;cursor:pointer}
.ksaCh button.on{background:var(--koach-ink);color:#F4F3F0;border-color:var(--koach-ink)}
.ksaSig{position:relative;border:1.5px dashed var(--koach-border-strong);border-radius:12px;background:#fff;height:150px;touch-action:none}
.ksaSig canvas{width:100%;height:100%;display:block}
.ksaSig span{position:absolute;left:12px;bottom:10px;font:500 8.5px var(--font-mono);letter-spacing:.1em;color:#979C9F;pointer-events:none}
.ksaSig button{position:absolute;right:8px;top:8px;border:0;background:rgba(18,18,16,.07);border-radius:8px;padding:6px 10px;font:700 8.5px var(--font-mono);letter-spacing:.1em;cursor:pointer}
.ksaRes{border:1px solid var(--koach-border);border-radius:12px;padding:12px;margin:0 0 14px;background:var(--koach-control)}
.ksaRes .c{font:700 22px var(--font-mono);letter-spacing:.08em}
.ksaRes .l{font:400 13px/1.45 var(--font-display);margin-top:4px}
.ksaHora{font:700 12px var(--font-mono);letter-spacing:.06em}
.ksaPr{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
.ksaPr button{border:1px solid var(--koach-border);border-radius:12px;background:var(--koach-surface);padding:8px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:4px}
.ksaPr img{width:100%;height:74px;object-fit:contain;mix-blend-mode:multiply}
.ksaPr b{font:700 11px/1.15 var(--font-display);color:var(--koach-ink)}
.ksaPr small{font:700 10px var(--font-mono);color:var(--koach-text-secondary)}
.ksaCar{border-top:1px solid var(--koach-divider);margin-top:8px}
.ksaCar div{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--koach-divider);font:500 13px var(--font-display)}
.ksaCar .q{display:flex;align-items:center;gap:6px;font:700 12px var(--font-mono)}
.ksaCar .q button{width:28px;height:28px;border-radius:8px;border:1px solid var(--koach-border-strong);background:none;cursor:pointer}
.ksaCar .t{font:700 15px var(--font-mono);text-align:right;padding-top:10px}
.ksaFoot{position:sticky;bottom:calc(-22px - env(safe-area-inset-bottom,0px));background:var(--koach-surface);padding:10px 0 4px;display:flex;gap:8px}
.ksaFoot .ksaBtn{flex:1;min-height:50px}
.ksaFalta{font:500 9px var(--font-mono);letter-spacing:.06em;color:#FF4200;margin-top:6px;text-align:center}
@media (min-width:1024px){
#vShop .ksaHd{display:grid;grid-template-columns:84px 88px 1.1fr 1.3fr 1.5fr 84px 128px 112px;gap:14px;padding:0 14px 8px;font:700 8.5px var(--font-mono);letter-spacing:.12em;color:var(--koach-text-secondary)}
.ksaRow{grid-template-columns:84px 88px 1.1fr 1.3fr 1.5fr 84px 128px 112px;gap:14px;align-items:center;padding:12px 14px;margin-bottom:6px}
.ksaRow .cod small{display:none}
.ksaRow .fe{font:500 10px var(--font-mono);color:var(--koach-text-secondary)}
.ksaRow .mid,.ksaRow .der{display:contents}
.ksaRow .who{font-size:13px}.ksaRow .its{margin:0;font-size:12px}.ksaRow .pg{margin:0}
.ksaRow .tot{text-align:right}
.ksaRow .stc{display:flex;flex-direction:column;gap:5px;align-items:flex-start;text-align:left;font:500 9px var(--font-mono);letter-spacing:.04em;color:var(--koach-text-secondary);text-transform:uppercase}
.ksaRow .stc b{color:var(--koach-ink)}
.ksaRow .acc{text-align:right}.ksaRow .acc .ksaBtn{width:100%}
.ksaRow .ent{display:none}
#mKsa .adSheet{top:50%;bottom:auto;transform:translate(-50%,-50%);border-radius:16px;max-height:90vh;max-width:620px}
#mKsa .ksaPr{grid-template-columns:repeat(4,1fr)}
}
@media (max-width:1023px){#vShop .ksaHd,.ksaRow .fe,.ksaRow .stc .who2{display:none}}
@media (max-width:640px){#vShop .ksaK{grid-template-columns:repeat(2,1fr)}.ksaRow{grid-template-columns:1fr auto}.ksaRow .cod{grid-column:1/3;display:flex;gap:10px;align-items:baseline}.ksaRow .cod small{margin:0}.ksaRow .ent{grid-column:1/3}}
`
function css(){ if ($('ksaCss')) return; const s = document.createElement('style'); s.id = 'ksaCss'; s.textContent = CSS; document.head.appendChild(s) }

function vistaHTML(){
  return '<div class="stop"><button class="sback" onclick="verSala()">←</button><div class="stit">Shop</div></div>' +
    '<div class="ssub">VENTAS · VALIDACIÓN POR CÓDIGO · ENTREGAS POR KOACH</div>' +
    '<div class="ksaK" id="ksaK"></div>' +
    '<div class="ksaBar"><form class="ksaVal" onsubmit="event.preventDefault();KSA.validar()"><input id="ksaCod" placeholder="K-0000" autocomplete="off" inputmode="text" aria-label="Código de retiro"><button type="submit">VALIDAR</button></form>' +
    '<button type="button" class="ksaBtn" onclick="KSA.nueva()">+ NUEVA VENTA</button></div>' +
    '<div class="adChips" id="ksaF"></div>' +
    '<input class="ksaQ" id="ksaQ" placeholder="Buscar por nombre, código, producto o voucher…" oninput="KSA.buscar(this.value)">' +
    '<div id="ksaLista">' + (typeof kLd === 'function' ? kLd('Cargando ventas…') : '') + '</div>' +
    '<div id="ksaEq" style="margin-top:18px"></div>' +
    '<div id="mKsa" class="adSheetBg" onclick="if(event.target===this)KSA.cerrar()"><div class="adSheet"><div class="adSheetTop"><span id="mKsaTit">—</span><button onclick="KSA.cerrar()">✕</button></div><div id="mKsaBody"></div></div></div>'
}

async function ver(){
  css()
  let v = $('vShop')
  if (!v){ v = document.createElement('div'); v.className = 'vista'; v.id = 'vShop'; const ref = $('vAdh') || document.querySelector('.vista'); ref.parentNode.insertBefore(v, ref); v.innerHTML = vistaHTML() }
  vista('vShop')
  await cargar()
}
async function cargar(){
  const [r, q] = await Promise.all([ sb.rpc('shop_admin_pedidos', { p_dias: 120 }), sb.from('koach_equipo').select('nombre,activo,orden').order('orden') ])
  if (r.error){ $('ksaLista').innerHTML = '<div class="vacio">No se pudieron leer las ventas: ' + E(msg(r.error)) + '</div>'; return }
  S.rows = r.data || []; S.eq = q.data || []
  pintar()
}
function cuenta(){
  const hoy = new Date().toDateString(), mes = new Date().getMonth(), an = new Date().getFullYear()
  const pag = S.rows.filter(x => x.estado === 'pagado' || x.estado === 'retirado')
  const enMes = d => { const x = new Date(d); return x.getMonth() === mes && x.getFullYear() === an }
  return { entregar: S.rows.filter(x => x.estado === 'pagado').length,
    hoy: pag.filter(x => new Date(x.pagado || x.creado).toDateString() === hoy).reduce((s, x) => s + x.total, 0),
    mes: pag.filter(x => enMes(x.pagado || x.creado)).reduce((s, x) => s + x.total, 0),
    entMes: S.rows.filter(x => x.estado === 'retirado' && enMes(x.retirado)).length }
}
const FIL = [['entregar', 'POR ENTREGAR'], ['entregados', 'ENTREGADOS'], ['online', 'ONLINE'], ['presencial', 'PRESENCIAL'], ['pendiente', 'PAGO PENDIENTE'], ['todos', 'TODOS']]
function filtrar(){
  const q = S.q.trim().toLowerCase()
  return S.rows.filter(x => {
    if (S.f === 'entregar' && x.estado !== 'pagado') return false
    if (S.f === 'entregados' && x.estado !== 'retirado') return false
    if (S.f === 'online' && (x.pago_tipo !== 'online' || x.estado === 'pendiente_pago' || x.estado === 'anulado')) return false
    if (S.f === 'presencial' && x.pago_tipo !== 'presencial') return false
    if (S.f === 'pendiente' && x.estado !== 'pendiente_pago') return false
    if (!q) return true
    return [x.codigo, x.comprador, x.telefono, x.voucher, x.orden, x.entrega_koach, x.vendido_por, (x.items || []).map(i => i.nombre).join(' ')].join(' ').toLowerCase().includes(q)
  })
}
function stPill(x){
  if (x.estado === 'retirado') return '<span class="ksaSt ksaSt--ent">ENTREGADO</span>'
  if (x.estado === 'pagado') return '<span class="ksaSt">POR ENTREGAR</span>'
  if (x.estado === 'pendiente_pago') return '<span class="ksaSt ksaSt--pen">PAGO PENDIENTE</span>'
  return '<span class="ksaSt ksaSt--ok">' + E(String(x.estado).toUpperCase()) + '</span>'
}
function pagoTxt(x){
  if (x.pago_tipo === 'presencial') return 'PAGO <b>PRESENCIAL</b> · ' + (MET[x.medio_pago] || x.medio_pago) + ' · ' + (VOU[x.medio_pago] || 'N°').replace('N° DE ', '') + ' <b>' + E(x.voucher) + '</b> · VENDIÓ <b>' + E(x.vendido_por || '—') + '</b>'
  return 'PAGO <b>ONLINE</b> · FLOW' + (x.orden ? ' · ORDEN <b>' + E(x.orden) + '</b>' : '') + ' · ' + (x.origen === 'web' ? 'LINK WEB' : 'APP')
}
function fila(x){
  const its = (x.items || []).map(i => i.cantidad + '× ' + E(i.nombre) + (i.variante ? ' · ' + E(i.variante) : '')).join('<br>')
  const org = x.pago_tipo === 'presencial' ? 'PRESENCIAL' : x.origen === 'web' ? 'WEB' : 'APP'
  const ent = x.estado === 'retirado' ? 'ENTREGÓ <b>' + E(x.entrega_koach || x.entrego_cuenta || '—') + '</b><br>' + fh(x.retirado) + (x.entrega_nota ? '<br>' + E(x.entrega_nota) : '') : ''
  const btn = x.estado === 'pagado' ? '<button type="button" class="ksaBtn" onclick="KSA.entregar(\'' + x.id + '\')">ENTREGAR</button>' : ''
  return '<div class="ksaRow"><div class="cod">' + E(x.codigo || '—') + '<small>' + fh(x.pagado || x.creado) + '</small></div>' +
    '<div class="fe">' + fh(x.pagado || x.creado) + '</div>' +
    '<div class="mid"><div><div class="who">' + E(x.comprador || '—') + '<i>' + org + '</i></div><div class="its m">' + its + '</div><div class="pg m">' + pagoTxt(x) + '</div></div>' +
      '<div class="its d">' + its + '</div><div class="pg d">' + pagoTxt(x) + '</div></div>' +
    '<div class="der"><span class="tot">' + pesos(x.total) + '</span><div class="stc">' + stPill(x) + (ent ? '<span class="d">' + ent + '</span>' : '') + '<span class="m">' + btn + '</span></div><div class="acc d">' + btn + '</div></div>' +
    (ent ? '<div class="ent"><span>' + ent.replace(/<br>/g, ' · ') + '</span></div>' : '') +
  '</div>'
}
function pintar(){
  const k = cuenta()
  $('ksaK').innerHTML = '<div><b>' + k.entregar + '</b><span>POR ENTREGAR</span></div><div><b>' + pesos(k.hoy) + '</b><span>VENDIDO HOY</span></div><div><b>' + pesos(k.mes) + '</b><span>VENDIDO EN EL MES</span></div><div><b>' + k.entMes + '</b><span>ENTREGADOS EN EL MES</span></div>'
  $('ksaF').innerHTML = FIL.map(f => '<button type="button" class="' + (S.f === f[0] ? 'on' : '') + '" onclick="KSA.fil(\'' + f[0] + '\')">' + f[1] + '</button>').join('')
  const l = filtrar()
  $('ksaLista').innerHTML = l.length ? '<div class="ksaHd"><span>CÓDIGO</span><span>FECHA</span><span>COMPRADOR</span><span>PRODUCTOS</span><span>PAGO</span><span style="text-align:right">TOTAL</span><span>ESTADO · ENTREGA</span><span></span></div>' + l.map(fila).join('') : '<div class="vacio">' + (S.f === 'entregar' ? 'No hay pedidos por entregar' : 'Sin ventas en este filtro') + '</div>'
  $('ksaEq').innerHTML = esAdmin() ? '<div class="ksaF"><label>EQUIPO QUE VENDE Y ENTREGA</label><div class="ksaCh">' +
    S.eq.map(q => '<button type="button" class="' + (q.activo ? 'on' : '') + '" onclick="KSA.eqTog(\'' + E(q.nombre) + '\',' + !q.activo + ')">' + E(q.nombre) + '</button>').join('') +
    '<button type="button" onclick="KSA.eqAdd()">+ AGREGAR</button></div></div>' : ''
}

/* ——— sheet ——— */
function abrir(t, h){ $('mKsaTit').textContent = t; $('mKsaBody').innerHTML = h; $('mKsa').classList.add('vis') }
function cerrar(){ $('mKsa').classList.remove('vis'); clearInterval(S.reloj); S.v = S.ent = null }
const koaches = (sel, fn) => '<div class="ksaCh">' + S.eq.filter(q => q.activo).map(q => '<button type="button" class="' + (sel === q.nombre ? 'on' : '') + '" onclick="' + fn + '(\'' + E(q.nombre) + '\')">' + E(q.nombre) + '</button>').join('') + '</div>'
function reloj(){ clearInterval(S.reloj); const t = () => { const el = $('ksaHora'); if (el){ const d = new Date(); el.textContent = p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + d.getFullYear() + ' · ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) } }; t(); S.reloj = setInterval(t, 1000) }

function firmaPad(id){
  const box = $(id); if (!box) return
  const cv = box.querySelector('canvas'), r = box.getBoundingClientRect(), dpr = Math.max(1, Math.min(2, devicePixelRatio || 1))
  cv.width = r.width * dpr; cv.height = r.height * dpr
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.lineWidth = 2.2; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#121212'
  let on = false, n = 0, last = null
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
  cv.onpointerdown = e => { on = true; last = pt(e); cv.setPointerCapture(e.pointerId) }
  cv.onpointermove = e => { if (!on) return; const p = pt(e); c.beginPath(); c.moveTo(last[0], last[1]); c.lineTo(p[0], p[1]); c.stroke(); n += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; if (n > 60){ box.dataset.ok = '1'; chequear() } }
  cv.onpointerup = cv.onpointercancel = () => { on = false }
  box.querySelector('button').onclick = () => { c.clearRect(0, 0, cv.width, cv.height); n = 0; box.dataset.ok = ''; chequear() }
}
function firmaData(id){
  const box = $(id); if (!box || !box.dataset.ok) return null
  const cv = box.querySelector('canvas'), o = document.createElement('canvas'), w = 480, h = Math.round(w * cv.height / cv.width)
  o.width = w; o.height = h; const c = o.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(cv, 0, 0, w, h)
  return o.toDataURL('image/png')
}
const sigHTML = id => '<div class="ksaSig" id="' + id + '"><canvas></canvas><span>FIRMA AQUÍ CON EL DEDO</span><button type="button">BORRAR</button></div>'
function chequear(){
  const b = $('ksaOk'); if (!b) return
  let falta = []
  if (S.ent){ const e = S.ent
    if (String($('ksaEC').value || '').replace(/\s/g, '').toUpperCase() !== String(e.x.codigo).toUpperCase()) falta.push('CÓDIGO')
    if (!e.k) falta.push('KOACH') }
  if (S.v){ const v = S.v
    if (!v.carro.length) falta.push('PRODUCTOS')
    if (v.carro.some(i => i.vars && !i.variante)) falta.push('VARIANTE')
    if (v.tipo === 'socio' ? !v.socio : (String($('ksaVN').value).trim().length < 3 || String($('ksaVT').value).replace(/\D/g, '').length < 8)) falta.push('COMPRADOR')
    if (!v.metodo) falta.push('MÉTODO'); if (String(($('ksaVV') || {}).value || '').trim().length < 3) falta.push(v.metodo ? VOU[v.metodo].replace('N° DE ', '') : 'VOUCHER')
    if (!v.k) falta.push('KOACH') }
  b.disabled = falta.length > 0
  const f = $('ksaFalta'); if (f) f.textContent = falta.length ? 'FALTA: ' + falta.join(' · ') : ''
}

/* ——— entregar ——— */
function entregar(id, cod){
  const x = S.rows.find(r => r.id === id); if (!x) return
  S.v = null; S.ent = { x, k: null }
  abrir('ENTREGAR PEDIDO',
    '<div class="ksaRes"><div class="c">' + E(x.codigo) + '</div><div class="l"><b>' + E(x.comprador) + '</b> · ' + pesos(x.total) + '<br>' + (x.items || []).map(i => i.cantidad + '× ' + E(i.nombre) + (i.variante ? ' · ' + E(i.variante) : '')).join('<br>') + '</div><div class="pg" style="font:500 9px var(--font-mono);letter-spacing:.06em;margin-top:8px;text-transform:uppercase">' + pagoTxt(x) + '</div></div>' +
    '<div class="ksaF"><label>CÓDIGO QUE MUESTRA EL CLIENTE <em>*</em></label><input type="text" class="mono" id="ksaEC" placeholder="K-0000" value="' + E(cod || '') + '" oninput="KSA.chq()" autocomplete="off"></div>' +
    '<div class="ksaF"><label>KOACH QUE ENTREGA <em>*</em></label><div id="ksaEK">' + koaches(null, 'KSA.eK') + '</div></div>' +
    '<div class="ksaF"><label>HORA DE ENTREGA · SE REGISTRA AL CONFIRMAR</label><div class="ksaHora" id="ksaHora"></div></div>' +
    '<div class="ksaF"><label>NOTA (OPCIONAL)</label><input type="text" id="ksaEN" maxlength="200" placeholder="Ej.: retiró su pareja con el código"></div>' +
    '<div class="ksaFoot"><button type="button" class="ksaBtn" id="ksaOk" disabled onclick="KSA.okEnt()">CONFIRMAR ENTREGA</button></div><div class="ksaFalta" id="ksaFalta"></div>')
  requestAnimationFrame(() => { reloj(); chequear() })
}
function eK(n){ if (!S.ent) return; S.ent.k = n; $('ksaEK').innerHTML = koaches(n, 'KSA.eK'); chequear() }
async function okEnt(){
  const e = S.ent, b = $('ksaOk'); if (!e || b.disabled) return
  b.disabled = true; b.textContent = 'GUARDANDO…'
  const { error } = await sb.rpc('shop_admin_entregar', { p_id: e.x.id, p_codigo: $('ksaEC').value, p_koach: e.k, p_firma: null, p_nota: $('ksaEN').value || null })
  if (error){ toast(msg(error)); b.textContent = 'CONFIRMAR ENTREGA'; chequear(); return }
  toast('ENTREGADO · ' + e.x.codigo + ' · ' + e.k); cerrar(); await cargar()
}
function validar(){
  const c = String($('ksaCod').value || '').replace(/\s/g, '').toUpperCase(); if (!c) return
  const cc = /^K-?\d{4}$/.test(c) ? 'K-' + c.replace(/\D/g, '') : c
  const x = S.rows.find(r => String(r.codigo).toUpperCase() === cc)
  if (!x){ toast('No hay una venta con el código ' + cc); return }
  if (x.estado === 'retirado'){ toast(cc + ' ya fue entregado: ' + (x.entrega_koach || '') + ' · ' + fh(x.retirado)); S.f = 'entregados'; S.q = cc; $('ksaQ').value = cc; pintar(); return }
  if (x.estado !== 'pagado'){ toast(cc + ' no está pagado: no se puede entregar'); S.f = 'todos'; S.q = cc; $('ksaQ').value = cc; pintar(); return }
  $('ksaCod').value = ''; entregar(x.id, cc)
}

/* ——— venta presencial ——— */
async function nueva(){
  S.ent = null; S.v = { carro: [], tipo: 'socio', socio: null, metodo: null, k: null, entregar: true, qs: '' }
  if (!S.cat){ const r = await sb.rpc('shop_catalogo_publico'); S.cat = (r.data || []).filter(p => p.disponible !== false) }
  pintarVenta()
}
function pintarVenta(){
  const v = S.v, vv = id => ($(id) || {}).value || ''
  const keep = { n: vv('ksaVN'), t: vv('ksaVT'), vo: vv('ksaVV') }
  const tot = v.carro.reduce((s, i) => s + i.precio * i.q, 0)
  const soc = (window.C && C.socios || []), qs = v.qs.toLowerCase()
  const lista = qs.length >= 2 ? soc.filter(s => (String(s.nombre || '') + ' ' + String(s.apellido || '')).toLowerCase().includes(qs)).slice(0, 6) : []
  const selS = v.socio && soc.find(s => s.id === v.socio)
  abrir('NUEVA VENTA PRESENCIAL',
    '<div class="ksaF"><label>PRODUCTOS <em>*</em></label><div class="ksaPr">' + S.cat.map(p => '<button type="button" onclick="KSA.add(\'' + p.id + '\')"><img src="' + E(p.imagen) + '" alt=""><b>' + E(p.nombre) + '</b><small>' + pesos(p.precio) + '</small></button>').join('') + '</div>' +
      (v.carro.length ? '<div class="ksaCar">' + v.carro.map((i, n) => '<div><span>' + E(i.nombre) +
        (i.vars ? '<div class="ksaCh" style="margin-top:6px">' + i.vars.map(x => '<button type="button" class="' + (i.variante === x ? 'on' : '') + '" onclick="KSA.var(' + n + ',\'' + E(x) + '\')">' + E(x) + '</button>').join('') + '</div>' : '') +
        '</span><span class="q"><button type="button" onclick="KSA.cant(' + n + ',-1)">−</button>' + i.q + '<button type="button" onclick="KSA.cant(' + n + ',1)">+</button></span><b style="font:700 12px var(--font-mono)">' + pesos(i.precio * i.q) + '</b></div>').join('') +
        '<div class="t">TOTAL ' + pesos(tot) + '</div></div>' : '') + '</div>' +
    '<div class="ksaF"><label>COMPRADOR <em>*</em></label><div class="ksaCh"><button type="button" class="' + (v.tipo === 'socio' ? 'on' : '') + '" onclick="KSA.tipo(\'socio\')">SOCIO DEL CLUB</button><button type="button" class="' + (v.tipo === 'ext' ? 'on' : '') + '" onclick="KSA.tipo(\'ext\')">CLIENTE EXTERNO</button></div>' +
      (v.tipo === 'socio'
        ? (selS ? '<div class="ksaCh"><button type="button" class="on" onclick="KSA.socio(null)">' + E(selS.nombre + ' ' + (selS.apellido || '')) + ' ✕</button></div>'
          : '<input type="text" id="ksaVS" placeholder="Buscar socio por nombre…" value="' + E(v.qs) + '" oninput="KSA.qs(this.value)" autocomplete="off">' +
            (lista.length ? '<div class="ksaCh">' + lista.map(s => '<button type="button" onclick="KSA.socio(\'' + s.id + '\')">' + E(s.nombre + ' ' + (s.apellido || '')) + '</button>').join('') + '</div>' : ''))
        : '<input type="text" id="ksaVN" placeholder="Nombre y apellido" value="' + E(keep.n) + '" oninput="KSA.chq()"><input type="tel" id="ksaVT" placeholder="Teléfono · +56 9 …" value="' + E(keep.t) + '" oninput="KSA.chq()">') + '</div>' +
    '<div class="ksaF"><label>PAGO PRESENCIAL · MÉTODO <em>*</em></label><div class="ksaCh">' + ['debito', 'credito', 'efectivo', 'transferencia'].map(m => '<button type="button" class="' + (v.metodo === m ? 'on' : '') + '" onclick="KSA.met(\'' + m + '\')">' + MET[m] + '</button>').join('') + '</div></div>' +
    '<div class="ksaF"><label>' + (v.metodo ? VOU[v.metodo] : 'N° DE VOUCHER') + ' <em>*</em></label><input type="text" class="mono" id="ksaVV" maxlength="40" placeholder="' + (v.metodo === 'efectivo' ? 'N° de la boleta' : v.metodo === 'transferencia' ? 'N° de operación' : 'N° de operación del voucher') + '" value="' + E(keep.vo) + '" oninput="KSA.chq()"></div>' +
    '<div class="ksaF"><label>KOACH QUE VENDE Y ENTREGA <em>*</em></label>' + koaches(v.k, 'KSA.vK') + '</div>' +
    '<div class="ksaF"><label>ENTREGA</label><div class="ksaCh"><button type="button" class="' + (v.entregar ? 'on' : '') + '" onclick="KSA.entr(true)">SE ENTREGA AHORA</button><button type="button" class="' + (!v.entregar ? 'on' : '') + '" onclick="KSA.entr(false)">QUEDA POR ENTREGAR</button></div></div>' +
    (v.entregar ? '<div class="ksaF"><label>LO ENTREGA ' + E(v.k ? v.k.toUpperCase() : 'EL KOACH QUE VENDE') + ' · HORA AL CONFIRMAR</label><div class="ksaHora" id="ksaHora"></div></div>' : '<div class="ksaF"><label>SE GENERA UN CÓDIGO DE RETIRO PARA ENTREGARLO DESPUÉS</label></div>') +
    '<div class="ksaFoot"><button type="button" class="ksaBtn" id="ksaOk" disabled onclick="KSA.okVenta()">REGISTRAR VENTA · ' + pesos(tot) + '</button></div><div class="ksaFalta" id="ksaFalta"></div>')
  requestAnimationFrame(() => { if (v.entregar) reloj(); chequear(); const s = $('ksaVS'); if (s && document.activeElement !== s && v._foco){ s.focus(); s.setSelectionRange(s.value.length, s.value.length) } })
}
const up = fn => (...a) => { if (!S.v) return; fn(...a); pintarVenta() }
const add = up(id => { const p = S.cat.find(x => x.id === id); if (!p) return; const vars = (p.variantes || []).map(x => x.nombre).filter(Boolean)
  const ex = !vars.length && S.v.carro.find(i => i.id === id); if (ex) ex.q++; else S.v.carro.push({ id, nombre: p.nombre, precio: p.precio, q: 1, vars: vars.length ? vars : null, variante: null }) })
const cant = up((n, d) => { const i = S.v.carro[n]; if (!i) return; i.q += d; if (i.q < 1) S.v.carro.splice(n, 1) })
const setVar = up((n, x) => { if (S.v.carro[n]) S.v.carro[n].variante = x })
const tipo = up(t => { S.v.tipo = t; S.v.socio = null })
const socio = up(id => { S.v.socio = id; S.v.qs = ''; S.v._foco = false })
const qsF = up(q => { S.v.qs = q; S.v._foco = true })
const met = up(m => { S.v.metodo = m })
const vK = up(n => { S.v.k = n })
const entr = up(b => { S.v.entregar = b })
async function okVenta(){
  const v = S.v, b = $('ksaOk'); if (!v || b.disabled) return
  b.disabled = true; b.textContent = 'GUARDANDO…'
  const { data, error } = await sb.rpc('shop_admin_venta', {
    p_items: v.carro.map(i => ({ id: i.id, cantidad: i.q, variante: i.variante })), p_socio: v.tipo === 'socio' ? v.socio : null,
    p_nombre: v.tipo === 'ext' ? $('ksaVN').value : null, p_telefono: v.tipo === 'ext' ? $('ksaVT').value : null,
    p_metodo: v.metodo, p_voucher: $('ksaVV').value, p_vendedor: v.k, p_entregar: v.entregar, p_firma: null })
  if (error){ toast(msg(error)); pintarVenta(); return }
  toast('VENTA REGISTRADA · ' + data.codigo + ' · ' + pesos(data.total) + (v.entregar ? ' · ENTREGADA' : ' · POR ENTREGAR')); cerrar()
  S.f = v.entregar ? 'entregados' : 'entregar'; await cargar()
}
function firma(id){ const x = S.rows.find(r => r.id === id); if (!x || !x.entrega_firma) return
  S.v = S.ent = null; abrir('FIRMA · ' + x.codigo, '<div class="ksaRes"><div class="l">Entregó <b>' + E(x.entrega_koach || '—') + '</b> · ' + fh(x.retirado) + '</div></div><img src="' + x.entrega_firma + '" alt="Firma" style="width:100%;border:1px solid var(--koach-border);border-radius:12px;background:#fff">') }
async function eqTog(n, a){ const { error } = await sb.rpc('shop_admin_koach', { p_nombre: n, p_activo: a }); if (error){ toast(msg(error)); return } await cargar() }
async function eqAdd(){
  S.v = S.ent = null
  abrir('AGREGAR AL EQUIPO', '<div class="ksaF"><label>NOMBRE DEL KOACH</label><input type="text" id="ksaNK" maxlength="40" placeholder="Nombre y apellido"></div><div class="ksaFoot"><button type="button" class="ksaBtn" onclick="KSA.eqOk()">AGREGAR</button></div>')
}
async function eqOk(){ const n = String($('ksaNK').value || '').trim(); if (n.length < 2){ toast('Escribe el nombre'); return } const { error } = await sb.rpc('shop_admin_koach', { p_nombre: n, p_activo: true }); if (error){ toast(msg(error)); return } cerrar(); await cargar() }

window.KSA = { ver, cargar, fil: f => { S.f = f; pintar() }, buscar: q => { S.q = q; pintar() }, entregar, eK, okEnt, validar, nueva, add, cant, var: setVar, tipo, socio, qs: qsF, met, vK, entr, okVenta, firma, eqTog, eqAdd, eqOk, cerrar, chq: chequear }
})()
