import { test } from "node:test";
import assert from "node:assert/strict";
import { PRODUCTS, productInputSchema, STATUS_STEPS } from "./mcp-catalog.mjs";
import { buildMcpRow, sanitize, statusView, generateCodigo, isCodigo, RequestError } from "./mcp-requests.mjs";

const byProduto = (p) => PRODUCTS.find((x) => x.produto === p);
const contact = { nome_completo: "Ana Teste", email: " Ana@Example.com ", consentimento_privacidade: true };

test("catálogo tem 8 produtos com ferramentas únicas e schemas válidos", () => {
  assert.equal(PRODUCTS.length, 8);
  assert.equal(new Set(PRODUCTS.map((p) => p.tool)).size, 8);
  for (const p of PRODUCTS) {
    const schema = productInputSchema(p);
    assert.equal(schema.type, "object");
    for (const r of schema.required) assert.ok(schema.properties[r], `${p.tool}: required ${r} sem propriedade`);
    assert.match(p.description, /7 dias úteis/);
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
