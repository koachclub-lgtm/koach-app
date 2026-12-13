/* ═══ EVENTOS · panel de recepción del Dashboard (c-evt1) ═══
   Pantalla única para tablet: escanear el QR de la entrada (o buscar), validar y entregar la pechera.
   Usa club_actividad_inscritos / club_actividad_retirar (solo staff). Sincroniza cada 15 s mientras está abierto. */
(function () {
  'use strict'
  var EV = {
    'the-last-run': {
      titulo: 'THE LAST RUN', bajada: 'SOCIAL RUN · BINGO · DRINKS', fecha: 'DOM 13.12 · 12:00',
      dorsal: { date: '13.12.2026 · 12:00', loc: '36°49\'31.8"S · 73°02\'29.2"W', dist: '03-05 KM' },
      logos: ['/img/brand/logotipo-koach.png', '/img/eventos/the-last-run/logos/1260.png'],
      impresa: function (n) { return n === 1 || n === 10 || (n >= 100 && n <= 200) }
    }
  }
  var S = { ev: null, cfg: null, L: [], sel: null, q: '', f: 'pend', st: null, raf: 0, det: null, cv: null, scan: false, pausa: false, t: null, ultimo: '', ultT: 0, ok: false }
  function $(id) { return document.getElementById(id) }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  function num(n) { return String(n).padStart(4, '0') }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '') }
  function cli() { try { return sb } catch (_) { return null } }
  function hora(iso) { return new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) }

  var css = `
@font-face{font-family:'KEVS W';src:url('/fonts/Archivo-Var.woff2') format('woff2');font-weight:400 900;font-stretch:62% 125%;font-display:swap}
.kevs{position:fixed;inset:0;z-index:200;background:radial-gradient(120% 90% at 70% 0%,#2a2c2f 0%,#141517 45%,#0b0b0c 100%);color:#F2F3F3;display:grid;grid-template-rows:auto 1fr;font-family:'Space Mono',monospace;-webkit-user-select:none;user-select:none;overscroll-behavior:none}
.kevs *{box-sizing:border-box}
.kevs button{font-family:'Space Mono',monospace;cursor:pointer;-webkit-tap-highlight-color:transparent}
.kevs-hd{display:flex;align-items:center;gap:18px;padding:calc(14px + env(safe-area-inset-top,0px)) 24px 14px;border-bottom:1px solid rgba(255,255,255,.08)}
.kevs-hd img{height:20px}
.kevs-hd .tt{font:800 22px/1 'KEVS W';font-stretch:120%;letter-spacing:.01em}
.kevs-ev{white-space:nowrap;display:flex;align-items:center;gap:10px;border:1px solid #3A3D40;border-radius:99px;padding:9px 16px;font:700 12px/1 'Space Mono';letter-spacing:.14em;background:rgba(255,255,255,.03)}
.kevs-ev i{width:8px;height:8px;border-radius:50%;background:#3EC6B0;box-shadow:0 0 0 0 rgba(62,198,176,.6);animation:kevsPing 2s infinite}
@keyframes kevsPing{0%{box-shadow:0 0 0 0 rgba(62,198,176,.55)}70%{box-shadow:0 0 0 10px rgba(62,198,176,0)}100%{box-shadow:0 0 0 0 rgba(62,198,176,0)}}
.kevs-ct{margin-left:auto;display:flex;align-items:center;gap:14px}
.kevs-ct .k{text-align:right}.kevs-ct b{font:800 30px/1 'KEVS W';font-stretch:115%}.kevs-ct b small{font-size:16px;color:#6F7377}
.kevs-ct span{white-space:nowrap;display:block;font:700 10px/1 'Space Mono';letter-spacing:.2em;color:#979C9F;margin-top:6px}
.kevs-pb{width:140px;height:6px;border-radius:9px;background:#24262A;overflow:hidden}.kevs-pb i{display:block;height:100%;background:linear-gradient(90deg,#DFE2E5,#fff);transition:width .5s cubic-bezier(.2,.8,.2,1)}
.kevs-ib{white-space:nowrap;height:52px;min-width:52px;border-radius:14px;border:1px solid #3A3D40;background:transparent;color:#F2F3F3;font:700 12px/1 'Space Mono';letter-spacing:.16em;padding:0 16px}
.kevs-ib:active{transform:scale(.97)}
.kevs-bd{display:grid;grid-template-columns:minmax(380px,42%) 1fr;gap:22px;padding:20px 24px calc(20px + env(safe-area-inset-bottom,0px));min-height:0}
.kevs-l{display:grid;grid-template-rows:auto auto auto 1fr;gap:14px;min-height:0}
.kevs-cam{position:relative;border-radius:22px;overflow:hidden;background:#050505;border:1px solid #2A2C2E;aspect-ratio:16/11;max-height:42vh;width:100%}
.kevs-cam video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.kevs-cam .ret{position:absolute;inset:14% 22%;pointer-events:none}
.kevs-cam .ret b{position:absolute;width:34px;height:34px;border:4px solid #F2F3F3;border-radius:6px}
.kevs-cam .ret b:nth-child(1){left:0;top:0;border-right:0;border-bottom:0}.kevs-cam .ret b:nth-child(2){right:0;top:0;border-left:0;border-bottom:0}
.kevs-cam .ret b:nth-child(3){left:0;bottom:0;border-right:0;border-top:0}.kevs-cam .ret b:nth-child(4){right:0;bottom:0;border-left:0;border-top:0}
.kevs-cam .ln{position:absolute;left:22%;right:22%;height:2px;background:linear-gradient(90deg,transparent,#3EC6B0,transparent);box-shadow:0 0 14px #3EC6B0;top:14%;animation:kevsLn 2.2s ease-in-out infinite;display:none}
.kevs-cam.on .ln{display:block}
@keyframes kevsLn{0%,100%{top:16%}50%{top:84%}}
.kevs-cam .lb{position:absolute;left:14px;bottom:12px;font:700 11px/1 'Space Mono';letter-spacing:.2em;background:rgba(0,0,0,.55);padding:8px 10px;border-radius:8px}
.kevs-cam .of{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 28px),#0b0b0c}
.kevs .kevs-cam .of button{height:68px;padding:0 30px;border-radius:16px;border:0;background:linear-gradient(180deg,#FFF,#DFE2E5 45%,#B8BCC0);color:#0B0B0C;font:700 15px/1 'Space Mono';letter-spacing:.18em}
.kevs-cam .of small{font:700 10px/1 'Space Mono';letter-spacing:.2em;color:#6F7377}
.kevs-q{height:64px;width:100%;border-radius:16px;border:1px solid #3A3D40;background:#121315;color:#F2F3F3;padding:0 20px;font:700 18px/1 'Space Mono';letter-spacing:.04em;outline:none;-webkit-user-select:text;user-select:text}
.kevs-q:focus{border-color:#979C9F}.kevs-q::placeholder{color:#6F7377;letter-spacing:.12em;font-size:14px}
.kevs-fx{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.kevs .kevs-fx button{height:50px;border-radius:99px;border:1px solid #3A3D40;background:transparent;color:#C9CCCE;font:700 12px/1 'Space Mono';letter-spacing:.14em}
.kevs-fx button.on{background:#F2F3F3;color:#0B0B0C;border-color:#F2F3F3}
.kevs-ls{overflow:auto;min-height:0;border-top:1px solid #1E2023;-webkit-overflow-scrolling:touch}
.kevs .kevs-r{display:grid;grid-template-columns:96px 1fr 40px;align-items:center;gap:12px;width:100%;min-height:68px;padding:10px 6px;border:0;border-bottom:1px solid #1E2023;background:transparent;color:#F2F3F3;text-align:left}
.kevs-r .n{font:700 26px/1 'Space Mono';letter-spacing:-.02em}
.kevs-r .nm{font:800 17px/1.15 'KEVS W';font-stretch:105%;text-transform:uppercase}
.kevs-r .o{display:block;font:700 10px/1 'Space Mono';letter-spacing:.16em;color:#979C9F;margin-top:6px}
.kevs-r .c{width:32px;height:32px;border-radius:9px;border:1.5px solid #3A3D40;display:flex;align-items:center;justify-content:center;color:transparent;font-weight:700}
.kevs-r.ok .c{border-color:#3EC6B0;color:#3EC6B0}.kevs-r.ok .n,.kevs-r.ok .nm{opacity:.55}
.kevs-r.sel{background:rgba(255,255,255,.06)}
.kevs-r:active{background:rgba(255,255,255,.08)}
.kevs-mt{padding:30px 6px;font:700 11px/1.8 'Space Mono';letter-spacing:.18em;color:#6F7377;text-align:center}
.kevs-rt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;min-height:0;border-radius:26px;border:1px solid rgba(255,255,255,.07);background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.01));padding:26px;position:relative;overflow:hidden}
.kevs-pill{display:inline-flex;align-items:center;gap:10px;border-radius:99px;padding:11px 18px;font:700 13px/1 'Space Mono';letter-spacing:.18em;border:1.5px solid #3A3D40;color:#C9CCCE}
.kevs-pill.v{border-color:#3EC6B0;color:#3EC6B0}.kevs-pill.x{border-color:#FF4200;color:#FF4200}
.kevs-bib{position:relative;width:min(560px,92%);aspect-ratio:21/15;border-radius:14px;background:#0A0A0A;box-shadow:0 30px 70px rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.06);display:grid;grid-template-rows:23% 1fr 25%;overflow:hidden;transform-origin:50% 60%}
.kevs-bib.in{animation:kevsIn .55s cubic-bezier(.2,.9,.25,1.15)}
@keyframes kevsIn{0%{opacity:0;transform:perspective(900px) rotateX(18deg) translateY(30px) scale(.92)}100%{opacity:1;transform:none}}
.kevs-bib .t{display:flex;align-items:center;justify-content:center;font:800 clamp(22px,3.4vw,42px)/1 'KEVS W';font-stretch:122%;color:#F2F3F3;letter-spacing:.01em}
.kevs-bib .h{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:linear-gradient(115deg,#f6c9e6 0%,#cfd8ff 18%,#c8f2ef 34%,#f5f1c6 50%,#f3d1f0 66%,#c9e3ff 82%,#d7f7e6 100%);background-size:220% 100%;animation:kevsHolo 7s linear infinite}
.kevs-bib .h:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.35) 0 2px,transparent 2px 46px);mix-blend-mode:soft-light}
.kevs-bib .h:after{content:'';position:absolute;top:0;bottom:0;width:30%;left:-40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);animation:kevsSh 3.2s ease-in-out infinite}
@keyframes kevsHolo{0%{background-position:0 0}100%{background-position:220% 0}}
@keyframes kevsSh{0%{left:-40%}60%,100%{left:120%}}
.kevs-bib .nn{position:relative;z-index:1;font:700 clamp(70px,11vw,150px)/1 'Space Mono';letter-spacing:-.04em;color:#0B0B0C}
.kevs-bib .b{display:flex;align-items:center;justify-content:space-between;padding:0 5% 2.5%}
.kevs-bib .dt{font:400 clamp(7px,.75vw,10px)/1.7 'Space Mono';letter-spacing:.12em;color:#D9DBDD}.kevs-bib .dt i{font-style:normal;color:#6F7377;display:inline-block;width:4.2em}
.kevs-bib .lg{display:flex;align-items:center;gap:10px}.kevs-bib .lg img{height:clamp(14px,2vw,26px)}.kevs-bib .lg img+img{height:clamp(20px,2.8vw,36px)}.kevs-bib .lg span{color:#979C9F;font-size:12px}
.kevs-bib .ps{position:absolute;width:9%;height:3%;border-radius:9px;background:linear-gradient(180deg,#eee,#9aa);opacity:.75}
.kevs-bib.idle .h{filter:grayscale(1) brightness(.55);animation:none}.kevs-bib.idle .nn{color:#2b2d30}
.kevs-bib.blank .nn{color:transparent;-webkit-text-stroke:2px #0B0B0C}
.kevs-st{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:3;pointer-events:none}
.kevs-st span{border:5px solid #3EC6B0;color:#3EC6B0;background:rgba(10,10,10,.88);border-radius:14px;padding:14px 22px;font:800 clamp(22px,2.8vw,34px)/1 'KEVS W';font-stretch:118%;letter-spacing:.02em;transform:rotate(-8deg);animation:kevsStamp .45s cubic-bezier(.2,1.4,.3,1) both}
.kevs-st.x span{border-color:#FF4200;color:#FF4200}
@keyframes kevsStamp{0%{opacity:0;transform:rotate(-8deg) scale(2.2)}100%{opacity:1;transform:rotate(-8deg) scale(1)}}
.kevs-nm{color:#FFFFFF;font:800 clamp(30px,4vw,52px)/1.02 'KEVS W';font-stretch:112%;text-align:center;text-transform:uppercase;letter-spacing:-.005em;max-width:94%}
.kevs-sb{font:700 13px/1.6 'Space Mono';letter-spacing:.18em;color:#979C9F;text-align:center;text-transform:uppercase}
.kevs-ac{display:grid;grid-template-columns:1fr auto;gap:12px;width:min(560px,92%)}
.kevs .kevs-go{height:88px;border-radius:20px;border:0;background:linear-gradient(180deg,#FFF,#DFE2E5 45%,#B8BCC0);color:#0B0B0C;font:800 24px/1 'KEVS W';font-stretch:118%;letter-spacing:.02em;box-shadow:0 14px 34px rgba(0,0,0,.45)}
.kevs .kevs-go:active{transform:scale(.98)}
.kevs .kevs-2{height:88px;min-width:150px;border-radius:20px;border:1.5px solid #3A3D40;background:transparent;color:#F2F3F3;font:700 13px/1 'Space Mono';letter-spacing:.16em;padding:0 18px}
.kevs-ac.one{grid-template-columns:1fr 1fr}
.kevs-nt{font:700 12px/1.6 'Space Mono';letter-spacing:.14em;color:#FF4200;text-align:center}
.kevs-ok{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 45%,rgba(62,198,176,.28),transparent 60%);opacity:0}
.kevs-ok.on{animation:kevsFl .9s ease-out}
.kevs-ok.x.on{background:radial-gradient(circle at 50% 45%,rgba(255,66,0,.25),transparent 60%)}
@keyframes kevsFl{0%{opacity:1}100%{opacity:0}}
@media (orientation:portrait),(max-width:900px){
  .kevs-hd{gap:12px;padding-left:18px;padding-right:18px}.kevs-hd .tt{display:none}
  .kevs-ev{font-size:11px;padding:8px 12px}.kevs-ct .kevs-pb{display:none}.kevs-ct span{letter-spacing:.12em}
  .kevs-bd{grid-template-columns:1fr;grid-template-rows:auto 1fr;padding:16px 18px calc(16px + env(safe-area-inset-bottom,0px));gap:16px}
  .kevs-l{grid-template-columns:44% 1fr;grid-template-rows:auto auto 1fr;gap:12px;height:31vh}
  .kevs-cam{grid-row:1/4;max-height:none;height:100%;aspect-ratio:auto}
  .kevs-fx button{height:44px;font-size:10px;letter-spacing:.08em}
  .kevs .kevs-r{min-height:56px;grid-template-columns:72px 1fr 34px}.kevs-r .n{font-size:20px}.kevs-r .nm{font-size:15px}
}
`
  function estilos() { if ($('kevsCss')) return; var s = document.createElement('style'); s.id = 'kevsCss'; s.textContent = css; document.head.appendChild(s) }

  /* ── sonido corto (sin archivos) ── */
  var AC = null
  function bip(ok) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)()
      var tones = ok ? [[880, 0], [1320, .09]] : [[330, 0], [250, .14]]
      tones.forEach(function (t) { var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = t[0]; g.gain.setValueAtTime(.0001, AC.currentTime + t[1]); g.gain.exponentialRampToValueAtTime(.25, AC.currentTime + t[1] + .015); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + t[1] + .13); o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + t[1]); o.stop(AC.currentTime + t[1] + .15) })
    } catch (_) {}
    try { navigator.vibrate && navigator.vibrate(ok ? 50 : [60, 60, 60]) } catch (_) {}
  }
  function flash(ok) { var f = $('kevsFl'); if (!f) return; f.className = 'kevs-ok' + (ok ? '' : ' x'); void f.offsetWidth; f.className += ' on' }

  /* ── datos ── */
  async function cargar(silencioso) {
    var r = await cli().rpc('club_actividad_inscritos', { p_id: S.ev })
    if (r.error) { if (!silencioso) aviso('No se pudo cargar: ' + r.error.message); return }
    var sel = S.sel; S.L = r.data || []
    if (sel) S.sel = S.L.find(function (x) { return x.numero === sel.numero }) || sel
    pintarCt(); pintarLs(); if (!silencioso) pintarRt()
  }
  function aviso(m) { try { toast(m) } catch (_) { alert(m) } }
  function filtrados() {
    var q = norm(S.q)
    return S.L.filter(function (x) {
      if (S.f === 'pend' && x.retirada_at) return false
      if (S.f === 'ok' && !x.retirada_at) return false
      if (!q) return true
      return norm(x.nombre).includes(q) || norm(x.rut).includes(q) || norm(x.telefono).includes(q) || norm(x.codigo).includes(q) || String(x.numero).includes(q.replace(/^0+/, ''))
    })
  }

  /* ── pintura ── */
  function abrir() {
    estilos(); cerrar(true)
    var r = document.createElement('div'); r.id = 'kevs'; r.className = 'kevs'
    r.innerHTML = '<header class="kevs-hd"><img src="/img/brand/logotipo-koach.png" alt="KOACH"><span class="tt">EVENTOS</span>' +
      '<span class="kevs-ev"><i></i>' + esc(S.cfg.titulo) + ' · ' + esc(S.cfg.fecha) + '</span>' +
      '<div class="kevs-ct" id="kevsCt"></div>' +
      '<button class="kevs-ib" onclick="KEVS.actualizar()" aria-label="Actualizar">↻</button><button class="kevs-ib" onclick="KEVS.cerrar()">✕ SALIR</button></header>' +
      '<main class="kevs-bd"><section class="kevs-l" id="kevsL">' +
      '<div class="kevs-cam" id="kevsCam"><video id="kevsVid" playsinline muted></video><div class="ret"><b></b><b></b><b></b><b></b></div><div class="ln"></div><div class="lb" id="kevsCamLb">CÁMARA</div>' +
      '<div class="of" id="kevsOf"><button onclick="KEVS.camara()">ESCANEAR QR</button><small>APUNTA AL QR DE LA ENTRADA</small></div></div>' +
      '<input class="kevs-q" id="kevsQ" placeholder="BUSCAR NOMBRE · RUT · N°" autocomplete="off" autocapitalize="characters" oninput="KEVS.buscar(this.value)" onkeydown="if(event.key===\'Enter\')KEVS.enter(this.value)">' +
      '<div class="kevs-fx" id="kevsFx"></div><div class="kevs-ls" id="kevsLs"></div></section>' +
      '<section class="kevs-rt" id="kevsRt"></section><div class="kevs-ok" id="kevsFl"></div></main>'
    document.body.appendChild(r); document.documentElement.style.overflow = 'hidden'
    pintarCt(); pintarFx(); pintarLs(); pintarRt()
    cargar()
    S.t = setInterval(function () { if (document.visibilityState === 'visible') cargar(true) }, 15000)
  }
  function cerrar(silencioso) {
    pararCam(); clearInterval(S.t); S.t = null
    var r = $('kevs'); if (r) r.remove(); document.documentElement.style.overflow = ''
  }
  function pintarCt() {
    var el = $('kevsCt'); if (!el) return
    var T = S.L.length, E = S.L.filter(function (x) { return x.retirada_at }).length
    el.innerHTML = '<div class="k"><b>' + E + ' <small>/ ' + T + '</small></b><span>PECHERAS ENTREGADAS</span></div><div class="kevs-pb"><i style="width:' + (T ? Math.round(E / T * 100) : 0) + '%"></i></div>'
    pintarFx()
  }
  function pintarFx() {
    var el = $('kevsFx'); if (!el) return
    var E = S.L.filter(function (x) { return x.retirada_at }).length
    el.innerHTML = [['pend', 'PENDIENTES ' + (S.L.length - E)], ['ok', 'ENTREGADAS ' + E], ['todos', 'TODOS']].map(function (t) { return '<button class="' + (S.f === t[0] ? 'on' : '') + '" onclick="KEVS.filtro(\'' + t[0] + '\')">' + t[1] + '</button>' }).join('')
  }
  function origen(x) { return x.origen === 'INVITADO' ? 'INVITADO' + (x.invitado_de ? ' DE ' + x.invitado_de.toUpperCase() : '') : x.origen === 'WEB' ? 'INSCRITO WEB' : 'SOCIO KOACH' }
  function pintarLs() {
    var el = $('kevsLs'); if (!el) return
    var V = filtrados()
    if (!S.L.length) { el.innerHTML = '<div class="kevs-mt">CARGANDO INSCRITOS…</div>'; return }
    if (!V.length) { el.innerHTML = '<div class="kevs-mt">' + (S.q ? 'SIN RESULTADOS PARA "' + esc(S.q.toUpperCase()) + '"' : S.f === 'pend' ? 'TODAS LAS PECHERAS ENTREGADAS' : 'SIN REGISTROS') + '</div>'; return }
    el.innerHTML = V.slice(0, 80).map(function (x) {
      return '<button class="kevs-r' + (x.retirada_at ? ' ok' : '') + (S.sel && S.sel.numero === x.numero ? ' sel' : '') + '" onclick="KEVS.ver(' + x.numero + ')"><span class="n">' + num(x.numero) + '</span><span><span class="nm">' + esc(x.nombre) + '</span><span class="o">' + esc(origen(x)) + (x.retirada_at ? ' · ' + hora(x.retirada_at) : '') + '</span></span><span class="c">✓</span></button>'
    }).join('')
  }
  function bib(n, clase, sello) {
    var c = S.cfg, d = c.dorsal
    return '<div class="kevs-bib ' + (clase || '') + '" id="kevsBib"><span class="ps" style="left:3%;top:2.5%"></span><span class="ps" style="right:3%;top:2.5%"></span><span class="ps" style="left:3%;bottom:2.5%"></span><span class="ps" style="right:3%;bottom:2.5%"></span>' +
      '<div class="t">' + esc(c.titulo) + '</div><div class="h"><span class="nn">' + n + '</span></div>' +
      '<div class="b"><div class="dt"><i>DATE</i>' + esc(d.date) + '<br><i>LOC</i>' + esc(d.loc) + '<br><i>DIST</i>' + esc(d.dist) + '</div><div class="lg"><img src="' + c.logos[0] + '" alt=""><span>×</span><img src="' + c.logos[1] + '" alt=""></div></div>' +
      (sello ? '<div class="kevs-st' + (sello.x ? ' x' : '') + '"><span>' + sello.t + '</span></div>' : '') + '</div>'
  }
  function pintarRt(anim) {
    var el = $('kevsRt'); if (!el) return
    var x = S.sel
    if (S.noEnc) {
      el.innerHTML = '<span class="kevs-pill x">✕ ENTRADA NO ENCONTRADA</span>' + bib('????', 'idle in') +
        '<div class="kevs-nm">NO ESTÁ EN LA LISTA</div><div class="kevs-sb">BUSCA POR NOMBRE O RUT · O REVISA QUE SEA DE ' + esc(S.cfg.titulo) + '</div>' +
        '<div class="kevs-ac one"><button class="kevs-2" onclick="KEVS.siguiente()">ESCANEAR OTRO</button><button class="kevs-2" onclick="document.getElementById(\'kevsQ\').focus()">BUSCAR</button></div>'
      return
    }
    if (!x) {
      el.innerHTML = '<span class="kevs-pill">ESPERANDO ENTRADA</span>' + bib('----', 'idle') +
        '<div class="kevs-nm" style="color:#6F7377">ESCANEA O BUSCA</div><div class="kevs-sb">LA FICHA DEL CORREDOR APARECE AQUÍ</div>'
      return
    }
    var ya = !!x.retirada_at, imp = S.cfg.impresa(x.numero)
    el.innerHTML = (ya ? '<span class="kevs-pill x">● PECHERA YA ENTREGADA · ' + hora(x.retirada_at) + '</span>' : '<span class="kevs-pill v">✓ ENTRADA VÁLIDA</span>') +
      bib(num(x.numero), (anim ? 'in ' : '') + (imp ? '' : 'blank'), ya ? { t: S.ok ? 'ENTREGADA ✓' : 'YA ENTREGADA', x: !S.ok } : null) +
      '<div class="kevs-nm">' + esc(x.nombre) + '</div><div class="kevs-sb">' + esc(origen(x)) + (x.rut ? ' · ' + esc(x.rut) : '') + '</div>' +
      (imp ? '' : '<div class="kevs-nt">SIN PECHERA IMPRESA · ENTREGA UNA EN BLANCO Y ESCRIBE ' + num(x.numero) + '</div>') +
      (ya
        ? '<div class="kevs-ac one"><button class="kevs-go" onclick="KEVS.siguiente()">SIGUIENTE →</button><button class="kevs-2" onclick="KEVS.deshacer(' + x.numero + ')">DESHACER</button></div>'
        : '<div class="kevs-ac"><button class="kevs-go" onclick="KEVS.entregar(' + x.numero + ')">ENTREGAR PECHERA ✓</button><button class="kevs-2" onclick="KEVS.siguiente()">CANCELAR</button></div>')
  }

  /* ── cámara ── */
  function libJsQR() { return window.jsQR ? Promise.resolve() : new Promise(function (ok) { var sc = document.createElement('script'); sc.src = '/vendor/jsQR-1.4.0.js'; sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc) }) }
  async function camara() {
    try { S.st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }) }
    catch (e) { aviso('Da permiso de cámara al navegador para escanear. Mientras, busca por nombre o N°.'); return }
    var v = $('kevsVid'); if (!v) { pararCam(); return }
    v.srcObject = S.st; try { await v.play() } catch (_) {}
    $('kevsOf').style.display = 'none'; $('kevsCam').classList.add('on'); $('kevsCamLb').textContent = 'ESCANEANDO'
    if (!S.det && 'BarcodeDetector' in window) { try { S.det = new BarcodeDetector({ formats: ['qr_code'] }) } catch (_) { S.det = null } }
    await libJsQR()
    S.cv = S.cv || document.createElement('canvas'); S.scan = true
    var last = 0, turno = 0
    function conJsQR() {
      if (!window.jsQR) return null
      var w = v.videoWidth, h = v.videoHeight; if (!w || !h) return null
      var lado = Math.min(w, h) * (turno % 2 ? 1 : .7), sx = (w - lado) / 2, sy = (h - lado) / 2, out = Math.min(720, lado)
      S.cv.width = out; S.cv.height = out
      var c = S.cv.getContext('2d', { willReadFrequently: true }); c.drawImage(v, sx, sy, lado, lado, 0, 0, out, out)
      var d = c.getImageData(0, 0, out, out); var q = jsQR(d.data, out, out, { inversionAttempts: 'attemptBoth' })
      return q ? (q.data || String.fromCharCode.apply(null, q.binaryData || [])) : null
    }
    async function tick(t) {
      if (!S.st) return
      S.raf = requestAnimationFrame(tick)
      if (S.pausa || S.ocup || t - last < 120 || v.readyState < 2) return; last = t; S.ocup = true; turno++
      var txt = null
      try {
        if (S.det && turno % 3 === 0) { var r = await S.det.detect(v); if (r && r[0]) txt = r[0].rawValue }
        if (!txt) txt = conJsQR()
      } catch (_) {}
      S.ocup = false
      if (txt && !(txt === S.ultimo && t - S.ultT < 3000)) { S.ultimo = txt; S.ultT = t; leido(txt) }
    }
    S.raf = requestAnimationFrame(tick)
  }
  function pararCam() { if (S.st) { S.st.getTracks().forEach(function (t) { t.stop() }); S.st = null } cancelAnimationFrame(S.raf); S.scan = false }
  function pausar(p) { S.pausa = p; var lb = $('kevsCamLb'), cam = $('kevsCam'); if (!lb || !S.st) return; lb.textContent = p ? 'EN PAUSA · VALIDA LA ENTRADA' : 'ESCANEANDO'; cam.classList.toggle('on', !p) }
  function leido(txt) {
    var m = String(txt).toUpperCase().match(/(\d{1,4})[^0-9A-Z]+([0-9A-Z]{3,})\s*$/)
    var x = m && S.L.find(function (e) { return e.numero === +m[1] && String(e.codigo).toUpperCase() === m[2] })
    S.ok = false
    if (!x) { S.sel = null; S.noEnc = true; bip(false); flash(false); pausar(true); pintarRt(); return }
    abrirFicha(x)
  }
  function abrirFicha(x) {
    S.noEnc = false; S.ok = false; S.sel = x
    var ya = !!x.retirada_at; bip(!ya); flash(!ya); pausar(true)
    pintarRt(true); pintarLs()
  }

  /* ── acciones ── */
  async function entregar(n) {
    var x = S.L.find(function (e) { return e.numero === n }); if (!x || x.retirada_at) return
    x.retirada_at = new Date().toISOString(); S.ok = true
    pintarRt(); pintarCt(); pintarLs(); bip(true); flash(true)
    var r = await cli().rpc('club_actividad_retirar', { p_id: S.ev, p_numero: n, p_retirada: true })
    if (r.error) { x.retirada_at = null; S.ok = false; pintarRt(); pintarCt(); pintarLs(); aviso('No se guardó la entrega: ' + r.error.message); return }
    setTimeout(function () { if (S.sel && S.sel.numero === n && S.ok) siguiente() }, 1600)
  }
  async function deshacer(n) {
    var x = S.L.find(function (e) { return e.numero === n }); if (!x || !x.retirada_at) return
    if (!confirm('¿Deshacer la entrega de la pechera ' + num(n) + '?')) return
    var prev = x.retirada_at; x.retirada_at = null; S.ok = false
    pintarRt(); pintarCt(); pintarLs()
    var r = await cli().rpc('club_actividad_retirar', { p_id: S.ev, p_numero: n, p_retirada: false })
    if (r.error) { x.retirada_at = prev; pintarRt(); pintarCt(); pintarLs(); aviso('No se pudo deshacer: ' + r.error.message) }
  }
  function siguiente() {
    S.sel = null; S.noEnc = false; S.ok = false; S.q = ''
    var q = $('kevsQ'); if (q) q.value = ''
    pintarRt(); pintarLs(); pausar(false)
    var l = $('kevsL'); if (l) l.classList.remove('lst')
  }

  async function iniciar() {
    var ev = 'the-last-run'
    try { var r = await cli().from('club_actividades').select('id,fecha,activo').eq('activo', true).order('fecha', { ascending: true }); var hoy = Date.now() - 864e5; var pr = (r.data || []).find(function (a) { return EV[a.id] && new Date(a.fecha).getTime() > hoy }); if (pr) ev = pr.id } catch (_) {}
    S.ev = ev; S.cfg = EV[ev]; S.L = []; S.sel = null; S.noEnc = false; S.f = 'pend'; S.q = ''
    abrir()
  }

  window.KEVS = {
    abrir: iniciar, cerrar: function () { cerrar() }, camara: camara, actualizar: function () { cargar() },
    filtro: function (f) { S.f = f; pintarFx(); pintarLs() },
    buscar: function (v) { S.q = v; var l = $('kevsL'); if (l) l.classList.toggle('lst', !!v); pintarLs() },
    enter: function (v) {
      if (/LAST RUN|N.\s*\d{4}/.test(String(v).toUpperCase())) { leido(v); $('kevsQ').value = ''; S.q = ''; pintarLs(); return }
      var V = filtrados(); if (V.length === 1) { abrirFicha(V[0]); $('kevsQ').blur() }
    },
    ver: function (n) { var x = S.L.find(function (e) { return e.numero === n }); if (x) { abrirFicha(x); var l = $('kevsL'); if (l) l.classList.remove('lst') } },
    entregar: entregar, deshacer: deshacer, siguiente: siguiente
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('kevs')) { if (S.sel || S.noEnc) siguiente(); else cerrar() } })
})()
