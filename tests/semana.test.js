const assert = require('assert')
global.window = global; global.localStorage = { _d: {}, getItem(k){ return this._d[k] || null }, setItem(k,v){ this._d[k]=v } }
const KEQ = require('../domain/koach-equivalencias.js'); global.KEQ = KEQ
const KSEM = require('../domain/koach-semana.js'); global.KSEM = KSEM
const al = (alimento, cantidad) => ({ alimento, cantidad })
const plan = { comidas: [
  { nombre:'ALMUERZO', hora:'13:00', opciones:[
    { etiqueta:'A', nota:'', alimentos:[al('Pollo cocido a la plancha','150 g (1 presa mediana)'), al('Arroz cocido','150 g (1 taza)'), al('Verduras mixtas','Libres (1 plato)'), al('Aceite de oliva','1 cda'), al('Palta','50 g (3 cdas)')] },
    { etiqueta:'B', nota:'Pasta medida en crudo.', alimentos:[al('Pescado a la plancha u horno','180 g (1 filete)'), al('Pasta (peso en crudo)','80 g'), al('Verduras mixtas','Libres (1 plato)')] } ] },
  { nombre:'CENA', hora:'20:30', opciones:[ { etiqueta:'A', nota:'', alimentos:[al('Pescado al horno o plancha','180 g (1 filete)'), al('Papa cocida','180 g (1 unidad grande)'), al('Yogurt protein','1 unidad grande')] } ] } ] }
const pauta = { id:'t1' }
let h = KSEM.html(pauta, plan)
assert(h.includes('ksemP') && h.includes('LUN') && h.includes('DOM'), 'tira L–D')
assert(/palma/.test(h), 'medida casera en palmas')
assert(h.includes('⇄'), 'botón cambiar')
assert(h.includes('LISTA DE COMPRAS'))
// abrir alternativas de la proteína del almuerzo del día seleccionado y cambiar
KSEM.dia(0); global.pintarNuHoy = () => {}
const base = KEQ.semana(plan)
const dia0 = KSEM._resolverDia(plan, base, 0)
assert.strictEqual(dia0.length, 2)
const prot = dia0[0].alimentos.find(r => r.f && r.f.grupo === 'prot')
KSEM.abrir('0:0:' + prot.j); h = KSEM.html(pauta, plan)
assert(h.includes('ksemAlt'), 'lista de alternativas')
KSEM.cambiar(0, 0, prot.j, 'salmon', 160); h = KSEM.html(pauta, plan)
assert(/Salmón cocido/.test(h) && /160 g/.test(h), 'cambio aplicado con gramos')
assert(localStorage.getItem('k_sem_t1').includes('salmon'), 'persistido')
// lista de compras: 7 días suma y no repite líneas del mismo alimento
KSEM.rango(7); h = KSEM.html(pauta, plan)
const L = KSEM._lista(plan, base, 0, 7)
assert(L.filas.length > 3 && L.filas.every((x, i, a) => a.findIndex(y => y.f.id === x.f.id) === i), 'sin duplicados')
assert(L.otros.some(t => /Yogurt protein/i.test(t)) || L.filas.some(x => x.f.id.startsWith('yog')), 'no reconocido va a "otros" o se reconoce')
console.log('semana OK ·', L.filas.length, 'productos en la lista de 7 días')
