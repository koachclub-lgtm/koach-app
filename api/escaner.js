// POST /api/escaner · Escáner de plato del socio. La foto llega comprimida (JPEG ≤1024 px, base64) y NO se guarda.
// La IA de visión (Gemini Flash; Claude Haiku si falta GEMINI_API_KEY) solo IDENTIFICA alimentos, porciones y zonas.
// El veredicto lo da el motor de reglas KOACH (domain/koach-escaner.js) según el foco de la pauta vigente.
// Cupo diario y registro en Supabase con el token del socio (RPC koach_escaneo_reservar / koach_escaneo_completar).
// Gemini: usar SOLO una clave de proyecto con facturación (nivel pagado): en el nivel gratis Google puede revisar los datos.
const KE = require('../domain/koach-escaner.js')
const SB_URL = 'https://siecbdatfgmqbpxqtvsl.supabase.co'
const SB_KEY = 'sb_publishable_ffGsmagqocuP1n1jvKUVGw_hVzdojas'
const GEMINI = process.env.KOACH_ESCANER_MODEL || 'gemini-3.8-flash'
const CLAUDE = process.env.KOACH_ESCANER_CLAUDE || 'claude-haiku-5-5'
const MAX_B64 = 3.5 * 1024 * 1024

async function json(url, opts) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), (opts && opts.timeout) || 45000)
  try { const r = await fetch(url, Object.assign({}, opts, { signal: ctl.signal })); const t = await r.text(); let d = null; try { d = JSON.parse(t) } catch (_) {} return { ok: r.ok, status: r.status, d, t } }
  catch (e) { return { ok: false, status: e && e.name === 'AbortError' ? 504 : 599, d: null, t: String(e && e.message || e) } }
  finally { clearTimeout(to) }
}
const rpc = (tok, fn, args) => json(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify(args || {}), timeout: 10000 })
// JSON tolerante: quita ```json y toma el primer objeto completo
function leerJSON(s) {
  if (!s) return null
  s = String(s).replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim()
  try { return JSON.parse(s) } catch (_) {}
  const i = s.indexOf('{'), j = s.lastIndexOf('}')
  if (i >= 0 && j > i) { try { return JSON.parse(s.slice(i, j + 1)) } catch (_) {} }
  return null
}
// Claude structured outputs: objetos cerrados y sin límites numéricos/de largo
function esquemaClaude(s) {
  if (Array.isArray(s)) return s.map(esquemaClaude)
  if (!s || typeof s !== 'object') return s
  const o = {}
  for (const k of Object.keys(s)) { if (['minItems', 'maxItems', 'minimum', 'maximum'].includes(k)) continue; o[k] = esquemaClaude(s[k]) }
  if (o.type === 'object') o.additionalProperties = false
  return o
}

async function gemini(b64, mime, prompt, schema) {
  schema = schema || KE.ESQUEMA
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(GEMINI) + ':generateContent'
  const base = { contents: [{ role: 'user', parts: (b64 ? [{ inline_data: { mime_type: mime, data: b64 } }] : []).concat([{ text: prompt }]) }] }
  const gc = { thinkingConfig: { thinkingLevel: 'low' }, maxOutputTokens: 4096 }
  // La API cambió el nombre del campo de salida estructurada; se prueba el actual y, si responde 400, la variante anterior
  const variantes = [
    Object.assign({}, gc, { responseMimeType: 'application/json', responseJsonSchema: schema }),
    Object.assign({}, gc, { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema } } }),
    Object.assign({}, gc, { responseMimeType: 'application/json' })
  ]
  let r
  for (let i = 0; i < variantes.length; i++) {
    r = await json(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY }, body: JSON.stringify(Object.assign({}, base, { generationConfig: variantes[i] })), timeout: 40000 })
    if (r.ok || r.status !== 400 || /api key|API_KEY/i.test(r.t)) break
  }
  if (!r.ok) return { error: 'La IA de visión no respondió (' + r.status + ')', status: r.status === 429 ? 429 : 502, detalle: r.d && r.d.error && r.d.error.message }
  const c = r.d && r.d.candidates && r.d.candidates[0]
  if (!c) return { error: 'La IA bloqueó la foto. Prueba con otra.', status: 422, detalle: r.d && r.d.promptFeedback && r.d.promptFeedback.blockReason }
  if (c.finishReason && !['STOP', 'MAX_TOKENS'].includes(c.finishReason)) return { error: 'La IA no pudo analizar esta foto. Prueba con otra.', status: 422, detalle: c.finishReason }
  const txt = ((c.content && c.content.parts) || []).filter(p => p.text && !p.thought).map(p => p.text).join('')
  const det = leerJSON(txt)
  if (!det) return { error: c.finishReason === 'MAX_TOKENS' ? 'El análisis quedó incompleto: vuelve a intentar.' : 'La IA no entregó el análisis estructurado', status: 502 }
  const u = r.d.usageMetadata || {}
  return { det, modelo: GEMINI, uso: { entrada: u.promptTokenCount, salida: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0) } }
}

async function claude(b64, mime, prompt, schema) {
  schema = schema || KE.ESQUEMA
  const r = await json('https://api.anthropic.com/v1/messages', {
    method: 'POST', timeout: 45000,
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: CLAUDE, max_tokens: 4096, output_config: { effort: 'low', format: { type: 'json_schema', schema: esquemaClaude(schema) } },
      messages: [{ role: 'user', content: (b64 ? [{ type: 'image', source: { type: 'base64', media_type: mime, data: b64 } }] : []).concat([{ type: 'text', text: prompt }]) }] })
  })
  if (!r.ok) return { error: 'La IA de visión no respondió (' + r.status + ')', status: r.status === 429 ? 429 : 502, detalle: r.d && r.d.error && r.d.error.message }
  if (r.d.stop_reason === 'refusal') return { error: 'La IA no pudo analizar esta foto. Prueba con otra.', status: 422 }
  const det = leerJSON(((r.d.content || []).find(x => x.type === 'text') || {}).text)
  if (!det) return { error: r.d.stop_reason === 'max_tokens' ? 'El análisis quedó incompleto: vuelve a intentar.' : 'La IA no entregó el análisis estructurado', status: 502 }
  return { det, modelo: CLAUDE, uso: r.d.usage && { entrada: r.d.usage.input_tokens, salida: r.d.usage.output_tokens } }
}

// Describir sin foto: mismo esquema que la foto, sin zonas
const ESQUEMA_D = (() => { const e = JSON.parse(JSON.stringify(KE.ESQUEMA)), it = e.properties.alimentos.items; delete it.properties.zona; it.required = it.required.filter(k => k !== 'zona')
  delete e.properties.calidad; delete e.properties.origen; e.required = e.required.filter(k => k !== 'calidad' && k !== 'origen'); return e })()

// Recalcular: el socio corrigió nombres o agregó alimentos (con sus gramos). Solo texto, sin foto: barato y rápido.
const ESQUEMA_R = (() => { const it = JSON.parse(JSON.stringify(KE.ESQUEMA.properties.alimentos.items)); delete it.properties.zona
  it.required = it.required.filter(k => k !== 'zona'); return { type: 'object', properties: { alimentos: { type: 'array', maxItems: 10, items: it } }, required: ['alimentos'] } })()
async function recalcular(token, lista, res) {
  const u = await json(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token }, timeout: 8000 })
  if (!u.ok) return res.status(401).json({ error: 'Sesión inválida' })
  const al = (Array.isArray(lista) ? lista : []).slice(0, 10).map(a => ({ nombre: String(a && a.nombre || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 60), gramos: Math.max(1, Math.min(2000, Math.round(+(a && a.gramos) || 0))) })).filter(a => a.nombre && a.gramos)
  if (!al.length) return res.status(400).json({ error: 'Sin alimentos para recalcular' })
  const prompt = 'Eres el nutricionista de cálculo de KOACH Club (Chile). Para cada alimento, con EXACTAMENTE los gramos indicados (peso tal como se come, cocido si corresponde), entrega kcal y macros realistas según tablas de composición (USDA / tabla chilena). ' +
    'Mantén el nombre tal cual. Clasifica grupo, preparación, NOVA y si es refinado, con azúcar añadida, carne procesada o alcohol. Responde en el mismo orden.\n' +
    al.map((a, i) => (i + 1) + '. ' + a.nombre + ' — ' + a.gramos + ' g').join('\n')
  let v = process.env.GEMINI_API_KEY ? await gemini(null, null, prompt, ESQUEMA_R) : await claude(null, null, prompt, ESQUEMA_R)
  if (v.error && process.env.GEMINI_API_KEY && process.env.ANTHROPIC_API_KEY && v.status !== 422) v = await claude(null, null, prompt, ESQUEMA_R)
  if (v.error) return res.status(v.status || 502).json({ error: 'No pudimos recalcular. Prueba de nuevo.', detalle: v.detalle })
  const out = (v.det.alimentos || []).slice(0, al.length).map((x, i) => Object.assign({}, x, { nombre: al[i].nombre, gramos: al[i].gramos }))
  return res.status(200).json({ alimentos: out, modelo: v.modelo })
}

// Código de barras: caché propia (alimentos_envasados) → Open Food Facts v3. Sin IA: macros de la etiqueta.
// OFF pide un User-Agent con contacto: se toma de KOACH_OFF_CONTACTO (variable de entorno en Vercel).
const OFF_UA = 'KOACH/1.0' + (process.env.KOACH_OFF_CONTACTO ? ' (' + process.env.KOACH_OFF_CONTACTO + ')' : '')
const OFF_CAMPOS = 'code,product_name,product_name_es,generic_name,generic_name_es,brands,categories_tags,nova_group,serving_quantity,ingredients_text,ingredients_text_es,nutriments'
function offRecortar(p) {
  if (!p) return null
  const n = p.nutriments || {}, nut = {}
  ;['energy-kcal_100g', 'energy_100g', 'proteins_100g', 'carbohydrates_100g', 'fat_100g', 'sugars_100g', 'fiber_100g', 'salt_100g'].forEach(k => { if (n[k] != null) nut[k] = n[k] })
  const o = {}; OFF_CAMPOS.split(',').forEach(k => { if (p[k] != null && k !== 'nutriments') o[k] = p[k] })
  if (Array.isArray(o.categories_tags)) o.categories_tags = o.categories_tags.slice(0, 30)
  ;['ingredients_text', 'ingredients_text_es'].forEach(k => { if (o[k]) o[k] = String(o[k]).slice(0, 1500) })
  o.nutriments = nut; return o
}
async function producto(token, codigo) {
  const c = await rpc(token, 'koach_envasado_leer', { p_codigo: codigo })
  if (c.ok && c.d && c.d.vigente) { rpc(token, 'koach_envasado_uso', { p_codigo: codigo }).catch(() => {}); return c.d.encontrado ? { p: c.d.producto, cache: true } : { p: null, cache: true } }
  const r = await json('https://world.openfoodfacts.org/api/v3/product/' + codigo + '.json?fields=' + OFF_CAMPOS, { headers: { 'User-Agent': OFF_UA, Accept: 'application/json' }, timeout: 8000 })
  if (r.status === 404 || (r.ok && r.d && !r.d.product)) { await rpc(token, 'koach_envasado_guardar', { p_codigo: codigo, p_encontrado: false, p_producto: null }); return { p: null } }
  if (!r.ok || !r.d) return { error: true }
  const p = offRecortar(r.d.product)
  await rpc(token, 'koach_envasado_guardar', { p_codigo: codigo, p_encontrado: true, p_producto: p })
  return { p }
}
async function porCodigo(token, b, res, t0) {
  const codigo = KE.codigoValido(b.codigo)
  if (!codigo) return res.status(400).json({ error: 'El código debe tener entre 8 y 14 números' })
  const comida = String(b.comida || '').slice(0, 40) || null
  const num = Number.isInteger(+b.comida_num) && +b.comida_num > 0 ? +b.comida_num : null
  const rv = await rpc(token, 'koach_escaneo_reservar', { p_comida: comida, p_num: num })
  if (!rv.ok) {
    const msg = (rv.d && (rv.d.message || rv.d.msg)) || rv.t || ''
    if (/limite diario/.test(msg)) return res.status(429).json({ error: 'Llegaste al máximo de escaneos de hoy. Mañana sigues.' })
    if (/sin acceso/.test(msg)) return res.status(403).json({ error: 'Tu plan no está vigente.' })
    if (rv.status === 401 || /JWT|no autenticado/i.test(msg)) return res.status(401).json({ error: 'Sesión inválida' })
    return res.status(502).json({ error: 'No pudimos registrar el escaneo', detalle: msg.slice(0, 200) })
  }
  const cx = rv.d || {}
  const pr = await producto(token, codigo)
  const a = pr.p ? KE.envasado(pr.p, b.gramos) : null
  const ms = Date.now() - t0
  if (!a) {
    const motivo = pr.error ? 'off_caido' : pr.p ? 'sin_nutrientes' : 'no_encontrado'
    await rpc(token, 'koach_escaneo_completar', { p_id: cx.id, p_estado: 'error', p_det: { modo: 'codigo', codigo }, p_res: { error: motivo }, p_modelo: 'openfoodfacts', p_ms: ms })
    return res.status(pr.error ? 502 : 404).json({ error: pr.error ? 'La base de productos no respondió. Prueba de nuevo.' : pr.p ? 'El producto no tiene la información nutricional completa.' : 'No encontramos ese código.', motivo })
  }
  const ctx = { foco: cx.foco, comida: comida && { nombre: comida }, kcal_dia: cx.kcal_dia, comidas_dia: cx.comidas_dia }
  const resultado = KE.evaluar({ es_comida: true, plato: a.nombre, confianza: 1, alimentos: [a] }, ctx)
  const det = { es_comida: true, plato: a.nombre.slice(0, 80), confianza: 1, modo: 'codigo', codigo, coccion: [], calidad: 'buena', origen: null, fuente: pr.cache ? 'cache' : 'openfoodfacts' }
  await rpc(token, 'koach_escaneo_completar', { p_id: cx.id, p_estado: 'listo', p_det: det, p_res: resultado, p_modelo: 'openfoodfacts', p_ms: ms })
  return res.status(200).json({ id: cx.id, deteccion: det, resultado, contexto: { foco: resultado.foco, comida, comida_num: num, comidas_dia: cx.comidas_dia, usados: cx.usados, limite: cx.limite }, modelo: 'openfoodfacts', ms })
}

module.exports = async (req, res) => {
  const t0 = Date.now()
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Método no permitido' }) }
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Sin sesión' })
  const b = req.body || {}
  if (b.modo === 'codigo') return porCodigo(token, b, res, t0)
  if (b.modo === 'recalcular') {
    if (!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'El escáner aún no está configurado' })
    return recalcular(token, b.alimentos, res)
  }
  const texto = b.modo === 'describir' ? String(b.texto || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 300) : ''
  if (b.modo === 'describir' && texto.length < 3) return res.status(400).json({ error: 'Cuéntanos qué comiste' })
  const conFoto = b.modo !== 'describir'
  const m = /^data:(image\/(?:jpeg|png|webp));base64,/.exec(String(b.imagen || '').slice(0, 40))
  const mime = m ? m[1] : (['image/jpeg', 'image/png', 'image/webp'].includes(b.mime) ? b.mime : 'image/jpeg')
  const b64 = String(b.imagen || '').replace(/^data:[^,]+,/, '')
  if (conFoto && (b64.length < 200 || !/^[A-Za-z0-9+/=\s]+$/.test(b64.slice(0, 400)))) return res.status(400).json({ error: 'Falta la foto' })
  if (conFoto && b64.length > MAX_B64) return res.status(413).json({ error: 'La foto es muy pesada' })
  if (!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'El escáner aún no está configurado (falta GEMINI_API_KEY en Vercel)' })

  // 1 · Cupo y contexto con el token del socio (valida sesión, acceso vigente y límite diario antes de gastar IA)
  const comida = String(b.comida || '').slice(0, 40) || null
  const num = Number.isInteger(+b.comida_num) && +b.comida_num > 0 ? +b.comida_num : null
  const rv = await rpc(token, 'koach_escaneo_reservar', { p_comida: comida, p_num: num })
  if (!rv.ok) {
    const msg = (rv.d && (rv.d.message || rv.d.msg)) || rv.t || ''
    if (/limite diario/.test(msg)) return res.status(429).json({ error: 'Llegaste al máximo de escaneos de hoy. Mañana sigues.' })
    if (/sin acceso/.test(msg)) return res.status(403).json({ error: 'Tu plan no está vigente.' })
    if (rv.status === 401 || /JWT|no autenticado/i.test(msg)) return res.status(401).json({ error: 'Sesión inválida' })
    return res.status(502).json({ error: 'No pudimos registrar el escaneo', detalle: msg.slice(0, 200) })
  }
  const cx = rv.d || {}
  const coc = KE.cocLista(b.coccion)
  const ctx = { foco: cx.foco, comida: comida && { nombre: comida }, kcal_dia: cx.kcal_dia, comidas_dia: cx.comidas_dia }

  // 2 · Visión: Gemini Flash; si falla por caída/limite y hay clave de Claude, segundo intento con Claude.
  //     Sin foto (describir): el mismo análisis desde el texto del socio.
  const pr = conFoto ? KE.prompt({ comida, coccion: coc, nota: b.nota }) : KE.promptTexto({ comida, coccion: coc }, texto)
  const img = conFoto ? b64 : null, sch = conFoto ? KE.ESQUEMA : ESQUEMA_D
  let v = process.env.GEMINI_API_KEY ? await gemini(img, mime, pr, sch) : await claude(img, mime, pr, sch)
  if (v.error && process.env.GEMINI_API_KEY && process.env.ANTHROPIC_API_KEY && v.status !== 422) v = await claude(img, mime, pr, sch)
  const ms = Date.now() - t0
  if (v.error) {
    await rpc(token, 'koach_escaneo_completar', { p_id: cx.id, p_estado: 'error', p_det: null, p_res: { error: v.error, detalle: v.detalle || null }, p_modelo: v.modelo || null, p_ms: ms })
    return res.status(v.status || 502).json({ error: v.error, detalle: v.detalle })
  }

  // 3 · Grasa oculta según la cocción que indicó el socio, veredicto con reglas KOACH y registro
  if (v.det && Array.isArray(v.det.alimentos) && v.det.alimentos.length) v.det.alimentos = KE.coccion(v.det.alimentos, coc)
  const resultado = KE.evaluar(v.det, ctx)
  const det = { es_comida: v.det.es_comida !== false, plato: String(v.det.plato || '').slice(0, 80), confianza: Math.max(0, Math.min(1, +v.det.confianza || 0)), modo: conFoto ? 'foto' : 'texto', coccion: coc,
    calidad: ['oscura', 'borrosa', 'incompleta'].includes(v.det.calidad) ? v.det.calidad : 'buena', origen: conFoto && ['pantalla', 'imagen_internet'].includes(v.det.origen) ? v.det.origen : (conFoto ? 'plato_real' : null), fuente: ['camara', 'galeria'].includes(b.fuente) ? b.fuente : null }
  // sin comida o foto de pantalla/internet: queda como error (no descuenta del cupo diario de escaneos válidos) y no se puede registrar
  const valido = resultado.veredicto !== 'no_comida' && (!det.origen || det.origen === 'plato_real')
  await rpc(token, 'koach_escaneo_completar', { p_id: cx.id, p_estado: valido ? 'listo' : 'error', p_det: det, p_res: valido ? resultado : { error: resultado.veredicto === 'no_comida' ? 'no_comida' : det.origen }, p_modelo: v.modelo, p_ms: ms })
  return res.status(200).json({ id: cx.id, deteccion: det, resultado, contexto: { foco: resultado.foco, comida, comida_num: num, comidas_dia: cx.comidas_dia, usados: cx.usados, limite: cx.limite }, modelo: v.modelo, ms, uso: v.uso })
}
