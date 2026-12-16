/* KOACH · SEMANA DEL SOCIO (MI PLAN)
 * Tira L–D con la pauta de cada día, cambio proporcional de alimentos (gramos + medida casera)
 * y lista de compras para preparar 2, 3 o 7 días. Sin IA: usa KEQ (koach-equivalencias.js).
 * Los cambios del socio se guardan en el dispositivo (localStorage) por pauta. */
(function (root) {
'use strict'
const DIAS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM']
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const idxHoy = () => (new Date().getDay() + 6) % 7
const CAMBIABLE = { prot: 1, lact: 1, leg: 1, carb: 1, fruta: 1, grasa: 1 }
let ST = { dia: null, rango: 2, abierto: null, cambios: {}, key: null }

function clave(pauta) { return 'k_sem_' + (pauta && (pauta.id || pauta.version || pauta.created_at || 'p')) }
function cargar(pauta) {
  const k = clave(pauta); if (ST.key === k) return
  ST = { dia: idxHoy(), rango: 2, abierto: null, cambios: {}, key: k }
  try { const s = JSON.parse(localStorage.getItem(k) || 'null'); if (s && s.cambios) ST.cambios = s.cambios } catch (_) {}
}
function guardar() { try { localStorage.setItem(ST.key, JSON.stringify({ cambios: ST.cambios })) } catch (_) {} }

/** Un día resuelto: por cada comida, la opción elegida y cada alimento con su cantidad final. */
function resolverDia(plan, base, d) {
  const dia = base[d] || [], out = []
  ;(plan.comidas || []).forEach((c, i) => {
    const b = dia.find(x => x.comida === c.nombre && x.hora === c.hora) || dia[i]; if (!b) return
    const op = (c.opciones || []).find(o => o.etiqueta === b.opcion) || c.opciones[0]
    let usadoAuto = false
    const al = op.alimentos.map((a, j) => {
      const p = root.KEQ.parsear(a.alimento, a.cantidad), ov = ST.cambios[d + ':' + i + ':' + j]
      const r = { ini: a, j, id: p && p.id, g: p && p.g, f: p && p.f, texto: a.alimento, cant: a.cantidad || '', cambio: null }
      if (ov && p && root.KEQ.POR_ID[ov.id]) { r.cambio = ov; return r }
      if (p && p.f.grupo === 'prot' && p.g && b.cambios.length && !usadoAuto) { usadoAuto = true; r.cambio = { id: b.cambios[0].a, g: b.cambios[0].gramos, auto: true } }
      return r
    })
    out.push({ i, nombre: c.nombre, hora: c.hora, opcion: op.etiqueta, alimentos: al, nota: op.nota })
  })
  return out
}
function linea(r) {   // lo que se ve: nombre + gramos + medida casera
  if (r.cambio) { const f = root.KEQ.POR_ID[r.cambio.id]; return { nombre: f.n, cant: root.KEQ.etiqueta(f, r.cambio.g), cambiado: true, ok: true } }
  if (r.f && r.g) return { nombre: r.texto, cant: root.KEQ.etiqueta(r.f, r.g), ok: true }
  return { nombre: r.texto, cant: r.cant, ok: false }
}

function alternativasHTML(d, i, r) {
  const alts = root.KEQ.alternativas(r.f, r.g).filter(a => a.dentro).slice(0, 8)
  if (!alts.length) return '<p class="ksemMsg">No hay cambios proporcionales para este alimento.</p>'
  return '<ul class="ksemAlt">' + alts.map(a => '<li><button type="button" onclick="KSEM.cambiar(' + d + ',' + i + ',' + r.j + ',\'' + a.id + '\',' + a.gramos + ')"><span>' + esc(a.nombre) + '</span><b>' + esc(a.etiqueta) + '</b>' +
    '<small>' + Math.round(a.macros.kcal) + ' KCAL' + (a.aviso ? ' · ' + esc(a.aviso) : '') + '</small></button></li>').join('') +
    (r.cambio ? '<li><button type="button" class="ksemUndo" onclick="KSEM.cambiar(' + d + ',' + i + ',' + r.j + ',null)">VOLVER AL ORIGINAL</button></li>' : '') + '</ul>'
}

function listaCompras(plan, base, desde, n) {
  const tot = {}, otros = new Set()
  for (let k = 0; k < n; k++) {
    resolverDia(plan, base, (desde + k) % 7).forEach(c => c.alimentos.forEach(r => {
      const id = r.cambio ? r.cambio.id : r.id, g = r.cambio ? r.cambio.g : r.g
      if (id && g) tot[id] = (tot[id] || 0) + g
      else if (r.texto) otros.add(r.texto + (r.cant ? ' · ' + r.cant : ''))
    }))
  }
  const filas = Object.keys(tot).map(id => ({ f: root.KEQ.POR_ID[id], g: tot[id] })).sort((a, b) => a.f.grupo.localeCompare(b.f.grupo) || b.g - a.g)
  return { filas, otros: [...otros] }
}

function html(pauta, plan) {
  if (!root.KEQ || !plan || !(plan.comidas || []).length) return ''
  cargar(pauta)
  let base; try { base = root.KEQ.semana(plan) } catch (_) { return '' }
  const hoy = idxHoy(), d = ST.dia
  const pills = DIAS.map((x, i) => '<button type="button" class="' + (i === d ? 'on' : '') + (i === hoy ? ' hoy' : '') + '" aria-pressed="' + (i === d) + '" onclick="KSEM.dia(' + i + ')"><span>' + x + '</span><i>' + (i === hoy ? 'HOY' : i === (hoy + 1) % 7 ? 'MAÑ' : '') + '</i></button>').join('')
  const cs = resolverDia(plan, base, d).map(c => {
    const li = c.alimentos.map(r => {
      const L = linea(r), ab = ST.abierto === d + ':' + c.i + ':' + r.j, puede = r.f && r.g && CAMBIABLE[r.f.grupo]
      return '<li' + (L.cambiado ? ' class="cb"' : '') + '><div><span>' + esc(L.nombre) + '</span><i></i><b>' + esc(L.cant) + '</b>' +
        (puede ? '<button type="button" class="ksemSw" aria-expanded="' + ab + '" aria-label="Cambiar ' + esc(L.nombre) + '" onclick="KSEM.abrir(\'' + d + ':' + c.i + ':' + r.j + '\')">⇄</button>' : '') + '</div>' +
        (ab ? alternativasHTML(d, c.i, r) : '') + '</li>'
    }).join('')
    return '<section class="ksemC"><header><b>' + esc(c.nombre) + '</b><span>' + esc(c.hora || '') + ' · OPCIÓN ' + esc(c.opcion) + '</span></header><ul>' + li + '</ul>' + (c.nota ? '<p class="ksemNo">' + esc(c.nota) + '</p>' : '') + '</section>'
  }).join('')
  const L = listaCompras(plan, base, hoy, ST.rango)
  const rango = [[2, 'HOY + MAÑANA'], [3, '3 DÍAS'], [7, 'SEMANA']].map(([n, t]) => '<button type="button" aria-pressed="' + (ST.rango === n) + '" onclick="KSEM.rango(' + n + ')">' + t + '</button>').join('')
  const compra = '<div class="ksemL"><span class="ksemK">PREPARAR · LISTA DE COMPRAS</span><div class="ksemR" role="group" aria-label="Días a preparar">' + rango + '</div><ul>' +
    L.filas.map(x => '<li><span>' + esc(x.f.n) + '</span><i></i><b>' + esc(root.KEQ.etiqueta(x.f, x.g)) + '</b></li>').join('') +
    L.otros.map(t => '<li class="ot"><span>' + esc(t) + '</span></li>').join('') + '</ul></div>'
  return '<section class="ksem" aria-label="Plan de la semana"><span class="ksemK">TU SEMANA · QUÉ COMER CADA DÍA</span><div class="ksemP" role="group" aria-label="Día de la semana">' + pills + '</div>' + cs +
    '<p class="ksemNo">En negrita, la variante sugerida para que no repitas platos en la semana. Cada cambio mantiene tus calorías y macros. Referencia: 1 palma de proteína ≈ 100 g.</p>' + compra + '</section>'
}

const KSEM = {
  html,
  dia(i) { ST.dia = i; ST.abierto = null; KSEM.pintar() },
  rango(n) { ST.rango = n; KSEM.pintar() },
  abrir(k) { ST.abierto = ST.abierto === k ? null : k; KSEM.pintar() },
  cambiar(d, i, j, id, g) {
    const k = d + ':' + i + ':' + j
    if (id) ST.cambios[k] = { id, g }; else delete ST.cambios[k]
    ST.abierto = null; guardar(); KSEM.pintar()
  },
  pintar() { if (typeof root.pintarNuHoy === 'function') root.pintarNuHoy() },
  _resolverDia: resolverDia, _lista: listaCompras
}
if (typeof module !== 'undefined' && module.exports) module.exports = KSEM
else root.KSEM = KSEM
})(typeof window !== 'undefined' ? window : globalThis)
