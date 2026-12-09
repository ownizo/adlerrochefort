// -----------------------------------------------------------------------------
// mcp.mjs — servidor MCP público da Adler & Rochefort (adlerrochefort.com/mcp).
//
// Streamable HTTP, sem estado, respostas JSON. Sem autenticação: qualquer
// assistente de IA pode entregar um pedido de cotação. A consulta de estado
// exige o código do pedido E o email com que foi feito.
//
// Ferramentas: uma solicitar_cotacao_* por produto (mcp-catalog.mjs),
// consultar_estado_pedido e sobre_adler_rochefort.
// -----------------------------------------------------------------------------

import { timingSafeEqual } from "node:crypto";
import { Resend } from "resend";
import {
  PRODUCTS,
  PRODUCTS_NO_HEALTH,
  ABOUT,
  ABOUT_NO_HEALTH,
  ABOUT_TOOL,
  STATUS_TOOL,
  SERVER_INSTRUCTIONS,
  SERVER_INSTRUCTIONS_NO_HEALTH,
  DELAY_NOTICE,
  productInputSchema,
} from "./lib/mcp-catalog.mjs";
import {
  RequestError,
  buildMcpRow,
  generateCodigo,
  isCodigo,
  normalizeEmail,
  recentRequestCount,
  insertMcpRequest,
  findRequest,
  findHistory,
  statusView,
  sendMcpLeadToCrm,
} from "./lib/mcp-requests.mjs";
import { TRAVEL_TOOLS, TravelInputError, atlasConfigured } from "./lib/mcp-travel.mjs";

// /mcp (e /mcp/chatgpt) sem produtos de saúde, exigência da revisão da app do ChatGPT.
// /mcp/completo mantém o catálogo completo, com saúde.
export const config = { path: ["/mcp", "/api/mcp", "/mcp/chatgpt", "/api/mcp/chatgpt", "/mcp/completo", "/api/mcp/completo"] };

const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const MAX_BODY = 64 * 1024;
const MAX_PER_EMAIL_PER_HOUR = 5;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, MCP-Protocol-Version, Mcp-Session-Id",
};

const travelByName = new Map(TRAVEL_TOOLS.map((t) => [t.name, t]));

function buildTools(products) {
  return [
    ...products.map((p) => ({
      name: p.tool,
      title: `Pedido de cotação — ${p.label.pt}`,
      description: p.description,
      inputSchema: productInputSchema(p),
      annotations: { title: p.label.en, readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    })),
    ...TRAVEL_TOOLS.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations })),
    { ...STATUS_TOOL, annotations: { title: STATUS_TOOL.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
    { ...ABOUT_TOOL, annotations: { title: ABOUT_TOOL.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  ];
}

const VARIANTS = {
  full: {
    productByTool: new Map(PRODUCTS.map((p) => [p.tool, p])),
    tools: buildTools(PRODUCTS),
    about: ABOUT,
    instructions: SERVER_INSTRUCTIONS,
  },
  noHealth: {
    productByTool: new Map(PRODUCTS_NO_HEALTH.map((p) => [p.tool, p])),
    tools: buildTools(PRODUCTS_NO_HEALTH),
    about: ABOUT_NO_HEALTH,
    instructions: SERVER_INSTRUCTIONS_NO_HEALTH,
  },
};

const variantFor = (req) => (new URL(req.url).pathname.replace(/\/+$/, "").endsWith("/completo") ? VARIANTS.full : VARIANTS.noHealth);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS },
  });
}

const text = (value) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] });
const toolError = (message) => ({ ...text(message), isError: true });

async function notifyTeam(product, row, savedId) {
  if (!process.env.RESEND_API_KEY) return;
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const alerts = row.notas_internas ? `<p><strong>Notas:</strong><br>${escapeHtml(row.notas_internas).replace(/\n/g, "<br>")}</p>` : "";
    await resend.emails.send({
      from: "Adler & Rochefort <noreply@adlerrochefort.com>",
      to: ["insurance@adlerrochefort.com"],
      subject: `Novo pedido via IA — ${product.label.pt} — ${row.codigo}`,
      html:
        `<p>Novo pedido de cotação recebido pelo servidor MCP.</p>` +
        `<p><strong>Código:</strong> ${row.codigo}<br><strong>Produto:</strong> ${escapeHtml(product.label.pt)}<br>` +
        `<strong>País:</strong> ${escapeHtml(row.pais || "—")}<br><strong>Cliente:</strong> ${escapeHtml(row.dados_comuns.nome_completo)}<br>` +
        `<strong>Agente:</strong> ${escapeHtml(row.agente || "—")}</p>${alerts}` +
        `<p>Detalhe completo e estado em admin.adlerrochefort.com → Pedidos IA.</p>`,
    });
  } catch (err) {
    console.log(`[mcp] TEAM_EMAIL_FAILED codigo=${row.codigo} id=${savedId} ${err?.message || err}`);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

async function callQuoteTool(product, args, agente, selftest = false) {
  let row;
  try {
    row = buildMcpRow(product, args, { codigo: generateCodigo(), agente });
  } catch (err) {
    if (err instanceof RequestError) return toolError(err.message);
    throw err;
  }

  if (selftest) row = { ...row, teste: true };
  if (!selftest && (await recentRequestCount(row.dados_comuns.email)) >= MAX_PER_EMAIL_PER_HOUR) {
    return toolError("Foram recebidos demasiados pedidos com este email na última hora. Tente novamente mais tarde.");
  }

  let saved;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      saved = await insertMcpRequest(row);
      break;
    } catch (err) {
      // colisão rara de código: gera outro e tenta de novo
      if (attempt < 2 && String(err?.message).includes("http_409")) {
        row = { ...row, codigo: generateCodigo(), submission_id: undefined };
        row.submission_id = row.codigo;
        continue;
      }
      throw err;
    }
  }

  // O teste automático (mcp-selftest.mjs) não cria lead no CRM nem envia email à equipa.
  if (!selftest) await Promise.all([sendMcpLeadToCrm(product, row), notifyTeam(product, row, saved.id)]);

  const lang = DELAY_NOTICE[row.lingua] ? row.lingua : "en";
  return text({
    resultado: "pedido_recebido",
    codigo: row.codigo,
    produto: product.label[lang] || product.label.en,
    mensagem_para_o_cliente: DELAY_NOTICE[lang],
    informacao_para_o_cliente: product.notices,
    como_acompanhar: "The status can be checked at any time with consultar_estado_pedido, using this code and the client's email.",
    ...(product.pages ? { pagina_do_produto: product.pages[row.lingua] || product.pages.en } : {}),
  });
}

async function callStatusTool(args) {
  const codigo = String(args?.codigo ?? "").trim().toUpperCase();
  const email = normalizeEmail(args?.email);
  if (!isCodigo(codigo) || !email) return toolError("Indique o código do pedido (AR-XXXXXX) e o email com que foi feito.");
  const row = await findRequest(codigo, email);
  if (!row) return toolError("Não foi encontrado nenhum pedido com este código e este email.");
  const history = await findHistory(row.id);
  return text(statusView(row, history, args?.lingua));
}

async function handle(msg, ctx) {
  const id = msg?.id ?? null;
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
  if (!msg || typeof msg.method !== "string") return fail(-32600, "Invalid Request");
  if (msg.id === undefined || msg.method.startsWith("notifications/")) return undefined;

  switch (msg.method) {
    case "initialize": {
      const requested = String(msg.params?.protocolVersion ?? "");
      ctx.agent = msg.params?.clientInfo?.name;
      return ok({
        protocolVersion: SUPPORTED_VERSIONS.includes(requested) ? requested : SUPPORTED_VERSIONS[1],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "adler-rochefort", title: "Adler & Rochefort insurance quotes", version: "1.2.0", websiteUrl: "https://adlerrochefort.com" },
        instructions: ctx.v.instructions,
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: ctx.v.tools });
    case "tools/call": {
      const name = String(msg.params?.name ?? "");
      const args = msg.params?.arguments ?? {};
      try {
        if (ctx.v.productByTool.has(name)) return ok(await callQuoteTool(ctx.v.productByTool.get(name), args, ctx.agent, ctx.selftest));
        if (travelByName.has(name)) {
          try {
            const r = await travelByName.get(name).run(args, ctx);
            return ok({ ...text(r.text), ...(r.structured ? { structuredContent: r.structured } : {}), ...(r.isError ? { isError: true } : {}) });
          } catch (err) {
            if (err instanceof TravelInputError) return ok(toolError(err.message));
            throw err;
          }
        }
        if (name === STATUS_TOOL.name) return ok(await callStatusTool(args));
        if (name === ABOUT_TOOL.name) return ok(text(ctx.v.about));
        return fail(-32602, `Unknown tool: ${name}`);
      } catch (err) {
        console.error(`[mcp] tool ${name} failed`, err?.message || err);
        return ok(toolError("Erro interno ao processar o pedido. Tente novamente dentro de alguns minutos."));
      }
    }
    case "resources/list":
      return ok({ resources: [] });
    case "resources/templates/list":
      return ok({ resourceTemplates: [] });
    case "prompts/list":
      return ok({ prompts: [] });
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

function isSelftest(req) {
  const expected = process.env.MCP_SELFTEST_TOKEN || "";
  const given = req.headers.get("x-mcp-selftest") || "";
  if (!expected || !given || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const v = variantFor(req);
  if (req.method === "GET") {
    return json({
      name: "Adler & Rochefort MCP",
      description: "Servidor MCP público para pedidos de cotação de seguros (Portugal e Espanha) e consulta do estado dos pedidos. Use POST (Streamable HTTP, JSON-RPC).",
      tools: v.tools.map((t) => t.name),
      travel_quotes_configured: atlasConfigured(),
    });
  }
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }

  const ctx = { v, agent: req.headers.get("user-agent")?.slice(0, 120), selftest: isSelftest(req) };
  if (Array.isArray(body)) {
    const out = [];
    for (const m of body.slice(0, 20)) {
      const r = await handle(m, ctx);
      if (r !== undefined) out.push(r);
    }
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const res = await handle(body, ctx);
  if (res === undefined) return new Response(null, { status: 202, headers: CORS });
  return json(res);
};
