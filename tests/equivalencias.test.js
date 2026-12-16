const assert = require('assert'), K = require('../domain/koach-equivalencias.js')
const id = t => (K.reconocer(t) || {}).id
// reconocimiento de alimentos reales de las pautas
const casos = { 'Pechuga de pollo cocida': 'pollo', 'Pollo a la plancha': 'pollo', 'Pechuga de pavo': 'pavo', 'Muslo de pollo': 'pollo_muslo', 'Carne magra cocida': 'vacuno',
  'Atún al agua escurrido': 'atun', 'Pescado al horno o plancha': 'pescado_blanco', 'Salmón': 'salmon', 'Huevos revueltos': 'huevo', 'Clara de huevo': 'clara', 'Whey protein sin lactosa': 'whey',
  'Yoghurt griego natural sin azúcar': 'yog_griego', 'Yoghurt  natural': 'yog_natural', 'Quesillo': 'quesillo', 'Arroz cocido': 'arroz', 'Arroz integral cocido': 'arroz_integral',
  'Pasta cocida': 'pasta', 'Pasta (peso en crudo)': 'pasta_cruda', 'Papa cocida': 'papa', 'Pan integral de molde': 'pan_integral', 'Pan de masa madre': 'pan_masa_madre', 'Pan molde': 'pan_molde',
  'Avena': 'avena', 'Avena cocida con agua o leche descremada': 'avena_cocida', 'Fruta de la estación': 'fruta_mixta', 'Plátano': 'platano', 'Frutos rojos': 'frutos_rojos', 'Aceite de oliva': 'aceite',
  'Palta': 'palta', 'Mantequilla de maní': 'mantequilla_mani', 'Maní sin sal': 'mani', 'Frutos secos (nueces o almendras)': 'frutos_secos', 'Verduras mixtas': 'verduras', 'Tomate y hojas verdes': 'tomate',
  'Galletas de arroz': 'galletas_arroz', 'Fajitas': 'fajita' }
for (const [t, e] of Object.entries(casos)) assert.strictEqual(id(t), e, t + ' → ' + id(t) + ' (esperado ' + e + ')')
// lectura de cantidades
const L = (a, c) => K.parsear(a, c)
assert.strictEqual(L('Pollo', '150 g (1 presa mediana)').g, 150)
assert.strictEqual(L('Aceite de oliva', '2 cdas').g, 26)
assert.strictEqual(L('Huevos', '3 unidades').g, 150)
assert.strictEqual(L('Palta', '1/2 u').g, 75)
assert.strictEqual(L('Whey protein', '1 scoop (30 g)').g, 30)
assert.strictEqual(L('Pan integral', '1 rebanada (30 g)').g, 30)
assert.strictEqual(L('Arroz cocido', '1 taza').g, 160)
assert.strictEqual(L('Carne magra', '100 g (1 palma de la mano)').aviso, null)
assert.ok(L('Carne magra', '130 g (1 palma de la mano)').aviso, 'palma 100 g ≠ 130 g debe avisar')
assert.ok(L('Verduras mixtas', '2 tazas libres').g === 160 || L('Verduras mixtas', '2 tazas libres').g > 0)
assert.strictEqual(L('Verduras mixtas', 'libre').libre, true)
// medidas caseras
assert.strictEqual(K.medida('pollo', 150), '1½ palmas'); assert.strictEqual(K.medida('arroz', 120), '¾ taza'); assert.strictEqual(K.medida('huevo', 100), '2 huevos')
assert.strictEqual(K.etiqueta('pollo', 150), '150 g · 1½ palmas')
// macros
const m = K.macros('pollo', 150); assert.ok(Math.abs(m.p - 46.5) < .1 && m.kcal === 234, JSON.stringify(m))
// intercambio por macro clave: 150 g de pollo → pavo mantiene la proteína
let e = K.equivalente('pollo', 150, 'pavo'); assert.ok(e.dentro && Math.abs(e.macros.p - m.p) / m.p < .06, JSON.stringify(e))
e = K.equivalente('pollo', 150, 'huevo'); assert.ok(e.gramos % 50 === 0, 'huevos en unidades enteras')
e = K.equivalente('pollo', 150, 'salmon'); assert.strictEqual(e.dentro, false, 'salmón por proteína aporta más kcal: se marca')
assert.strictEqual(K.equivalente('arroz', 160, 'quinoa').dentro, false, 'quinoa por carbohidrato aporta más kcal: se marca')
e = K.equivalente('arroz', 160, 'pasta'); assert.ok(e.dentro && Math.abs(e.macros.c - K.macros('arroz', 160).c) / K.macros('arroz', 160).c < .1, JSON.stringify(e))
assert.strictEqual(K.equivalente('pollo', 150, 'arroz'), null, 'no se cambia entre grupos')
const alt = K.alternativas('pollo', 150); assert.ok(alt.length >= 8 && alt[0].dentro, 'hay alternativas y las válidas van primero')
// racionar
const r = K.racionar([{ id: 'pollo', g: 100 }, { id: 'arroz', g: 100 }, { id: 'aceite', g: 5 }, { id: 'verduras', g: 160 }], { p: 40, c: 60, g: 12 })
assert.ok(Math.abs(r.desviacion.p) <= 12 && Math.abs(r.desviacion.c) <= 12, JSON.stringify(r.desviacion))
// reparto suma 1
for (const n of [3, 4, 5, 6, 7]) assert.ok(Math.abs(K.reparto(n).reduce((a, b) => a + b, 0) - 1) < 1e-9)
// semana: 7 días, sin repetir el mismo plato+proteína
const plan = { comidas: [
  { nombre: 'ALMUERZO', hora: '13:00', opciones: [{ etiqueta: 'A', alimentos: [{ alimento: 'Pechuga de pollo cocida', cantidad: '150 g' }, { alimento: 'Arroz cocido', cantidad: '1 taza' }] }, { etiqueta: 'B', alimentos: [{ alimento: 'Carne magra cocida', cantidad: '130 g' }, { alimento: 'Papa cocida', cantidad: '1 unidad mediana (150 g)' }] }] },
  { nombre: 'CENA', hora: '20:00', opciones: [{ etiqueta: 'A', alimentos: [{ alimento: 'Pescado al horno', cantidad: '180 g' }] }] }] }
const sem = K.semana(plan); assert.strictEqual(sem.length, 7)
for (let i = 0; i < 2; i++) { const vistos = new Set(); sem.forEach(d => { const x = d[i]; const k = x.opcion + '|' + (x.cambios[0] ? x.cambios[0].a : 'base'); assert.ok(!vistos.has(k), 'plato repetido en la semana: ' + k); vistos.add(k) }) }
console.log('equivalencias OK ·', K.ALIM.length, 'alimentos')
