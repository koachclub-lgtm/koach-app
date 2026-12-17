/* ═══ c400 · SHOP (dentro de NUTRICIÓN) · beta solo para las cuentas en shop_beta ═══
   Catálogo, ficha, carrito, pedido y Mis compras. El pago con Flow se conecta en el paso siguiente:
   por ahora el pedido queda creado como "pendiente de pago" con su código de retiro.
   Datos: RPC shop_beta_activo · shop_catalogo · shop_crear_pedido · shop_mis_pedidos (security definer). */
(function(){
  'use strict'
  const SH = { beta:false, cat:[], filtro:'TODO', carro:[], pedidos:[], tabPed:'pend', cargado:false }
  const KEY = 'k_shop_carro'
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]))
  const pesos = n => '$' + Math.round(+n||0).toLocaleString('es-CL')
  const snd = k => { try{ kAudioUnlock(); KSFX.play(k||'menu', 0, .6) }catch(_){} }
  const ICO = {
    bag:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    rec:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    club:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5L12 4l9 6.5V20H3z"/><path d="M9.5 20v-5.5h5V20"/></svg>'
  }
  function leerCarro(){ try{ SH.carro = JSON.parse(localStorage.getItem(KEY)||'[]').filter(x => x && x.id && x.cantidad>0) }catch(_){ SH.carro=[] } }
  function guardarCarro(){ try{ localStorage.setItem(KEY, JSON.stringify(SH.carro)) }catch(_){} }
  const prod = id => SH.cat.find(p => p.id===id)
  function carroValido(){ return SH.carro.filter(x => prod(x.id)) }
  function nCarro(){ return carroValido().reduce((a,x) => a + x.cantidad, 0) }
  function totalCarro(){ return carroValido().reduce((a,x) => a + x.cantidad * (prod(x.id).precio||0), 0) }

  function css(){
    if (document.getElementById('kshCss')) return
    const st = document.createElement('style'); st.id = 'kshCss'
    st.textContent = `
.kshPop{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .25s}
.kshPop.on{opacity:1}
.kshPop__c{width:100%;max-width:520px;margin:0 10px calc(10px + env(safe-area-inset-bottom));background:#121212;border:1px solid #434649;border-radius:22px;padding:20px 18px 16px;transform:translateY(24px);transition:transform .3s cubic-bezier(.2,.8,.2,1);color:#fff}
.kshPop.on .kshPop__c{transform:none}
.kshPop__k{font:700 10px/1.2 'Space Mono',monospace;letter-spacing:.16em;color:#979C9F;text-transform:uppercase}
.kshPop__t{margin:10px 0 0;font:800 26px/1.05 'Archivo',system-ui,sans-serif;letter-spacing:-.01em;color:#fff}
.kshPop__t span{display:block;font-weight:300;color:#979C9F}
.kshPop__p{margin:12px 0 0;font:400 14px/1.45 system-ui,sans-serif;color:#D4D5D7}
.kshPop__r{display:flex;gap:8px;margin:14px 0 0}
.kshPop__r button{flex:1;aspect-ratio:1;border:0;padding:0;border-radius:14px;background:linear-gradient(160deg,#FAFAFA 0%,#D7DADD 100%);display:flex;align-items:center;justify-content:center;cursor:pointer}
.kshPop__r img{width:84%;height:84%;object-fit:contain;mix-blend-mode:multiply;pointer-events:none}
.kshPop__go{margin:14px 0 0;width:100%;height:52px;border:0;border-radius:14px;background:#E3E3E3;color:#121212;display:flex;align-items:center;justify-content:space-between;padding:0 16px;font:700 11px/1 'Space Mono',monospace;letter-spacing:.14em;cursor:pointer}
.kshPop__go svg{width:20px;height:20px;stroke:#121212;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.kshPop__no{display:block;margin:6px auto 0;border:0;background:none;padding:12px 16px;font:700 10px/1 'Space Mono',monospace;letter-spacing:.16em;color:#6F7377;cursor:pointer}
.kshHm{margin:0 0 var(--k2-s4,14px)}
.kshHm__h{display:flex;justify-content:space-between;align-items:center;margin:0 4px 10px;font:700 10px/1.2 'Space Mono',monospace;letter-spacing:.16em;color:#434649;text-transform:uppercase}
.kshHm__h button{border:0;background:none;padding:6px 0;font:inherit;letter-spacing:inherit;color:#111;text-transform:inherit}
.kshHm__r{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding:2px 2px 6px;scrollbar-width:none;overscroll-behavior-x:contain}
.kshHm__r::-webkit-scrollbar{display:none}
.kshHm__r>*{flex:0 0 118px;height:118px;scroll-snap-align:start;border:0;border-radius:18px;padding:0;overflow:hidden;cursor:pointer}
.kshHm__p{background:linear-gradient(160deg,#FAFAFA 0%,#D7DADD 100%);display:flex;align-items:center;justify-content:center}
.kshHm__p img{width:86%;height:86%;object-fit:contain;mix-blend-mode:multiply;pointer-events:none}
.kshHm__v{background:#111;color:#fff;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:14px;font:700 10px/1.3 'Space Mono',monospace;letter-spacing:.16em;text-align:left}
.kshHm__v svg{width:22px;height:22px;stroke:#fff;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#nuShop{padding-bottom:150px}
.ksh__hd{margin:6px 2px 14px}
.ksh__hr{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ksh__hr+.ksh__hr{margin-top:6px}
.ksh__lk{border:0;background:none;padding:6px 0;display:flex;align-items:center;gap:6px;font:700 9px var(--font-mono);letter-spacing:.12em;color:#121212;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.ksh__lk svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7}
.ksh__t{font:900 40px/.86 var(--font-display);font-stretch:120%;letter-spacing:-.01em;color:#121212}
.ksh__s{font:300 16px/1.1 var(--font-display);font-stretch:112%;color:#5E6266;white-space:nowrap}
.ksh__acts{display:flex;gap:6px;flex-shrink:0}
.ksh__btn{height:40px;border-radius:12px;border:1px solid #121212;background:transparent;color:#121212;display:flex;align-items:center;gap:6px;padding:0 10px;font:700 9px var(--font-mono);letter-spacing:.12em;cursor:pointer}
.ksh__btn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7}
.ksh__btn--k{background:#121212;color:#E3E3E3}
.ksh__f{display:flex;gap:6px;overflow-x:auto;margin:0 -2px 14px;padding:0 2px;scrollbar-width:none}
.ksh__f::-webkit-scrollbar{display:none}
.ksh__f button{flex-shrink:0;height:32px;padding:0 12px;border-radius:999px;border:1px solid rgba(18,18,18,.3);background:transparent;color:#121212;font:700 9.5px var(--font-mono);letter-spacing:.1em;cursor:pointer}
.ksh__f button[aria-pressed="true"]{background:#121212;color:#E3E3E3;border-color:#121212}
.ksh__hero{position:relative;height:214px;border-radius:22px;overflow:hidden;background:linear-gradient(150deg,#FAFAFA 0%,#D9DCDF 55%,#AEB3B8 100%);margin-bottom:12px;cursor:pointer}
.ksh__hero img{position:absolute;right:6px;top:14px;height:190px;object-fit:contain}
.ksh__hc{position:absolute;left:18px;top:18px;bottom:18px;width:52%;display:flex;flex-direction:column}
.ksh__k{font:700 8px var(--font-mono);letter-spacing:.16em;color:#5E6266;text-transform:uppercase}
.ksh__hn{font:900 25px/.92 var(--font-display);font-stretch:118%;color:#121212;margin-top:8px;text-transform:uppercase}
.ksh__hd2{font:700 8px var(--font-mono);letter-spacing:.1em;color:#434649;margin-top:6px}
.ksh__hp{margin-top:auto;display:flex;align-items:center;gap:10px}
.ksh__pr{font:900 26px var(--font-display);font-stretch:108%;color:#121212}
.ksh__add{width:38px;height:38px;border-radius:11px;border:0;background:#121212;color:#E3E3E3;font:300 21px/1 var(--font-display);cursor:pointer;display:flex;align-items:center;justify-content:center}
.ksh__g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.ksh__c{border-radius:18px;background:#ECECEC;overflow:hidden;display:flex;flex-direction:column}
.ksh__ci{position:relative;height:150px;background:linear-gradient(160deg,#FAFAFA 0%,#D7DADD 100%);display:flex;align-items:center;justify-content:center;cursor:pointer}
.ksh__ci img{max-height:124px;max-width:80%;object-fit:contain}
.ksh__18{position:absolute;left:10px;top:10px;font:700 7.5px var(--font-mono);letter-spacing:.08em;color:#FF4200;border:1px solid #FF4200;border-radius:999px;padding:2px 6px}
.ksh__cb{padding:10px 12px 12px;display:flex;flex-direction:column;gap:4px;flex:1}
.ksh__cn{font:800 13px/1.05 var(--font-display);font-stretch:112%;color:#121212;min-height:28px;text-transform:uppercase}
.ksh__cd{font:700 8px var(--font-mono);letter-spacing:.06em;color:#434649}
.ksh__cf{display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:8px}
.ksh__cf .ksh__pr{font-size:19px}
.ksh__cf .ksh__add{width:34px;height:34px;border-radius:10px;font-size:19px}
.ksh__bar{position:fixed;left:14px;right:14px;bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:79;height:58px;border-radius:16px;background:#121212;color:#E3E3E3;display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 16px;border:0;cursor:pointer;max-width:480px;margin:0 auto;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.ksh__bar[hidden]{display:none}
.ksh__bar small{display:block;font:700 8px var(--font-mono);letter-spacing:.14em;color:#979C9F;text-align:left}
.ksh__bar b{display:block;font:900 20px var(--font-display);font-stretch:108%;text-align:left}
.ksh__bar span.v{height:42px;border-radius:11px;background:#E3E3E3;color:#121212;display:flex;align-items:center;padding:0 16px;font:700 10px var(--font-mono);letter-spacing:.14em}
.ksh__ov{position:fixed;inset:0;z-index:120;background:#D3D5D7;overflow-y:auto;-webkit-overflow-scrolling:touch;color:#121212}
.ksh__ov[hidden]{display:none}
.ksh__top{position:sticky;top:0;z-index:6;pointer-events:none;display:flex;align-items:center;justify-content:space-between;padding:calc(14px + env(safe-area-inset-top,0px)) 20px 0}
.ksh__top img{height:15px;filter:brightness(0)}
.ksh__top>*{pointer-events:auto}
.ksh__ib{width:42px;height:42px;border-radius:12px;border:1px solid rgba(18,18,18,.25);background:rgba(232,234,236,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;cursor:pointer;color:#121212}
.ksh__ib svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8}
.ksh__ib--k{background:#121212;border-color:#121212;color:#E3E3E3;width:auto;padding:0 11px;gap:7px;font:700 12px var(--font-mono)}
.ksh__ph{position:relative;height:310px;background:linear-gradient(160deg,#FAFAFA 0%,#D9DCDF 55%,#A9AEB3 100%);margin-top:-56px;padding-top:56px;display:flex;align-items:center;justify-content:center}
.ksh__ph img{max-height:230px;max-width:70%;object-fit:contain}
.ksh__body{padding:18px 20px 170px}
.ksh__row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ksh__stk{display:flex;align-items:center;gap:5px;font:700 8px var(--font-mono);letter-spacing:.12em;border:1px solid #121212;border-radius:999px;padding:3px 8px}
.ksh__stk i{width:6px;height:6px;border-radius:3px;background:#121212}
.ksh__h1{font:900 32px/.92 var(--font-display);font-stretch:118%;margin:10px 0 0;text-transform:uppercase}
.ksh__prow{display:flex;align-items:baseline;gap:12px;margin-top:8px}
.ksh__pr--f{font-size:26px;font-stretch:118%;letter-spacing:-.01em}
.ksh__ov.is-s .ksh__top img{opacity:0}
.ksh__top img{transition:opacity .2s}
.ksh__var{display:flex;gap:6px;flex-wrap:wrap}
.ksh__var button{height:28px;padding:0 10px;border-radius:999px;border:1px solid rgba(18,18,18,.35);background:transparent;color:#121212;font:700 9px var(--font-mono);letter-spacing:.1em;cursor:pointer}
.ksh__var button[aria-pressed="true"]{background:#121212;color:#E3E3E3;border-color:#121212}
.ksh__club{margin-top:14px;background:#121212;color:#E3E3E3;border-radius:14px;padding:12px 14px;display:flex;align-items:center;gap:12px}
.ksh__club svg{width:22px;height:22px;fill:none;stroke:#C9CDD3;stroke-width:1.6;flex-shrink:0}
.ksh__club b{display:block;font:700 10px var(--font-mono);letter-spacing:.12em}
.ksh__club small{display:block;font:700 8px var(--font-mono);letter-spacing:.1em;color:#979C9F;margin-top:2px}
.ksh__gan{margin-top:20px;font:900 22px/1 var(--font-display);font-stretch:118%;letter-spacing:-.005em;text-transform:uppercase;color:#121212}
.ksh__p{margin:16px 0 0;font:400 14px/1.5 var(--font-display);color:#2A2C2E}
.ksh__lab{margin-top:18px;display:flex;justify-content:space-between;font:700 9px var(--font-mono);letter-spacing:.14em;color:#5E6266}
.ksh__pills{margin-top:8px;display:flex;gap:6px;flex-wrap:wrap}
.ksh__pills span{border:1px solid rgba(18,18,18,.35);border-radius:999px;padding:5px 10px;font:700 9px var(--font-mono);letter-spacing:.1em}
.ksh__ben div{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(18,18,18,.12);font:400 13px var(--font-display)}
.ksh__ben div b{font-weight:900}
.ksh__tab{margin-top:8px;background:#ECECEC;border-radius:14px;padding:4px 14px;font:400 11px var(--font-mono)}
.ksh__tab div{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid rgba(18,18,18,.1)}
.ksh__tab div:last-child{border-bottom:0}
.ksh__al{margin-top:6px;font:700 8px var(--font-mono);letter-spacing:.1em;color:#5E6266}
.ksh__plan{width:100%;margin-top:18px;min-height:58px;border-radius:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;cursor:pointer;text-align:left;background:transparent;color:#121212;border:1px solid #121212}
.ksh__plan[aria-pressed="true"]{background:#121212;color:#C9CDD3;border-color:#121212}
.ksh__plan b{display:block;font:700 10px var(--font-mono);letter-spacing:.12em}
.ksh__plan small{display:block;font:700 8px var(--font-mono);letter-spacing:.1em;opacity:.75;margin-top:3px}
.ksh__foot{position:fixed;left:0;right:0;bottom:0;z-index:121;background:#121212;border-radius:22px 22px 0 0;padding:14px 20px calc(20px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px}
.ksh__qty{display:flex;align-items:center;border:1px solid #6F7377;border-radius:12px;height:50px;color:#E3E3E3}
.ksh__qty button{width:42px;height:50px;background:none;border:0;color:#E3E3E3;font:300 20px var(--font-display);cursor:pointer}
.ksh__qty span{min-width:22px;text-align:center;font:700 15px var(--font-mono)}
.ksh__cta{flex:1;height:52px;border-radius:14px;border:0;background:#E3E3E3;color:#121212;display:flex;align-items:center;justify-content:space-between;padding:0 16px;cursor:pointer;font:700 11px var(--font-mono);letter-spacing:.12em}
.ksh__cta b{font:900 17px var(--font-display);letter-spacing:0}
.ksh__cta--c{justify-content:center}
.ksh__cta:disabled{opacity:.5}
.ksh__tt{font:900 36px/.86 var(--font-display);font-stretch:120%;margin:18px 20px 0}
.ksh__ts{font:300 17px var(--font-display);font-stretch:112%;color:#5E6266;margin:5px 20px 0}
.ksh__it{margin:0 0 10px;background:#ECECEC;border-radius:18px;padding:12px;display:flex;gap:12px;align-items:center}
.ksh__it .im{width:80px;height:80px;border-radius:12px;background:linear-gradient(135deg,#F2F2F2,#A9AEB2);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.ksh__it .im img{max-width:70px;max-height:70px;object-fit:contain}
.ksh__it .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.ksh__it .nm{font:900 14px/1 var(--font-display);font-stretch:112%;text-transform:uppercase}
.ksh__it .sm{font:700 8px var(--font-mono);letter-spacing:.1em;color:#5E6266}
.ksh__it .ft{display:flex;align-items:center;justify-content:space-between;margin-top:4px}
.ksh__it .q{display:flex;align-items:center;border:1px solid rgba(18,18,18,.35);border-radius:10px;height:34px}
.ksh__it .q button{width:34px;height:34px;background:none;border:0;font:300 17px var(--font-display);cursor:pointer;color:#121212}
.ksh__it .q span{min-width:18px;text-align:center;font:700 13px var(--font-mono)}
.ksh__sum{position:fixed;left:0;right:0;bottom:0;z-index:121;background:#121212;color:#E3E3E3;border-radius:22px 22px 0 0;padding:18px 20px calc(22px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px}
.ksh__sum .r{display:flex;justify-content:space-between;align-items:baseline;font:700 10px var(--font-mono);letter-spacing:.12em;color:#979C9F}
.ksh__sum .r b{font:900 26px var(--font-display);color:#E3E3E3;letter-spacing:0}
.ksh__sum hr{border:0;height:1px;background:#434649;margin:0}
.ksh__sum .ksh__cta{flex:none}
.ksh__sum .n{text-align:center;font:700 8px var(--font-mono);letter-spacing:.14em;color:#979C9F}
.ksh__seg{display:flex;gap:4px;margin:16px 20px 0;padding:4px;border-radius:12px;background:rgba(18,18,18,.08)}
.ksh__seg button{flex:1;height:34px;border:0;border-radius:9px;background:transparent;color:#5E6266;font:700 10px var(--font-mono);letter-spacing:.12em;cursor:pointer}
.ksh__seg button[aria-pressed="true"]{background:#121212;color:#E3E3E3}
.ksh__ped{margin:14px 20px 0;background:#121212;color:#E3E3E3;border-radius:20px;padding:18px}
.ksh__ped .hd{display:flex;justify-content:space-between;align-items:center;font:700 9px var(--font-mono);letter-spacing:.14em;color:#979C9F}
.ksh__ped .st{font:700 8px var(--font-mono);letter-spacing:.12em;color:#C9CDD3;border:1px solid #C9CDD3;border-radius:999px;padding:3px 8px}
.ksh__ped .cod{font:900 34px var(--font-display);font-stretch:115%;letter-spacing:.02em;margin-top:14px}
.ksh__ped .ln{display:flex;justify-content:space-between;padding:5px 0;font:400 11px var(--font-mono)}
.ksh__ped .ls{margin-top:12px;border-top:1px solid #434649;padding-top:8px}
.ksh__ped .tot{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid #434649;margin-top:6px;padding-top:8px;font:700 9px var(--font-mono);letter-spacing:.14em;color:#979C9F}
.ksh__ped .tot b{font:900 20px var(--font-display);color:#E3E3E3;letter-spacing:0}
.ksh__ped--ok{background:#ECECEC;color:#121212}
.ksh__ped--ok .hd{color:#5E6266}.ksh__ped--ok .st{color:#434649;border-color:rgba(18,18,18,.3)}
.ksh__ped--ok .cod{font-size:16px;margin-top:8px}
.ksh__nota{margin:10px 20px 0;font:700 8px/1.6 var(--font-mono);letter-spacing:.1em;color:#5E6266;text-align:center}
.ksh__vac{margin:40px 20px;text-align:center;font:700 10px/1.7 var(--font-mono);letter-spacing:.12em;color:#5E6266}
`
    document.head.appendChild(st)
  }

  function ov(id){
    let el = document.getElementById(id)
    if (!el){ el = document.createElement('div'); el.id = id; el.className = 'ksh__ov'; el.hidden = true; document.body.appendChild(el) }
    return el
  }
  function cerrarOv(id){ const el = document.getElementById(id); if (el){ el.hidden = true; el.innerHTML = '' } document.documentElement.style.overflow = '' }
  function abrirOv(id, html){ const el = ov(id); el.innerHTML = html; el.hidden = false; el.scrollTop = 0; el.classList.remove('is-s'); el.onscroll = () => el.classList.toggle('is-s', el.scrollTop > 40); document.documentElement.style.overflow = 'hidden'; return el }
  const top = (izq, der) => '<div class="ksh__top">' + izq + '<img src="/img/brand/logotipo-koach.png" alt="KOACH">' + der + '</div>'
  const btnCarro = () => '<button type="button" class="ksh__ib ksh__ib--k" onclick="KSHOP.carro()" aria-label="Carrito, ' + nCarro() + ' productos">' + ICO.bag + nCarro() + '</button>'

  // ── catálogo ──
  function pintar(){
    const el = document.getElementById('nuShop'); if (!el) return
    if (!SH.cargado){ el.innerHTML = '<div class="avLoad" aria-busy="true"><i></i><i></i><i></i></div>'; return }
    const cats = ['TODO'].concat([...new Set(SH.cat.map(p => p.categoria).filter(Boolean))])
    const lista = SH.cat.filter(p => SH.filtro === 'TODO' || p.categoria === SH.filtro)
    const hero = (SH.filtro === 'TODO') ? lista.find(p => p.destacado) : null
    const resto = lista.filter(p => p !== hero)
    let h = '<div class="ksh__hd"><div class="ksh__hr"><div class="ksh__t">SHOP</div>' +
      '<button type="button" class="ksh__btn ksh__btn--k" onclick="KSHOP.carro()" aria-label="Carrito, ' + nCarro() + ' productos">' + ICO.bag + nCarro() + '</button></div>' +
      '<div class="ksh__hr"><div class="ksh__s">NUTRICIÓN DEPORTIVA</div><button type="button" class="ksh__lk" onclick="KSHOP.compras()">' + ICO.rec + 'MIS COMPRAS</button></div></div>'
    h += '<div class="ksh__f" role="group" aria-label="Categorías">' + cats.map(c => '<button type="button" aria-pressed="' + (c === SH.filtro) + '" onclick="KSHOP.filtrar(\'' + esc(c) + '\')">' + esc(c) + '</button>').join('') + '</div>'
    if (hero){
      h += '<div class="ksh__hero" onclick="KSHOP.ficha(\'' + hero.id + '\')"><img src="' + esc(hero.imagen) + '" alt="' + esc(hero.nombre) + '">' +
        '<div class="ksh__hc"><span class="ksh__k">' + esc(hero.categoria) + ' · DESTACADO</span><span class="ksh__hn">' + esc(hero.nombre) + '</span>' +
        '<span class="ksh__hd2">' + esc(hero.dato) + '</span>' +
        '<div class="ksh__hp"><span class="ksh__pr">' + pesos(hero.precio) + '</span><button type="button" class="ksh__add" aria-label="Agregar ' + esc(hero.nombre) + '" onclick="event.stopPropagation();KSHOP.agregar(\'' + hero.id + '\')">+</button></div></div></div>'
    }
    h += '<div class="ksh__g">' + resto.map(p =>
      '<div class="ksh__c"><div class="ksh__ci" onclick="KSHOP.ficha(\'' + p.id + '\')"><img src="' + esc(p.imagen) + '" alt="' + esc(p.nombre) + '" loading="lazy">' + (p.adulto ? '<span class="ksh__18">+18</span>' : '') + '</div>' +
      '<div class="ksh__cb"><span class="ksh__k">' + esc(p.categoria) + '</span><span class="ksh__cn">' + esc(p.nombre) + '</span><span class="ksh__cd">' + esc(p.dato) + '</span>' +
      '<div class="ksh__cf"><span class="ksh__pr">' + pesos(p.precio) + '</span>' + (p.disponible ? '<button type="button" class="ksh__add" aria-label="Agregar ' + esc(p.nombre) + '" onclick="KSHOP.agregar(\'' + p.id + '\')">+</button>' : '<span class="ksh__cd">AGOTADO</span>') + '</div></div></div>').join('') + '</div>'
    el.innerHTML = h
    pintarBarra()
  }
  function pintarBarra(){
    let b = document.getElementById('kshBar')
    if (!b){ b = document.createElement('button'); b.type = 'button'; b.id = 'kshBar'; b.className = 'ksh__bar'; b.onclick = () => carro(); document.body.appendChild(b) }
    const visible = SH.beta && typeof NU !== 'undefined' && NU.pane === 'shop' && document.getElementById('vNutri') && document.getElementById('vNutri').classList.contains('on') && nCarro() > 0
    b.hidden = !visible
    if (visible) b.innerHTML = '<span><small>' + nCarro() + (nCarro() === 1 ? ' PRODUCTO' : ' PRODUCTOS') + ' EN TU CARRITO</small><b>' + pesos(totalCarro()) + '</b></span><span class="v">VER CARRITO</span>'
  }

  function agregar(id, cantidad, variante){
    const p = prod(id); if (!p || !p.disponible) return
    const v = variante || ((p.variantes || [])[0] || {}).nombre || null
    const ex = SH.carro.find(x => x.id === id && (x.variante || null) === v)
    if (ex) ex.cantidad = Math.min(20, ex.cantidad + (cantidad || 1)); else SH.carro.push({ id, variante: v, cantidad: cantidad || 1 })
    guardarCarro(); snd('set'); try{ kHaptic(10) }catch(_){}
    pintar()
  }

  // ── ficha ──
  const F = { id:null, q:1, v:null }
  function ficha(id){
    const p = prod(id); if (!p) return
    F.id = id; F.q = 1; F.v = ((p.variantes || [])[0] || {}).nombre || null
    snd('menu'); pintarFicha()
  }
  function enPlan(id){ try{ return (JSON.parse(localStorage.getItem('k_shop_plan') || '[]')).includes(id) }catch(_){ return false } }
  function togglePlan(){
    let a = []; try{ a = JSON.parse(localStorage.getItem('k_shop_plan') || '[]') }catch(_){}
    a = a.includes(F.id) ? a.filter(x => x !== F.id) : a.concat([F.id])
    try{ localStorage.setItem('k_shop_plan', JSON.stringify(a)) }catch(_){}
    snd('set'); pintarFicha()
  }
  function pintarFicha(){
    const p = prod(F.id); if (!p) return
    const vs = p.variantes || []
    const img = (vs.find(v => v.nombre === F.v) || {}).img || p.imagen
    const plan = enPlan(p.id)
    const h = top('<button type="button" class="ksh__ib" onclick="KSHOP.cerrar()" aria-label="Volver al Shop">' + ICO.back + '</button>', btnCarro()) +
      '<div class="ksh__ph"><img src="' + esc(img) + '" alt="' + esc(p.nombre) + '"></div>' +
      '<div class="ksh__body">' +
      '<div class="ksh__row"><span class="ksh__k">' + esc(p.categoria) + ' · ' + esc(p.marca) + ' · ' + esc(p.formato) + '</span>' +
        (p.disponible ? '<span class="ksh__stk"><i></i>EN STOCK</span>' : '<span class="ksh__stk">AGOTADO</span>') + '</div>' +
      '<h2 class="ksh__h1">' + esc(p.nombre) + '</h2>' +
      '<div class="ksh__prow"><span class="ksh__pr ksh__pr--f">' + pesos(p.precio) + '</span>' + (vs.length === 1 ? '<span class="ksh__k">' + esc(vs[0].nombre) + '</span>' : '') + '</div>' +
      (vs.length > 1 ? '<div class="ksh__var" style="margin-top:12px">' + vs.map(v => '<button type="button" aria-pressed="' + (v.nombre === F.v) + '" onclick="KSHOP.variante(\'' + esc(v.nombre) + '\')">' + esc(v.nombre) + '</button>').join('') + '</div>' : '') +
      (p.gancho ? '<div class="ksh__gan">' + esc(p.gancho) + '</div>' : '') +
      ((p.enfoque || []).length ? '<div class="ksh__pills" style="margin-top:12px">' + p.enfoque.slice(0, 3).map(e => '<span>' + esc(e) + '</span>').join('') + '</div>' : '') +
      '<p class="ksh__p" style="margin-top:14px">' + esc(p.descripcion) + '</p>' +
      ((p.beneficios || []).length ? '<div class="ksh__lab"><span>BENEFICIOS</span></div><div class="ksh__ben">' + p.beneficios.map(b => '<div><b>✓</b>' + esc(b) + '</div>').join('') + '</div>' : '') +
      ((p.tabla || []).length ? '<div class="ksh__lab"><span>TABLA NUTRICIONAL</span><span>POR PORCIÓN</span></div><div class="ksh__tab">' + p.tabla.map(t => '<div><span>' + esc(t.k) + '</span><b>' + esc(t.v) + '</b></div>').join('') + '</div>' : '') +
      (p.alergenos ? '<div class="ksh__al">' + esc(p.alergenos) + '</div>' : '') +
      '<button type="button" class="ksh__plan" aria-pressed="' + plan + '" onclick="KSHOP.plan()"><span><b>' + (plan ? '✓ EN TU PLAN NUTRICIONAL' : 'AÑADIR A MI PLAN NUTRICIONAL') + '</b><small>COMO SUPLEMENTO PARA COMPLEMENTAR TU ALIMENTACIÓN</small></span><span style="font-size:18px">' + (plan ? '' : '+') + '</span></button>' +
      '<div class="ksh__club">' + ICO.club + '<div><b>DISPONIBLE PARA RETIRAR EN EL CLUB</b><small>PAGA EN LA APP · RETIRA EN RECEPCIÓN</small></div></div>' +
      '</div>' +
      '<div class="ksh__foot"><div class="ksh__qty"><button type="button" aria-label="Quitar una unidad" onclick="KSHOP.cant(-1)">−</button><span>' + F.q + '</span><button type="button" aria-label="Agregar una unidad" onclick="KSHOP.cant(1)">+</button></div>' +
      '<button type="button" class="ksh__cta" ' + (p.disponible ? '' : 'disabled') + ' onclick="KSHOP.agregarFicha()"><span>AGREGAR AL CARRITO</span><b>' + pesos(F.q * p.precio) + '</b></button></div>'
    const el = document.getElementById('kshFicha')
    if (el && !el.hidden){ const y = el.scrollTop; el.innerHTML = h; el.scrollTop = y } else abrirOv('kshFicha', h)
  }

  // ── carrito ──
  function carro(){ snd('menu'); cerrarOv('kshFicha'); pintarCarro() }
  function pintarCarro(msg){
    const items = carroValido()
    let h = top('<button type="button" class="ksh__ib" onclick="KSHOP.cerrar()" aria-label="Volver al Shop">' + ICO.back + '</button>', '<span style="width:42px"></span>') +
      '<div class="ksh__tt">CARRITO</div><div class="ksh__ts">TU PEDIDO</div><div style="padding:18px 20px 240px">'
    if (!items.length) h += '<div class="ksh__vac">TU CARRITO ESTÁ VACÍO</div>'
    items.forEach((x, i) => { const p = prod(x.id)
      h += '<div class="ksh__it"><div class="im"><img src="' + esc(((p.variantes || []).find(v => v.nombre === x.variante) || {}).img || p.imagen) + '" alt=""></div><div class="tx">' +
        '<span class="nm">' + esc(p.nombre) + '</span><span class="sm">' + (x.variante ? esc(x.variante) + ' · ' : '') + pesos(p.precio) + ' C/U</span>' +
        '<div class="ft"><div class="q"><button type="button" aria-label="Quitar una unidad" onclick="KSHOP.cantCarro(' + i + ',-1)">−</button><span>' + x.cantidad + '</span><button type="button" aria-label="Agregar una unidad" onclick="KSHOP.cantCarro(' + i + ',1)">+</button></div>' +
        '<b style="font:900 15px var(--font-display)">' + pesos(x.cantidad * p.precio) + '</b></div></div></div>' })
    h += (msg ? '<div class="ksh__nota" style="color:#FF4200">' + esc(msg) + '</div>' : '') + '</div>'
    if (items.length) h += '<div class="ksh__sum"><div class="r"><span>RETIRO</span><span>RECEPCIÓN · SERRANO 489</span></div><hr>' +
      '<div class="r"><span>TOTAL</span><b>' + pesos(totalCarro()) + '</b></div>' +
      '<button type="button" class="ksh__cta ksh__cta--c" id="kshPagar" onclick="KSHOP.pagar()">PAGAR ' + pesos(totalCarro()) + '</button>' +
      '<div class="n">PAGO CON FLOW · CRÉDITO, DÉBITO O PREPAGO</div></div>'
    abrirOv('kshCarro', h)
  }
  function cantCarro(i, d){
    const items = carroValido(), x = items[i]; if (!x) return
    x.cantidad = Math.max(0, Math.min(20, x.cantidad + d))
    SH.carro = items.filter(y => y.cantidad > 0); guardarCarro(); snd('set'); pintarCarro(); pintar()
  }
  async function pagar(){
    const b = document.getElementById('kshPagar'); if (b){ b.disabled = true; b.textContent = 'CREANDO PEDIDO…' }
    const items = carroValido().map(x => ({ id: x.id, cantidad: x.cantidad, variante: x.variante || '' }))
    let ped
    try{
      const { data, error } = await sb.rpc('shop_crear_pedido', { p_items: items }); if (error) throw error
      ped = data
    }catch(e){
      const m = String((e && e.message) || '')
      return pintarCarro(m.includes('sin_stock') ? 'UNO DE LOS PRODUCTOS SE AGOTÓ' : m.includes('solo_adultos') ? 'UN PRODUCTO ES SOLO PARA MAYORES DE 18' : 'NO PUDIMOS CREAR EL PEDIDO. INTÉNTALO DE NUEVO')
    }
    SH.carro = []; guardarCarro(); pintar()
    await cobrar(ped && ped.id)
  }
  /** Lleva al socio a pagar el pedido en Flow; si Flow no responde, el pedido queda en MIS COMPRAS para pagarlo después. */
  async function cobrar(id){
    if (!id) return
    try{ if (typeof toast === 'function') toast('ABRIENDO EL PAGO…') }catch(_){}
    try{
      const d = await flowFn({ pedido_id: id }, 'flow-shop')
      if (d && d.url){ snd('logro'); location.href = d.url; return }
      cerrarOv('kshCarro'); await compras(id)
    }catch(e){
      cerrarOv('kshCarro'); await compras(id)
      try{ toast('NO PUDIMOS ABRIR EL PAGO. REINTENTA DESDE MIS COMPRAS') }catch(_){}
    }
  }
  /** Vuelta desde Flow (?shop=pagado|pendiente|rechazado|desconocido). */
  async function retorno(r){
    try{ await init() }catch(_){}
    await compras(); snd(r === 'pagado' ? 'logro' : 'menu')
    try{ toast(r === 'pagado' ? 'PAGO CONFIRMADO · RETIRA CON TU CÓDIGO' : r === 'pendiente' ? 'TU PAGO AÚN NO SE CONFIRMA' : 'EL PAGO NO SE COMPLETÓ') }catch(_){}
  }

  // ── mis compras ──
  async function compras(nuevo){
    snd('menu'); cerrarOv('kshFicha')
    abrirOv('kshCompras', top('<button type="button" class="ksh__ib" onclick="KSHOP.cerrar()" aria-label="Volver al Shop">' + ICO.back + '</button>', '<span style="width:42px"></span>') + '<div class="avLoad" aria-busy="true" style="margin-top:60px"><i></i><i></i><i></i></div>')
    try{ const { data, error } = await sb.rpc('shop_mis_pedidos'); if (error) throw error; SH.pedidos = data || [] }catch(e){ SH.pedidos = [] }
    SH.tabPed = 'pend'; SH.nuevo = nuevo || null; pintarCompras()
  }
  function pintarCompras(){
    const pend = SH.pedidos.filter(p => !p.retirado), hechos = SH.pedidos.filter(p => p.retirado)
    const f = d => d ? new Date(d).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }).replace('.', '').toUpperCase() : ''
    let h = top('<button type="button" class="ksh__ib" onclick="KSHOP.cerrar()" aria-label="Volver al Shop">' + ICO.back + '</button>', '<span style="width:42px"></span>') +
      '<div class="ksh__tt">MIS COMPRAS</div><div class="ksh__ts">SHOP · NUTRICIÓN</div>' +
      '<div class="ksh__seg"><button type="button" aria-pressed="' + (SH.tabPed === 'pend') + '" onclick="KSHOP.tabPed(\'pend\')">POR RETIRAR (' + pend.length + ')</button><button type="button" aria-pressed="' + (SH.tabPed === 'ok') + '" onclick="KSHOP.tabPed(\'ok\')">RETIRADAS (' + hechos.length + ')</button></div>'
    const lista = SH.tabPed === 'pend' ? pend : hechos
    if (!lista.length) h += '<div class="ksh__vac">' + (SH.tabPed === 'pend' ? 'NO TIENES PEDIDOS POR RETIRAR' : 'AÚN NO HAS RETIRADO PEDIDOS') + '</div>'
    lista.forEach(o => {
      const pagado = !!o.pagado
      const st = o.retirado ? 'RETIRADO ' + f(o.retirado) : pagado ? '✓ PAGADO' : 'PAGO PENDIENTE'
      h += '<div class="ksh__ped' + (o.retirado ? ' ksh__ped--ok' : '') + '"><div class="hd"><span>PEDIDO ' + esc(o.codigo) + ' · ' + f(o.creado) + '</span><span class="st">' + st + '</span></div>' +
        (o.retirado ? '' : pagado ? '<div class="ksh__k" style="margin-top:14px;color:#979C9F">CÓDIGO DE RETIRO</div><div class="cod" style="margin-top:4px">' + esc(o.codigo) + '</div>' : '<button type="button" class="ksh__cta" style="margin-top:14px;width:100%" onclick="KSHOP.cobrar(\'' + o.id + '\')"><span>PAGAR AHORA</span><b>' + pesos(o.total) + '</b></button>') +
        '<div class="ls">' + (o.items || []).map(i => '<div class="ln"><span>' + esc(String(i.nombre).toUpperCase()) + (i.variante ? ' · ' + esc(i.variante) : '') + ' ×' + i.cantidad + '</span><span>' + pesos(i.cantidad * i.precio) + '</span></div>').join('') +
        '<div class="tot"><span>TOTAL</span><b>' + pesos(o.total) + '</b></div></div></div>'
    })
    if (SH.tabPed === 'pend' && pend.length) h += '<div class="ksh__nota">' + (pend.some(p => !p.pagado) ? 'EL CÓDIGO DE RETIRO APARECE CUANDO SE CONFIRMA EL PAGO.<br>' : '') + 'MUESTRA TU CÓDIGO EN RECEPCIÓN PARA RETIRAR</div>'
    h += '<div style="height:60px"></div>'
    const el = document.getElementById('kshCompras'); if (el){ el.innerHTML = h; el.scrollTop = 0 }
  }

  function cerrar(){ snd('menu'); ['kshFicha', 'kshCarro', 'kshCompras'].forEach(cerrarOv); pintar() }

  /* ── HOME: carrusel de productos (solo la imagen, sin precio) bajo TU NUTRICIÓN DEL DÍA · solo cuentas beta ── */
  function homeHTML(){
    if (!SH._init) init().then(ok => { if (ok) pintarHome() }).catch(() => {})
    const ps = (SH.cat || []).filter(p => p && p.imagen).sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0))
    if (!SH.beta || !SH.cargado || !ps.length) return '<section class="kshHm" id="kshHm" hidden></section>'
    const irShop = "tab('vNutri');setTimeout(function(){ nuPane('shop') },120)"
    return '<section class="kshHm" id="kshHm" aria-label="Shop"><div class="kshHm__h"><span>SHOP</span><button type="button" onclick="' + irShop + '">VER SHOP →</button></div>' +
      '<div class="kshHm__r">' + ps.map(p => '<button type="button" class="kshHm__p" onclick="KSHOP.ficha(\'' + p.id + '\')" aria-label="' + esc(p.nombre) + '"><img src="' + esc(p.imagen) + '" alt="" loading="lazy"></button>').join('') +
      '<button type="button" class="kshHm__v" onclick="' + irShop + '"><span>VER<br>SHOP</span>' + ICO.bag + '</button></div></section>'
  }
  /** Pop-up tras terminar el primer bloque: invita a armar el stack. Máx. 1 vez al día; "AHORA NO" lo calla 3 días; una compra pagada lo apaga. */
  async function popupPostBloque(){
    try{
      const L = k => { try{ return localStorage.getItem(k) }catch(_){ return null } }, W = (k, v) => { try{ localStorage.setItem(k, v) }catch(_){} }
      const hoy = new Date().toISOString().slice(0, 10), dias = d => d ? (new Date(hoy) - new Date(d)) / 864e5 : 99
      if (L('k_shop_pop_off') || dias(L('k_shop_pop_ult')) < 1 || dias(L('k_shop_pop_no')) < 3 || document.querySelector('.kshPop')) return
      if (!SH._init) await init()
      if (!SH.beta || !SH.cargado) return
      const pick = (re) => (SH.cat || []).find(p => p && p.imagen && re.test(p.nombre || ''))
      let ps = [pick(/whey/i), pick(/creatina/i), pick(/barra/i)].filter(Boolean)
      ps = ps.filter((p, i) => ps.indexOf(p) === i)
      if (ps.length < 3) (SH.cat || []).filter(p => p && p.imagen && !ps.includes(p)).slice(0, 3 - ps.length).forEach(p => ps.push(p))
      if (!ps.length) return
      try{ const { data } = await sb.rpc('shop_mis_pedidos'); if ((data || []).some(o => o.pagado)){ W('k_shop_pop_off', '1'); return } }catch(_){}
      W('k_shop_pop_ult', hoy); css()
      const el = document.createElement('div'); el.className = 'kshPop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Shop de suplementos')
      el.innerHTML = '<div class="kshPop__c"><div class="kshPop__k">BLOQUE 1 · COMPLETO</div><h2 class="kshPop__t">ARMA TU STACK<span>PARA RENDIR MÁS</span></h2>' +
        '<p class="kshPop__p">Recuerda que para mejorar tu rendimiento entras al Shop y armas tu stack de suplementos para tu nutrición.</p>' +
        '<div class="kshPop__r">' + ps.map(p => '<button type="button" data-id="' + esc(p.id) + '" aria-label="' + esc(p.nombre) + '"><img src="' + esc(p.imagen) + '" alt=""></button>').join('') + '</div>' +
        '<button type="button" class="kshPop__go"><span>VER EL SHOP</span>' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' +
        '<button type="button" class="kshPop__no">AHORA NO</button></div>'
      const cerrar = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 300) }
      el.querySelector('.kshPop__no').onclick = () => { W('k_shop_pop_no', hoy); cerrar() }
      el.onclick = e => { if (e.target === el){ W('k_shop_pop_no', hoy); cerrar() } }
      el.querySelector('.kshPop__go').onclick = () => { cerrar(); snd('menu'); try{ tab('vNutri'); setTimeout(() => nuPane('shop'), 120) }catch(_){} }
      el.querySelectorAll('.kshPop__r button').forEach(b => { b.onclick = () => { cerrar(); try{ tab('vNutri'); setTimeout(() => { nuPane('shop'); ficha(b.dataset.id) }, 150) }catch(_){} } })
      document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); snd('appear')
    }catch(_){}
  }
  function pintarHome(){ const el = document.getElementById('kshHm'); if (el) el.outerHTML = homeHTML() }

  async function init(){
    if (SH._init) return SH.beta; SH._init = true
    css(); leerCarro()
    try{ const { data, error } = await sb.rpc('shop_beta_activo'); if (error) throw error; SH.beta = !!data }catch(_){ SH.beta = false }
    const t = document.getElementById('nuTabShop'); if (t) t.hidden = !SH.beta
    if (!SH.beta) return false
    try{ const { data, error } = await sb.rpc('shop_catalogo'); if (error) throw error; SH.cat = data || [] }catch(e){ console.warn('shop', e && e.message); SH.cat = [] }
    SH.cargado = true
    if (typeof NU !== 'undefined' && NU.pane === 'shop') pintar()
    return true
  }

  window.addEventListener('popstate', () => { if (['kshFicha', 'kshCarro', 'kshCompras'].some(id => { const e = document.getElementById(id); return e && !e.hidden })) cerrar() })
  document.addEventListener('click', () => setTimeout(pintarBarra, 0), true)

  window.KSHOP = {
    init, homeHTML, pintarHome, popupPostBloque, pintar, pintarBarra, ficha, agregar, carro, compras, cerrar, pagar, cobrar, retorno, cantCarro,
    filtrar: c => { SH.filtro = c; snd('menu'); pintar() },
    variante: v => { F.v = v; snd('menu'); pintarFicha() },
    cant: d => { F.q = Math.max(1, Math.min(20, F.q + d)); pintarFicha() },
    agregarFicha: () => { agregar(F.id, F.q, F.v); cerrarOv('kshFicha'); pintar() },
    plan: togglePlan,
    tabPed: t => { SH.tabPed = t; snd('menu'); pintarCompras() },
    get beta(){ return SH.beta }
  }
})()
