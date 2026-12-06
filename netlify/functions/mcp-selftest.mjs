// -----------------------------------------------------------------------------
// mcp-selftest.mjs — teste de produção do MCP público (GET /api/mcp-selftest).
//
// Protegido por MCP_SELFTEST_TOKEN (?token=…). Chama o próprio servidor MCP
// pelo caminho real (JSON-RPC) e devolve um relatório:
//   1. initialize + tools/list
//   2. comparar_seguro_viagem com uma viagem de exemplo (cotação real HelloSafe)
//   3. um pedido de cotação de teste (habitação), consulta do estado pelo
//      código + email, e apagamento do pedido de teste no fim
// O pedido de teste é gravado com teste = true e apagado logo a seguir; o lead
// no CRM e o email à equipa são saltados para não sujar o CRM.
// -----------------------------------------------------------------------------

import { timingSafeEqual } from "node:crypto";
import mcp from "./mcp.mjs";

export const config = { path: "/api/mcp-selftest" };

const json = (data, status = 200) =>
  new Response(JSON.stringify(data, null, 2), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

function tokenOk(given) {
  const expected = process.env.MCP_SELFTEST_TOKEN || "";
  if (!expected || !given) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function rpc(method, params, id) {
  const res = await mcp(
    new Request("https://adlerrochefort.com/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "adler-selftest", "X-Mcp-Selftest": process.env.MCP_SELFTEST_TOKEN || "" },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    })
  );
  return res.json();
}

const call = async (name, args, id) => {
  const r = await rpc("tools/call", { name, arguments: args }, id);
  const text = r.result?.content?.[0]?.text ?? "";
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = undefined;
  }
  return { isError: !!r.result?.isError, text, parsed, structured: r.result?.structuredContent };
};

async function deleteTestRequest(codigo) {
  const base = `${process.env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1`;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const res = await fetch(`${base}/quote_requests?codigo=eq.${encodeURIComponent(codigo)}&origem=eq.mcp&teste=eq.true`, {
    method: "DELETE",
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "return=minimal" },
  });
  return res.ok;
}

export default async (req) => {
  const url = new URL(req.url);
  if (!tokenOk(url.searchParams.get("token"))) return json({ error: "unauthorized" }, 401);
  const report = { at: new Date().toISOString(), steps: {} };
  const started = Date.now();

  // 1. handshake
  const init = await rpc("initialize", { protocolVersion: "2025-06-18", clientInfo: { name: "adler-selftest" } }, 1);
  const list = await rpc("tools/list", {}, 2);
  report.steps.handshake = { ok: !!init.result?.serverInfo, tools: list.result?.tools?.length ?? 0 };

  // 2. seguro de viagem (cotação real)
  const start = new Date(Date.now() + 45 * 864e5).toISOString().slice(0, 10);
  const end = new Date(Date.now() + 59 * 864e5).toISOString().slice(0, 10);
  const t0 = Date.now();
  const travel = await call("comparar_seguro_viagem", { residence_country: "PT", destination_countries: ["JP"], start_date: start, end_date: end, traveller_ages: [40, 38], language: "pt", max_offers: 3 }, 3);
  report.steps.travel = travel.isError
    ? { ok: false, error: travel.text.slice(0, 300) }
    : {
        ok: true,
        mode: travel.structured?.mode,
        offers_total: travel.structured?.offers_total,
        sample: (travel.structured?.offers ?? []).map((o) => `${o.insurer} · ${o.name}: ${o.price?.amount} ${o.price?.currency}`),
        ms: Date.now() - t0,
      };
  if (!travel.isError && travel.structured?.offers?.[0]) {
    const det = await call("detalhes_oferta_viagem", { session_id: travel.structured.session_id, offer_id: travel.structured.offers[0].offer_id }, 4);
    report.steps.travel.details_ok = !det.isError;
  }

  // 3. pedido de cotação de teste + estado
  if (url.searchParams.get("pedido") !== "0") {
    const email = "selftest@adlerrochefort.com";
    const q = await call(
      "solicitar_cotacao_habitacao",
      { nome_completo: "Teste Automático", email, consentimento_privacidade: true, pais: "PT", tipo_habitacao: "principal", valor_edificio: 900000, valor_recheio: 200000, observacoes: "Pedido de teste automático — apagado no fim do teste." },
      5
    );
    const codigo = q.parsed?.codigo;
    report.steps.quote_request = q.isError || !codigo ? { ok: false, error: q.text.slice(0, 300) } : { ok: true, codigo, mensagem: q.parsed?.mensagem_para_o_cliente };
    if (codigo) {
      const st = await call("consultar_estado_pedido", { codigo, email, lingua: "pt" }, 6);
      report.steps.status = st.isError ? { ok: false, error: st.text.slice(0, 300) } : { ok: true, estado: st.parsed?.estado, etapa: st.parsed?.etapa, progresso: st.parsed?.progresso };
      const wrong = await call("consultar_estado_pedido", { codigo, email: "outra@pessoa.pt" }, 7);
      report.steps.status_other_email_refused = wrong.isError;
      report.steps.cleanup = { deleted: await deleteTestRequest(codigo) };
    }
  }

  report.ok = Object.values(report.steps).every((s) => typeof s !== "object" || s.ok !== false);
  report.ms = Date.now() - started;
  return json(report);
};
