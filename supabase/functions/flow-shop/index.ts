// KOACH · cobro del SHOP con Flow (pedidos de mm_pedidos, canal 'shop').
// POST {pedido_id} con la sesión del socio → crea (o retoma) el pago en Flow y devuelve {url}.
// POST {pedido_id} sin sesión → solo pedidos de invitado (socio_id null, creados desde el link público tienda.html).
// ?t=confirm  urlConfirmation de Flow (servidor a servidor) · ?t=return  vuelta del cliente (app o tienda pública).
// El estado real SIEMPRE se consulta firmado a Flow y el monto debe coincidir con el pedido.
import { createClient } from "npm:@supabase/supabase-js@2";
import { flow, tokenDe } from "./flow.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const APP = "https://app.koachclub.cl";
const BASE = SB + "/functions/v1/flow-shop";
const PAY = "https://www.flow.cl/app/web/pay.php?token=";
const EMAIL_CLUB = "koachclub@gmail.com";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "POST, GET, OPTIONS" };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// 1 pendiente · 2 pagado · 3 rechazado · 4 anulado
async function statusFlow(token: string) { return await flow("GET", "payment/getStatus", { token }); }

/** Consulta el pago en Flow y, si está pagado y el monto coincide, marca el pedido. */
async function conciliar(token: string): Promise<{ r: string; pid: string; invitado: boolean }> {
  const nada = { r: "desconocido", pid: "", invitado: false };
  if (!token) return nada;
  let st: any; try { st = await statusFlow(token); } catch (_) { return { ...nada, r: "pendiente" }; }
  const code = Number(st?.status) || 0;
  let pid = ""; try { const o = typeof st?.optional === "string" ? JSON.parse(st.optional) : st?.optional; pid = o?.pedido || ""; } catch (_) { /* */ }
  if (!pid) { const { data } = await admin.from("mm_pedidos").select("id").eq("flow_token", token).maybeSingle(); pid = data?.id || ""; }
  if (!pid) return nada;
  const { data: p } = await admin.from("mm_pedidos").select("id,total,estado,canal,socio_id").eq("id", pid).maybeSingle();
  if (!p || p.canal !== "shop") return nada;
  const invitado = !p.socio_id;
  if (code === 2) {
    if (Number(st.amount) !== Number(p.total)) { console.error("flow-shop monto no coincide", pid, st.amount, p.total); return { r: "pendiente", pid, invitado }; }
    if (p.estado === "pendiente_pago") await admin.from("mm_pedidos").update({ estado: "pagado", pagado_at: new Date().toISOString(), medio_pago: "flow" }).eq("id", pid).eq("estado", "pendiente_pago");
    return { r: "pagado", pid, invitado };
  }
  return { r: code === 1 ? "pendiente" : "rechazado", pid, invitado };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const t = new URL(req.url).searchParams.get("t") || "";

  if (t === "confirm") { await conciliar(await tokenDe(req)); return new Response("ok"); }
  if (t === "return") {
    const c = await conciliar(await tokenDe(req));
    // c388 · todo pago vuelve al ticket de compra (socios e invitados); sin pedido, a la app
    const dest = c.pid ? `${APP}/tienda.html?pedido=${c.pid}&r=${c.r}` : `${APP}/app.html?shop=${c.r}`;
    return new Response(null, { status: 303, headers: { Location: dest } });
  }
  if (req.method !== "POST") return out({ error: "método no permitido" }, 405);

  try {
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    // El navegador público manda la clave anónima como Bearer: getUser falla y queda como invitado.
    let user: any = null;
    if (jwt) { try { const { data } = await admin.auth.getUser(jwt); user = data?.user || null; } catch (_) { user = null; } }
    const { pedido_id } = await req.json().catch(() => ({}));
    if (!/^[0-9a-f-]{36}$/i.test(String(pedido_id || ""))) return out({ error: "pedido no válido" }, 400);

    const { data: p } = await admin.from("mm_pedidos").select("id,socio_id,estado,total,codigo_retiro,canal,flow_token,comprador").eq("id", pedido_id).maybeSingle();
    if (!p || p.canal !== "shop") return out({ error: "pedido no encontrado" }, 404);
    const invitado = !p.socio_id;
    if (!invitado && (!user || p.socio_id !== user.id)) return out({ error: user ? "pedido no encontrado" : "sesión no válida" }, user ? 404 : 401);
    if (p.estado === "pagado" || p.estado === "retirado") return out({ estado: "pagado" });
    if (p.estado !== "pendiente_pago") return out({ error: "el pedido no se puede pagar" }, 409);

    const { data: its } = await admin.from("mm_pedido_items").select("cantidad,precio_unit").eq("pedido_id", p.id);
    const monto = (its || []).reduce((s, i) => s + Number(i.cantidad) * Number(i.precio_unit), 0);
    if (!monto || monto !== Number(p.total)) return out({ error: "el total del pedido no coincide" }, 409);

    if (p.flow_token) {   // si ya hay un pago vigente, se retoma el mismo
      const c = await conciliar(p.flow_token);
      if (c.r === "pagado") return out({ estado: "pagado" });
      if (c.r === "pendiente") return out({ url: PAY + p.flow_token });
    }
    const crear = (email: string) => flow("POST", "payment/create", {
      commerceOrder: `SHOP-${p.codigo_retiro}-${Date.now().toString(36)}`.slice(0, 45),
      subject: `KOACH Shop · pedido ${p.codigo_retiro}`.slice(0, 255), currency: "CLP", amount: monto, email,
      urlConfirmation: BASE + "?t=confirm", urlReturn: BASE + "?t=return", paymentMethod: 9,
      optional: JSON.stringify({ pedido: p.id, socio: p.socio_id || "invitado" }),
    });
    const correo = invitado ? (p.comprador?.email || EMAIL_CLUB) : (user.email || EMAIL_CLUB);
    let fr: any;
    try { fr = await crear(correo); }
    catch (e) {   // Flow rechaza correos inexistentes: se reintenta con el correo del club
      if (/email/i.test((e as Error).message)) fr = await crear(EMAIL_CLUB); else throw e;
    }
    if (!fr?.token) throw new Error("Flow no devolvió el pago");
    await admin.from("mm_pedidos").update({ flow_token: fr.token, flow_order: String(fr.flowOrder || "") }).eq("id", p.id);
    return out({ url: (fr.url || "https://www.flow.cl/app/web/pay.php") + "?token=" + fr.token });
  } catch (e) {
    console.error("flow-shop", (e as Error).message);
    return out({ error: "No pudimos conectar con Flow. Inténtalo de nuevo." }, 502);
  }
});
