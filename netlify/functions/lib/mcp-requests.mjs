// -----------------------------------------------------------------------------
// mcp-requests.mjs — pedidos de cotação e estados do servidor MCP público.
//
// Grava em quote_requests (origem = 'mcp', com código, produto, país e
// estado_pedido) e no histórico quote_request_status_history; envia o lead
// para o CRM pelo mesmo intake que os formulários do site usam
// (CRM_LEAD_INTAKE_URL), com submissionId = código do pedido.
//
// As funções puras (sanitize, buildMcpRow, computeAlerts, statusView,
// generateCodigo) são testadas sem rede em mcp-requests.test.mjs.
// -----------------------------------------------------------------------------

import { productInputSchema, STATUS_STEPS, STATUS_LABELS, DELAY_NOTICE } from "./mcp-catalog.mjs";

const PRIVACY_POLICY_VERSION = "2026-12-06"; // igual a quote-requests-sync.mjs
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_STR = 2000;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I

export class RequestError extends Error {}

export function normalizeEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

export function generateCodigo(randomBytes = crypto.getRandomValues(new Uint8Array(6))) {
  let out = "";
  for (const byte of randomBytes) out += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  return `AR-${out}`;
}

export function isCodigo(value) {
  return typeof value === "string" && /^AR-[A-Z0-9]{6}$/.test(value.trim().toUpperCase());
}

/**
 * Mantém só os campos que o schema declara (recursivo). Tudo o resto é
 * descartado — é assim que nenhum campo inesperado (por exemplo, dados de
 * saúde) chega à base de dados. Valores fora de um enum são guardados como
 * texto: nada bloqueia o pedido.
 */
export function sanitize(value, schema) {
  if (value === undefined || value === null || !schema) return undefined;
  switch (schema.type) {
    case "string": {
      if (typeof value === "object") return undefined;
      const str = String(value).trim().slice(0, MAX_STR);
      return str === "" ? undefined : str;
    }
    case "number": {
      if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
      let str = String(value).replace(/[^\d.,-]/g, "");
      // "3.500" / "1.250.000,50" (separador de milhares europeu) vs "3500.5"
      if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(str)) str = str.replace(/\./g, "").replace(",", ".");
      else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(str)) str = str.replace(/,/g, "");
      else str = str.replace(",", ".");
      const num = str === "" ? NaN : Number(str);
      return Number.isFinite(num) ? num : undefined;
    }
    case "boolean": {
      if (typeof value === "boolean") return value;
      const str = String(value).trim().toLowerCase();
      if (["true", "sim", "yes", "si", "sí", "1"].includes(str)) return true;
      if (["false", "nao", "não", "no", "0"].includes(str)) return false;
      return undefined;
    }
    case "array": {
      if (!Array.isArray(value)) return undefined;
      const items = value.slice(0, 50).map((v) => sanitize(v, schema.items)).filter((v) => v !== undefined);
      return items.length ? items : undefined;
    }
    case "object": {
      if (typeof value !== "object" || Array.isArray(value)) return undefined;
      const out = {};
      for (const [key, sub] of Object.entries(schema.properties || {})) {
        const v = sanitize(value[key], sub);
        if (v !== undefined) out[key] = v;
      }
      return Object.keys(out).length ? out : undefined;
    }
    default:
      return undefined;
  }
}

/** Notas internas para o Hugo: respostas fora das regras de aceitação. Nunca bloqueiam. */
export function computeAlerts(product, data) {
  const alerts = [];
  const pais = data.pais;
  const veiculos = data.veiculos || [];
  const maxValor = Math.max(0, ...veiculos.map((v) => v.valor_acordado ?? v.valor ?? 0));

  switch (product.produto) {
    case "habitacao_alto_valor":
      if (pais === "PT" && data.residente_portugal === false) alerts.push("Cliente sem morada de residência em Portugal.");
      break;
    case "automovel_classico":
      if (pais === "PT" && veiculos.some((v) => v.ano != null && v.ano > 2000)) alerts.push("PT: veículo posterior a 2000 (clássicos só até ao ano 2000).");
      if (pais === "PT" && veiculos.some((v) => v.matricula_portuguesa === false)) alerts.push("PT: veículo sem matrícula portuguesa (Innovarisk só aceita matrícula portuguesa).");
      if (pais === "PT" && veiculos.some((v) => (v.km_anuais ?? 0) > 3000)) alerts.push("PT: mais de 3.000 km/ano num veículo.");
      if (pais === "ES" && veiculos.some((v) => v.mais_25_anos === false)) alerts.push("ES: veículo com menos de 25 anos.");
      if (pais === "ES" && veiculos.some((v) => v.valor != null && v.valor < 25000)) alerts.push("ES: veículo abaixo de 25.000 €.");
      break;
    case "automovel_alto_valor":
      if (pais === "ES" && maxValor > 0 && maxValor < 200000) alerts.push("ES: veículo abaixo de 200.000 € (produto Lloyd's via Hispania é a partir de 200.000 €).");
      if (pais === "PT" && maxValor > 0 && maxValor <= 200000 && !data.habitacao) alerts.push("PT: veículo até 200.000 € sem questionário de habitação.");
      break;
    case "joias_relogios":
      if (pais === "PT" && !data.habitacao) alerts.push("PT: joias sem questionário de habitação (obrigatório em Portugal).");
      break;
    case "saude_internacional":
      if (data.pais_origem && data.pais_residencia && data.pais_origem.trim().toLowerCase() === data.pais_residencia.trim().toLowerCase())
        alerts.push("País de origem igual ao país de residência — esclarecer com o cliente.");
      break;
    case "rc_profissional":
      if (data.capital_pretendido != null && data.capital_pretendido < 250000) alerts.push("Capital pretendido abaixo do mínimo de 250.000 €.");
      break;
    case "perda_rendas":
      if (data.renda_mensal != null && data.renda_mensal > 3000) alerts.push("Renda acima do máximo segurável de 3.000 €/mês.");
      if (data.residencia_permanente_inquilino === false) alerts.push("Arrendamento que não é residência permanente do inquilino (excluído).");
      if (data.contrato_em_vigor && data.rendas_em_dia === false) alerts.push("Contrato em vigor com rendas em atraso ou atrasos anteriores.");
      break;
  }
  return alerts;
}

const COMMON_KEYS = ["nome_completo", "email", "telefone", "nif", "data_nascimento"];
const NOT_RISK = new Set(["nome_completo", "email", "telefone", "lingua", "consentimento_privacidade", "pessoas_seguras"]);

/**
 * Constrói a linha de quote_requests para um pedido MCP. Lança RequestError
 * só quando falta o que é indispensável (nome, email válido, consentimento).
 */
export function buildMcpRow(product, rawArgs, { codigo, agente, now = new Date() } = {}) {
  const data = sanitize(rawArgs || {}, productInputSchema(product)) || {};
  const email = normalizeEmail(data.email);
  if (!data.nome_completo) throw new RequestError("Falta o nome completo do cliente.");
  if (!EMAIL_RE.test(email)) throw new RequestError("Falta um email válido do cliente.");
  if (data.consentimento_privacidade !== true)
    throw new RequestError("O cliente tem de aceitar a política de privacidade (consentimento_privacidade = true) antes de submeter.");
  data.email = email;

  const pais = data.pais || (product.countries.length === 1 && product.countries[0] !== "WORLD" ? product.countries[0] : null);
  const lingua = data.lingua || (pais === "ES" ? "es" : "pt");

  const dados_comuns = {};
  for (const k of COMMON_KEYS) if (data[k] !== undefined) dados_comuns[k] = data[k];

  const dados_risco = {};
  for (const [k, v] of Object.entries(data)) if (!NOT_RISK.has(k) && !COMMON_KEYS.includes(k)) dados_risco[k] = v;

  const alerts = computeAlerts(product, { ...data, pais });

  return {
    ramo: product.ramo,
    lingua,
    form_name: `mcp-${product.produto}`,
    dados_comuns,
    dados_risco,
    pessoas_seguras: data.pessoas_seguras ?? null,
    consentimento: { aceite: true, versao_politica: PRIVACY_POLICY_VERSION, canal: "mcp", data: now.toISOString() },
    estado: "novo",
    submission_id: codigo,
    origem: "mcp",
    codigo,
    produto: product.produto,
    pais: pais || data.pais_residencia || null,
    estado_pedido: "recebido",
    estado_atualizado_em: now.toISOString(),
    notas_internas: alerts.length ? alerts.join("\n") : null,
    agente: agente ? String(agente).slice(0, 120) : null,
  };
}

/** Vista do estado para o cliente: etapa, barra de progresso e o que falta. */
export function statusView(row, history = [], lingua) {
  const lang = STATUS_LABELS[lingua] ? lingua : STATUS_LABELS[row.lingua] ? row.lingua : "en";
  const labels = STATUS_LABELS[lang];
  const estado = row.estado_pedido;
  const total = STATUS_STEPS.length;

  if (estado === "encerrado") {
    return {
      codigo: row.codigo,
      estado: labels.encerrado,
      etapa: null,
      barra: null,
      atualizado_em: row.estado_atualizado_em,
    };
  }

  const idx = Math.max(0, STATUS_STEPS.indexOf(estado));
  const barra = STATUS_STEPS.map((step, i) => `${i < idx ? "✓" : i === idx ? "●" : "○"} ${labels[step]}`).join("\n");
  const view = {
    codigo: row.codigo,
    estado: labels[estado] || estado,
    etapa: `${idx + 1}/${total}`,
    progresso: `${"■".repeat(idx + 1)}${"□".repeat(total - idx - 1)}`,
    barra,
    atualizado_em: row.estado_atualizado_em,
    historico: history.map((h) => ({ estado: labels[h.estado] || h.estado, data: h.created_at })),
  };
  if (estado === "pendente_cliente" && row.info_em_falta) view.informacao_em_falta = row.info_em_falta;
  if (estado === "recebido" || estado === "em_analise") view.nota = DELAY_NOTICE[lang] || DELAY_NOTICE.en;
  return view;
}

// ── I/O (Supabase REST + intake do CRM) ────────────────────────────────────

function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase não configurado");
  return { base: `${url.replace(/\/$/, "")}/rest/v1`, key };
}

async function rest(path, { method = "GET", body, prefer } = {}) {
  const { base, key } = supabaseConfig();
  const res = await fetch(`${base}/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`supabase ${method} ${path.split("?")[0]} http_${res.status} ${detail.slice(0, 200)}`);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

/** Pedidos MCP do mesmo email na última hora (limite anti-abuso). */
export async function recentRequestCount(email) {
  const since = new Date(Date.now() - 3600_000).toISOString();
  const rows = await rest(
    `quote_requests?select=id&origem=eq.mcp&created_at=gte.${encodeURIComponent(since)}&dados_comuns->>email=eq.${encodeURIComponent(email)}`
  );
  return Array.isArray(rows) ? rows.length : 0;
}

export async function insertMcpRequest(row) {
  const [saved] = await rest("quote_requests?select=id,codigo", { method: "POST", body: row, prefer: "return=representation" });
  await rest("quote_request_status_history", {
    method: "POST",
    body: { quote_request_id: saved.id, estado: "recebido", actor: "mcp" },
    prefer: "return=minimal",
  });
  return saved;
}

export async function findRequest(codigo, email) {
  const rows = await rest(
    `quote_requests?select=id,codigo,lingua,estado_pedido,estado_atualizado_em,info_em_falta,dados_comuns&origem=eq.mcp&codigo=eq.${encodeURIComponent(codigo)}`
  );
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row || normalizeEmail(row.dados_comuns?.email) !== normalizeEmail(email)) return null;
  return row;
}

export async function findHistory(id) {
  const rows = await rest(`quote_request_status_history?select=estado,created_at&quote_request_id=eq.${id}&order=created_at.asc`);
  return Array.isArray(rows) ? rows : [];
}

/** Lead no CRM (best-effort, nunca lança). */
export async function sendMcpLeadToCrm(product, row) {
  const url = process.env.CRM_LEAD_INTAKE_URL;
  const secret = process.env.CRM_LEAD_INTAKE_SECRET;
  if (!url || !secret) {
    console.log("[mcp] CRM_SYNC_SKIPPED reason=not_configured");
    return;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
      body: JSON.stringify({
        submissionId: row.codigo,
        name: row.dados_comuns.nome_completo,
        email: row.dados_comuns.email,
        phone: row.dados_comuns.telefone,
        formName: row.form_name,
        market: row.pais === "ES" ? "ES" : row.pais === "PT" ? "PT" : row.pais || undefined,
        product: product.crmProduct,
        source: "mcp",
        sourceUrl: "https://adlerrochefort.com/mcp",
        metadata: { language: row.lingua?.toUpperCase(), branchLabel: product.label.pt, channel: "mcp", codigo: row.codigo },
      }),
      signal: controller.signal,
    });
    console.log(`[mcp] CRM_SYNC ${res.ok ? "OK" : `FAILED http_${res.status}`} codigo=${row.codigo}`);
  } catch (err) {
    console.log(`[mcp] CRM_SYNC_FAILED reason=${err?.name === "AbortError" ? "timeout" : "network_error"} codigo=${row.codigo}`);
  } finally {
    clearTimeout(timeout);
  }
}
