/* ═══ c406 · EQUIVALENCIAS · catálogo de alimentos, medidas caseras y fórmulas de intercambio ═══
   Sin IA: todo es tabla + aritmética. Valores por 100 g EN LA FORMA EN QUE SE COME (cocido, salvo que diga crudo).
   Referencia: composición de alimentos USDA FoodData Central / INTA-Chile, redondeada. BORRADOR hasta que nutrición lo valide
   (en la base cada fila lleva `validado`; el socio solo ve filas validadas, salvo cuentas beta).
   Medidas caseras CANÓNICAS (se usan siempre las mismas, aunque las pautas antiguas escriban otras):
     palma = 100 g de carne/pollo/pescado cocido (≈ 25-30 g de proteína) · taza de arroz/pasta/quinoa/legumbre cocida = 160 / 160 / 160 / 180 g
     puñado = 30 g de frutos secos · cucharada de aceite = 13 g · scoop de whey = 30 g · huevo = 50 g · clara = 33 g · rebanada de pan de molde = 30 g */
;(function (root) {
'use strict'

// u = medidas caseras en gramos · med = [clave, singular, plural] con que se muestra por defecto
const A = (id, n, grupo, familia, p, c, g, m, med, re) => ({ id, n, grupo, familia, p, c, g, m, med, re })
const ALIM = [
  // ── PROTEÍNAS ──
  A('pollo_muslo',  'Muslo de pollo cocido sin piel',      'prot', 'ave',     25,   0,    8,   { palma:100 }, ['palma','palma','palmas'], /muslo|trutro/),
  A('pavo',         'Pechuga de pavo cocida',              'prot', 'ave',     30,   0,    2,   { palma:100 }, ['palma','palma','palmas'], /pavo/),
  A('pollo',        'Pechuga de pollo cocida sin piel',    'prot', 'ave',     31,   0,    3.6, { palma:100 }, ['palma','palma','palmas'], /pollo|pechuga(?! de pavo)/),
  A('salmon',       'Salmón cocido',                       'prot', 'pescado', 22,   0,    12,  { palma:100 }, ['palma','palma','palmas'], /salmon/),
  A('atun',         'Atún al agua escurrido',              'prot', 'pescado', 26,   0,    1,   { lata:120, palma:100 }, ['lata','lata','latas'], /atun/),
  A('pescado_azul', 'Jurel / trucha / sardina cocido',     'prot', 'pescado', 25,   0,    8,   { palma:100 }, ['palma','palma','palmas'], /jurel|sardina|caballa|trucha/),
  A('pescado_blanco','Pescado blanco cocido (merluza, reineta, congrio)','prot','pescado',22,0,2,{ palma:100 }, ['palma','palma','palmas'], /merluza|reineta|congrio|corvina|lenguado|pescado/),
  A('vacuno_molida','Carne molida magra cocida',           'prot', 'carne',   26,   0,    8,   { palma:100 }, ['palma','palma','palmas'], /molida|hamburguesa/),
  A('cerdo',        'Lomo de cerdo cocido',                'prot', 'carne',   27,   0,    8,   { palma:100 }, ['palma','palma','palmas'], /cerdo|chuleta|costilla/),
  A('vacuno',       'Carne magra de vacuno cocida',        'prot', 'carne',   29,   0,    7,   { palma:100 }, ['palma','palma','palmas'], /carne|vacuno|posta|lomo|bistec|filete|asiento/),
  A('clara',        'Clara de huevo',                      'prot', 'huevo',   10.9, 0.7,  0.2, { unidad:33 }, ['unidad','clara','claras'], /clara/),
  A('huevo',        'Huevo entero cocido',                 'prot', 'huevo',   13,   1.1,  11,  { unidad:50 }, ['unidad','huevo','huevos'], /huevo/),
  A('tofu',         'Tofu firme',                          'prot', 'vegetal', 17,   3,    9,   { palma:100 }, ['palma','palma','palmas'], /tofu/),
  A('whey',         'Proteína whey en polvo',              'prot', 'suplemento', 73, 8,   6,   { scoop:30 }, ['scoop','scoop','scoops'], /whey|proteina en polvo|proteina aislada|protein/),
  // ── LÁCTEOS ──
  A('yog_griego',   'Yoghurt griego natural',              'lact', 'lacteo',  9,    4,    5,   { pote:200, taza:240 }, ['pote','pote','potes'], /griego/),
  A('yog_natural',  'Yoghurt natural',                     'lact', 'lacteo',  3.5,  4.7,  3.3, { pote:200, taza:240 }, ['pote','pote','potes'], /yo?gh?urt|yogur/),
  // ── LEGUMBRES ──
  A('lentejas',     'Lentejas cocidas',                    'leg',  'legumbre',9,    20,   0.4, { taza:180 }, ['taza','taza','tazas'], /lenteja/),
  A('garbanzos',    'Garbanzos cocidos',                   'leg',  'legumbre',8.9,  27,   2.6, { taza:180 }, ['taza','taza','tazas'], /garbanzo/),
  A('porotos',      'Porotos cocidos',                     'leg',  'legumbre',8.7,  23,   0.5, { taza:180 }, ['taza','taza','tazas'], /poroto|frejol/),
  // ── CARBOHIDRATOS ──
  A('galletas_arroz','Galletas de arroz',                  'carb', 'cereal',  8,    82,   2.8, { unidad:9 }, ['unidad','unidad','unidades'], /galleta/),
  A('arroz_integral','Arroz integral cocido',              'carb', 'cereal',  2.7,  25.6, 1,   { taza:160 }, ['taza','taza','tazas'], /arroz.*integral|integral.*arroz/),
  A('arroz',        'Arroz blanco cocido',                 'carb', 'cereal',  2.7,  28,   0.3, { taza:160 }, ['taza','taza','tazas'], /arroz/),
  A('pasta_cruda',  'Pasta (peso en crudo)',               'carb', 'cereal',  12.5, 71,   1.5, { taza:100 }, ['taza','taza','tazas'], /(pasta|fideo|tallarin|espagueti).*(crudo|seco)|(crudo|seco).*(pasta|fideo)/),
  A('pasta',        'Pasta cocida',                        'carb', 'cereal',  5.8,  31,   0.9, { taza:160 }, ['taza','taza','tazas'], /pasta|fideo|tallarin|espagueti|noqui/),
  A('quinoa',       'Quinoa cocida',                       'carb', 'cereal',  4.4,  21.3, 1.9, { taza:160 }, ['taza','taza','tazas'], /quinoa|quinua/),
  A('cuscus',       'Cous cous cocido',                    'carb', 'cereal',  3.8,  23,   0.2, { taza:160 }, ['taza','taza','tazas'], /cous|cuscus/),
  A('camote',       'Camote cocido',                       'carb', 'tuberculo',2,   21,   0.2, { unidad:150 }, ['unidad','camote mediano','camotes medianos'], /camote|batata/),
  A('papa',         'Papa cocida',                         'carb', 'tuberculo',1.9, 20,   0.1, { unidad:150 }, ['unidad','papa mediana','papas medianas'], /\bpapas?\b/),
  A('choclo',       'Choclo cocido',                       'carb', 'cereal',  3.4,  21,   1.5, { taza:160 }, ['taza','taza','tazas'], /choclo|mote/),
  A('avena_cocida', 'Avena cocida',                        'carb', 'cereal',  2.5,  12,   1.5, { taza:240 }, ['taza','taza','tazas'], /avena.*cocid/),
  A('avena',        'Avena en hojuelas (cruda)',           'carb', 'cereal',  16.9, 66,   6.9, { cucharada:10, taza:80 }, ['cucharada','cda','cdas'], /avena/),
  A('pan_masa_madre','Pan de masa madre',                  'carb', 'pan',     9,    50,   1.5, { rebanada:40 }, ['rebanada','rebanada','rebanadas'], /masa madre/),
  A('pan_integral', 'Pan integral de molde',               'carb', 'pan',     10,   43,   3.5, { rebanada:30 }, ['rebanada','rebanada','rebanadas'], /pan.*integral|integral/),
  A('marraqueta',   'Marraqueta / hallulla',               'carb', 'pan',     9,    55,   1,   { unidad:100 }, ['unidad','unidad','unidades'], /marraqueta|hallulla|pan amasado/),
  A('fajita',       'Tortilla de trigo (fajita)',          'carb', 'pan',     8,    50,   7,   { unidad:45 }, ['unidad','unidad','unidades'], /fajita|tortilla|wrap/),
  A('pan_molde',    'Pan de molde blanco',                 'carb', 'pan',     9,    48,   4,   { rebanada:30 }, ['rebanada','rebanada','rebanadas'], /pan\b/),
  // ── FRUTAS ──
  A('platano',      'Plátano',                             'fruta','fruta',   1.1,  23,   0.3, { unidad:120 }, ['unidad','unidad','unidades'], /platano|banana/),
  A('manzana',      'Manzana',                             'fruta','fruta',   0.3,  14,   0.2, { unidad:150 }, ['unidad','unidad','unidades'], /manzana/),
  A('naranja',      'Naranja',                             'fruta','fruta',   0.9,  12,   0.1, { unidad:150 }, ['unidad','unidad','unidades'], /naranja/),
  A('pera',         'Pera',                                'fruta','fruta',   0.4,  15,   0.1, { unidad:150 }, ['unidad','unidad','unidades'], /\bperas?\b/),
  A('kiwi',         'Kiwi',                                'fruta','fruta',   1.1,  15,   0.5, { unidad:75 }, ['unidad','unidad','unidades'], /kiwi/),
  A('mandarina',    'Mandarina',                           'fruta','fruta',   0.8,  13,   0.3, { unidad:80 }, ['unidad','unidad','unidades'], /mandarina/),
  A('durazno',      'Durazno',                             'fruta','fruta',   0.9,  10,   0.3, { unidad:150 }, ['unidad','unidad','unidades'], /durazno/),
  A('uvas',         'Uvas',                                'fruta','fruta',   0.7,  18,   0.2, { taza:150 }, ['taza','taza','tazas'], /\buvas?\b/),
  A('frutos_rojos', 'Frutos rojos',                        'fruta','fruta',   0.7,  10,   0.3, { taza:140 }, ['taza','taza','tazas'], /frutos rojos|berries/),
  A('frutilla',     'Frutillas',                           'fruta','fruta',   0.7,  7.7,  0.3, { taza:140 }, ['taza','taza','tazas'], /frutilla/),
  A('arandano',     'Arándanos',                           'fruta','fruta',   0.7,  14.5, 0.3, { taza:140 }, ['taza','taza','tazas'], /arandano/),
  A('sandia',       'Sandía',                              'fruta','fruta',   0.6,  7.5,  0.2, { taza:150 }, ['taza','taza','tazas'], /sandia/),
  A('pina',         'Piña',                                'fruta','fruta',   0.5,  13,   0.1, { taza:165 }, ['taza','taza','tazas'], /\bpina\b/),
  A('fruta_mixta',  'Fruta de la estación',                'fruta','fruta',   0.7,  13,   0.3, { unidad:150 }, ['unidad','unidad','unidades'], /fruta/),
  // ── GRASAS ──
  A('aceite',       'Aceite de oliva',                     'grasa','aceite',  0,    0,    100, { cucharada:13, cucharadita:4.5 }, ['cucharada','cda','cdas'], /aceite/),
  A('palta',        'Palta',                               'grasa','fruto graso',2, 8.5,  14.7,{ unidad:150, cucharada:30 }, ['unidad','palta','paltas'], /palta/),
  A('mantequilla_mani','Mantequilla de maní',              'grasa','fruto seco',25, 20,   50,  { cucharada:16 }, ['cucharada','cda','cdas'], /mantequilla de mani/),
  A('mani',         'Maní tostado sin sal',                'grasa','fruto seco',24, 21,   50,  { puñado:30 }, ['puñado','puñado','puñados'], /mani/),
  A('frutos_secos', 'Frutos secos (nueces / almendras)',   'grasa','fruto seco',18, 18,   57,  { puñado:30, cucharada:10 }, ['puñado','puñado','puñados'], /frutos? secos?|nuez|nueces|almendra|pistacho|castana/),
  A('chia',         'Semillas de chía / linaza',           'grasa','semilla', 17,   42,   31,  { cucharada:12 }, ['cucharada','cda','cdas'], /chia|linaza|semilla/),
  A('mantequilla',  'Mantequilla',                         'grasa','aceite',  0.9,  0.1,  81,  { cucharada:14 }, ['cucharada','cda','cdas'], /mantequilla/),
  // ── VERDURAS ──
  A('tomate',       'Tomate',                              'verd', 'verdura', 0.9,  3.9,  0.2, { unidad:120 }, ['unidad','unidad','unidades'], /tomate/),
  A('brocoli',      'Brócoli cocido',                      'verd', 'verdura', 2.4,  7,    0.4, { taza:90 }, ['taza','taza','tazas'], /brocoli/),
  A('hojas',        'Hojas verdes (lechuga, espinaca, rúcula)','verd','verdura',1.8,3,   0.3, { taza:40 }, ['taza','taza','tazas'], /lechuga|espinaca|rucula|acelga|hojas verdes/),
  A('zanahoria',    'Zanahoria',                           'verd', 'verdura', 0.9,  9.6,  0.2, { unidad:70 }, ['unidad','unidad','unidades'], /zanahoria/),
  A('zapallo',      'Zapallo italiano',                    'verd', 'verdura', 1.2,  3.1,  0.3, { taza:120 }, ['taza','taza','tazas'], /zapallo/),
  A('pepino',       'Pepino',                              'verd', 'verdura', 0.7,  3.6,  0.1, { taza:100 }, ['taza','taza','tazas'], /pepino/),
  A('coliflor',     'Coliflor cocida',                     'verd', 'verdura', 1.9,  5,    0.3, { taza:100 }, ['taza','taza','tazas'], /coliflor/),
  A('verduras',     'Verduras mixtas',                     'verd', 'verdura', 1.8,  5.5,  0.3, { taza:80 }, ['taza','taza','tazas'], /verdura|ensalada/),
  A('leche',        'Leche descremada',                    'lact', 'lacteo',  3.4,  5,    0.2, { taza:200 }, ['taza','taza','tazas'], /leche/),

  A('quesillo',     'Quesillo',                            'lact', 'lacteo',  12,   3,    4.5, { cucharada:20 }, ['cucharada','cda','cdas'], /quesillo|queso fresco|ricotta/),

  A('queso',        'Queso mantecoso',                     'lact', 'lacteo',  25,   1,    28,  { lamina:20 }, ['lamina','lámina','láminas'], /queso/)
].map(f => Object.assign(f, { kcal: Math.round(f.p * 4 + f.c * 4 + f.g * 9) }))

const POR_ID = Object.fromEntries(ALIM.map(f => [f.id, f]))
const GRUPOS = { prot: 'Proteínas', lact: 'Lácteos', leg: 'Legumbres', carb: 'Cereales y tubérculos', fruta: 'Frutas', grasa: 'Grasas', verd: 'Verduras' }
// Macro "clave" con que se iguala cada grupo al cambiar un alimento por otro del mismo grupo
const CLAVE = { prot: 'p', lact: 'p', leg: 'c', carb: 'c', fruta: 'c', grasa: 'g', verd: 'kcal' }

const num = v => { v = +v; return isFinite(v) ? v : 0 }
const r1 = v => Math.round(num(v) * 10) / 10
const sinTilde = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Alimento del catálogo que corresponde a un texto libre de pauta ("Pechuga de pollo cocida", "Yoghurt griego natural") */
function reconocer(texto){
  const t = sinTilde(texto)
  for (const f of ALIM) if (f.re.test(t)) return f
  return null
}

/** Macros y kcal de `g` gramos del alimento */
function macros(id, g){
  const f = typeof id === 'string' ? POR_ID[id] : id; if (!f) return null
  const k = num(g) / 100
  return { kcal: Math.round(f.kcal * k), p: r1(f.p * k), c: r1(f.c * k), g: r1(f.g * k) }
}

// ── medidas caseras ──
const FR = { 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }
/** gramos → "1½ palmas" · "¾ taza" · null si el alimento no tiene medida casera */
function medida(id, gramos){
  const f = typeof id === 'string' ? POR_ID[id] : id, g = num(gramos); if (!f || g <= 0) return null
  const [k, sing, plur] = f.med, base = f.m[k]; if (!base) return null
  const unidades = k === 'unidad' && (f.id === 'huevo' || f.id === 'clara' || f.grupo === 'fruta' || f.id === 'galletas_arroz')
  const q = unidades ? Math.max(0.5, Math.round(g / base * 2) / 2) : Math.max(0.25, Math.round(g / base * 4) / 4)
  const e = Math.floor(q), fr = FR[Math.round((q - e) * 100) / 100] || ''
  return (e ? String(e) : '') + fr + ' ' + (q > 1 ? plur : sing)
}
/** "150 g · 1½ palmas" */
function etiqueta(id, gramos){ const m = medida(id, gramos); return Math.round(num(gramos)) + ' g' + (m ? ' · ' + m : '') }

// ── lectura de cantidades escritas por la nutricionista ──
const FRAC = { '½': .5, '¼': .25, '¾': .75 }
function numero(s){
  s = String(s).trim().replace(',', '.')
  let m = /^(\d+)\s+(\d)\/(\d)$/.exec(s); if (m) return +m[1] + +m[2] / +m[3]
  m = /^(\d)\/(\d)$/.exec(s); if (m) return +m[1] / +m[2]
  return parseFloat(s)
}
const UNIDADES = [
  [/^(cdita|cdta|cucharadita)s?$/, 'cucharadita'], [/^(cda|cdas|cucharada|cucharadas)$/, 'cucharada'], [/^(taza|tazas)$/, 'taza'],
  [/^(unidad|unidades|u|presa|presas|filete|filetes)$/, 'unidad'], [/^(reb|rebanada|rebanadas)$/, 'rebanada'], [/^(scoop|scoops)$/, 'scoop'],
  [/^(lata|latas)$/, 'lata'], [/^(punado|punados)$/, 'puñado'], [/^(palma|palmas)$/, 'palma'], [/^(pote|potes|envase|envases)$/, 'pote'], [/^(lamina|laminas)$/, 'lamina']
]
/** "1 unidad mediana (150 g)" → { g: 150, medidaG: 150, fuente:'g', aviso } · "2 cdas" de aceite → 26 g · "libre" → { libre:true } */
function leerCantidad(id, cantidad){
  const f = typeof id === 'string' ? POR_ID[id] : id
  let t = sinTilde(cantidad).replace(/[½¼¾]/g, c => ' ' + FRAC[c]).replace(/\s+/g, ' ').trim()
  t = t.replace(/(\d)\s*(½|¼|¾)/g, '$1 $2')
  if (/\blibres?\b/.test(t) && !/\d/.test(t)) return { libre: true, g: null }
  const mg = /(\d+(?:[.,]\d+)?)\s*(?:-\s*\d+(?:[.,]\d+)?\s*)?(g|gr|grs|gramos|ml|cc)\b/.exec(t)
  const gExpl = mg ? Math.round(num(String(mg[1]).replace(',', '.'))) : null
  let gMed = null
  const re = /(\d+\s+\d\/\d|\d\/\d|\d+(?:[.,]\d+)?|\.\d+)\s*(cdita|cdta|cucharaditas?|cdas?|cucharadas?|tazas?|unidades?|u|presas?|filetes?|rebs?|rebanadas?|scoops?|latas?|punados?|palmas?|potes?|envases?|laminas?)\b/g
  let m
  while ((m = re.exec(t))) {
    const q = numero(m[1]); const un = (UNIDADES.find(([r]) => r.test(m[2])) || [])[1]
    if (!f || !un || !isFinite(q)) continue
    const base = f.m[un] || (un === 'unidad' && f.m.unidad) || (un === 'palma' ? f.m.palma : null)
    if (base) { gMed = Math.round(q * base); break }
  }
  const g = gExpl != null ? gExpl : gMed
  let aviso = null
  if (gExpl != null && gMed != null && Math.abs(gExpl - gMed) / gExpl > 0.15) aviso = 'La medida casera no coincide con los gramos (' + gMed + ' g vs ' + gExpl + ' g)'
  return { g, gramos: gExpl, medidaG: gMed, fuente: gExpl != null ? 'g' : gMed != null ? 'medida' : null, aviso, libre: false }
}

/** { alimento, cantidad } de la pauta → { id, f, g, aviso, libre } (o null si el alimento no está en el catálogo) */
function parsear(alimento, cantidad){
  const f = reconocer(alimento); if (!f) return null
  const q = leerCantidad(f, cantidad)
  return { id: f.id, f, g: q.g, aviso: q.aviso, libre: q.libre, fuente: q.fuente }
}

// ── redondeo práctico ──
function redondear(f, g){
  if (f.m && f.m.unidad && (f.id === 'huevo' || f.id === 'clara' || f.id === 'galletas_arroz')) return Math.max(f.m.unidad, Math.round(g / f.m.unidad) * f.m.unidad)
  if (f.grupo === 'fruta' && f.m.unidad) return Math.max(f.m.unidad / 2, Math.round(g / (f.m.unidad / 2)) * (f.m.unidad / 2))
  if (f.id === 'aceite') return Math.max(4.5, Math.round(g / 4.5) * 4.5)
  if (g >= 200) return Math.round(g / 10) * 10
  return Math.max(5, Math.round(g / 5) * 5)
}

/** FÓRMULA DE INTERCAMBIO · gramos del alimento `alt` que igualan a `g` gramos de `orig` según el macro clave del grupo
      g_alt = g_orig × clave(orig) / clave(alt)        clave: P (proteínas, lácteos) · C (cereales, legumbres, frutas) · G (grasas) · kcal (verduras)
    Control: la diferencia de kcal debe quedar dentro de ±tol (20 %); si no, se marca `aviso` y no se ofrece como equivalente directo. */
// Porción máxima razonable por alimento (g): evita "11 claras" o "4 scoops" como si fueran un cambio práctico
const MAX_G = { clara: 200, huevo: 200, whey: 60, aceite: 30, mantequilla: 30, mani: 60, frutos_secos: 60, mantequilla_mani: 40, queso: 80 }
function equivalente(orig, g, alt, opts){
  const o = typeof orig === 'string' ? POR_ID[orig] : orig, a = typeof alt === 'string' ? POR_ID[alt] : alt
  if (!o || !a || o.grupo !== a.grupo || !(num(g) > 0)) return null
  // tolerancia de kcal: proteínas 40 % (magra ⇄ semigrasa), resto 20 %; sobre 20 % siempre se avisa
  const tol = opts && opts.tol != null ? opts.tol : (o.grupo === 'prot' ? 0.40 : 0.20), k = CLAVE[o.grupo], ko = k === 'kcal' ? o.kcal : o[k], ka = k === 'kcal' ? a.kcal : a[k]
  if (!ka) return null
  const gAlt = redondear(a, num(g) * ko / ka), mo = macros(o, g), ma = macros(a, gAlt)
  const dk = mo.kcal ? (ma.kcal - mo.kcal) / mo.kcal : 0, pct = Math.abs(Math.round(dk * 100))
  const impractico = gAlt > (MAX_G[a.id] || Infinity) || gAlt > num(g) * 2.2
  return { id: a.id, nombre: a.n, familia: a.familia, gramos: gAlt, medida: medida(a, gAlt), etiqueta: etiqueta(a, gAlt), macros: ma, deltaKcal: Math.round(dk * 100),
    dentro: !impractico && Math.abs(dk) <= tol, practico: !impractico,
    aviso: impractico ? 'Porción poco práctica' : pct > 20 ? 'Aporta ' + pct + ' % ' + (dk > 0 ? 'más' : 'menos') + ' de calorías' : null }
}

/** Alternativas del mismo grupo para un alimento de la pauta, ya proporcionadas. Dentro de tolerancia primero; otras familias antes. */
function alternativas(orig, g, opts){
  const o = typeof orig === 'string' ? POR_ID[orig] : orig; if (!o) return []
  const todas = ALIM.filter(a => a.grupo === o.grupo && a.id !== o.id && a.id !== 'fruta_mixta' && a.id !== 'verduras' && (a.id !== 'whey' || o.id === 'whey'))
    .map(a => equivalente(o, g, a, opts)).filter(Boolean)
  return todas.sort((x, y) => (y.dentro - x.dentro) || ((y.familia !== o.familia) - (x.familia !== o.familia)) || Math.abs(x.deltaKcal) - Math.abs(y.deltaKcal))
}

/** RACIONAR un plato a una meta de macros: cada rol se escala con su macro clave (proteína → P, cereal → C, grasa → G); verduras fijas.
    plato = [{ id, g }] · meta = { p?, c?, g? } · devuelve el plato ajustado, los totales y la desviación de cada macro. */
function racionar(plato, meta){
  const it = plato.map(x => ({ id: x.id, f: POR_ID[x.id], g: num(x.g) })).filter(x => x.f)
  const rol = { p: ['prot', 'lact'], c: ['carb', 'leg'], g: ['grasa'] }
  const sum = (arr, k) => arr.reduce((t, x) => t + num(x.f[k]) * x.g / 100, 0)
  // cada rol se escala con su macro clave, descontando lo que ya aportan los otros grupos; 4 pasadas porque se influyen entre sí
  for (let pasada = 0; pasada < 4; pasada++) for (const k of ['p', 'c', 'g']) {
    if (meta[k] == null) continue
    const grp = it.filter(x => rol[k].includes(x.f.grupo)), propio = sum(grp, k); if (!propio) continue
    const otros = sum(it, k) - propio, fac = Math.max(0.25, Math.min(3, (num(meta[k]) - otros) / propio))
    grp.forEach(x => { x.g = Math.max(5, x.g * fac) })
  }
  it.forEach(x => { if (rol.p.concat(rol.c, rol.g).includes(x.f.grupo)) x.g = redondear(x.f, x.g) })
  const tot = it.reduce((t, x) => { const m = macros(x.f, x.g); return { kcal: t.kcal + m.kcal, p: r1(t.p + m.p), c: r1(t.c + m.c), g: r1(t.g + m.g) } }, { kcal: 0, p: 0, c: 0, g: 0 })
  const dev = k => meta[k] ? Math.round((tot[k] - meta[k]) / meta[k] * 100) : null
  return { plato: it.map(x => ({ id: x.id, nombre: x.f.n, gramos: x.g, medida: medida(x.f, x.g), etiqueta: etiqueta(x.f, x.g) })), totales: tot, desviacion: { p: dev('p'), c: dev('c'), g: dev('g') } }
}

/** Reparto de la meta diaria entre comidas (fracción de kcal y macros por comida) */
const REPARTO = { 3: [.30, .40, .30], 4: [.27, .15, .33, .25], 5: [.25, .10, .30, .10, .25], 6: [.22, .10, .26, .10, .22, .10] }
function reparto(nComidas){ const r = REPARTO[nComidas]; if (r) return r.slice(); const n = Math.max(1, nComidas | 0); return Array.from({ length: n }, () => 1 / n) }

/** SEMANA L→D sin repetir plato: por cada comida rota las opciones de la pauta y, si el mismo plato cae dos días seguidos, cambia la proteína
    principal por otra equivalente de familia distinta (máx. 2 veces por semana cada una). Determinista (sin IA). */
function semana(plan, opts){
  const comidas = (plan && plan.comidas) || [], usadas = {}, uso = {}, dias = []
  for (let d = 0; d < 7; d++) {
    const dia = []
    comidas.forEach((c, i) => {
      const ops = c.opciones || []; if (!ops.length) return
      const op = ops[(d + i) % ops.length], cambios = [], key = i + ':' + op.etiqueta
      const base = op.alimentos.map(a => parsear(a.alimento, a.cantidad)).find(x => x && x.f.grupo === 'prot' && x.g)
      const set = usadas[key] || (usadas[key] = new Set())
      if (base) {
        if (set.size) {   // el plato ya salió esta semana → misma comida con otra proteína equivalente
          const alts = alternativas(base.f, base.g).filter(x => x.dentro && !set.has(x.id) && (uso[i + ':' + x.id] || 0) < 2)
          const pick = alts[(d + i) % Math.max(1, alts.length)]
          if (pick) { cambios.push({ de: base.id, a: pick.id, nombre: pick.nombre, gramos: pick.gramos, etiqueta: pick.etiqueta }); set.add(pick.id); uso[i + ':' + pick.id] = (uso[i + ':' + pick.id] || 0) + 1 }
          else set.add(base.id)
        } else set.add(base.id)
      }
      dia.push({ comida: c.nombre, hora: c.hora, opcion: op.etiqueta, cambios })
    })
    dias.push(dia)
  }
  return dias
}

const KEQ = { VERSION: 'koach-equivalencias@1.0.0', ALIM, POR_ID, GRUPOS, CLAVE, reconocer, macros, medida, etiqueta, leerCantidad, parsear, equivalente, alternativas, racionar, reparto, semana, _sinTilde: sinTilde }
if (typeof module !== 'undefined' && module.exports) module.exports = KEQ
else root.KEQ = KEQ
})(typeof window !== 'undefined' ? window : globalThis)
