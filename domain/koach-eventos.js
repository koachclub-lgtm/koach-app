/* ═══ 1% CLUB · EVENTOS (c370) ═══
   Primer evento con inscripción en la app: THE LAST RUN (social run + bingo + drinks).
   - Ficha tipo ticketera: portada, descripción, cuenta regresiva, el evento, invitado especial, la meta, ruta animada, colaboradores, premios.
   - CONFIRMA TU REGISTRO: los datos salen del perfil (el socio solo confirma) + agrega a tus invitados (nombre y teléfono).
   - TUS ENTRADAS: una entrada por persona con su N° de corredor correlativo (parte en 0101). Se muestra al retirar la pechera.
   Datos: tablas club_actividades / club_actividad_entradas + RPC club_actividad_estado / club_actividad_inscribir (Supabase).
   Nunca se muestra la cantidad de inscritos. */
(function () {
  'use strict'
  var WEB = !!window.KEVT_WEB, ID = (WEB && window.KEVT_WEB.id) || 'the-last-run', A = '/img/eventos/the-last-run/'
  var LS = 'kev_web_' + ID
  function locales() { try { return JSON.parse(localStorage.getItem(LS) || '[]') } catch (_) { return [] } }
  function guardarLocal(x) { var L = locales().filter(function (e) { return e.numero !== x.numero }); L.push({ numero: x.numero, nombre: x.nombre, codigo: x.codigo, invitado: false }); L.sort(function (a, b) { return a.numero - b.numero }); try { localStorage.setItem(LS, JSON.stringify(L)) } catch (_) {} return L }
  var CFG = {
    webPrivada: !!(WEB && window.KEVT_WEB.privada),
    destacado: [],
    colab: ['redbull', 'loggar', 'dominga', 'sesh', 'blackfit', 'marlo', 'pulso', 'fident', 'kimedical', 'serendipia', 'holalola', 'umais', 'purevisage', 'kinaction', 'yofit', 'biogym', 'movefree', 'sanpalta', 'puya', 'segundavuelta', '1260'],
    grande: { kimedical: 1, sanpalta: 1, movefree: 1, umais: 1, dominga: 1, neptuno: 1, yofit: 1 }
  }
  var PREMIOS = [
    ['pulso', 'Plan Essence 4 clases + 2 packs de 2 clases'], ['dominga', 'Entrada doble fiesta de Año Nuevo'],
    ['marlo', 'Cadena cubana 5 mm bañada en oro 18K'], ['fident', 'Destartraje + profilaxis + kit de higiene dental'],
    ['kimedical', 'Limpieza facial con microdermoabrasión'], ['loggar', 'Lentes de sol u ópticos a elección'],
    ['kinaction', 'Cámara hiperbárica + sesión de recovery'], ['holalola', '2 gift card lifting + 1 manicure permanente'],
    ['puya', 'Pack de kombucha artesanal'], ['umais', '3 gift card de $10.000, cualquier servicio'],
    ['purevisage', '2 limpiezas faciales + set Millaray'], ['sanpalta', 'Box de palta, limón, espárragos y piña'],
    ['segundavuelta', 'Pack Pink: calcetas, porta dorsal y charms'], ['blackfit', '5 shakers + cinturón + guantes + barbell pad'],
    ['movefree', 'Conjunto deportivo peto + calza'], ['serendipia', '3 gift card 20% de descuento'],
    ['biogym', 'Creatina + omega 3 + shaker + cafeína'], ['yofit', 'Kit de proteína + creatina'],
    ['sesh', 'Poleras y accesorios Sesh'], ['koach', '3 membresías de 1 mes en el club']
  ]
  var E = { st: null, vista: 'ficha', inv: [], env: false, t: null, cargando: null, err: '', f: { nombre: '', rut: '', telefono: '', correo: '' } }
  function $(id) { return document.getElementById(id) }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  function cli() { try { return sb } catch (_) { return null } }
  function snd(n, g) { try { kAudioUnlock(); window.KSFX && KSFX.play(n, 0, g == null ? .8 : g) } catch (_) {} }
  function aviso(m) { try { toast(m) } catch (_) { alert(m) } }
  function num(n) { return String(n).padStart(4, '0') }
  function ev() { return E.st && E.st.actividad }
  function mias() { return (E.st && E.st.entradas) || [] }
  function inscrito() { return mias().some(function (e) { return !e.invitado }) }

  var css = `
@font-face{font-family:'KOACH Wide';src:url('/fonts/Archivo-Var.woff2') format('woff2');font-weight:400 900;font-stretch:62% 125%;font-display:swap}
.kev.web{padding-bottom:calc(30px + env(safe-area-inset-bottom,0px));max-width:520px;margin:0 auto}
.kev{--w:'KOACH Wide','KOACH Display',Arial,sans-serif;--m:'Space Mono','Space Mono Fallback',monospace;color:#F2F3F3;background:#0B0B0C;min-height:100dvh;padding-bottom:calc(120px + env(safe-area-inset-bottom,0px))}
.kev *{box-sizing:border-box}
.kev .kv-h{font:800 22px/1 var(--w);font-stretch:125%;letter-spacing:-.01em;margin:0}
.kev .kv-lab{font:700 10px/1 var(--m);letter-spacing:.28em;color:#979C9F;margin:0 0 14px;display:flex;justify-content:space-between}
.kev .kv-sec{padding:30px 20px 6px}
.kev .kv-pz{display:flex;align-items:center;gap:14px;padding:12px 0;border-top:1px solid #232527}.kev .kv-pz:first-child{border-top:0}
.kev .kv-pzl{flex:0 0 92px;height:40px;display:flex;align-items:center;justify-content:center}.kev .kv-pzl img{max-height:62%;max-width:100%}.kev .kv-pzl img.kv-pzg{max-height:100%}
.kev .kv-pzt{font:700 11px/1.45 var(--m);letter-spacing:.06em;color:#E3E3E3;text-transform:uppercase}
.kev .kv-card{background:#161718;border:1px solid #2A2C2E;border-radius:16px}
.kev .kv-pill{display:inline-flex;align-items:center;gap:6px;border:1px solid #3A3D40;border-radius:99px;padding:7px 12px;font:700 10px/1 var(--m);letter-spacing:.16em;color:#F2F3F3;background:rgba(0,0,0,.25);text-decoration:none}
.kev .kv-row{display:grid;grid-template-columns:34px 1fr auto;align-items:center;padding:15px 0;border-top:1px solid #232527}
.kev .kv-row:first-child{border-top:0}
.kev .kv-n{font:700 11px var(--m);color:#6F7377}
.kev .kv-t{font:800 15px/1 var(--w);font-stretch:115%;text-transform:uppercase}
.kev .kv-s{font:400 10px/1 var(--m);letter-spacing:.14em;color:#979C9F;text-transform:uppercase}
.kev .kv-holo{background:linear-gradient(115deg,#C9C3E6,#EFC6EA 14%,#EEF0F6 26%,#BFEEE6 38%,#F3EBB8 50%,#D4D0F2 62%,#C6C4F5 70%,#F2C6E2 84%,#CFE9EA)}
.kev .kv-lines{position:absolute;inset:0;background-image:repeating-linear-gradient(115deg,rgba(255,255,255,.4) 0 1px,transparent 1px 26px);border-radius:inherit}
.kev .kv-top{height:54px;display:flex;align-items:center;justify-content:center;position:relative}
.kev .kv-top img{height:15px}
.kev .kv-back{position:absolute;left:10px;top:7px;width:40px;height:40px;border:0;background:none;color:#979C9F;font:400 22px var(--m);cursor:pointer}
.kev .kv-hero{position:relative;height:470px;overflow:hidden}
.kev .kv-hero .kv-bg{position:absolute;inset:0;background:url(${A}hero.jpg) center 32%/cover}
.kev .kv-hero .kv-sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,11,12,.15),rgba(11,11,12,0) 55%,rgba(11,11,12,.75) 88%,#0B0B0C)}
.kev .kv-hero .kv-tx{position:absolute;left:20px;right:20px;bottom:14px}
.kev .kv-hero h1{font:800 40px/.95 var(--w);font-stretch:125%;letter-spacing:-.02em;margin:0}
.kev .kv-hero p{font:400 11px/1 var(--m);letter-spacing:.26em;margin:12px 0 0;color:#D9DBDD}
.kev .kv-desc{font:400 13px/1.6 var(--m);color:#C9CCCE;margin:0}
.kev .kv-cd{border-radius:14px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;padding:14px 18px;
  background:linear-gradient(110deg,#D9DCDF 0%,#F6F7F8 18%,#C9CED3 32%,#E9E4F1 46%,#DFEEEE 56%,#F5F2E6 66%,#C7CBCF 80%,#EEF0F2 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -1px 0 rgba(0,0,0,.25)}
.kev .kv-cd small{font:700 9px/1 var(--m);letter-spacing:.3em;color:#1B1C1E}
.kev .kv-cd div{display:flex;align-items:baseline;gap:10px;color:#111}
.kev .kv-cn{font:800 24px/1 var(--w);font-stretch:110%;letter-spacing:-.01em}.kev .kv-cn em{font:700 9px var(--m);font-style:normal;letter-spacing:.1em;margin-left:2px;color:#4A4D50}
.kev .kv-cta{appearance:none;width:100%;height:58px;border-radius:16px;position:relative;display:flex;align-items:center;justify-content:center;cursor:pointer;
  background:linear-gradient(180deg,#FFF 0%,#DFE2E5 45%,#B8BCC0 100%);box-shadow:inset 0 1px 0 #FFF,inset 0 -2px 0 rgba(0,0,0,.18),0 10px 28px rgba(200,205,210,.18);border:1px solid rgba(255,255,255,.6)}
.kev .kv-cta:before{content:'';position:absolute;inset:4px;border-radius:12px;border:1px solid rgba(0,0,0,.12);pointer-events:none}
.kev .kv-cta span{font:700 14px/1 var(--m);letter-spacing:.32em;color:#0B0B0C}
.kev .kv-cta:disabled{opacity:.55}
.kev .kv-cta.kv-sec2{background:transparent;box-shadow:none;border:1px solid #3A3D40}.kev .kv-cta.kv-sec2 span{color:#F2F3F3}.kev .kv-cta.kv-sec2:before{display:none}
.kev .kv-ig{display:inline-flex;align-items:center;gap:7px;font:700 11px/1 var(--m);letter-spacing:.12em;color:#F2F3F3;border:1px solid #3A3D40;border-radius:99px;padding:9px 13px;text-decoration:none}
.kev .kv-ig i{width:13px;height:13px;border:1.6px solid #F2F3F3;border-radius:4px;position:relative;display:inline-block}
.kev .kv-ig i:after{content:'';position:absolute;left:2.4px;top:2.4px;width:5px;height:5px;border:1.4px solid #F2F3F3;border-radius:50%}
.kev .kv-grid6{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
.kev .kv-lg.kv-c{grid-column:3 / span 2}
.kev .kv-lg{grid-column:span 2;height:62px;min-height:0;flex-direction:row;animation:none;overflow:hidden;display:flex;align-items:center;justify-content:center;border-radius:10px;background:#141516;border:1px solid #222426}
.kev .kv-lg.kv-w{grid-column:span 3}
.kev .kv-lg.kv-full{grid-column:span 6;height:96px}
.kev .kv-lg.kv-full img{max-height:70%;max-width:46%}
.kev .kv-lg img{width:auto!important;height:auto!important;max-width:72%;max-height:48%;object-fit:contain;opacity:.92}
.kev .kv-lg.kv-g img{max-height:78%}
.kev .kv-step{display:grid;grid-template-columns:28px 1fr;gap:10px;padding:12px 0;border-top:1px solid #232527}
.kev .kv-sn{width:24px;height:24px;border-radius:50%;border:1px solid #6F7377;display:flex;align-items:center;justify-content:center;font:700 10px var(--m)}
.kev .kv-map{position:relative;height:250px;overflow:hidden;background:#121314}
.kev .kv-map svg{position:absolute;inset:0}
.kev .kv-map .kv-gd{opacity:0}.kev .kv-map.on .kv-gd{animation:kevF .6s ease-out forwards}
.kev .kv-map .kv-rt{stroke-dasharray:1 2;stroke-dashoffset:1}.kev .kv-map.on .kv-rt{animation:kevD 2.2s cubic-bezier(.65,0,.35,1) .4s forwards}
.kev .kv-map .kv-dt{opacity:0;transform-box:fill-box;transform-origin:center;transform:scale(.3)}.kev .kv-map.on .kv-dt{animation:kevP .35s ease-out forwards}
.kev .kv-map .kv-lb{opacity:0}.kev .kv-map.on .kv-lb{animation:kevF .4s ease-out forwards}
.kev .kv-map .kv-pu{opacity:0;transform-box:fill-box;transform-origin:center}.kev .kv-map.on .kv-pu{animation:kevU 1.6s ease-out 2.7s infinite}
.kev .kv-map .kv-sc{position:absolute;top:0;bottom:0;width:60px;left:-80px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.1),transparent)}.kev .kv-map.on .kv-sc{animation:kevS 1.1s ease-in-out .1s forwards}
@keyframes kevD{to{stroke-dashoffset:0}}@keyframes kevF{to{opacity:1}}
@keyframes kevP{60%{opacity:1;transform:scale(1.3)}to{opacity:1;transform:scale(1)}}
@keyframes kevU{0%{opacity:.8;transform:scale(1)}to{opacity:0;transform:scale(2.6)}}
@keyframes kevS{to{left:420px}}
.kev .kv-fl{font:700 9px/1 var(--m);letter-spacing:.24em;color:#979C9F;margin:22px 0 10px}
.kev .kv-dc{background:#161718;border:1px solid #2A2C2E;border-radius:14px;padding:4px 16px}
.kev .kv-dr{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #232527}
.kev .kv-dr:first-child{border-top:0}
.kev .kv-dk{font:700 9px/1 var(--m);letter-spacing:.22em;color:#979C9F;flex:none}.kev .kv-dv{font:400 13px/1.2 var(--m);color:#F2F3F3;text-align:right;overflow-wrap:anywhere}
.kev .kv-in{width:100%;height:46px;border-radius:12px;background:#0F1011;border:1px solid #2A2C2E;padding:0 14px;font:400 14px var(--m);color:#F2F3F3;outline:none}
.kev .kv-in:focus{border-color:#979C9F}
.kev .kv-gi{position:relative;background:#161718;border:1px solid #2A2C2E;border-radius:14px;padding:12px;margin-bottom:10px;display:grid;gap:8px}
.kev .kv-gi .kv-x{position:absolute;right:6px;top:4px;border:0;background:none;color:#6F7377;font:400 20px var(--m);cursor:pointer;width:34px;height:34px}
.kev .kv-gi .kv-gn{font:700 9px var(--m);letter-spacing:.22em;color:#979C9F;padding-right:34px}
.kev .kv-add{appearance:none;width:100%;height:50px;border-radius:12px;border:1px dashed #4A4D50;background:none;font:700 11px var(--m);letter-spacing:.2em;color:#C9CCCE;cursor:pointer}
.kev .kv-chk{display:flex;gap:12px;align-items:flex-start;margin-top:18px;cursor:pointer}
.kev .kv-chk i{width:20px;height:20px;border-radius:6px;border:1.5px solid #4A4D50;display:flex;align-items:center;justify-content:center;font:700 12px var(--m);color:transparent;flex:none;font-style:normal}
.kev .kv-chk.on i{border-color:#3EC6B0;color:#3EC6B0}
.kev .kv-chk span{font:400 11px/1.6 var(--m);color:#C9CCCE}
.kev .kv-err{font:400 11px/1.5 var(--m);color:#FF4200;margin:12px 0 0}
.kev .kv-tk{position:relative;border-radius:16px;background:#0F1011;border:1px solid #2E3133;overflow:hidden;flex:0 0 100%;scroll-snap-align:center}
.kev .kv-tk .kv-ph{height:330px;background:url(${A}hero.jpg) center 28%/cover;position:relative}
.kev .kv-tk .kv-ph:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,#0F1011)}
.kev .kv-tk .kv-ph .kv-tt{position:absolute;left:16px;bottom:12px;z-index:1}
.kev .kv-tk .kv-tg{position:absolute;right:12px;top:12px;z-index:1;background:rgba(0,0,0,.45)}
.kev .kv-tk .kv-dd{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:16px}
.kev .kv-tk .kv-cut{position:relative;border-top:1.5px dashed #3A3D40;margin:0 14px}
.kev .kv-tk .kv-cut b{position:absolute;top:-11px;width:22px;height:22px;border-radius:50%;background:#0B0B0C;border:1px solid #2E3133}
.kev .kv-tk .kv-nr{position:relative;margin:14px;border-radius:10px;height:92px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;color:#0B0B0C}
.kev .kv-tk .kv-nr small{position:relative;font:700 9px/1.5 var(--m);letter-spacing:.24em}
.kev .kv-tk .kv-nr b{position:relative;font:700 52px/1 var(--m);letter-spacing:0}
.kev .kv-tkImg{aspect-ratio:9/16;background:#0F1011;border:0;display:flex;align-items:center;justify-content:center}
.kev .kv-tkImg img{width:100%;height:100%;display:block;opacity:0;transition:opacity .35s}
.kev .kv-tkImg.ok img{opacity:1}.kev .kv-tkImg.ok .kv-tkLd{display:none}
.kev .kv-tkLd{position:absolute;font:700 10px 'Space Mono',monospace;letter-spacing:.2em;color:#6F7377}
.kev .kv-tks{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.kev .kv-tks::-webkit-scrollbar{display:none}
.kev .kv-dots{display:flex;justify-content:center;gap:6px;margin-top:14px}
.kev .kv-dots i{width:6px;height:4px;border-radius:2px;background:#4A4D50}.kev .kv-dots i.on{width:18px;background:#E3E3E3}
.kev .kv-bib{border-radius:12px;overflow:hidden;background:#111;aspect-ratio:1000/775}.kev .kv-bib img{display:block;width:100%;height:100%;object-fit:cover}
.kevHm{position:relative;overflow:hidden;border-radius:22px;margin:0 0 var(--k2-s4,14px);min-height:236px;color:#F2F3F3;cursor:pointer;display:block;width:100%;border:0;padding:0;text-align:left;background:#0B0B0C;box-sizing:border-box}
.kevHm .b{position:absolute;inset:0;background:url(${A}hero.jpg) center 30%/cover}
.kevHm .s{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,11,12,.35) 0%,rgba(11,11,12,.05) 35%,rgba(11,11,12,.85) 100%)}
.kevHm .i{position:relative;z-index:1;display:flex;flex-direction:column;min-height:236px;padding:16px 18px 18px;box-sizing:border-box}
.kevHm .k{display:flex;justify-content:space-between;font:700 9px/1 'Space Mono',monospace;letter-spacing:.2em;color:#E3E3E3}
.kevHm .k span:first-child{border:1px solid rgba(255,255,255,.4);border-radius:99px;padding:6px 10px;background:rgba(0,0,0,.25)}
.kevHm h3{margin:auto 0 0;font:800 34px/.95 'KOACH Wide','KOACH Display',sans-serif;font-stretch:125%;letter-spacing:-.02em}
.kevHm p{margin:8px 0 14px;font:400 9.5px/1 'Space Mono',monospace;letter-spacing:.22em;color:#D9DBDD}
.kevHm .c{display:flex;align-items:center;justify-content:space-between;height:46px;border-radius:13px;padding:0 16px;background:linear-gradient(180deg,#FFF 0%,#DFE2E5 45%,#B8BCC0 100%);color:#0B0B0C;font:700 12px/1 'Space Mono',monospace;letter-spacing:.24em;box-shadow:inset 0 1px 0 #FFF,inset 0 -2px 0 rgba(0,0,0,.18)}
.bmCard.evt{min-height:200px;padding:0}
.bmCard.evt .evBg{position:absolute;inset:0;background:url(${A}hero.jpg) center 30%/cover;filter:brightness(.62)}
.bmCard.evt .evIn{position:relative;z-index:1;padding:16px;display:flex;flex-direction:column;min-height:200px}
.bmCard.evt .evT{margin-top:auto;font:800 32px/.95 'KOACH Wide','KOACH Display',sans-serif;font-stretch:125%;letter-spacing:-.02em}
.bmCard.evt .evS{font:400 9px/1 'Space Mono',monospace;letter-spacing:.24em;color:#D9DBDD;margin-top:8px}
`
  function estilos() { if ($('kevCss')) return; var s = document.createElement('style'); s.id = 'kevCss'; s.textContent = css; document.head.appendChild(s) }

  async function cargar(forzar) {
    if (E.st && !forzar) return E.st
    if (E.cargando) return E.cargando
    E.cargando = (async function () {
      try {
        if (WEB) { var w = await cli().rpc('club_actividad_publica', { p_id: ID }); if (!w.error && w.data) { E.st = w.data; E.st.entradas = locales() } }
        else { var r = await cli().rpc('club_actividad_estado', { p_id: ID }); if (!r.error) E.st = r.data }
      } catch (_) {}
      E.cargando = null; return E.st
    })()
    return E.cargando
  }

  /* ── tarjeta en la lista del 1% CLUB ── */
  function miniHTML() {
    var e = ev(); if (!e || !e.activo) return ''
    var d = new Date(e.fecha), dd = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0')
    return '<div class="evBg" aria-hidden="true"></div><div class="evIn"><div class="bmMeta"><span><b>EVENTO</b> · 1% CLUB</span><span>' + dd + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + '</span></div>' +
      '<div class="evT">' + esc(e.titulo) + '</div><div class="evS">' + esc(e.bajada || '') + '</div></div>' +
      '<span class="bmGo">' + (inscrito() ? 'VER MIS ENTRADAS →' : 'REGÍSTRATE →') + '</span>'
  }


  /* ── banner en HOY ── */
  function homeHTML() {
    var e = ev(); if (!e) return ''
    var d = new Date(e.fecha), f = 'DOM ' + String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    return '<div class="b" aria-hidden="true"></div><div class="s" aria-hidden="true"></div><div class="i"><div class="k"><span>1% CLUB · EVENTO</span><span>' + f + '</span></div>' +
      '<h3>' + esc(e.titulo) + '</h3><p>' + esc(e.bajada || '') + '</p>' +
      '<span class="c"><span>' + (inscrito() ? 'VER MIS ENTRADAS' : 'INSCRÍBETE') + '</span><span>→</span></span></div>'
  }
  function pintarHome(antes) {
    var h = $('vHome'), card = $('kevHm')
    if (!h || !window.KEVT || !KEVT.activo()) { if (card) card.remove(); return }
    var html = homeHTML(); if (!html) return
    if (!card) { card = document.createElement('section'); card.id = 'kevHm'; card.className = 'kevHm'; card.setAttribute('role', 'button'); card.setAttribute('tabindex', '0'); card.setAttribute('aria-label', 'Inscríbete en THE LAST RUN')
      card.onclick = function () { snd('tap', .5); try { KCLUB._irEvento() } catch (_) { tab('vClub') } } }
    var ref = antes && antes.parentNode ? antes : null
    if (ref) { if (ref.previousSibling !== card) ref.parentNode.insertBefore(card, ref) }
    if (card._h !== html) { card.innerHTML = html; card._h = html }
  }

  /* ── vistas ── */
  function top(back) { return '<div class="kv-top">' + (back ? '<button class="kv-back" type="button" aria-label="Volver" onclick="' + back + '">‹</button>' : '') + '<img src="/img/brand/logotipo-koach.png" alt="KOACH"></div>' }

  function ficha() {
    var e = ev() || {}, ya = inscrito(), ag = E.st && E.st.agotado
    var btn = ya ? '<button class="kv-cta" type="button" onclick="KEVT.ir(\'entradas\')"><span>VER MIS ENTRADAS</span></button>'
      : ag ? '<button class="kv-cta" type="button" disabled><span>CUPOS AGOTADOS</span></button>'
      : (WEB && CFG.webPrivada) ? '<a class="kv-cta" href="https://app.koachclub.cl/app.html" style="text-decoration:none"><span>ABRE TU APP KOACH</span></a>' +
        '<div class="kv-s" style="text-align:center;margin-top:12px;line-height:1.6">EXCLUSIVO PARA SOCIOS DEL CLUB + INVITADOS<br>REGÍSTRATE DESDE TU APP</div>'
      : '<button class="kv-cta" type="button" onclick="KEVT.ir(\'confirmar\')"><span>REGÍSTRATE</span></button>'
    var d = new Date(e.fecha || Date.now())
    var h = top(WEB ? null : 'KCLUB.detalle(null)') +
      '<div class="kv-hero"><div class="kv-bg"></div><div class="kv-sh"></div><span class="kv-pill" style="position:absolute;left:20px;top:16px">1% CLUB · EVENTO</span>' +
      '<div class="kv-tx"><h1>THE LAST<br>RUN</h1><p>' + esc(e.bajada || '') + '</p></div></div>' +
      '<div style="padding:10px 20px 0"><p class="kv-desc">' + esc(e.descripcion || '') + '</p>' +
      '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap"><span class="kv-pill">DOM ' + String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '</span><span class="kv-pill">' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' HRS</span><span class="kv-pill">3–5 KM</span></div>' +
      '<div class="kv-cd" style="margin-top:22px"><small>FALTAN</small><div id="kevCd"></div></div>' +
      '<div style="margin-top:14px">' + btn + '</div></div>' +
      '<div class="kv-sec"><div class="kv-lab"><span>EL EVENTO</span></div><div class="kv-card" style="padding:4px 16px">' +
      '<div class="kv-row"><span class="kv-n">01</span><div><div class="kv-t">SOCIAL RUN</div><div class="kv-s" style="margin-top:6px">DE KOACH CLUB A 12SESENTA BAR</div></div><span class="kv-s">3–5 KM</span></div>' +
      '<div class="kv-row"><span class="kv-n">02</span><div><div class="kv-t">BINGO</div><div class="kv-s" style="margin-top:6px">PRUEBA TU SUERTE</div></div><span class="kv-s">PREMIOS</span></div>' +
      '<div class="kv-row"><span class="kv-n">03</span><div><div class="kv-t">DRINKS + MÚSICA</div><div class="kv-s" style="margin-top:6px">CERRAMOS EL AÑO JUNTOS</div></div><span class="kv-s">12SESENTA</span></div></div></div>' +
      '<div class="kv-sec"><div class="kv-lab"><span>INVITADO ESPECIAL</span><span>ANIMACIÓN</span></div><div class="kv-card" style="overflow:hidden;position:relative;height:420px">' +
      '<div style="position:absolute;inset:0;background:url(' + A + 'jo.jpg) center 20%/cover"></div><div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(11,11,12,.92))"></div>' +
      '<div style="position:absolute;left:18px;right:18px;bottom:18px"><div class="kv-s" style="color:#D9DBDD">ANIMADOR DEL BINGO</div><div class="kv-h" style="font-size:30px;margin:8px 0 14px">JO GUTIÉRREZ</div>' +
      '<a class="kv-ig" href="https://instagram.com/jogutierrez_" target="_blank" rel="noopener"><i></i>@JOGUTIERREZ_</a></div></div></div>' +
      '<div class="kv-sec"><div class="kv-lab"><span>INVITADO ESPECIAL</span><span>MÚSICA</span></div><div class="kv-card" style="overflow:hidden;position:relative;height:420px">' +
      '<div style="position:absolute;inset:0;background:url(' + A + 'brake.jpg) center 20%/cover"></div><div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(11,11,12,.92))"></div>' +
      '<div style="position:absolute;left:18px;right:18px;bottom:18px"><div class="kv-s" style="color:#D9DBDD">DJ RESIDENTE EN SOBERBIO</div><div class="kv-h" style="font-size:30px;margin:8px 0 14px">DJ BRAKE</div>' +
      '<a class="kv-ig" href="https://instagram.com/dj.brake" target="_blank" rel="noopener"><i></i>@DJ.BRAKE</a></div></div></div>' +
      '<div class="kv-sec"><div class="kv-lab"><span>LA META</span><span>SN MARTÍN 1260</span></div><div class="kv-card" style="overflow:hidden">' +
      '<div style="height:250px;background:url(' + A + 'bar0.jpg) center 30%/cover"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:2px;background:#0B0B0C"><div style="height:140px;background:url(' + A + 'bar1.jpg) center/cover"></div><div style="height:140px;background:url(' + A + 'bar2.jpg) center 30%/cover"></div></div>' +
      '<div style="padding:16px 16px 18px"><img src="' + A + 'logos/1260.png" alt="12Sesenta Bar" style="height:40px"><div class="kv-s" style="margin-top:12px;line-height:1.6">DISEÑO · ARTE · BAR · GASTRONOMÍA<br>AQUÍ TERMINA LA CORRIDA Y EMPIEZA EL BINGO</div>' +
      '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><a class="kv-ig" href="https://instagram.com/12sesentabar" target="_blank" rel="noopener"><i></i>@12SESENTABAR</a><a class="kv-ig" href="https://maps.google.com/?q=San+Mart%C3%ADn+1260,+Concepci%C3%B3n" target="_blank" rel="noopener">CÓMO LLEGAR ↗</a></div></div></div></div>' +
      '<div class="kv-sec"><div class="kv-lab"><span>PREMIOS DEL BINGO</span><span>+43 · 20 MARCAS</span></div><div class="kv-card" style="padding:2px 14px">' +
      PREMIOS.map(function (r) { return '<div class="kv-pz"><div class="kv-pzl"><img src="' + (r[0] === 'koach' ? '/img/brand/logotipo-koach.png' : A + 'logos/' + r[0] + '.png') + '" alt="" loading="lazy"' + (CFG.grande[r[0]] ? ' class="kv-pzg"' : '') + '></div><div class="kv-pzt">' + r[1] + '</div></div>' }).join('') + '</div></div>' +
      '<div class="kv-sec"><div class="kv-lab"><span>LA RUTA</span><span>REFERENCIAL</span></div>' + mapa() +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><span class="kv-pill">SALIDA · KOACH</span><span class="kv-pill">META · SN MARTÍN 1260</span></div></div>' +
      '<div class="kv-sec"><div class="kv-lab"><span>TU INSCRIPCIÓN</span><span>N° DE CORREDOR</span></div><div class="kv-card" style="padding:16px;overflow:hidden">' +
      '<div class="kv-bib"><img src="' + A + 'pechera.jpg" alt="Pechera oficial de THE LAST RUN" loading="lazy"></div>' +
      '<div class="kv-s" style="text-align:center;margin:12px 0 18px;line-height:1.6">ESTA ES LA PECHERA QUE RECIBES EL DÍA DEL EVENTO<br>CON TU PROPIO NÚMERO DE CORREDOR</div>' +
      (WEB && CFG.webPrivada && !ya ? '<div class="kv-h" style="font-size:17px;line-height:1.15;margin-bottom:10px">EXCLUSIVO SOCIOS + INVITADOS</div>' +
        '<div class="kv-s" style="line-height:1.7">EL REGISTRO SE HACE SOLO DESDE LA APP KOACH</div>' +
        '<div class="kv-step"><span class="kv-sn">1</span><div><div class="kv-t" style="font-size:13px">SI ERES SOCIO</div><div class="kv-s" style="margin-top:5px;line-height:1.5">ABRE TU APP Y REGÍSTRATE EN EL EVENTO</div></div></div>' +
        '<div class="kv-step"><span class="kv-sn">2</span><div><div class="kv-t" style="font-size:13px">SI ERES AMIGO DEL CLUB</div><div class="kv-s" style="margin-top:5px;line-height:1.5">TU AMIGO SOCIO TE AGREGA A SU LISTA DE INVITADOS DESDE SU APP</div></div></div>' +
        '<div style="margin-top:16px"><a class="kv-cta" href="https://app.koachclub.cl/app.html" style="text-decoration:none"><span>ABRE TU APP KOACH</span></a></div></div></div>'
      : '<div class="kv-h" style="font-size:17px;line-height:1.15;margin-bottom:4px">' + (ya ? 'YA ESTÁS DENTRO' : 'CONFIRMA TU REGISTRO Y RECIBE TU ENTRADA') + '</div>' +
      (WEB ? '<div class="kv-step"><span class="kv-sn">1</span><div><div class="kv-t" style="font-size:13px">REGÍSTRATE CON TU RUT</div><div class="kv-s" style="margin-top:5px;line-height:1.5">SIN DESCARGAR NADA</div></div></div>' +
        '<div class="kv-step"><span class="kv-sn">2</span><div><div class="kv-t" style="font-size:13px">RECIBE TU ENTRADA</div><div class="kv-s" style="margin-top:5px;line-height:1.5">CON TU NÚMERO DE CORREDOR</div></div></div>'
      : '<div class="kv-step"><span class="kv-sn">1</span><div><div class="kv-t" style="font-size:13px">CONFIRMA TUS DATOS</div><div class="kv-s" style="margin-top:5px;line-height:1.5">YA ESTÁN EN TU CUENTA KOACH</div></div></div>' +
      '<div class="kv-step"><span class="kv-sn">2</span><div><div class="kv-t" style="font-size:13px">AGREGA A TUS INVITADOS</div><div class="kv-s" style="margin-top:5px;line-height:1.5">CADA UNO RECIBE SU NÚMERO DE CORREDOR</div></div></div>') +
      '<div class="kv-step"><span class="kv-sn">3</span><div><div class="kv-t" style="font-size:13px">RETIRA TU PECHERA</div><div class="kv-s" style="margin-top:5px;line-height:1.5">CON TU ENTRADA EL DÍA DEL EVENTO</div></div></div>' +
      '<div style="margin-top:12px">' + btn + '</div></div></div>') +
      '<div class="kv-sec"><div class="kv-lab"><span>COLABORADORES</span><span>' + (CFG.destacado.length + CFG.colab.length) + '</span></div><div class="kv-grid6">' +
      CFG.destacado.map(function (k) { return '<div class="kv-lg kv-full"><img src="' + A + 'logos/' + k + '.png" alt="Red Bull" loading="lazy"></div>' }).join('') +
      CFG.colab.map(function (k, i) { var w = false, c = false; return '<div class="kv-lg' + (CFG.grande[k] ? ' kv-g' : '') + (w ? ' kv-w' : '') + (c ? ' kv-c' : '') + '"><img src="' + A + 'logos/' + k + '.png" alt="" loading="lazy"></div>' }).join('') + '</div></div>'
    return h
  }

  function mapa() {
    var D = 'M46 60 L46 176 L250 176 Q285 178 300 200 Q312 214 322 200 Q330 186 316 170 L292 150 L292 96 L270 82', g = ''
    for (var x = 10; x < 350; x += 26) g += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="250"/>'
    for (var y = 12; y < 250; y += 24) g += '<line x1="0" y1="' + y + '" x2="350" y2="' + y + '"/>'
    return '<div class="kv-card kv-map" id="kevMap"><svg width="100%" height="250" viewBox="0 0 350 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<defs><filter id="kevGl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>' +
      '<g class="kv-gd" stroke="rgba(255,255,255,.07)">' + g + '</g><rect class="kv-gd" x="0" y="168" width="250" height="16" fill="rgba(255,255,255,.05)"/>' +
      '<path class="kv-rt" pathLength="1" d="' + D + '" fill="none" stroke="#fff" stroke-width="10" opacity=".55" filter="url(#kevGl)" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path class="kv-rt" pathLength="1" d="' + D + '" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle class="kv-dt" style="animation-delay:.35s" cx="46" cy="60" r="7" fill="#0B0B0C" stroke="#fff" stroke-width="2.5"/>' +
      '<circle class="kv-dt" style="animation-delay:1.25s" cx="140" cy="176" r="4.5" fill="#0B0B0C" stroke="#fff" stroke-width="2"/>' +
      '<circle class="kv-dt" style="animation-delay:2s" cx="312" cy="209" r="4.5" fill="#0B0B0C" stroke="#fff" stroke-width="2"/>' +
      '<circle class="kv-pu" cx="270" cy="82" r="10" fill="none" stroke="#fff" stroke-width="1.5"/><circle class="kv-dt" style="animation-delay:2.55s" cx="270" cy="82" r="7" fill="#fff"/>' +
      '<g font-family="Space Mono, monospace" font-size="8" letter-spacing="1.4" fill="#D9DBDD"><text class="kv-lb" style="animation-delay:1.35s" x="140" y="198" text-anchor="middle">PARQUE ECUADOR</text><text class="kv-lb" style="animation-delay:2.1s" x="312" y="230" text-anchor="middle">UDEC</text></g>' +
      '<image class="kv-lb" style="animation-delay:.5s" href="/img/brand/logotipo-koach.png" x="60" y="53" height="12" width="58"/>' +
      '<image class="kv-lb" style="animation-delay:2.7s" href="' + A + 'logos/1260.png" x="196" y="58" height="26" width="70"/></svg><div class="kv-sc"></div></div>'
  }

  function confirmarWeb() {
    var f = E.f, inp = function (k, ph, t, im) { return '<input class="kv-in" style="margin-top:8px" placeholder="' + ph + '" value="' + esc(f[k]) + '" oninput="KEVT.f(\'' + k + '\',this.value)" autocomplete="' + t + '"' + (im ? ' inputmode="' + im + '"' : '') + '>' }
    return top('KEVT.ir(\'ficha\')') + '<div style="padding:4px 20px 0">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="kv-pill">ENTRADA GRATIS · INVITADOS KOACH</span><span class="kv-pill" style="border-color:#FF4200;color:#FF4200">CUPOS LIMITADOS</span></div>' +
      '<h2 class="kv-h" style="font-size:26px;line-height:1.05;margin-top:16px">REGÍSTRATE</h2>' +
      '<p class="kv-desc" style="margin-top:8px">Y prueba tu suerte este 13 de diciembre 🍀</p>' +
      '<div class="kv-fl">TUS DATOS</div>' + inp('nombre', 'Nombre y apellido', 'name') + inp('rut', 'RUT (12.345.678-9)', 'off') + inp('telefono', 'Teléfono (+56 9…)', 'tel', 'tel') + inp('correo', 'Correo', 'email', 'email') +
      '<p class="kv-s" style="margin-top:12px;line-height:1.6">SI YA TE REGISTRASTE, INGRESA TU RUT Y RECUPERAS TU NÚMERO.</p>' +
      '<div class="kv-chk' + (E.acepto ? ' on' : '') + '" role="checkbox" aria-checked="' + !!E.acepto + '" tabindex="0" onclick="KEVT.aceptar()"><i>✓</i><span>Participo bajo mi responsabilidad y acepto las condiciones del evento.</span></div>' +
      (E.err ? '<p class="kv-err">' + esc(E.err) + '</p>' : '') +
      '<div style="margin-top:18px;padding-bottom:10px"><button class="kv-cta" type="button" onclick="KEVT.enviar()"' + (E.env ? ' disabled' : '') + '><span>' + (E.env ? 'REGISTRANDO…' : 'OBTENER MI ENTRADA') + '</span></button></div></div>'
  }
  function rutOk(r) { r = String(r || '').replace(/[^0-9kK]/g, '').toUpperCase(); if (r.length < 2) return false; var c = r.slice(0, -1), dv = r.slice(-1), s = 0, m = 2; for (var i = c.length - 1; i >= 0; i--) { s += +c[i] * m; m = m === 7 ? 2 : m + 1 } var e = 11 - s % 11; return dv === (e === 11 ? '0' : e === 10 ? 'K' : String(e)) }
  async function enviarWeb() {
    if (CFG.webPrivada) { E.vista = 'ficha'; pintar(); return }
    var f = E.f
    if (String(f.nombre).trim().length < 3) E.err = 'Escribe tu nombre y apellido.'
    else if (!rutOk(f.rut)) E.err = 'Revisa tu RUT.'
    else if (String(f.telefono).replace(/\D/g, '').length < 8) E.err = 'Revisa tu teléfono.'
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(f.correo).trim())) E.err = 'Revisa tu correo.'
    else if (!E.acepto) E.err = 'Marca la casilla de aceptación para continuar.'
    else E.err = ''
    if (E.err) { pintar(); return }
    E.env = true; pintar()
    try {
      var r = await cli().rpc('club_actividad_registro_web', { p_id: ID, p_nombre: f.nombre, p_rut: f.rut, p_telefono: f.telefono, p_correo: f.correo })
      if (r.error) throw r.error
      E.st.entradas = guardarLocal(r.data); E.env = false; E.vista = 'entradas'; pintar(); try { window.scrollTo(0, 0) } catch (_) {}
    } catch (e) {
      E.env = false; var m = String((e && e.message) || e || '')
      E.err = /agotad/i.test(m) ? 'Los cupos se agotaron.' : /pas[oó]/i.test(m) ? 'Este evento ya pasó.' : /rut/i.test(m) ? 'Revisa tu RUT.' : /correo/i.test(m) ? 'Revisa tu correo.' : /tel/i.test(m) ? 'Revisa tu teléfono.' : 'No pudimos registrarte. Revisa tu conexión e inténtalo de nuevo.'
      pintar()
    }
  }
  function compartir() {
    var u = location.origin + location.pathname, t = 'THE LAST RUN · Social Run + Bingo + Drinks · Dom 13.12 · 12:00. Regístrate aquí:'
    if (navigator.share) navigator.share({ title: 'THE LAST RUN', text: t, url: u }).catch(function () {})
    else location.href = 'https://wa.me/?text=' + encodeURIComponent(t + ' ' + u)
  }

  function confirmar() {
    var p = (E.st && E.st.perfil) || {}, ya = inscrito()
    var dato = function (k, v) { return '<div class="kv-dr"><span class="kv-dk">' + k + '</span><span class="kv-dv">' + (v ? esc(v) : '<span style="color:#6F7377">—</span>') + '</span></div>' }
    var gs = E.inv.map(function (g, i) {
      return '<div class="kv-gi"><span class="kv-gn">INVITADO ' + (i + 1) + '</span><button class="kv-x" type="button" aria-label="Quitar" onclick="KEVT.quitar(' + i + ')">×</button>' +
        '<input class="kv-in" placeholder="Nombre y apellido" value="' + esc(g.nombre) + '" oninput="KEVT.campo(' + i + ',\'nombre\',this.value)" autocomplete="off">' +
        '<input class="kv-in" placeholder="Teléfono (+56 9…)" inputmode="tel" value="' + esc(g.telefono) + '" oninput="KEVT.campo(' + i + ',\'telefono\',this.value)" autocomplete="off"></div>' }).join('')
    return top('KEVT.ir(\'ficha\')') + '<div style="padding:4px 20px 0">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="kv-pill">ENTRADA GRATIS · SOCIOS + FRIENDS</span><span class="kv-pill" style="border-color:#FF4200;color:#FF4200">CUPOS LIMITADOS</span></div>' +
      '<h2 class="kv-h" style="font-size:26px;line-height:1.05;margin-top:16px">' + (ya ? 'SUMA INVITADOS' : 'CONFIRMA TU REGISTRO') + '</h2>' +
      '<p class="kv-desc" style="margin-top:8px">Y prueba tu suerte este 13 de diciembre 🍀</p>' +
      (ya ? '' : '<div class="kv-fl">CONFIRMA QUE TUS DATOS ESTÉN OK</div><div class="kv-dc">' + dato('NOMBRE', p.nombre) + dato('RUT', p.rut) + dato('TELÉFONO', p.telefono) + dato('CORREO', p.correo) + '</div>') +
      '<div class="kv-fl">AGREGA A TUS INVITADOS</div>' + gs +
      (E.inv.length < 10 ? '<button class="kv-add" type="button" onclick="KEVT.agregar()">+ AGREGAR INVITADO</button>' : '') +
      '<div class="kv-chk' + (E.acepto ? ' on' : '') + '" role="checkbox" aria-checked="' + !!E.acepto + '" tabindex="0" onclick="KEVT.aceptar()"><i>✓</i><span>Participo bajo mi responsabilidad y acepto las condiciones del evento.</span></div>' +
      (E.err ? '<p class="kv-err">' + esc(E.err) + '</p>' : '') +
      '<div style="margin-top:18px;padding-bottom:10px"><button class="kv-cta" type="button" id="kevGo" onclick="KEVT.enviar()"' + (E.env ? ' disabled' : '') + '><span>' + (E.env ? 'CONFIRMANDO…' : ya ? 'AGREGAR A MIS ENTRADAS' : 'CONFIRMAR ASISTENCIA') + '</span></button></div></div>'
  }

  function entradas() {
    var L = mias()
    var tks = L.map(function (x, i) {
      return '<div class="kv-tk kv-tkImg"><img id="kevTk' + i + '" alt="Entrada N° ' + num(x.numero) + ' de ' + esc(x.nombre) + '"><span class="kv-tkLd">GENERANDO TU ENTRADA…</span></div>' }).join('')
    return top('KEVT.ir(\'ficha\')') + '<div style="padding:4px 20px 0">' +
      '<div class="kv-s" style="color:#3EC6B0">✓ REGISTRO CONFIRMADO</div><h2 class="kv-h" style="font-size:26px;margin-top:10px">' + (L.length > 1 ? 'TUS ENTRADAS' : 'TU ENTRADA') + '</h2>' +
      '<div class="kv-tks" id="kevTks" style="margin-top:16px">' + tks + '</div>' +
      (L.length > 1 ? '<div class="kv-dots" id="kevDots">' + L.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>' }).join('') + '</div>' : '') +
      '<p class="kv-s" style="text-align:center;margin-top:14px;line-height:1.7">' + (L.length > 1 ? 'DESLIZA PARA VER CADA ENTRADA<br>' : '') + 'GUÁRDALA Y MUÉSTRALA EN LA SALIDA PARA RETIRAR TU PECHERA</p>' +
      '<div style="margin-top:16px;display:grid;gap:10px"><button class="kv-cta" type="button" onclick="KEVT.descargar()"><span>GUARDAR ENTRADA</span></button>' +
      (WEB ? '<button class="kv-cta kv-sec2" type="button" onclick="KEVT.compartir()"><span>INVITA A UN AMIGO</span></button>' : '<button class="kv-cta kv-sec2" type="button" onclick="KEVT.ir(\'confirmar\')"><span>+ SUMAR INVITADOS</span></button>') + '</div></div>'
  }

  /* ── entrada como imagen 1080×1920 con QR personalizado ── */
  var IMG = {}
  function cargaImg(src) { if (IMG[src]) return IMG[src]; IMG[src] = new Promise(function (ok) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im) }; im.onerror = function () { ok(null) }; im.src = src }); return IMG[src] }
  function libQR() {
    if (window.qrcode) return Promise.resolve()
    if (E.qrP) return E.qrP
    E.qrP = new Promise(function (ok) { var sc = document.createElement('script'); sc.src = '/vendor/qrcode-generator-1.4.4.js'; sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc) })
    return E.qrP
  }
  function txtQR(x) { return 'KOACH THE LAST RUN · N° ' + num(x.numero) + ' · ' + (x.codigo || '') }
  async function dibujar(x) {
    await libQR()
    try { await Promise.all([document.fonts.load("800 80px 'KOACH Wide'"), document.fonts.load("700 150px 'Space Mono'"), document.fonts.load("400 30px 'Space Mono'")]) } catch (_) {}
    var fondo = await cargaImg(A + 'hero.jpg'), logo = await cargaImg('/img/brand/logotipo-koach.png'), l12 = await cargaImg(A + 'logos/1260.png')
    var W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d')
    var e = ev() || {}, d = new Date(e.fecha || Date.now()), z = function (n) { return String(n).padStart(2, '0') }
    var W2 = "'KOACH Wide','KOACH Display',Arial,sans-serif", M = "'Space Mono',monospace"
    function sp(t, px) { return String(t).split('').join(String.fromCharCode(8202).repeat(px || 0)) }
    function tx(t, x, y, font, col, al, ls) { g.font = font; g.fillStyle = col; g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; try { g.letterSpacing = (ls || 0) + 'px' } catch (_) {} g.fillText(t, x, y); try { g.letterSpacing = '0px' } catch (_) {} }
    g.fillStyle = '#0B0B0C'; g.fillRect(0, 0, W, H)
    var cx = 60, cy = 60, cw = W - 120, ch = H - 120, r = 44
    g.save(); g.beginPath(); g.roundRect ? g.roundRect(cx, cy, cw, ch, r) : g.rect(cx, cy, cw, ch); g.clip()
    g.fillStyle = '#0F1011'; g.fillRect(cx, cy, cw, ch)
    var ph = 760
    g.save(); g.beginPath(); g.rect(cx, cy, cw, ph); g.clip()
    if (fondo) { var s2 = Math.max(cw / fondo.width, ph / fondo.height), iw = fondo.width * s2, ih = fondo.height * s2; g.drawImage(fondo, cx + (cw - iw) / 2, cy + (ph - ih) * .28, iw, ih) }
    var gr = g.createLinearGradient(0, cy, 0, cy + ph); gr.addColorStop(0, 'rgba(15,16,17,.55)'); gr.addColorStop(.25, 'rgba(15,16,17,0)'); gr.addColorStop(.6, 'rgba(15,16,17,0)'); gr.addColorStop(1, '#0F1011'); g.fillStyle = gr; g.fillRect(cx, cy, cw, ph); g.restore()
    if (logo) { var lh = 40, lw = logo.width * lh / logo.height; g.drawImage(logo, W / 2 - lw / 2, cy + 52, lw, lh) }
    tx('THE LAST RUN', cx + 56, cy + ph - 92, '800 92px ' + W2, '#F2F3F3', 'left', -2)
    tx('SOCIAL RUN + BINGO + DRINKS', cx + 60, cy + ph - 40, '400 26px ' + M, '#D9DBDD', 'left', 7)
    var y0 = cy + ph + 40, col = [cx + 60, cx + cw / 2 + 10]
    var dat = [['NOMBRE', String(x.nombre || '').toUpperCase()], ['FECHA', 'DOM ' + z(d.getDate()) + '.' + z(d.getMonth() + 1) + ' · ' + z(d.getHours()) + ':' + z(d.getMinutes())], ['SALIDA', 'KOACH CLUB · SERRANO 489'], ['META', '12SESENTA BAR · SN MARTÍN 1260']]
    dat.forEach(function (it, k) { var X = col[k % 2], Y = y0 + Math.floor(k / 2) * 120
      tx(it[0], X, Y, '700 20px ' + M, '#979C9F', 'left', 5)
      var f = 34, val = it[1]; g.font = '800 ' + f + 'px ' + W2; while (g.measureText(val).width > cw / 2 - 80 && f > 20) { f -= 2; g.font = '800 ' + f + 'px ' + W2 }
      tx(val, X, Y + 46, '800 ' + f + 'px ' + W2, '#F2F3F3') })
    var yc = y0 + 250
    g.setLineDash([14, 12]); g.strokeStyle = '#3A3D40'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 40, yc); g.lineTo(cx + cw - 40, yc); g.stroke(); g.setLineDash([])
    var hy = yc + 40, hh = 230, hx = cx + 40, hw = cw - 80
    var hg = g.createLinearGradient(hx, hy, hx + hw, hy + hh); [['#C9C3E6', 0], ['#EFC6EA', .14], ['#EEF0F6', .26], ['#BFEEE6', .38], ['#F3EBB8', .5], ['#D4D0F2', .62], ['#C6C4F5', .7], ['#F2C6E2', .84], ['#CFE9EA', 1]].forEach(function (s) { hg.addColorStop(s[1], s[0]) })
    g.save(); g.beginPath(); g.roundRect ? g.roundRect(hx, hy, hw, hh, 22) : g.rect(hx, hy, hw, hh); g.clip(); g.fillStyle = hg; g.fillRect(hx, hy, hw, hh)
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; for (var k = -hh; k < hw + hh; k += 60) { g.beginPath(); g.moveTo(hx + k, hy + hh); g.lineTo(hx + k + hh * .47, hy); g.stroke() } g.restore()
    tx('N° DE', hx + 34, hy + 96, '700 24px ' + M, '#0B0B0C', 'left', 6); tx('CORREDOR', hx + 34, hy + 134, '700 24px ' + M, '#0B0B0C', 'left', 6)
    tx(num(x.numero), hx + hw - 34, hy + 172, '700 150px ' + M, '#0B0B0C', 'right', 0)
    var qy = hy + hh + 50, qs = 250
    if (window.qrcode) { var q = qrcode(0, 'M'); q.addData(txtQR(x)); q.make(); var n = q.getModuleCount(), pad = 22, qx = cx + 40
      var pg = g.createLinearGradient(qx, qy, qx + qs, qy + qs); pg.addColorStop(0, '#F4F5F6'); pg.addColorStop(.55, '#C9CCCE'); pg.addColorStop(1, '#EEF0F1')
      g.fillStyle = pg; g.beginPath(); g.roundRect ? g.roundRect(qx, qy, qs, qs, 20) : g.rect(qx, qy, qs, qs); g.fill()
      var m = (qs - pad * 2) / n; g.fillStyle = '#0B0B0C'; for (var a = 0; a < n; a++) for (var b2 = 0; b2 < n; b2++) if (q.isDark(a, b2)) g.fillRect(qx + pad + b2 * m, qy + pad + a * m, Math.ceil(m), Math.ceil(m)) }
    var tX = cx + 40 + qs + 40
    tx('CÓDIGO', tX, qy + 40, '700 20px ' + M, '#979C9F', 'left', 5); tx(x.codigo || '—', tX, qy + 92, '700 46px ' + M, '#F2F3F3', 'left', 6)
    tx('MUESTRA ESTA ENTRADA', tX, qy + 160, '700 20px ' + M, '#C9CCCE', 'left', 3); tx('EN LA SALIDA Y RETIRA', tX, qy + 192, '700 20px ' + M, '#C9CCCE', 'left', 3); tx('TU PECHERA', tX, qy + 224, '700 20px ' + M, '#C9CCCE', 'left', 3)
    var fy = cy + ch - 70
    if (logo) { var lh2 = 30, lw2 = logo.width * lh2 / logo.height; g.drawImage(logo, cx + 60, fy - lh2 / 2, lw2, lh2) }
    tx('×', cx + 60 + 200, fy + 10, '400 26px ' + M, '#979C9F', 'center')
    if (l12) { var lh3 = 56, lw3 = l12.width * lh3 / l12.height; g.drawImage(l12, cx + 290, fy - lh3 / 2, lw3, lh3) }
    tx('NOS VEMOS ESTE DOMINGO', cx + cw - 60, fy - 6, '700 17px ' + M, '#C9CCCE', 'right', 3)
    tx('PARA CORRER A PROBAR TU SUERTE', cx + cw - 60, fy + 22, '400 17px ' + M, '#979C9F', 'right', 3)
    g.restore()
    g.strokeStyle = '#2E3133'; g.lineWidth = 3; g.beginPath(); g.roundRect ? g.roundRect(cx, cy, cw, ch, r) : g.rect(cx, cy, cw, ch); g.stroke()
    g.fillStyle = '#0B0B0C'; [[cx, yc], [cx + cw, yc]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 26, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(p[0], p[1], 26, 0, Math.PI * 2); g.stroke() })
    return c
  }
  async function pintarTickets() {
    var L = mias(); E.cv = []
    for (var i = 0; i < L.length; i++) {
      var el = $('kevTk' + i); if (!el) return
      try { var c = await dibujar(L[i]); E.cv[i] = c; el.src = c.toDataURL('image/jpeg', .92); el.parentNode.classList.add('ok') } catch (err) { console.error(err) }
    }
  }
  async function descargar() {
    var tk = $('kevTks'), i = tk ? Math.round(tk.scrollLeft / Math.max(1, tk.clientWidth)) : 0, L = mias(), x = L[i]; if (!x) return
    var c = (E.cv && E.cv[i]) || await dibujar(x), nom = 'THE-LAST-RUN-' + num(x.numero) + '.png'
    c.toBlob(async function (b) {
      try { var f = new File([b], nom, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'THE LAST RUN · N° ' + num(x.numero) }); return } } catch (_) {}
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove() }, 1500)
      aviso('Entrada descargada. También puedes sacarle un pantallazo.')
    }, 'image/png')
  }

  /* ── montaje ── */
  var V = null
  function pintar() {
    if (!V) return
    var b = V.querySelector('.kev'); if (!b) { V.innerHTML = '<section class="kev"></section>'; b = V.querySelector('.kev') }
    if (!E.st) { b.innerHTML = top(WEB ? null : 'KCLUB.detalle(null)') + '<p class="kv-s" style="text-align:center;margin-top:40px">' + (E.cargando || !E.intento ? 'CARGANDO EVENTO…' : 'ESTE EVENTO NO ESTÁ DISPONIBLE.') + '</p>'; return }
    b.innerHTML = E.vista === 'confirmar' ? (WEB ? confirmarWeb() : confirmar()) : E.vista === 'entradas' ? entradas() : ficha()
    if (E.vista === 'ficha') { cuenta(); mapaObs() } else clearInterval(E.t)
    if (E.vista === 'entradas') { pintarTickets(); var tk = $('kevTks'), ds = $('kevDots'); if (tk && ds) tk.onscroll = function () { var i = Math.round(tk.scrollLeft / tk.clientWidth); [].forEach.call(ds.children, function (d, j) { d.className = j === i ? 'on' : '' }) } }
  }
  function cuenta() {
    clearInterval(E.t)
    var f = new Date((ev() || {}).fecha).getTime()
    var p = function () {
      var el = $('kevCd'); if (!el) { clearInterval(E.t); return }
      var s = Math.max(0, Math.floor((f - Date.now()) / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60
      var z = function (n) { return String(n).padStart(2, '0') }
      el.innerHTML = '<span class="kv-cn">' + z(d) + '<em>D</em></span><span class="kv-cn">' + z(h) + '<em>H</em></span><span class="kv-cn">' + z(m) + '<em>M</em></span><span class="kv-cn">' + z(x) + '<em>S</em></span>'
    }
    p(); E.t = setInterval(p, 1000)
  }
  function mapaObs() {
    var m = $('kevMap'); if (!m) return
    if (!('IntersectionObserver' in window)) { m.classList.add('on'); return }
    var o = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { m.classList.add('on'); o.disconnect() } }) }, { threshold: .45 }); o.observe(m)
  }
  async function montar(v) {
    estilos(); V = v
    var tr = E.trans; E.trans = false
    if (tr) { E.vista = 'ficha'; try { cargando('ABRIENDO EL EVENTO…') } catch (_) {} }
    try {
      if (!v.querySelector('.kev')) v.innerHTML = '<section class="kev' + (WEB ? ' web' : '') + '"></section>'
      pintar(); await cargar(true); E.intento = true; pintar()
    } finally { if (tr) try { cargandoOff() } catch (_) {} }
  }
  function ir(x) {
    if (WEB && CFG.webPrivada && x === 'confirmar') return
    if (x === 'confirmar' && !E.inv.length && inscrito()) E.inv = [{ nombre: '', telefono: '' }]
    E.vista = x; E.err = ''; snd('tap', .5); pintar(); try { window.scrollTo(0, 0) } catch (_) {}
  }
  async function enviar() {
    if (E.env) return
    if (WEB) return enviarWeb()
    var inv = E.inv.map(function (g) { return { nombre: String(g.nombre || '').trim(), telefono: String(g.telefono || '').trim() } })
    var malo = inv.findIndex(function (g) { return !g.nombre && g.telefono })
    if (malo >= 0) { E.err = 'Falta el nombre del invitado ' + (malo + 1) + '.'; pintar(); return }
    inv = inv.filter(function (g) { return g.nombre })
    if (inscrito() && !inv.length) { E.err = 'Agrega al menos un invitado con su nombre.'; pintar(); return }
    if (!E.acepto) { E.err = 'Marca la casilla de aceptación para confirmar.'; pintar(); return }
    E.env = true; E.err = ''; pintar()
    try {
      var r = await cli().rpc('club_actividad_inscribir', { p_id: ID, p_invitados: inv })
      if (r.error) throw r.error
      E.st = r.data; E.inv = []; E.env = false; snd('drop', .9); E.vista = 'entradas'; pintar(); try { window.scrollTo(0, 0) } catch (_) {}
      try { window.KCLUB && KCLUB._estado && (KCLUB._estado().animShell = false) } catch (_) {}
    } catch (e) {
      E.env = false; var m = String((e && e.message) || e || '')
      E.err = /agotad/i.test(m) ? 'Los cupos se agotaron.' : /pas[oó]/i.test(m) ? 'Este evento ya pasó.' : 'No pudimos confirmar tu registro. Revisa tu conexión e inténtalo de nuevo.'
      pintar()
    }
  }

  window.KEVT = {
    cargar: cargar, miniHTML: miniHTML, pintarHome: pintarHome, montar: montar, ir: ir, enviar: enviar, estilos: estilos,
    activo: function () { var e = ev(); return !!(e && e.activo && new Date(e.fecha).getTime() > Date.now() - 6 * 3600e3) },
    agregar: function () { if (E.inv.length < 10) { E.inv.push({ nombre: '', telefono: '' }); E.err = ''; pintar() } },
    quitar: function (i) { E.inv.splice(i, 1); pintar() },
    campo: function (i, k, v) { if (E.inv[i]) E.inv[i][k] = v },
    aceptar: function () { E.acepto = !E.acepto; var c = document.querySelector('.kev .kv-chk'); if (c) { c.classList.toggle('on', E.acepto); c.setAttribute('aria-checked', E.acepto) } },
    _estado: function () { return E },
    _entrar: function () { E.trans = true },
    f: function (k, v) { E.f[k] = v }, compartir: compartir, descargar: descargar
  }
  estilos()
})()
