import { test } from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS, PRODUCTS_NO_HEALTH, productInputSchema, STATUS_STEPS } from "./mcp-catalog.mjs";
import { buildMcpRow, sanitize, statusView, generateCodigo, isCodigo, RequestError, computeAlerts } from "./mcp-requests.mjs";

const byProduto = (p) => PRODUCTS.find((x) => x.produto === p);
const contact = { nome_completo: "Ana Teste", email: " Ana@Example.com ", consentimento_privacidade: true };

test("catálogo tem 8 produtos com ferramentas únicas e schemas válidos", () => {
  assert.equal(PRODUCTS.length, 8);
  assert.equal(new Set(PRODUCTS.map((p) => p.tool)).size, 8);
  for (const p of PRODUCTS) {
    const schema = productInputSchema(p);
    assert.equal(schema.type, "object");
    for (const r of schema.required) assert.ok(schema.properties[r], `${p.tool}: required ${r} sem propriedade`);
    assert.ok(p.notices.some((n) => /7 business days/.test(n)), p.tool);
    assert.ok(!/\b(nunca|never|pergunta|ask the|faz as)\b/i.test(p.description), `${p.tool}: descrição com instruções ao assistente`);
  }
});

test("nenhum campo de saúde no catálogo", () => {
  const all = JSON.stringify(PRODUCTS.map((p) => Object.keys(productInputSchema(p).properties)));
  for (const bad of ["diagnos", "doenca", "preexist", "medicac", "tratamento", "iban"]) assert.ok(!all.toLowerCase().includes(bad), bad);
});

test("sanitize descarta campos desconhecidos (ex.: dados de saúde)", () => {
  const p = byProduto("saude_internacional");
  const out = sanitize({ ...contact, pais_residencia: "Portugal", doencas_preexistentes: "x", pessoas_seguras: [{ nome_completo: "A", diagnostico: "y" }] }, productInputSchema(p));
  assert.equal(out.doencas_preexistentes, undefined);
  assert.deepEqual(out.pessoas_seguras, [{ nome_completo: "A" }]);
});

test("buildMcpRow exige nome, email válido e consentimento — nada mais", () => {
  const p = byProduto("habitacao_alto_valor");
  assert.throws(() => buildMcpRow(p, { email: "a@b.pt", consentimento_privacidade: true }, { codigo: "AR-AAAAAA" }), RequestError);
  assert.throws(() => buildMcpRow(p, { nome_completo: "A", email: "x", consentimento_privacidade: true }, { codigo: "AR-AAAAAA" }), RequestError);
  assert.throws(() => buildMcpRow(p, { nome_completo: "A", email: "a@b.pt" }, { codigo: "AR-AAAAAA" }), RequestError);
  const row = buildMcpRow(p, { ...contact }, { codigo: "AR-AAAAAA" });
  assert.equal(row.dados_comuns.email, "ana@example.com");
  assert.equal(row.origem, "mcp");
  assert.equal(row.estado_pedido, "recebido");
  assert.equal(row.form_name, "mcp-habitacao_alto_valor");
});

test("respostas fora das regras não bloqueiam e ficam como nota interna", () => {
  const row = buildMcpRow(byProduto("automovel_alto_valor"), { ...contact, pais: "ES", veiculos: [{ marca_modelo: "X", valor_acordado: 150000 }] }, { codigo: "AR-BBBBBB" });
  assert.match(row.notas_internas, /200\.000/);
  const rendas = buildMcpRow(byProduto("perda_rendas"), { ...contact, renda_mensal: "3.500" }, { codigo: "AR-CCCCCC" });
  assert.equal(rendas.pais, "PT");
  assert.match(rendas.notas_internas, /3\.000/);
});

test("estado: barra de progresso, informação em falta e encerrado sem motivo", () => {
  const base = { codigo: "AR-DDDDDD", lingua: "pt", estado_atualizado_em: "2026-12-06T10:00:00Z" };
  const v = statusView({ ...base, estado_pedido: "pendente_cliente", info_em_falta: "Ano de construção" }, []);
  assert.equal(v.etapa, `2/${STATUS_STEPS.length}`);
  assert.equal(v.informacao_em_falta, "Ano de construção");
  assert.match(v.barra, /✓ Pedido recebido/);
  const closed = statusView({ ...base, estado_pedido: "encerrado", info_em_falta: "motivo" }, []);
  assert.equal(closed.barra, null);
  assert.equal(closed.informacao_em_falta, undefined);
});

test("códigos AR-XXXXXX", () => {
  const c = generateCodigo();
  assert.ok(isCodigo(c), c);
  assert.ok(!isCodigo("AR-12"));
});

test("seguro de viagem: validação da viagem e formatação das ofertas", async () => {
  const { buildTrip, formatOffer, TRAVEL_TOOLS, TravelInputError, signV2 } = await import("./mcp-travel.mjs");
  assert.deepEqual(TRAVEL_TOOLS.map((t) => t.name), ["comparar_seguro_viagem", "detalhes_oferta_viagem", "link_compra_seguro_viagem"]);
  const { trip, currency } = buildTrip({ residence_country: "pt", destination_countries: ["jp", "JP"], start_date: "2027-03-03", end_date: "2027-03-17", traveller_ages: [40, 38] });
  assert.equal(trip.countryResidence, "PT");
  assert.deepEqual(trip.arrivalCountries, ["JP"]);
  assert.equal(currency, "EUR");
  assert.equal(trip.intent, "forTourism");
  assert.throws(() => buildTrip({ residence_country: "PT", destination_countries: ["JP"], start_date: "2027-03-17", end_date: "2027-03-03", traveller_ages: [40] }), TravelInputError);
  assert.throws(() => buildTrip({ residence_country: "PT", destination_countries: ["JP"], start_date: "2027-03-03", end_date: "2027-03-17", traveller_ages: [40], cancellation_cover: true }), TravelInputError);
  const o = formatOffer({ id: 7, position: 1, name: "Basic", insurer: { name: "X" }, price: { amount: 50, currency: "EUR" }, guarantees: { medical: { state: "included", value: "1M", franchise: null } } });
  assert.equal(o.offer_id, 7);
  assert.deepEqual(o.cover.medical, { state: "included", value: "1M" });
  assert.match(signV2("s", "1", "POST", "/p", "{}"), /^v2=[0-9a-f]{64}$/);
});

test("clássico PT posterior a 2000 gera alerta sem bloquear", () => {
  const prod = PRODUCTS.find((p) => p.produto === "automovel_classico");
  const a = computeAlerts(prod, { pais: "PT", veiculos: [{ ano: 2003 }] });
  assert.ok(a.some((x) => x.includes("posterior a 2000")));
  assert.equal(computeAlerts(prod, { pais: "PT", veiculos: [{ ano: 2000 }] }).some((x) => x.includes("2000")), false);
  assert.equal(computeAlerts(prod, { pais: "ES", veiculos: [{ ano: 2003 }] }).some((x) => x.includes("2000")), false);
});

test("/mcp público não pede identificadores oficiais, moradas completas nem dados de terceiros", () => {
  const keys = [];
  const walk = (x) => {
    for (const [k, v] of Object.entries(x?.properties || {})) { keys.push(k); walk(v); }
    if (x?.items) walk(x.items);
  };
  assert.equal(PRODUCTS_NO_HEALTH.length, 6);
  for (const p of PRODUCTS_NO_HEALTH) {
    const schema = productInputSchema(p);
    walk(schema);
    for (const r of schema.required) assert.ok(schema.properties[r], r);
    assert.ok(!/\b(NIF|NIE|DNI|NIPC|CIF|VIN|passaporte|passport|licen[cs]e)\b|carta de condução|cédula/i.test(JSON.stringify(schema) + p.description), p.tool);
    assert.ok(!/passport|\bID\b|IBAN|licence/i.test(p.notices.join(" ")), p.tool);
  }
  for (const bad of ["nif", "empresa_nome_nif", "numero_carta", "numero_cedula", "numero_ordem", "numero_quadro_vin", "matricula", "data_nascimento", "nacionalidade", "referencia_catastral"]) assert.ok(!keys.includes(bad), bad);
  assert.ok(!keys.some((k) => k.startsWith("morada")));
});

test("/mcp público descarta um NIF enviado na mesma pelo assistente", () => {
  const p = PRODUCTS_NO_HEALTH.find((x) => x.produto === "automovel_classico");
  const row = buildMcpRow(p, { ...contact, pais: "PT", nif: "123", condutores: [{ idade: 45, numero_carta: "L-1" }], veiculos: [{ ano: 2003 }] }, { codigo: "AR-EEEEEE" });
  assert.equal(row.dados_comuns.nif, undefined);
  assert.deepEqual(row.dados_risco.condutores, [{ idade: 45 }]);
  assert.match(row.notas_internas, /posterior a 2000/);
});
