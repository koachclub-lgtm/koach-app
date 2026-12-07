/* ═══ 1% CLUB · EVENTOS (c370) ═══
   Primer evento con inscripción en la app: THE LAST RUN (social run + bingo + drinks).
   - Ficha tipo ticketera: portada, descripción, cuenta regresiva, el evento, invitado especial, la meta, ruta animada, colaboradores, premios.
   - CONFIRMA TU REGISTRO: los datos salen del perfil (el socio solo confirma) + agrega a tus invitados (nombre y teléfono).
   - TUS ENTRADAS: una entrada por persona con su N° de corredor correlativo (parte en 0101). Se muestra al retirar la pechera.
   Datos: tablas club_actividades / club_actividad_entradas + RPC club_actividad_estado / club_actividad_inscribir (Supabase).
   Nunca se muestra la cantidad de inscritos. */
(function () {
  'use strict'
  var ID = 'the-last-run', A = '/img/eventos/the-last-run/'
  var CFG = {
    colab: ['loggar', 'dominga', 'sesh', 'blackfit', 'marlo', 'pulso', 'fident', 'kimedical', 'serendipia', 'holalola', 'umais', 'neptuno', 'kinaction', 'purevisage', 'biogym', 'movefree', 'tikki', 'sanpalta', 'puya', 'yofit'],
    grande: { kimedical: 1, sanpalta: 1, movefree: 1, umais: 1, dominga: 1, neptuno: 1, yofit: 1 }
  }
  var E = { st: null, vista: 'ficha', inv: [], env: false, t: null, cargando: null, err: '' }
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
.kev{--w:'KOACH Wide','KOACH Display',Arial,sans-serif;--m:'Space Mono','Space Mono Fallback',monospace;color:#F2F3F3;background:#0B0B0C;min-height:100dvh;padding-bottom:calc(120px + env(safe-area-inset-bottom,0px))}
.kev *{box-sizing:border-box}
.kev .h{font:800 22px/1 var(--w);font-stretch:125%;letter-spacing:-.01em;margin:0}
.kev .lab{font:700 10px/1 var(--m);letter-spacing:.28em;color:#979C9F;margin:0 0 14px;display:flex;justify-content:space-between}
.kev .sec{padding:30px 20px 6px}
.kev .card{background:#161718;border:1px solid #2A2C2E;border-radius:16px}
.kev .pill{display:inline-flex;align-items:center;gap:6px;border:1px solid #3A3D40;border-radius:99px;padding:7px 12px;font:700 10px/1 var(--m);letter-spacing:.16em;color:#F2F3F3;background:rgba(0,0,0,.25);text-decoration:none}
.kev .row{display:grid;grid-template-columns:34px 1fr auto;align-items:center;padding:15px 0;border-top:1px solid #232527}
.kev .row:first-child{border-top:0}
.kev .n{font:700 11px var(--m);color:#6F7377}
.kev .t{font:800 15px/1 var(--w);font-stretch:115%;text-transform:uppercase}
.kev .s{font:400 10px/1 var(--m);letter-spacing:.14em;color:#979C9F;text-transform:uppercase}
.kev .holo{background:linear-gradient(115deg,#C9C3E6,#EFC6EA 14%,#EEF0F6 26%,#BFEEE6 38%,#F3EBB8 50%,#D4D0F2 62%,#C6C4F5 70%,#F2C6E2 84%,#CFE9EA)}
.kev .lines{position:absolute;inset:0;background-image:repeating-linear-gradient(115deg,rgba(255,255,255,.4) 0 1px,transparent 1px 26px);border-radius:inherit}
.kev .top{height:54px;display:flex;align-items:center;justify-content:center;position:relative}
.kev .top img{height:15px}
.kev .back{position:absolute;left:10px;top:7px;width:40px;height:40px;border:0;background:none;color:#979C9F;font:400 22px var(--m);cursor:pointer}
.kev .hero{position:relative;height:470px;overflow:hidden}
.kev .hero .bg{position:absolute;inset:0;background:url(${A}hero.jpg) center 32%/cover}
.kev .hero .sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,11,12,.15),rgba(11,11,12,0) 55%,rgba(11,11,12,.75) 88%,#0B0B0C)}
.kev .hero .tx{position:absolute;left:20px;right:20px;bottom:14px}
.kev .hero h1{font:800 40px/.95 var(--w);font-stretch:125%;letter-spacing:-.02em;margin:0}
.kev .hero p{font:400 11px/1 var(--m);letter-spacing:.26em;margin:12px 0 0;color:#D9DBDD}
.kev .desc{font:400 13px/1.6 var(--m);color:#C9CCCE;margin:0}
.kev .cd{border-radius:14px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;padding:14px 18px;
  background:linear-gradient(110deg,#D9DCDF 0%,#F6F7F8 18%,#C9CED3 32%,#E9E4F1 46%,#DFEEEE 56%,#F5F2E6 66%,#C7CBCF 80%,#EEF0F2 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -1px 0 rgba(0,0,0,.25)}
.kev .cd small{font:700 9px/1 var(--m);letter-spacing:.3em;color:#1B1C1E}
.kev .cd div{display:flex;align-items:baseline;gap:10px;color:#111}
.kev .cn{font:800 24px/1 var(--w);font-stretch:110%;letter-spacing:-.01em}.kev .cn em{font:700 9px var(--m);font-style:normal;letter-spacing:.1em;margin-left:2px;color:#4A4D50}
.kev .cta{appearance:none;width:100%;height:58px;border-radius:16px;position:relative;display:flex;align-items:center;justify-content:center;cursor:pointer;
  background:linear-gradient(180deg,#FFF 0%,#DFE2E5 45%,#B8BCC0 100%);box-shadow:inset 0 1px 0 #FFF,inset 0 -2px 0 rgba(0,0,0,.18),0 10px 28px rgba(200,205,210,.18);border:1px solid rgba(255,255,255,.6)}
.kev .cta:before{content:'';position:absolute;inset:4px;border-radius:12px;border:1px solid rgba(0,0,0,.12);pointer-events:none}
.kev .cta span{font:700 14px/1 var(--m);letter-spacing:.32em;color:#0B0B0C}
.kev .cta:disabled{opacity:.55}
.kev .cta.sec2{background:transparent;box-shadow:none;border:1px solid #3A3D40}.kev .cta.sec2 span{color:#F2F3F3}.kev .cta.sec2:before{display:none}
.kev .ig{display:inline-flex;align-items:center;gap:7px;font:700 11px/1 var(--m);letter-spacing:.12em;color:#F2F3F3;border:1px solid #3A3D40;border-radius:99px;padding:9px 13px;text-decoration:none}
.kev .ig i{width:13px;height:13px;border:1.6px solid #F2F3F3;border-radius:4px;position:relative;display:inline-block}
.kev .ig i:after{content:'';position:absolute;left:2.4px;top:2.4px;width:5px;height:5px;border:1.4px solid #F2F3F3;border-radius:50%}
.kev .grid6{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}
.kev .lg{grid-column:span 2;height:62px;display:flex;align-items:center;justify-content:center;border-radius:10px;background:#141516;border:1px solid #222426}
.kev .lg.w{grid-column:span 3}
.kev .lg img{max-width:72%;max-height:48%;object-fit:contain;opacity:.92}
.kev .lg.g img{max-height:78%}
.kev .step{display:grid;grid-template-columns:28px 1fr;gap:10px;padding:12px 0;border-top:1px solid #232527}
.kev .sn{width:24px;height:24px;border-radius:50%;border:1px solid #6F7377;display:flex;align-items:center;justify-content:center;font:700 10px var(--m)}
.kev .map{position:relative;height:250px;overflow:hidden;background:#121314}
.kev .map svg{position:absolute;inset:0}
.kev .map .gd{opacity:0}.kev .map.on .gd{animation:kevF .6s ease-out forwards}
.kev .map .rt{stroke-dasharray:1 2;stroke-dashoffset:1}.kev .map.on .rt{animation:kevD 2.2s cubic-bezier(.65,0,.35,1) .4s forwards}
.kev .map .dt{opacity:0;transform-box:fill-box;transform-origin:center;transform:scale(.3)}.kev .map.on .dt{animation:kevP .35s ease-out forwards}
.kev .map .lb{opacity:0}.kev .map.on .lb{animation:kevF .4s ease-out forwards}
.kev .map .pu{opacity:0;transform-box:fill-box;transform-origin:center}.kev .map.on .pu{animation:kevU 1.6s ease-out 2.7s infinite}
.kev .map .sc{position:absolute;top:0;bottom:0;width:60px;left:-80px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.1),transparent)}.kev .map.on .sc{animation:kevS 1.1s ease-in-out .1s forwards}
@keyframes kevD{to{stroke-dashoffset:0}}@keyframes kevF{to{opacity:1}}
@keyframes kevP{60%{opacity:1;transform:scale(1.3)}to{opacity:1;transform:scale(1)}}
@keyframes kevU{0%{opacity:.8;transform:scale(1)}to{opacity:0;transform:scale(2.6)}}
@keyframes kevS{to{left:420px}}
.kev .fl{font:700 9px/1 var(--m);letter-spacing:.24em;color:#979C9F;margin:22px 0 10px}
.kev .dc{background:#161718;border:1px solid #2A2C2E;border-radius:14px;padding:4px 16px}
.kev .dr{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #232527}
.kev .dr:first-child{border-top:0}
.kev .dk{font:700 9px/1 var(--m);letter-spacing:.22em;color:#979C9F;flex:none}.kev .dv{font:400 13px/1.2 var(--m);color:#F2F3F3;text-align:right;overflow-wrap:anywhere}
.kev .in{width:100%;height:46px;border-radius:12px;background:#0F1011;border:1px solid #2A2C2E;padding:0 14px;font:400 14px var(--m);color:#F2F3F3;outline:none}
.kev .in:focus{border-color:#979C9F}
.kev .gi{position:relative;background:#161718;border:1px solid #2A2C2E;border-radius:14px;padding:12px;margin-bottom:10px;display:grid;gap:8px}
.kev .gi .x{position:absolute;right:6px;top:4px;border:0;background:none;color:#6F7377;font:400 20px var(--m);cursor:pointer;width:34px;height:34px}
.kev .gi .gn{font:700 9px var(--m);letter-spacing:.22em;color:#979C9F;padding-right:34px}
.kev .add{appearance:none;width:100%;height:50px;border-radius:12px;border:1px dashed #4A4D50;background:none;font:700 11px var(--m);letter-spacing:.2em;color:#C9CCCE;cursor:pointer}
.kev .chk{display:flex;gap:12px;align-items:flex-start;margin-top:18px;cursor:pointer}
.kev .chk i{width:20px;height:20px;border-radius:6px;border:1.5px solid #4A4D50;display:flex;align-items:center;justify-content:center;font:700 12px var(--m);color:transparent;flex:none;font-style:normal}
.kev .chk.on i{border-color:#3EC6B0;color:#3EC6B0}
.kev .chk span{font:400 11px/1.6 var(--m);color:#C9CCCE}
.kev .err{font:400 11px/1.5 var(--m);color:#FF4200;margin:12px 0 0}
.kev .tk{position:relative;border-radius:16px;background:#0F1011;border:1px solid #2E3133;overflow:hidden;flex:0 0 100%;scroll-snap-align:center}
.kev .tk .ph{height:330px;background:url(${A}hero.jpg) center 28%/cover;position:relative}
.kev .tk .ph:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,#0F1011)}
.kev .tk .ph .tt{position:absolute;left:16px;bottom:12px;z-index:1}
.kev .tk .tg{position:absolute;right:12px;top:12px;z-index:1;background:rgba(0,0,0,.45)}
.kev .tk .dd{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:16px}
.kev .tk .cut{position:relative;border-top:1.5px dashed #3A3D40;margin:0 14px}
.kev .tk .cut b{position:absolute;top:-11px;width:22px;height:22px;border-radius:50%;background:#0B0B0C;border:1px solid #2E3133}
.kev .tk .nr{position:relative;margin:14px;border-radius:10px;height:92px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;color:#0B0B0C}
.kev .tk .nr small{position:relative;font:700 9px/1.5 var(--m);letter-spacing:.24em}
.kev .tk .nr b{position:relative;font:800 60px/1 var(--w);font-stretch:110%}
.kev .tks{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.kev .tks::-webkit-scrollbar{display:none}
.kev .dots{display:flex;justify-content:center;gap:6px;margin-top:14px}
.kev .dots i{width:6px;height:4px;border-radius:2px;background:#4A4D50}.kev .dots i.on{width:18px;background:#E3E3E3}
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
      try { var r = await cli().rpc('club_actividad_estado', { p_id: ID }); if (!r.error) E.st = r.data } catch (_) {}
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

  /* ── vistas ── */
  function top(back) { return '<div class="top">' + (back ? '<button class="back" type="button" aria-label="Volver" onclick="' + back + '">‹</button>' : '') + '<img src="/img/brand/logotipo-koach.png" alt="KOACH"></div>' }

  function ficha() {
    var e = ev() || {}, ya = inscrito(), ag = E.st && E.st.agotado
    var btn = ya ? '<button class="cta" type="button" onclick="KEVT.ir(\'entradas\')"><span>VER MIS ENTRADAS</span></button>'
      : ag ? '<button class="cta" type="button" disabled><span>CUPOS AGOTADOS</span></button>'
      : '<button class="cta" type="button" onclick="KEVT.ir(\'confirmar\')"><span>REGÍSTRATE</span></button>'
    var d = new Date(e.fecha || Date.now())
    var h = top('KCLUB.detalle(null)') +
      '<div class="hero"><div class="bg"></div><div class="sh"></div><span class="pill" style="position:absolute;left:20px;top:16px">1% CLUB · EVENTO</span>' +
      '<div class="tx"><h1>THE LAST<br>RUN</h1><p>' + esc(e.bajada || '') + '</p></div></div>' +
      '<div style="padding:10px 20px 0"><p class="desc">' + esc(e.descripcion || '') + '</p>' +
      '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap"><span class="pill">DOM ' + String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '</span><span class="pill">' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' HRS</span><span class="pill">3–5 KM</span></div>' +
      '<div class="cd" style="margin-top:22px"><small>FALTAN</small><div id="kevCd"></div></div>' +
      '<div style="margin-top:14px">' + btn + '</div></div>' +
      '<div class="sec"><div class="lab"><span>EL EVENTO</span></div><div class="card" style="padding:4px 16px">' +
      '<div class="row"><span class="n">01</span><div><div class="t">SOCIAL RUN</div><div class="s" style="margin-top:6px">DE KOACH CLUB A 12SESENTA BAR</div></div><span class="s">3–5 KM</span></div>' +
      '<div class="row"><span class="n">02</span><div><div class="t">BINGO</div><div class="s" style="margin-top:6px">PRUEBA TU SUERTE</div></div><span class="s">PREMIOS</span></div>' +
      '<div class="row"><span class="n">03</span><div><div class="t">DRINKS + MÚSICA</div><div class="s" style="margin-top:6px">CERRAMOS EL AÑO JUNTOS</div></div><span class="s">12SESENTA</span></div></div></div>' +
      '<div class="sec"><div class="lab"><span>INVITADO ESPECIAL</span><span>ANIMACIÓN</span></div><div class="card" style="overflow:hidden;position:relative;height:420px">' +
      '<div style="position:absolute;inset:0;background:url(' + A + 'jo.jpg) center 20%/cover"></div><div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(11,11,12,.92))"></div>' +
      '<div style="position:absolute;left:18px;right:18px;bottom:18px"><div class="s" style="color:#D9DBDD">ANIMADOR DEL BINGO</div><div class="h" style="font-size:30px;margin:8px 0 14px">JO GUTIÉRREZ</div>' +
      '<a class="ig" href="https://instagram.com/jogutierrez_" target="_blank" rel="noopener"><i></i>@JOGUTIERREZ_</a></div></div></div>' +
      '<div class="sec"><div class="lab"><span>LA META</span><span>SN MARTÍN 1260</span></div><div class="card" style="overflow:hidden">' +
      '<div style="height:250px;background:url(' + A + 'bar0.jpg) center 30%/cover"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:2px;background:#0B0B0C"><div style="height:140px;background:url(' + A + 'bar1.jpg) center/cover"></div><div style="height:140px;background:url(' + A + 'bar2.jpg) center 30%/cover"></div></div>' +
      '<div style="padding:16px 16px 18px"><img src="' + A + 'logos/1260.png" alt="12Sesenta Bar" style="height:40px"><div class="s" style="margin-top:12px;line-height:1.6">DISEÑO · ARTE · BAR · GASTRONOMÍA<br>AQUÍ TERMINA LA CORRIDA Y EMPIEZA EL BINGO</div>' +
      '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><a class="ig" href="https://instagram.com/12sesentabar" target="_blank" rel="noopener"><i></i>@12SESENTABAR</a><a class="ig" href="https://maps.google.com/?q=San+Mart%C3%ADn+1260,+Concepci%C3%B3n" target="_blank" rel="noopener">CÓMO LLEGAR ↗</a></div></div></div></div>' +
      '<div class="sec"><div class="lab"><span>LA RUTA</span><span>REFERENCIAL</span></div>' + mapa() +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><span class="pill">SALIDA · KOACH</span><span class="pill">META · SN MARTÍN 1260</span></div></div>' +
      '<div class="sec"><div class="lab"><span>COLABORADORES</span><span>' + CFG.colab.length + '</span></div><div class="grid6">' +
      CFG.colab.map(function (k, i) { var w = CFG.colab.length % 3 === 2 && i >= CFG.colab.length - 2; return '<div class="lg' + (CFG.grande[k] ? ' g' : '') + (w ? ' w' : '') + '"><img src="' + A + 'logos/' + k + '.png" alt="" loading="lazy"></div>' }).join('') + '</div></div>' +
      '<div class="sec"><div class="lab"><span>PREMIOS</span></div><div class="card" style="padding:22px 18px;display:flex;align-items:center;justify-content:space-between">' +
      '<div><div class="t" style="font-size:18px">MUY PRONTO</div><div class="s" style="margin-top:8px">REVELAMOS LOS PREMIOS DEL BINGO</div></div>' +
      '<div style="width:46px;height:46px;border-radius:50%;border:1px dashed #6F7377;display:flex;align-items:center;justify-content:center;font:800 18px var(--w);color:#979C9F">?</div></div></div>' +
      '<div class="sec"><div class="lab"><span>TU INSCRIPCIÓN</span></div><div class="card" style="padding:16px">' +
      '<div class="h" style="font-size:17px;line-height:1.15;margin-bottom:4px">' + (ya ? 'YA ESTÁS DENTRO' : 'CONFIRMA TU REGISTRO Y RECIBE TU ENTRADA') + '</div>' +
      '<div class="step"><span class="sn">1</span><div><div class="t" style="font-size:13px">CONFIRMA TUS DATOS</div><div class="s" style="margin-top:5px;line-height:1.5">YA ESTÁN EN TU CUENTA KOACH</div></div></div>' +
      '<div class="step"><span class="sn">2</span><div><div class="t" style="font-size:13px">AGREGA A TUS INVITADOS</div><div class="s" style="margin-top:5px;line-height:1.5">CADA UNO RECIBE SU NÚMERO DE CORREDOR</div></div></div>' +
      '<div class="step"><span class="sn">3</span><div><div class="t" style="font-size:13px">RETIRA TU PECHERA</div><div class="s" style="margin-top:5px;line-height:1.5">CON TU ENTRADA EL DÍA DEL EVENTO</div></div></div>' +
      '<div style="margin-top:12px">' + btn + '</div></div></div>'
    return h
  }

  function mapa() {
    var D = 'M46 60 L46 176 L250 176 Q285 178 300 200 Q312 214 322 200 Q330 186 316 170 L292 150 L292 96 L270 82', g = ''
    for (var x = 10; x < 350; x += 26) g += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="250"/>'
    for (var y = 12; y < 250; y += 24) g += '<line x1="0" y1="' + y + '" x2="350" y2="' + y + '"/>'
    return '<div class="card map" id="kevMap"><svg width="100%" height="250" viewBox="0 0 350 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<defs><filter id="kevGl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>' +
      '<g class="gd" stroke="rgba(255,255,255,.07)">' + g + '</g><rect class="gd" x="0" y="168" width="250" height="16" fill="rgba(255,255,255,.05)"/>' +
      '<path class="rt" pathLength="1" d="' + D + '" fill="none" stroke="#fff" stroke-width="10" opacity=".55" filter="url(#kevGl)" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path class="rt" pathLength="1" d="' + D + '" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle class="dt" style="animation-delay:.35s" cx="46" cy="60" r="7" fill="#0B0B0C" stroke="#fff" stroke-width="2.5"/>' +
      '<circle class="dt" style="animation-delay:1.25s" cx="140" cy="176" r="4.5" fill="#0B0B0C" stroke="#fff" stroke-width="2"/>' +
      '<circle class="dt" style="animation-delay:2s" cx="312" cy="209" r="4.5" fill="#0B0B0C" stroke="#fff" stroke-width="2"/>' +
      '<circle class="pu" cx="270" cy="82" r="10" fill="none" stroke="#fff" stroke-width="1.5"/><circle class="dt" style="animation-delay:2.55s" cx="270" cy="82" r="7" fill="#fff"/>' +
      '<g font-family="Space Mono, monospace" font-size="8" letter-spacing="1.4" fill="#D9DBDD"><text class="lb" style="animation-delay:1.35s" x="140" y="198" text-anchor="middle">PARQUE ECUADOR</text><text class="lb" style="animation-delay:2.1s" x="312" y="230" text-anchor="middle">UDEC</text></g>' +
      '<image class="lb" style="animation-delay:.5s" href="/img/brand/logotipo-koach.png" x="60" y="53" height="12" width="58"/>' +
      '<image class="lb" style="animation-delay:2.7s" href="' + A + 'logos/1260.png" x="196" y="58" height="26" width="70"/></svg><div class="sc"></div></div>'
  }

  function confirmar() {
    var p = (E.st && E.st.perfil) || {}, ya = inscrito()
    var dato = function (k, v) { return '<div class="dr"><span class="dk">' + k + '</span><span class="dv">' + (v ? esc(v) : '<span style="color:#6F7377">—</span>') + '</span></div>' }
    var gs = E.inv.map(function (g, i) {
      return '<div class="gi"><span class="gn">INVITADO ' + (i + 1) + '</span><button class="x" type="button" aria-label="Quitar" onclick="KEVT.quitar(' + i + ')">×</button>' +
        '<input class="in" placeholder="Nombre y apellido" value="' + esc(g.nombre) + '" oninput="KEVT.campo(' + i + ',\'nombre\',this.value)" autocomplete="off">' +
        '<input class="in" placeholder="Teléfono (+56 9…)" inputmode="tel" value="' + esc(g.telefono) + '" oninput="KEVT.campo(' + i + ',\'telefono\',this.value)" autocomplete="off"></div>' }).join('')
    return top('KEVT.ir(\'ficha\')') + '<div style="padding:4px 20px 0">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="pill">ENTRADA GRATIS · SOCIOS + FRIENDS</span><span class="pill" style="border-color:#FF4200;color:#FF4200">CUPOS LIMITADOS</span></div>' +
      '<h2 class="h" style="font-size:26px;line-height:1.05;margin-top:16px">' + (ya ? 'SUMA INVITADOS' : 'CONFIRMA TU REGISTRO') + '</h2>' +
      '<p class="desc" style="margin-top:8px">Y prueba tu suerte este 13 de diciembre 🍀</p>' +
      (ya ? '' : '<div class="fl">CONFIRMA QUE TUS DATOS ESTÉN OK</div><div class="dc">' + dato('NOMBRE', p.nombre) + dato('RUT', p.rut) + dato('TELÉFONO', p.telefono) + dato('CORREO', p.correo) + '</div>') +
      '<div class="fl">AGREGA A TUS INVITADOS</div>' + gs +
      (E.inv.length < 10 ? '<button class="add" type="button" onclick="KEVT.agregar()">+ AGREGAR INVITADO</button>' : '') +
      '<div class="chk' + (E.acepto ? ' on' : '') + '" role="checkbox" aria-checked="' + !!E.acepto + '" tabindex="0" onclick="KEVT.aceptar()"><i>✓</i><span>Participo bajo mi responsabilidad y acepto las condiciones del evento.</span></div>' +
      (E.err ? '<p class="err">' + esc(E.err) + '</p>' : '') +
      '<div style="margin-top:18px;padding-bottom:10px"><button class="cta" type="button" id="kevGo" onclick="KEVT.enviar()"' + (E.env ? ' disabled' : '') + '><span>' + (E.env ? 'CONFIRMANDO…' : ya ? 'AGREGAR A MIS ENTRADAS' : 'CONFIRMAR ASISTENCIA') + '</span></button></div></div>'
  }

  function entradas() {
    var e = ev() || {}, L = mias(), d = new Date(e.fecha || Date.now())
    var f = 'DOM ' + String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    var tks = L.map(function (x, i) {
      return '<div class="tk"><div class="ph"><span class="pill tg">' + (x.invitado ? 'INVITADO' : 'ENTRADA') + ' ' + (i + 1) + '/' + L.length + '</span>' +
        '<div class="tt"><div class="h" style="font-size:26px">THE LAST RUN</div><div class="s" style="margin-top:7px;color:#D9DBDD">SOCIAL RUN + BINGO + DRINKS</div></div></div>' +
        '<div class="dd"><div><div class="dk">NOMBRE</div><div class="t" style="font-size:13px;margin-top:7px;line-height:1.2">' + esc(x.nombre) + '</div></div>' +
        '<div><div class="dk">FECHA</div><div class="t" style="font-size:13px;margin-top:7px">' + f + '</div></div>' +
        '<div><div class="dk">SALIDA</div><div class="t" style="font-size:13px;margin-top:7px">KOACH CLUB</div></div>' +
        '<div><div class="dk">META</div><div class="t" style="font-size:13px;margin-top:7px">12SESENTA BAR</div></div></div>' +
        '<div class="cut"><b style="left:-26px"></b><b style="right:-26px"></b></div>' +
        '<div class="nr holo"><i class="lines"></i><small>N° DE<br>CORREDOR</small><b>' + num(x.numero) + '</b></div></div>' }).join('')
    return top('KEVT.ir(\'ficha\')') + '<div style="padding:4px 20px 0">' +
      '<div class="s" style="color:#3EC6B0">✓ REGISTRO CONFIRMADO</div><h2 class="h" style="font-size:26px;margin-top:10px">TUS ENTRADAS</h2>' +
      '<div class="tks" id="kevTks" style="margin-top:16px">' + tks + '</div>' +
      (L.length > 1 ? '<div class="dots" id="kevDots">' + L.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>' }).join('') + '</div>' : '') +
      '<p class="s" style="text-align:center;margin-top:14px;line-height:1.7">' + (L.length > 1 ? 'DESLIZA PARA VER CADA ENTRADA<br>' : '') + 'RETIRA TU PECHERA EN LA SALIDA</p>' +
      '<div style="margin-top:18px"><button class="cta sec2" type="button" onclick="KEVT.ir(\'confirmar\')"><span>+ SUMAR INVITADOS</span></button></div></div>'
  }

  /* ── montaje ── */
  var V = null
  function pintar() {
    if (!V) return
    var b = V.querySelector('.kev'); if (!b) { V.innerHTML = '<section class="kev"></section>'; b = V.querySelector('.kev') }
    if (!E.st) { b.innerHTML = top('KCLUB.detalle(null)') + '<p class="s" style="text-align:center;margin-top:40px">CARGANDO EVENTO…</p>'; return }
    b.innerHTML = E.vista === 'confirmar' ? confirmar() : E.vista === 'entradas' ? entradas() : ficha()
    if (E.vista === 'ficha') { cuenta(); mapaObs() } else clearInterval(E.t)
    if (E.vista === 'entradas') { var tk = $('kevTks'), ds = $('kevDots'); if (tk && ds) tk.onscroll = function () { var i = Math.round(tk.scrollLeft / tk.clientWidth); [].forEach.call(ds.children, function (d, j) { d.className = j === i ? 'on' : '' }) } }
  }
  function cuenta() {
    clearInterval(E.t)
    var f = new Date((ev() || {}).fecha).getTime()
    var p = function () {
      var el = $('kevCd'); if (!el) { clearInterval(E.t); return }
      var s = Math.max(0, Math.floor((f - Date.now()) / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60
      var z = function (n) { return String(n).padStart(2, '0') }
      el.innerHTML = '<span class="cn">' + z(d) + '<em>D</em></span><span class="cn">' + z(h) + '<em>H</em></span><span class="cn">' + z(m) + '<em>M</em></span><span class="cn">' + z(x) + '<em>S</em></span>'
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
    if (!v.querySelector('.kev')) v.innerHTML = '<section class="kev"></section>'
    pintar(); await cargar(true); pintar()
  }
  function ir(x) {
    if (x === 'confirmar' && !E.inv.length && inscrito()) E.inv = [{ nombre: '', telefono: '' }]
    E.vista = x; E.err = ''; snd('tap', .5); pintar(); try { window.scrollTo(0, 0) } catch (_) {}
  }
  async function enviar() {
    if (E.env) return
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
    cargar: cargar, miniHTML: miniHTML, montar: montar, ir: ir, enviar: enviar, estilos: estilos,
    activo: function () { var e = ev(); return !!(e && e.activo && new Date(e.fecha).getTime() > Date.now() - 6 * 3600e3) },
    agregar: function () { if (E.inv.length < 10) { E.inv.push({ nombre: '', telefono: '' }); E.err = ''; pintar() } },
    quitar: function (i) { E.inv.splice(i, 1); pintar() },
    campo: function (i, k, v) { if (E.inv[i]) E.inv[i][k] = v },
    aceptar: function () { E.acepto = !E.acepto; var c = document.querySelector('.kev .chk'); if (c) { c.classList.toggle('on', E.acepto); c.setAttribute('aria-checked', E.acepto) } },
    _estado: function () { return E }
  }
  estilos()
})()
