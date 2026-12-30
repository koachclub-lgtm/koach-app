// GET /s/:id (rewrite → /api/s?id=) · Ficha pública de un producto del Shop con vista previa (Open Graph) propia.
// WhatsApp/Instagram leen og:title, og:description y og:image (JPG) del HTML: por eso se sirve tienda.html con las
// etiquetas del producto. Si algo falla, redirige a /tienda.html?p=:id (la ficha funciona igual, sin miniatura).
const SB_URL = 'https://siecbdatfgmqbpxqtvsl.supabase.co'
const SB_KEY = 'sb_publishable_ffGsmagqocuP1n1jvKUVGw_hVzdojas'
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const clp = (n) => '$' + Number(n || 0).toLocaleString('es-CL')
module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || '').trim()
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'app.koachclub.cl'
  const base = 'https://' + host
  const volver = () => { res.statusCode = 302; res.setHeader('Location', '/tienda.html' + (id ? '?p=' + encodeURIComponent(id) : '')); res.end() }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return volver()
  try {
    const [cat, html] = await Promise.all([
      fetch(SB_URL + '/rest/v1/rpc/shop_catalogo_publico', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'content-type': 'application/json' }, body: '{}' }).then((r) => r.json()),
      fetch(base + '/tienda.html').then((r) => r.text()),
    ])
    const p = (Array.isArray(cat) ? cat : []).find((x) => x && x.id === id)
    if (!p || !html || html.indexOf('og:image') < 0) return volver()
    const img = String(p.imagen || p.imagen_url || '').split('?')[0]
    const ogImg = /\.webp$/i.test(img) ? base + img.replace(/\.webp$/i, '-og.jpg') : (img ? (img.startsWith('http') ? img : base + img) : base + '/icon-512.png')
    const titulo = p.nombre + ' · KOACH Shop'
    const desc = [p.gancho, (p.marca ? p.marca + ' · ' : '') + (p.formato || ''), clp(p.precio) + ' · retira en KOACH Club'].filter(Boolean).join(' — ')
    const out = html
      .replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="' + esc(titulo) + '">')
      .replace(/<meta property="og:description"[^>]*>/, '<meta property="og:description" content="' + esc(desc) + '">')
      .replace(/<meta property="og:image"[^>]*>/, '<meta property="og:image" content="' + esc(ogImg) + '"><meta property="og:image:width" content="800"><meta property="og:image:height" content="800"><meta property="og:url" content="' + esc(base + '/s/' + id) + '"><meta name="twitter:card" content="summary_large_image">')
      .replace(/<title>[^<]*<\/title>/, '<title>' + esc(titulo) + '</title>')
    res.setHeader('content-type', 'text/html; charset=utf-8')
    res.setHeader('cache-control', 'public, max-age=300, s-maxage=600')
    res.end(out)
  } catch (_) { volver() }
}
