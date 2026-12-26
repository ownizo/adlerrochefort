// -----------------------------------------------------------------------------
// lead-classification.mjs — classifica uma submissão de formulário para saber
// se pode ser sincronizada automaticamente com o CRM (admin.adlerrochefort.com)
// como um cliente individual (pessoa singular).
//
// Puro e sem I/O de propósito — testado em lead-classification.test.mjs sem
// precisar de rede nem de Supabase.
//
// entityType:
//   'individual'   -> pessoa singular; pode sincronizar
//   'business'     -> empresa; NÃO sincroniza (fase 1)
//   'condominium'  -> condomínio; NÃO sincroniza (fase 1)
//   'ambiguous'    -> não foi possível determinar com segurança; NÃO sincroniza
//
// market vs. language: dois conceitos diferentes (ver comentário junto de
// FORM_CLASSIFICATION). `market` é o país/mercado do lead (hoje: 'PT' ou
// 'ES'); `language` é só a língua da página/formulário, propagada para o CRM
// via metadata (ver crm-sync.mjs), nunca gravada em `market`.
// -----------------------------------------------------------------------------

function firstNonEmpty(values) {
  for (const v of values) {
    if (v != null && String(v).trim() !== '') return String(v).trim();
  }
  return undefined;
}

// Palavras que, num campo de texto livre (empresa/profissão/atividade),
// indicam uma pessoa coletiva e não uma pessoa singular. Lista pequena e
// conservadora de propósito: um falso negativo aqui (deixar uma empresa cair
// em "individual") é menos grave para este caso de uso do que um falso
// positivo a marcar uma pessoa singular como empresa e perder o lead.
const BUSINESS_ENTITY_KEYWORDS = /\b(lda|s\.?a\.?|unipessoal|sociedade|ltd|inc|gmbh|srl|corp|associação|associacao)\b/i;

function hasBusinessKeyword(data, fieldNames) {
  return fieldNames.some((name) => {
    const value = data?.[name];
    return value != null && BUSINESS_ENTITY_KEYWORDS.test(String(value));
  });
}

function hasNonEmptyValue(data, fieldNames) {
  return fieldNames.some((name) => {
    const value = data?.[name];
    return value != null && String(value).trim() !== '';
  });
}

/**
 * Classificação contextual genérica para ramos/formulários de "profissão
 * específica" ou "empresa OU particular" — hoje usada por Responsabilidade
 * Civil Profissional / Professional indemnity e pelos formulários dedicados
 * de RC (TNC, Massagistas, Profissões Específicas). Mesmo padrão a replicar
 * para qualquer formulário futuro do mesmo tipo.
 *
 * `strictCompanyFields`: campos que são SÓ um nome de empresa (campo de
 * identidade separado do nome da pessoa, ex.: "Empresa (opcional)" em
 * analise-gratuita/free-analysis) — presentes e não vazios já chegam para
 * classificar como business, sem precisar de palavra-chave.
 * `keywordFields`: campos de texto livre onde a pessoa pode ter escrito o
 * nome de uma empresa em vez de uma profissão/atividade individual (ex.:
 * "Empresa ou nome individual" nos formulários dedicados de RC, onde o
 * próprio campo admite as duas coisas) — só conta como sinal de empresa se
 * o texto contiver uma das BUSINESS_ENTITY_KEYWORDS.
 *
 * Sem nenhum sinal -> individual. Nome e email válidos já são garantidos
 * antes disto por buildCrmLeadPayload.
 */
function classifyBySignals(data, { strictCompanyFields = [], keywordFields = [] }) {
  if (hasNonEmptyValue(data, strictCompanyFields)) return 'business';
  if (hasBusinessKeyword(data, keywordFields)) return 'business';
  return 'individual';
}

// RC Profissional / Professional indemnity chegam por dois caminhos: os
// formulários partilhados (cotacao-blog/analise-gratuita/free-analysis/
// quote-blog, branch selecionado) e o formulário dedicado
// (cotacao-rc-profissional). Os nomes de campo diferem ligeiramente, mas o
// produto é o mesmo — ver "product: 'professional-liability'" nos dois
// pontos de FORM_CLASSIFICATION/BRANCH_CLASSIFICATION abaixo.
const classifyProfessionalIndemnityBranch = (data) =>
  classifyBySignals(data, {
    // `empresa`/`company` só existem nos formulários partilhados
    // analise-gratuita/free-analysis, onde são um campo de identidade
    // separado do nome — nunca presentes em cotacao-blog/quote-blog.
    strictCompanyFields: ['empresa', 'company'],
    keywordFields: ['rcp_profissao', 'pi_profession'],
  });

// No formulário dedicado /seguros/responsabilidade-civil-profissional/, o
// campo `empresa` está explicitamente rotulado "Empresa ou nome individual"
// — dual-purpose, por isso só conta com base em palavra-chave, nunca só por
// estar preenchido.
const classifyRcProfissionalDedicated = (data) =>
  classifyBySignals(data, { keywordFields: ['empresa', 'rcp_profissao'] });

// /seguros/rc-profissoes-especificas/ — mesmo padrão "empresa ou nome
// individual" (pe_empresa), mais o próprio select de atividade (pe_atividade
// inclui "Sociedade de Advogados", que já contém a palavra-chave "sociedade")
// e o campo livre "outra atividade" (pe_outra).
const classifyRcProfissoesEspecificas = (data) =>
  classifyBySignals(data, { keywordFields: ['pe_empresa', 'pe_atividade', 'pe_outra'] });

// /seguros/responsabilidade-civil-eventos/ — o próprio campo de nome é
// rotulado "Nome / empresa" e não existe nenhum outro campo capaz de indicar
// o tipo de entidade (ev_tipo é o tipo de EVENTO, não de organizador). Não
// tentamos determinar juridicamente quem organiza o evento — só decidir se
// este contacto pode ser registado em individual_clients nesta fase. Com
// sinal de empresa inequívoco -> business (não sincroniza). Sem esse sinal
// -> individual: preserva o contacto (ex.: "Marta Costa") em vez de o
// perder, à semelhança dos restantes formulários de RC. Uma futura
// arquitetura company + individual contact + website lead fica fora deste
// trabalho.
function classifyRcEventos(data) {
  if (hasBusinessKeyword(data, ['nome', 'name'])) return 'business';
  return 'individual';
}

// Mercado a partir da página de origem — para os formulários partilhados de
// cada língua (es-solicitud, pl/se/dk/zh/il/it, lead-nl, expat-health-quote,
// home-insurance-quote, valuables-review), que servem tanto as páginas de
// Portugal como as de Espanha com o mesmo form-name. Antes, todos estavam
// fixos em 'PT', pelo que um pedido vindo de /es/seguro-salud-espana/ ou de
// /dk/husforsikring-spanien/ entrava no CRM como lead de Portugal.
// Só devolve 'ES' quando o slug fala de Espanha e NÃO de Portugal — as
// páginas que cobrem os dois países (…-portugal-spain, …-portugal-espana)
// continuam 'PT', tal como antes, por não haver forma de decidir.
const SPAIN_SLUG = /spain|espana|españa|spanien|spanje|hiszpan|espagne|spagna/i;
const PORTUGAL_SLUG = /portugal|portugalia|portogallo/i;
export function deriveMarketFromSourceUrl(data, fallback = 'PT') {
  const raw = String((data && (data.source_url || data.landing_page || data.source)) || '');
  let path = raw;
  try { path = decodeURIComponent(new URL(raw, 'https://adlerrochefort.com').pathname); } catch {}
  if (SPAIN_SLUG.test(path) && !PORTUGAL_SLUG.test(path)) return 'ES';
  return fallback;
}
const marketBySource = (d) => deriveMarketFromSourceUrl(d);

// Determina o mercado a partir do campo `country` (Portugal | Spain) — usado
// só por international-insurance-review, o único formulário onde o mesmo
// form-name pode representar os dois mercados. Devolve undefined (não 'PT'
// nem 'EN') quando o valor não é um dos dois esperados, em vez de adivinhar.
function deriveMarketFromCountryField(data) {
  const country = firstNonEmpty([data?.country]);
  if (country === 'Portugal') return 'PT';
  if (country === 'Spain') return 'ES';
  return undefined;
}

// Ramo escolhido num formulário partilhado (cotacao-blog / analise-gratuita /
// free-analysis / quote-blog) -> classificação. As chaves são os `value` reais
// das opções do <select data-branch-select>, em PT e EN (ver
// public/index.html, public/en/index.html e public/blog/*/index.html).
//
// entityType: 'contextual' marca um ramo cuja classificação depende dos
// dados da submissão (ver classify() acima) em vez de ser fixa — usado hoje
// só por Responsabilidade Civil Profissional / Professional indemnity.
//
// Nota "Organização de Eventos": este ramo não existe como opção do
// <select> partilhado (só existe como formulário dedicado,
// cotacao-rc-eventos, classificado em FORM_CLASSIFICATION). Se/quando for
// adicionado também aqui, aplicar o mesmo tratamento contextual — nunca
// 'individual' por omissão.
const BRANCH_CLASSIFICATION = {
  // PT
  'Saúde': { entityType: 'individual', product: 'health' },
  // Formulário curto dos artigos (scripts/apply-short-blog-forms.mjs, out. 2026).
  'Saúde internacional (expatriados)': { entityType: 'individual', product: 'health' },
  'Private Clients (casa de elevado valor, arte, automóveis)': { entityType: 'individual', product: 'private-clients' },
  // Dez. 2026: opções da página inicial que ficavam só no email.
  'Património Privado': { entityType: 'individual', product: 'private-clients' },
  'Arte, joias e relógios': { entityType: 'individual', product: 'private-clients' },
  'Art, jewellery & watches': { entityType: 'individual', product: 'private-clients' },
  'Family office': { entityType: 'individual', product: 'private-clients' },
  'Automóvel': { entityType: 'individual', product: 'auto' },
  'TVDE (Uber, Bolt, Free Now)': { entityType: 'individual', product: 'tvde' },
  'Frota de empresa': { entityType: 'business', product: 'fleet' },
  'Habitação': { entityType: 'individual', product: 'home' },
  'Alojamento Local': { entityType: 'individual', product: 'short-term-rental' },
  'Condomínio': { entityType: 'condominium', product: 'condominium' },
  'Hotelaria e Restauração': { entityType: 'business', product: 'horeca' },
  'Multirriscos Empresarial': { entityType: 'business', product: 'business-multirisk' },
  'Responsabilidade Civil Profissional': {
    entityType: 'contextual',
    product: 'professional-liability',
    classify: classifyProfessionalIndemnityBranch,
  },
  // Dez. 2026 (decisão do Hugo): os pedidos de ciber entram no CRM. A pessoa de
  // contacto fica registada como cliente; a empresa vai na mensagem.
  'Riscos Cibernéticos': { entityType: 'individual', product: 'cyber' },
  'Vida e Crédito Habitação': { entityType: 'individual', product: 'life' },
  'Acidentes de Trabalho': { entityType: 'business', product: 'workers-comp' },
  'Outro': { entityType: 'ambiguous', product: 'other' },
  // EN
  'Health': { entityType: 'individual', product: 'health' },
  // Short article form (scripts/apply-short-blog-forms.mjs, Oct 2026).
  'International health insurance (IPMI)': { entityType: 'individual', product: 'health' },
  'Private client (high-value home, art, cars)': { entityType: 'individual', product: 'private-clients' },
  'Car': { entityType: 'individual', product: 'auto' },
  'Company fleet': { entityType: 'business', product: 'fleet' },
  // DE homepage (/de/) uses the EN option values except for this one.
  'Firmenflotte': { entityType: 'business', product: 'fleet' },
  'Home': { entityType: 'individual', product: 'home' },
  'Holiday let (Alojamento Local)': { entityType: 'individual', product: 'short-term-rental' },
  'Condominium': { entityType: 'condominium', product: 'condominium' },
  'Hospitality & restaurants': { entityType: 'business', product: 'horeca' },
  'Business combined (multirriscos)': { entityType: 'business', product: 'business-multirisk' },
  'Professional indemnity': {
    entityType: 'contextual',
    product: 'professional-liability',
    classify: classifyProfessionalIndemnityBranch,
  },
  'Cyber': { entityType: 'individual', product: 'cyber' },
  'Life & mortgage protection': { entityType: 'individual', product: 'life' },
  "Workers' compensation": { entityType: 'business', product: 'workers-comp' },
  'Other': { entityType: 'ambiguous', product: 'other' },
};

// Nomes de campo usados pelo <select data-branch-select> consoante o
// formulário (ver public/index.html, public/en/index.html, public/blog/*).
const BRANCH_FIELD_NAMES = ['tipo_seguro', 'tipo-seguro', 'insurance_type', 'insurance-type', 'type_verzekering'];

// Classificação por formulário. `branch: true` marca os formulários
// partilhados cujo entityType/product dependem do ramo escolhido (ver
// BRANCH_CLASSIFICATION) — nunca classificar o formulário inteiro como
// individual quando alguns ramos são empresariais/condomínio.
//
// `market`: string fixa, OU função (data) => 'PT' | 'ES' | undefined para o
// único formulário onde o mesmo form-name serve os dois mercados
// (international-insurance-review). NUNCA 'EN' — EN é uma língua, não um
// mercado (ver `language` abaixo). Todos os formulários em inglês listados
// aqui são sobre Portugal (páginas /en/* dirigidas a expats), exceto os
// explicitamente marcados market: 'ES' (cluster Espanha) — confirmado
// lendo o conteúdo real de cada página, não assumido pelo prefixo /en/.
//
// `language`: só definido quando a língua da página difere do português —
// propagado para website_leads.metadata.language por crm-sync.mjs. Os
// formulários nl-offerte-aanvraag/lead-nl/lead-fr já submetem o seu próprio
// campo `lang` (ver public/nl|fr/*), que crm-sync.mjs usa diretamente; não
// precisam de `language` fixo aqui. de-angebot-anfrage (público em public/de/*)
// é a exceção: o seu campo de atribuição chama-se `language`, não `lang`
// (brief Parte 11), por isso leva `language: 'DE'` fixo abaixo, tal como
// quote-blog/free-analysis/expat-health-quote fixam o seu próprio idioma.
const FORM_CLASSIFICATION = {
  // ── PT, língua PT ──────────────────────────────────────────────────────
  contacto: { entityType: 'individual', market: 'PT', product: 'contact' },
  'cotacao-tvde': { entityType: 'individual', market: 'PT', product: 'tvde' },
  'cotacao-frota': { entityType: 'business', market: 'PT', product: 'fleet' },
  'cotacao-alojamento-local': { entityType: 'individual', market: 'PT', product: 'short-term-rental' },
  'cotacao-habitacao': { entityType: 'individual', market: 'PT', product: 'home' },
  'cotacao-saude': { entityType: 'individual', market: 'PT', product: 'health' },
  'cotacao-empresarial': { entityType: 'business', market: 'PT', product: 'business-multirisk' },
  // EN counterpart (Phase 12 empresarial pillar rebuild) — same product, so
  // it resolves to the same ramo via RAMO_BY_PRODUCT.
  'business-insurance-quote': { entityType: 'business', market: 'PT', language: 'EN', product: 'business-multirisk' },
  'seguro-auto': { entityType: 'individual', market: 'PT', product: 'auto' },
  'auditoria-condominio': { entityType: 'condominium', market: 'PT', product: 'condominium' },
  'alterar-mediador': { entityType: 'individual', market: 'PT', product: 'mediator-change' },
  'private-clients-review': { entityType: 'individual', market: 'PT', product: 'private-clients' },
  // Dez. 2026: perda de rendas — mesmo `product` que o MCP (crmProduct).
  'cotacao-perda-rendas': { entityType: 'individual', market: 'PT', product: 'rent-guarantee' },
  // Formulário partilhado pelas páginas EN/NL/FR/DE/ES/IT/PL/SV/DA/ZH/HE: a
  // língua vem do campo `lang` de cada página.
  'rent-guarantee-quote': { entityType: 'individual', market: 'PT', product: 'rent-guarantee' },
  // Phase 12: the 2 "no quote CTA" blog pages — business-development
  // contacts, not insurance leads, so CRM sync is skipped for them (only
  // 'individual' leads sync — see the comment on HANDLED_FORMS). Still
  // classified explicitly rather than left to the 'ambiguous' fallback, per
  // the CRM coverage test below.
  'adler-pro-interesse': { entityType: 'business', market: 'PT', product: 'adler-pro-interest' },
  'parcerias-imobiliarias': { entityType: 'business', market: 'PT', product: 'real-estate-partnership' },
  'adler-pro-interest': { entityType: 'business', market: 'PT', language: 'EN', product: 'adler-pro-interest' },
  'real-estate-partnership': { entityType: 'business', market: 'PT', language: 'EN', product: 'real-estate-partnership' },
  // RC Profissional e o cluster de nicho (TNC, Massagistas, Profissões
  // Específicas, Eventos) — formulários dedicados novos (ver secção 6/7 do
  // pedido). Mesmo `product` que o ramo partilhado equivalente
  // (professional-liability), exceto Eventos, que é um produto diferente.
  'cotacao-rc-profissional': {
    entityType: 'contextual',
    market: 'PT',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  // Sem qualquer campo de empresa/atividade-empresarial no formulário — só
  // um select fechado de atividades terapêuticas individuais. Sempre
  // individual, não é "contextual" porque não há dado nenhum capaz de
  // apontar para business.
  'cotacao-rc-tnc': { entityType: 'individual', market: 'PT', product: 'professional-liability' },
  'cotacao-rc-massagistas': { entityType: 'individual', market: 'PT', product: 'professional-liability' },
  // Same shape as the two above: no company/business field, just a closed
  // select of individual wellness activities (yoga, Pilates, tai chi...).
  'cotacao-rc-yoga': { entityType: 'individual', market: 'PT', product: 'professional-liability' },
  'cotacao-rc-profissoes-especificas': {
    entityType: 'contextual',
    market: 'PT',
    product: 'professional-liability',
    classify: classifyRcProfissoesEspecificas,
  },
  'cotacao-rc-eventos': {
    entityType: 'contextual',
    market: 'PT',
    product: 'event-liability',
    classify: classifyRcEventos,
  },

  // Formulários partilhados por branch — ver BRANCH_CLASSIFICATION.
  'cotacao-blog': { branch: true, market: 'PT' },
  'analise-gratuita': { branch: true, market: 'PT' },
  'quote-blog': { branch: true, market: 'PT', language: 'EN' },
  'free-analysis': { branch: true, market: 'PT', language: 'EN' },

  // ── PT, língua EN (páginas /en/* sobre Portugal — confirmado pelo
  // conteúdo real de cada página: NIF, Algarve, NIF/D7, seguro decenal,
  // etc. `market: 'EN'` seria uma confusão entre língua e mercado). ──────
  'relocation-services': { entityType: 'individual', market: 'PT', language: 'EN', product: 'relocation' },
  'fiscal-representation': { entityType: 'individual', market: 'PT', language: 'EN', product: 'fiscal-representation' },
  // Mesmo produto que private-clients-review (PT) — ambos são o cluster de
  // património/coleções/valores para clientes privados, só muda o formulário
  // de entrada; ver secção 8 do pedido.
  'valuables-review': { entityType: 'individual', market: marketBySource, language: 'EN', product: 'private-clients' },
  'quote-tvde-en': { entityType: 'individual', market: 'PT', language: 'EN', product: 'tvde' },
  'expat-health-quote': { entityType: 'individual', market: marketBySource, language: 'EN', product: 'health' },
  // "health-insurance-quote-wizard" is the /en/health-insurance-quote/
  // page's own, exclusive form-name (Especificação v2, Fase 2 C4 — same
  // pattern as "home-insurance-quote-wizard"/"car-insurance-quote-wizard"
  // below). "expat-health-quote" above stayed shared with the 30+ blog
  // CTAs that already used it — confirmed by grep before this change,
  // unaffected by it.
  'health-insurance-quote-wizard': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  // Global IPMI hub: clients anywhere in the world, so the market follows
  // the source URL like expat-health-quote rather than being fixed to PT.
  'international-health-quote': { entityType: 'individual', market: marketBySource, language: 'EN', product: 'health' },
  // Online travel insurance pages (Nov. 2026): one form-name for all 12
  // languages; the page language travels in the hidden "language" field.
  'travel-insurance-quote': { entityType: 'individual', market: marketBySource, product: 'travel' },
  'es-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'ES', product: 'health' },
  'de-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'DE', product: 'health' },
  'pt-international-health-quote': { entityType: 'individual', market: marketBySource, product: 'health' },
  'nl-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'NL', product: 'health' },
  'fr-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'FR', product: 'health' },
  'it-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'IT', product: 'health' },
  'pl-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'PL', product: 'health' },
  'se-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'SV', product: 'health' },
  'dk-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'DA', product: 'health' },
  'il-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'HE', product: 'health' },
  'zh-international-health-quote': { entityType: 'individual', market: marketBySource, language: 'ZH', product: 'health' },
  // "professional-liability-quote-wizard" is the /en/professional-liability-
  // insurance-portugal/ page's own, exclusive form-name (Especificação v2,
  // Fase 2 C2). Its field set mirrors the PT wizard's — no `empresa`/
  // profession field either — so it reuses `classifyRcProfissionalDedicated`
  // and inherits the same accepted degraded-classifier trade-off already
  // flagged next to 'cotacao-rc-profissional' above (always falls through to
  // individual; not fixed here, same reasoning as the PT wizard).
  'professional-liability-quote-wizard': {
    entityType: 'contextual',
    market: 'PT',
    language: 'EN',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  // "home-insurance-quote-wizard" is the /en/home-insurance-quote/ page's
  // own, exclusive form-name (Especificação v2 hotfix, mirrors
  // "car-insurance-quote-wizard" below) — the plain "home-insurance-quote"
  // form-name stays shared with the many generated secondary pages and
  // blog CTAs that always used it, unaffected by this.
  'home-insurance-quote-wizard': { entityType: 'individual', market: 'PT', language: 'EN', product: 'home' },
  'home-insurance-quote': { entityType: 'individual', market: marketBySource, language: 'EN', product: 'home' },
  'contact-en': { entityType: 'individual', market: 'PT', language: 'EN', product: 'contact' },
  'condominium-audit': { entityType: 'condominium', market: 'PT', language: 'EN', product: 'condominium' },
  // Sem campo de empresa; "senhorio" aqui é sempre um proprietário individual
  // (ver secção 9 do pedido) — nenhuma das 4 páginas que usam este form-name
  // pede dados de empresa.
  'landlord-insurance-quote': { entityType: 'individual', market: 'PT', language: 'EN', product: 'landlord' },
  // "car-insurance-quote-wizard" is the /en/car-insurance-portugal/ page's
  // own, exclusive form-name (Especificação v2 hotfix) — see
  // submission-created.mjs's HANDLED_FORMS entry for why it needed one
  // separate from the plain "car-insurance-quote" below, which five blog
  // CTAs also still use and keep using.
  'car-insurance-quote-wizard': { entityType: 'individual', market: 'PT', language: 'EN', product: 'auto' },
  'car-insurance-quote': { entityType: 'individual', market: 'PT', language: 'EN', product: 'auto' },
  // Especificação v2, "restantes línguas" Parte 2 — de-autoversicherung-wizard's
  // own exclusive form-name. `language: 'DE'` (not 'EN'): this field is CRM
  // segmentation for the visitor's actual language, unrelated to
  // submission-created.mjs's own `en: true` on the same form (that one is
  // only about which internal-email label table staff read from — see the
  // comment next to this form's HANDLED_FORMS entry).
  'de-autoversicherung-wizard': { entityType: 'individual', market: 'PT', language: 'DE', product: 'auto' },
  'de-hausversicherung-wizard': { entityType: 'individual', market: 'PT', language: 'DE', product: 'home' },
  'de-krankenversicherung-wizard': { entityType: 'individual', market: 'PT', language: 'DE', product: 'health' },
  // Same field set as the PT/EN dedicated RC Profissional wizards (no
  // `empresa`/`rcp_profissao` field at all) — reuses their classifier for
  // consistency, which always falls through to 'individual' here too (see
  // the comment next to 'professional-liability-quote-wizard' above).
  'de-berufshaftpflicht-freiberufler-wizard': {
    entityType: 'contextual',
    market: 'PT',
    language: 'DE',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  // Especificação v2, Parte 2 continuação (NL) — same shape as the DE
  // entries above, first of four NL wizard forms in this pass.
  'nl-woonverzekering-wizard': { entityType: 'individual', market: 'PT', language: 'NL', product: 'home' },
  'nl-zorgverzekering-wizard': { entityType: 'individual', market: 'PT', language: 'NL', product: 'health' },
  // Same field set as the PT/EN/DE dedicated RC Profissional wizards (no
  // `empresa`/profession field at all) — reuses their classifier for
  // consistency, same as de-berufshaftpflicht-freiberufler-wizard above.
  'nl-zzp-beroepsaansprakelijkheid-wizard': {
    entityType: 'contextual',
    market: 'PT',
    language: 'NL',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  // Especificação v2, Parte D2 — Bedrijfsverzekering NL. Always `business`,
  // never contextual: unlike the RC Profissional wizards above, this form
  // explicitly collects nome_empresa/nif_empresa, so there is no ambiguity
  // to resolve from free-text keywords. Same product taxonomy value as
  // 'Multirriscos Empresarial' in BRANCH_CLASSIFICATION below.
  'nl-bedrijfsverzekering-wizard': { entityType: 'business', market: 'PT', language: 'NL', product: 'business-multirisk' },
  // Especificação v2, Parte D1 — Lebensversicherung DE, built from the
  // generic "Lebensversicherung" branch (no `empresa`/company field on
  // this form at all) — same product taxonomy value as 'Vida e Crédito
  // Habitação' in BRANCH_CLASSIFICATION below.
  'de-lebensversicherung-wizard': { entityType: 'individual', market: 'PT', language: 'DE', product: 'life' },
  // Especificação v2, Parte D3 — Private Clients DE, built from the
  // generic "Private Clients" branch (no `empresa`/company field on this
  // form — it is a personal-wealth product, always individual).
  'de-private-clients-wizard': { entityType: 'individual', market: 'PT', language: 'DE', product: 'private-clients' },
  // DE Therapeuten & Wellness — its own wizard, carved out of the shared
  // de-angebot-anfrage form so this ramo can carry the 48-72h SLA its PT
  // counterparts already promise (cotacao-rc-tnc / cotacao-rc-massagistas /
  // cotacao-rc-yoga). `individual`, not `contextual`, for exactly the
  // reason those three are: no company/business field anywhere on the
  // form, just a closed select of individual therapeutic and wellness
  // activities, so there is nothing that could point to business.
  'de-berufshaftpflicht-therapeuten-wizard': { entityType: 'individual', market: 'PT', language: 'DE', product: 'professional-liability' },
  // The /de/private-clients/ landing's own single-page form, alongside
  // 'de-private-clients-wizard' (the /de/private-clients-portugal/ page).
  // Same product taxonomy value as that one and as PT's
  // 'private-clients-review' — two entry points, one product.
  'de-private-clients': { entityType: 'individual', market: 'PT', language: 'DE', product: 'private-clients' },
  // Especificação v2, Parte B — PL/SE/DK/ZH share one generator and are
  // converted together.
  'pl-ubezpieczenie-domu-wizard': { entityType: 'individual', market: 'PT', language: 'PL', product: 'home' },
  'se-hemforsakring-wizard': { entityType: 'individual', market: 'PT', language: 'SV', product: 'home' },
  'dk-husforsikring-wizard': { entityType: 'individual', market: 'PT', language: 'DA', product: 'home' },
  'zh-home-insurance-wizard': { entityType: 'individual', market: 'PT', language: 'ZH', product: 'home' },
  // Especificação v2, Parte C — Hebrew, first ramo.
  'il-home-insurance-wizard': { entityType: 'individual', market: 'PT', language: 'HE', product: 'home' },
  'pl-ubezpieczenie-zdrowotne-wizard': { entityType: 'individual', market: 'PT', language: 'PL', product: 'health' },
  'se-sjukvardsforsakring-wizard': { entityType: 'individual', market: 'PT', language: 'SV', product: 'health' },
  'dk-sundhedsforsikring-wizard': { entityType: 'individual', market: 'PT', language: 'DA', product: 'health' },
  'zh-health-insurance-wizard': { entityType: 'individual', market: 'PT', language: 'ZH', product: 'health' },
  // Especificação v2, Parte C — Hebrew, second ramo.
  'il-health-insurance-wizard': { entityType: 'individual', market: 'PT', language: 'HE', product: 'health' },
  'pl-ubezpieczenie-samochodu-wizard': { entityType: 'individual', market: 'PT', language: 'PL', product: 'auto' },
  'se-bilforsakring-wizard': { entityType: 'individual', market: 'PT', language: 'SV', product: 'auto' },
  'dk-bilforsikring-wizard': { entityType: 'individual', market: 'PT', language: 'DA', product: 'auto' },
  'zh-car-insurance-wizard': { entityType: 'individual', market: 'PT', language: 'ZH', product: 'auto' },
  // Especificação v2, Parte C — Hebrew, third ramo.
  'il-car-insurance-wizard': { entityType: 'individual', market: 'PT', language: 'HE', product: 'auto' },
  // Fourth and last of the four ramos shared by the PL/SE/DK/ZH generator:
  // Liability (RC Profissional). Same field set as the PT/EN/DE/NL
  // dedicated RC Profissional wizards (no `empresa`/profession field at
  // all) — reuses their classifier for consistency.
  'pl-ubezpieczenie-odpowiedzialnosci-cywilnej-wizard': {
    entityType: 'contextual',
    market: 'PT',
    language: 'PL',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  'se-ansvarsforsakring-wizard': {
    entityType: 'contextual',
    market: 'PT',
    language: 'SV',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  'dk-ansvarsforsikring-wizard': {
    entityType: 'contextual',
    market: 'PT',
    language: 'DA',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  'zh-liability-insurance-wizard': {
    entityType: 'contextual',
    market: 'PT',
    language: 'ZH',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  // Especificação v2, Parte C — Hebrew, fourth and last ramo.
  'il-liability-insurance-wizard': {
    entityType: 'contextual',
    market: 'PT',
    language: 'HE',
    product: 'professional-liability',
    classify: classifyRcProfissionalDedicated,
  },
  'expat-insurance-review': { entityType: 'individual', market: 'PT', language: 'EN', product: 'insurance-review' },

  // ── PT, outras línguas (o próprio formulário já submete `lang`) ───────
  'nl-offerte-aanvraag': { entityType: 'individual', market: 'PT', product: 'general' },
  // Spain pages under /nl/ (…-spanje/) send their leads through the hub form.
  'lead-nl': { entityType: 'individual', market: marketBySource, product: 'general' },
  'lead-fr': { entityType: 'individual', market: 'PT', product: 'general' },
  // de-angebot-anfrage (scripts/generate-de-cluster.mjs) submits `language`,
  // not `lang` — see the comment above this block. Fixed here instead, same
  // as quote-blog/free-analysis/expat-health-quote do for their own language.
  'de-angebot-anfrage': { entityType: 'individual', market: 'PT', product: 'general', language: 'DE' },
  // Os clusters polaco, sueco e dinamarquês (scripts/generate-market-clusters.mjs)
  // seguem o mesmo padrão do alemão: o campo de atribuição chama-se `language`,
  // não `lang`, por isso a língua é fixada aqui. O código é o da LÍNGUA
  // (sv/da), não o do segmento de URL (/se/, /dk/) — ver
  // scripts/lib/market-registry.mjs. `market` continua 'PT': as três páginas
  // vendem seguros portugueses a residentes em Portugal, e o país de origem
  // do lead viaja no campo `market` submetido (poland | sweden | denmark),
  // que chega ao e-mail de notificação como "Source market".
  'pl-zapytanie-ofertowe': { entityType: 'individual', market: marketBySource, product: 'general', language: 'PL' },
  'se-offertforfragan': { entityType: 'individual', market: marketBySource, product: 'general', language: 'SV' },
  'dk-forespoergsel': { entityType: 'individual', market: marketBySource, product: 'general', language: 'DA' },
  // O cluster chinês (/zh/*) segue exactamente o mesmo padrão. O código de
  // língua é 'ZH' — chinês simplificado; 'CN' seria o país, não a língua. O
  // país de origem do lead viaja no campo `market` submetido ('china').
  'zh-baojia-shenqing': { entityType: 'individual', market: marketBySource, product: 'general', language: 'ZH' },
  // O cluster hebraico (/il/*) segue o mesmo padrão. O código de língua é 'HE'
  // — hebraico; 'IL' seria o país, não a língua, e é precisamente essa
  // distinção que o campo `market` submetido ('israel') já carrega. O `market`
  // aqui continua 'PT': o negócio é português, seja o lead de onde for.
  'il-bakashat-hatzaa': { entityType: 'individual', market: marketBySource, product: 'general', language: 'HE' },

  // ── Espanha — mesmo CRM, market: 'ES'. Confirmado por leitura de cada
  // página: todas têm `<input type="hidden" name="country" value="Spain">`
  // e nenhuma tem campo de empresa. ─────────────────────────────────────
  'expat-insurance-review-spain': { entityType: 'individual', market: 'ES', language: 'EN', product: 'insurance-review' },
  'home-insurance-quote-spain': { entityType: 'individual', market: 'ES', language: 'EN', product: 'home' },
  'landlord-insurance-quote-spain': { entityType: 'individual', market: 'ES', language: 'EN', product: 'landlord' },
  'health-insurance-quote-spain': { entityType: 'individual', market: 'ES', language: 'EN', product: 'health' },
  'car-insurance-quote-spain': { entityType: 'individual', market: 'ES', language: 'EN', product: 'auto' },
  'life-insurance-review-spain': { entityType: 'individual', market: 'ES', language: 'EN', product: 'life' },
  'mortgage-protection-review-spain': { entityType: 'individual', market: 'ES', language: 'EN', product: 'mortgage-protection' },
  'private-client-review-spain': { entityType: 'individual', market: 'ES', language: 'EN', product: 'private-clients' },

  // ── Mercado determinado por submissão: o mesmo formulário serve PT e ES,
  // consoante o campo `country` (Portugal | Spain) escolhido pelo visitante
  // antes de mais nada. Sem campo de empresa — sempre individual. ───────
  // Audience hubs (October 2026), scripts/build-audience-hubs.mjs.
  'brasileiros-hub-pedido': { entityType: 'individual', market: 'PT', product: 'general', language: 'PT' },
  'south-african-hub-review': { entityType: 'individual', market: 'PT', product: 'general', language: 'EN' },
  'us-hub-review': { entityType: 'individual', market: 'PT', product: 'general', language: 'EN' },
  'canadian-hub-review': { entityType: 'individual', market: 'PT', product: 'general', language: 'EN' },
  'irish-hub-review': { entityType: 'individual', market: 'PT', product: 'general', language: 'EN' },
  // German homepage (/de/): the analysis form carries a country field
  // (Portugal | Spain | Unsicher) and the shared insurance_type select.
  'de-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'DE' },
  'de-contact': { entityType: 'individual', market: 'PT', language: 'DE', product: 'contact' },
  'es-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'ES' },
  'es-contact': { entityType: 'individual', market: 'PT', language: 'ES', product: 'contact' },
  'fr-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'FR' },
  'fr-contact': { entityType: 'individual', market: 'PT', language: 'FR', product: 'contact' },
  'it-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'IT' },
  'it-contact': { entityType: 'individual', market: 'PT', language: 'IT', product: 'contact' },
  'nl-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'NL' },
  'nl-contact': { entityType: 'individual', market: 'PT', language: 'NL', product: 'contact' },
  'pl-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'PL' },
  'pl-contact': { entityType: 'individual', market: 'PT', language: 'PL', product: 'contact' },
  'se-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'SV' },
  'se-contact': { entityType: 'individual', market: 'PT', language: 'SV', product: 'contact' },
  'dk-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'DA' },
  'dk-contact': { entityType: 'individual', market: 'PT', language: 'DA', product: 'contact' },
  'il-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'HE' },
  'il-contact': { entityType: 'individual', market: 'PT', language: 'HE', product: 'contact' },
  'zh-free-analysis': { branch: true, market: deriveMarketFromCountryField, language: 'ZH' },
  'zh-contact': { entityType: 'individual', market: 'PT', language: 'ZH', product: 'contact' },
  // German Spain cluster (/de/*-spanien/).
  'de-versicherung-spanien': { entityType: 'individual', market: 'ES', language: 'DE', product: 'general' },
  'de-krankenversicherung-spanien': { entityType: 'individual', market: 'ES', language: 'DE', product: 'health' },
  'de-hausversicherung-spanien': { entityType: 'individual', market: 'ES', language: 'DE', product: 'home' },
  'de-autoversicherung-spanien': { entityType: 'individual', market: 'ES', language: 'DE', product: 'auto' },
  'de-lebensversicherung-spanien': { entityType: 'individual', market: 'ES', language: 'DE', product: 'life' },
  'de-vermieterversicherung-spanien': { entityType: 'individual', market: 'ES', language: 'DE', product: 'landlord' },
  'de-hypothekenschutz-spanien': { entityType: 'individual', market: 'ES', language: 'DE', product: 'mortgage-protection' },
  'de-private-clients-spanien': { entityType: 'individual', market: 'ES', language: 'DE', product: 'private-clients' },
  'international-insurance-review': {
    entityType: 'individual',
    market: deriveMarketFromCountryField,
    language: 'EN',
    product: 'insurance-review',
  },
  // Spanish (/es/) — registered by scripts/add-market-to-corpus.mjs.
  // `market` stays 'PT' like every other language cluster: the business is
  // Portuguese; the lead's own market travels in the submitted `market` field.
  'es-solicitud': { entityType: 'individual', market: marketBySource, product: 'general', language: 'ES' },
  // Italian (/it/) — registered by scripts/add-market-to-corpus.mjs.
  // `market` stays 'PT' like every other language cluster: the business is
  // Portuguese; the lead's own market travels in the submitted `market` field.
  'it-richiesta': { entityType: 'individual', market: marketBySource, product: 'general', language: 'IT' },
  // EN blog inline CTA forms with their own form-name (see the matching
  // block in submission-created.mjs's HANDLED_FORMS). All Portugal pages.
  'canadian-motor-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'auto' },
  'canadian-property-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'home' },
  'canadian-health-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'declined-health-cover': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'claim-dispute': { entityType: 'individual', market: 'PT', language: 'EN', product: 'home' },
  'health-cover-70-75': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'waiting-periods': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'us-visa-cover-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'irish-motor-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'auto' },
  'irish-holiday-home-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'home' },
  'lei71-therapies': { entityType: 'contextual', market: 'PT', language: 'EN', product: 'professional-liability', classify: classifyRcProfissionalDedicated },
  'us-claims-process-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'general' },
  'massage-liability-enquiry': { entityType: 'contextual', market: 'PT', language: 'EN', product: 'professional-liability', classify: classifyRcProfissionalDedicated },
  'mgen-health-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'acceptance-comparison': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'mortgage-cover-check': { entityType: 'individual', market: 'PT', language: 'EN', product: 'home' },
  'pilates-taichi-liability-enquiry': { entityType: 'contextual', market: 'PT', language: 'EN', product: 'professional-liability', classify: classifyRcProfissionalDedicated },
  'indemnity-reference': { entityType: 'contextual', market: 'PT', language: 'EN', product: 'professional-liability', classify: classifyRcProfissionalDedicated },
  'psych-nutri-liability': { entityType: 'contextual', market: 'PT', language: 'EN', product: 'professional-liability', classify: classifyRcProfissionalDedicated },
  'chronic-condition-move': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'retreat-organiser': { entityType: 'contextual', market: 'PT', language: 'EN', product: 'professional-liability', classify: classifyRcProfissionalDedicated },
  'rebuild-value-review': { entityType: 'individual', market: 'PT', language: 'EN', product: 'home' },
  'total-loss-settlement': { entityType: 'individual', market: 'PT', language: 'EN', product: 'auto' },
  'us-driving-record-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'auto' },
  'us-liability-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'general' },
  'irish-health-enquiry': { entityType: 'individual', market: 'PT', language: 'EN', product: 'health' },
  'waiver-of-average': { entityType: 'individual', market: 'PT', language: 'EN', product: 'home' },
  'yoga-liability-enquiry': { entityType: 'contextual', market: 'PT', language: 'EN', product: 'professional-liability', classify: classifyRcProfissionalDedicated },
};

/**
 * Classifica uma submissão. Formulários não listados (incluindo os que não
 * têm nada a ver com leads comerciais, ou um formulário novo ainda por
 * classificar) devolvem 'ambiguous' — nunca sincronizar por omissão. Este é
 * o fail-safe: mesmo que a lista acima fique desatualizada em runtime, nunca
 * degrada para 'individual'.
 */
export function classifySubmission(formName, data) {
  const config = FORM_CLASSIFICATION[formName];
  if (!config) return { entityType: 'ambiguous', market: undefined, product: undefined };

  const market = typeof config.market === 'function' ? config.market(data) : config.market;

  if (config.branch) {
    const branchValue = firstNonEmpty(BRANCH_FIELD_NAMES.map((name) => data?.[name]));
    const branchInfo = branchValue ? BRANCH_CLASSIFICATION[branchValue] : undefined;
    if (!branchInfo) {
      return { entityType: 'ambiguous', market, product: undefined, branchLabel: branchValue, language: config.language };
    }
    const entityType = branchInfo.entityType === 'contextual' ? branchInfo.classify(data) : branchInfo.entityType;
    return { entityType, market, product: branchInfo.product, branchLabel: branchValue, language: config.language };
  }

  const entityType = config.entityType === 'contextual' ? config.classify(data) : config.entityType;
  return { entityType, market, product: config.product, language: config.language };
}

/**
 * Extrai só nome/email/telefone — os únicos dados de contacto que chegam ao
 * CRM. Cobre os nomes de campo usados nos vários formulários (PT/EN/NL/FR/DE
 * e os formulários mais recentes, que usam `name`/`phone` diretamente).
 */
export function extractContact(data) {
  const name = firstNonEmpty([data?.nome, data?.name, data?.full_name, data?.naam]);
  const email = firstNonEmpty([data?.email]);
  const phone = firstNonEmpty([data?.telefone, data?.telemovel, data?.phone, data?.telefoon]);
  return { name, email, phone };
}

// Especificação v2, "restantes línguas" — Parte 0 ponto 3 / Parte 4: o Hugo
// deixa de fazer submissões manuais nesta fase, em nenhuma língua. O modo de
// teste é a via de validação que o substitui, e este é o valor convencionado
// que o marca — colocado no campo de nome (extractContact() acima já sabe
// resolver esse campo em qualquer variante de formulário/língua).
// submission-created.mjs usa isTestModeSubmission() para decidir, logo à
// entrada, se uma submissão segue o caminho normal (email + CRM sync reais)
// ou o caminho de teste (constrói e regista em log os dois payloads, sem os
// enviar; grava em quote_requests na mesma, marcada `teste = true` — ver
// netlify/functions/lib/quote-requests-sync.mjs).
export const TEST_MODE_SENTINEL = "TESTE-AGENTE-NAO-PROCESSAR";

// Substring, sem distinção de maiúsculas/minúsculas, em qualquer posição do
// campo de nome — não correspondência exata. Encontrado em produção (Parte
// C, verificação RTL do IL): uma submissão de teste com
// "TESTE-AGENTE-NAO-PROCESSAR דוד כהן" (sentinela seguida do nome de teste)
// falhava a correspondência exata, seguia o caminho normal, e criava um
// lead real — email enviado, linha em website_leads/individual_clients no
// CRM partilhado, quote_requests gravada com teste=false. Correspondência
// exata parecia a escolha mais segura ("nada que um visitante real
// escreveria por acaso o dispare"), mas é frágil: qualquer variação futura
// no texto à volta do sentinela (um nome anexado, maiúsculas diferentes,
// espaço a mais) volta a criar o mesmo problema. Substring continua segura
// nesse sentido — nenhum nome real contém "TESTE-AGENTE-NAO-PROCESSAR" por
// acaso — e deixa de depender de escrever o campo byte a byte correto.
export function isTestModeSubmission(data) {
  const name = extractContact(data).name;
  if (!name) return false;
  return String(name).trim().toUpperCase().includes(TEST_MODE_SENTINEL.toUpperCase());
}

export const CRM_HANDLED_FORMS = new Set(Object.keys(FORM_CLASSIFICATION));
