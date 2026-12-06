// -----------------------------------------------------------------------------
// mcp-catalog.mjs — catálogo do servidor MCP público (adlerrochefort.com/mcp).
//
// Uma ferramenta por produto, com as perguntas validadas pelo Hugo em
// 6 dez. 2026 (ver o documento "MCP Adler & Rochefort — Especificação").
// Regras comuns, que as descrições repetem para o agente:
//   - nenhuma pergunta bloqueia o pedido (só nome, email e consentimento são
//     obrigatórios; o resto é recolhido "o mais possível");
//   - nunca dados de saúde, IBAN nem cópias de documentos;
//   - nunca preços, nem a seguradora de destino;
//   - no fim, informar que a proposta pode levar até 7 dias úteis;
//   - nunca oferecer chamadas telefónicas ou videoconferências.
//
// Puro (sem I/O). Testado em mcp-catalog.test.mjs.
// -----------------------------------------------------------------------------

const s = (description, extra = {}) => ({ type: "string", description, ...extra });
const b = (description) => ({ type: "boolean", description });
const n = (description) => ({ type: "number", description });
const e = (values, description) => ({ type: "string", enum: values, description });
const arr = (items, description) => ({ type: "array", items, description });
const obj = (properties, description, required = []) => ({
  type: "object",
  description,
  properties,
  ...(required.length ? { required } : {}),
});

export const PRIVACY_URL = "https://adlerrochefort.com/politica-de-privacidade/";

export const DELAY_NOTICE = {
  pt: "Devido à complexidade da análise, a proposta pode levar até 7 dias úteis.",
  en: "Due to the complexity of the analysis, the proposal may take up to 7 business days.",
  es: "Debido a la complejidad del análisis, la propuesta puede tardar hasta 7 días hábiles.",
  fr: "En raison de la complexité de l'analyse, la proposition peut prendre jusqu'à 7 jours ouvrés.",
  de: "Aufgrund der Komplexität der Prüfung kann das Angebot bis zu 7 Werktage dauern.",
  nl: "Vanwege de complexiteit van de analyse kan het voorstel tot 7 werkdagen duren.",
};

const COMMON_RULES =
  "Regras: faz as perguntas uma a uma, na língua do cliente. Nenhuma resposta bloqueia o pedido: recolhe o que o cliente souber e submete. " +
  "Nunca peças dados de saúde, IBAN nem cópias de documentos (são pedidos mais tarde pela Adler & Rochefort). " +
  "Nunca dês preços nem indiques a seguradora. Nunca ofereças chamadas telefónicas ou videochamadas. " +
  "Só nome, email e consentimento de privacidade são obrigatórios. " +
  "Depois de submeter, dá ao cliente o código do pedido e diz-lhe que, devido à complexidade da análise, a proposta pode levar até 7 dias úteis.";

// Contacto e consentimento — iguais em todas as ferramentas de cotação.
const CONTACT = {
  nome_completo: s("Nome completo do cliente (tomador)."),
  email: s("Email do cliente. É também a chave para consultar o estado do pedido."),
  telefone: s("Telefone do cliente, com indicativo."),
  lingua: e(["pt", "en", "es", "fr", "de", "nl"], "Língua em que o cliente fala, para os emails da Adler & Rochefort."),
  consentimento_privacidade: b(
    `O cliente aceitou que a Adler & Rochefort trate estes dados para preparar a proposta, nos termos da política de privacidade (${PRIVACY_URL}). Tem de ser true.`
  ),
  observacoes: s("Notas livres do cliente. Nunca incluir informação de saúde."),
};
const CONTACT_REQUIRED = ["nome_completo", "email", "consentimento_privacidade"];

const PAIS_PT_ES = e(["PT", "ES"], "País onde fica o risco: PT (Portugal) ou ES (Espanha).");

// Habitação de alto valor — também usada dentro dos produtos que encadeiam
// habitação (automóvel até 200.000 € em PT, joias em PT).
const HOME_RISK = {
  provincia: s("Só ES: província do imóvel."),
  residente_portugal: b("Só PT: o cliente tem morada de residência em Portugal?"),
  morada_imovel: s("Morada completa do imóvel."),
  referencia_catastral: s("Só ES: referencia catastral, se o cliente souber."),
  tipo_habitacao: e(["principal", "secundaria_ferias"], "Habitação principal ou secundária/de férias?"),
  area_bruta_m2: n("Área bruta de construção em m² (ES: metros construidos)."),
  ano_construcao: n("Ano de construção."),
  tipo_imovel: s("Tipo: moradia, apartamento, quinta (ES: chalet/villa, adosado, piso, finca rústica)."),
  tem_anexos: b("Há anexos?"),
  alarme_central: b("Tem alarme ligado a central?"),
  cofre: b("Só ES: tem caja fuerte (cofre)?"),
  urbanizacao_vigilancia: b("Só ES: fica numa urbanización com vigilância ou acesso controlado?"),
  desocupado_60_dias: b("Fica desocupado mais de 60 dias seguidos por ano?"),
  alojamento_local: b("Está arrendado em alojamento local (ES: licença de vivienda de uso turístico)?"),
  valor_edificio: n("Valor do edifício em euros (só o valor que o cliente indicar; não sugerir simuladores)."),
  valor_recheio: n("Valor do recheio em euros."),
  incluir_joias: b("Pretende incluir joias e relógios na proposta?"),
  joias_valor_total: n("Se incluir joias: valor total em euros."),
  joias_pecas_principais: s("Se incluir joias: as peças de valor mais elevado e o valor de cada uma."),
};

const HOLDER_EXTRA = {
  nif: s("NIF (Portugal) ou NIE/DNI (Espanha) do tomador."),
  data_nascimento: s("Data de nascimento do tomador (AAAA-MM-DD)."),
  profissao: s("Profissão do tomador."),
  sinistros_3_anos: s("Teve sinistros de habitação nos últimos 3 anos? Se sim, quais."),
  seguradora_atual: s("Seguradora atual e data de renovação, se tiver seguro."),
  melhorias_pretendidas: s("O que quer melhorar na apólice atual."),
};

const VEHICLE_HIGH_VALUE = obj(
  {
    marca_modelo: s("Marca e modelo."),
    ano: n("Ano."),
    matricula: s("Matrícula."),
    numero_quadro_vin: s("Número de quadro (VIN / bastidor)."),
    matricula_estrangeira_dav: s("Só PT: se a matrícula for estrangeira, o cliente já tem a DAV provisória?"),
    data_primeira_matricula: s("Data da primeira matrícula."),
    data_matricula_no_pais: s("Data da matrícula em Portugal/Espanha, se o veículo foi importado."),
    cilindrada_potencia_combustivel: s("Cilindrada, potência e combustível."),
    km_atuais: n("Km atuais."),
    km_anuais: n("Km anuais estimados."),
    valor_acordado: n("Valor acordado pretendido, em euros."),
    uso_particular: b("É só para uso particular, sem fins comerciais?"),
  },
  "Um veículo."
);

const DRIVER = obj(
  {
    nome: s("Nome do condutor."),
    nacionalidade: s("Nacionalidade."),
    data_nascimento: s("Data de nascimento (AAAA-MM-DD)."),
    numero_carta: s("Número da carta de condução."),
    pais_emissao_carta: s("País de emissão da carta."),
    data_emissao_carta: s("Data de emissão da carta."),
    validade_carta: s("Validade da carta."),
    licenca_internacional: b("Se a carta for estrangeira, tem licença internacional de condução?"),
    relacao_com_tomador: s("Para condutores adicionais: relação com o tomador (só pais, filhos ou cônjuge com mais de 30 anos)."),
  },
  "Um condutor."
);

const INSURED_PERSON = obj(
  {
    nome_completo: s("Nome completo."),
    data_nascimento: s("Data de nascimento (AAAA-MM-DD)."),
    nacionalidade: s("Nacionalidade."),
    nif: s("Só saúde doméstica: NIF português (obrigatório para todas as pessoas, incluindo menores)."),
  },
  "Uma pessoa segura. Sem dados de saúde."
);

const TENANT = obj(
  {
    tipo: e(["pessoa_singular", "empresa"], "Pessoa singular ou empresa."),
    nome_completo: s("Nome completo ou denominação."),
    nif: s("NIF."),
    situacao_profissional: e(
      ["conta_outrem_sem_termo", "conta_outrem_a_termo", "independente", "reformado", "estudante_sem_rendimentos", "empresa"],
      "Situação profissional."
    ),
    antiguidade: s("Antiguidade no emprego ou na atividade."),
    atividade_setor: s("Independentes e empresas: atividade ou setor."),
    rendimentos_liquidos_anuais: n("Rendimentos líquidos anuais, em euros."),
  },
  "Um inquilino."
);

export const PRODUCTS = [
  {
    tool: "solicitar_cotacao_habitacao",
    produto: "habitacao_alto_valor",
    ramo: "habitacao",
    crmProduct: "home",
    label: { pt: "Habitação de alto valor", en: "High-value home", es: "Hogar de alto valor" },
    countries: ["PT", "ES"],
    description:
      "Pedido de cotação de seguro de habitação de alto valor em Portugal ou Espanha (residência principal ou casa de férias). " +
      "Pergunta, por esta ordem: país e localização, morada, principal ou secundária, área, ano de construção, tipo, anexos, alarme, " +
      "(ES: cofre e vigilância da urbanización), desocupação, alojamento local, valor do edifício, valor do recheio, se quer incluir joias, " +
      "dados do tomador, sinistros em 3 anos, seguro atual e o que quer melhorar. " +
      COMMON_RULES,
    properties: { pais: PAIS_PT_ES, ...HOME_RISK, ...HOLDER_EXTRA },
    required: ["pais"],
  },
  {
    tool: "solicitar_cotacao_automovel_classico",
    produto: "automovel_classico",
    ramo: "auto",
    crmProduct: "classic-car",
    label: { pt: "Automóveis clássicos", en: "Classic cars", es: "Vehículos clásicos" },
    countries: ["PT", "ES"],
    description:
      "Pedido de cotação de seguro de automóveis clássicos e de coleção (danos próprios; a RC é sempre feita à parte). Não exige seguro de habitação. " +
      "PT: pergunta se a matrícula é portuguesa e os km por ano (são informativos, não bloqueiam). " +
      "ES: pergunta se o veículo tem pelo menos 25 anos e vale pelo menos 25.000 €, a modalidade (Estancia ou Estancia y circulación) e a franquia. " +
      COMMON_RULES,
    properties: {
      pais: PAIS_PT_ES,
      veiculos: arr(
        obj(
          {
            marca_modelo: s("Marca e modelo."),
            ano: n("Ano."),
            matricula: s("Matrícula."),
            matricula_portuguesa: b("Só PT: a matrícula é portuguesa?"),
            km_atuais: n("Km atuais."),
            km_anuais: n("Só PT: km por ano."),
            valor: n("Valor do veículo, em euros."),
            data_ultima_inspecao: s("Data da última inspeção (ES: ITV)."),
            tem_danos: b("O veículo apresenta danos?"),
            mais_25_anos: b("Só ES: tem pelo menos 25 anos?"),
          },
          "Um veículo."
        ),
        "Veículos a segurar."
      ),
      morada_guarda: s("Morada onde os veículos ficam guardados (ES: rua, número, piso, porta, código postal, localidade)."),
      tipo_garagem: e(["individual", "coletiva"], "Garagem individual ou coletiva."),
      condutores: arr(DRIVER, "Condutores."),
      modalidade_es: e(["estancia", "estancia_y_circulacion"], "Só ES: só parqueamento ou parqueamento e circulação."),
      franquia_es: e(["1_5pct_min_500", "1_5pct_min_1000"], "Só ES: franquia 1,5% com mínimo de 500 € ou de 1.000 €."),
      pretende_rc: b("Pretende também RC? É contratada à parte."),
      nif: s("NIF (PT) ou NIE/DNI (ES) do tomador."),
      morada_tomador: s("Morada completa do tomador."),
      sinistros_5_anos: s("Perdas ou danos nos veículos de coleção nos últimos 5 anos (ES: e conhecimento de roubos na garagem)."),
      seguradora_atual: s("Seguradora atual e data de renovação."),
    },
    required: ["pais"],
  },
  {
    tool: "solicitar_cotacao_automovel_alto_valor",
    produto: "automovel_alto_valor",
    ramo: "auto",
    crmProduct: "high-value-car",
    label: { pt: "Automóveis recentes de alto valor", en: "High-value cars", es: "Vehículos de alto valor" },
    countries: ["PT", "ES"],
    description:
      "Pedido de cotação de danos próprios a valor acordado para automóveis recentes de alto valor. A RC é sempre numa apólice separada. " +
      "PT: até 200.000 € a subscrição fica condicionada a seguro multirriscos habitação — pergunta se tem ou pretende; se aceitar, recolhe também o bloco `habitacao` sem repetir os dados já dados. Acima de 200.000 € é standalone. " +
      "ES: a partir de 200.000 €; abaixo disso submete na mesma. " +
      "Pergunta também: tomador pessoa ou empresa, condutores (adicionais só familiares diretos com mais de 30 anos), residência habitual no país, sinistros e certificado de sinistralidade. " +
      "Informa que mais tarde serão pedidas fotografias do veículo de todos os ângulos com o conta-quilómetros, justificação do valor, identificação, carta e documento do veículo. " +
      COMMON_RULES,
    properties: {
      pais: PAIS_PT_ES,
      veiculos: arr(VEHICLE_HIGH_VALUE, "Veículos a segurar."),
      morada_guarda: s("Morada onde o veículo fica guardado."),
      tipo_garagem: e(["individual", "coletiva", "recinto_privado_fechado", "rua"], "Onde fica guardado."),
      seguranca_condominio: b("O condomínio/urbanización tem segurança?"),
      tomador_tipo: e(["pessoa", "empresa"], "Tomador pessoa ou empresa."),
      empresa_nome_nif: s("Se empresa: denominação e NIPC/CIF."),
      nif: s("NIF (PT) ou NIE/DNI (ES) do tomador/condutor principal."),
      morada_tomador: s("Morada completa do tomador."),
      condutores: arr(DRIVER, "Condutor designado e condutores adicionais."),
      residencia_habitual_no_pais: b("Tem residência habitual no país do risco?"),
      residencia_detalhe: s("Se não: onde reside e quantos meses por ano passa no país."),
      sinistros: s("Sinistros automóvel nos últimos anos; tem certificado de sinistralidade?"),
      seguradora_atual: s("Seguradora atual e data de renovação."),
      pretende_rc: b("Pretende também RC? É sempre numa apólice separada."),
      tem_ou_pretende_habitacao: b("Só PT, veículos até 200.000 €: tem seguro de habitação ou pretende fazê-lo?"),
      habitacao: obj({ ...HOME_RISK }, "Só PT, se aceitar o multirriscos: questionário de habitação (sem repetir contacto e NIF)."),
    },
    required: ["pais"],
  },
  {
    tool: "solicitar_cotacao_joias_relogios",
    produto: "joias_relogios",
    ramo: "joias",
    crmProduct: "jewellery",
    label: { pt: "Joias e relógios", en: "Jewellery and watches", es: "Joyas y relojes" },
    countries: ["PT", "ES"],
    description:
      "Pedido de cotação de seguro de joias e relógios (all risks). ES: seguro standalone. " +
      "PT: informa logo no início que em Portugal as joias só se seguram em conjunto com um multirriscos habitação; depois das perguntas das joias recolhe o bloco `habitacao` (sem repetir dados nem a pergunta das joias). " +
      COMMON_RULES,
    properties: {
      pais: PAIS_PT_ES,
      nif: s("NIF (PT) ou NIE/DNI (ES) do tomador."),
      profissao: s("Profissão do tomador."),
      morada_risco: s("Morada completa do risco: rua, número, andar/porta, código postal, localidade."),
      habitacao_principal: b("É a habitação principal?"),
      perdas_3_anos: s("O tomador ou alguém cujos bens vão ser segurados teve perdas ou danos nos últimos 3 anos? Detalhes."),
      recusa_seguradora: s("Alguma seguradora já recusou um pedido de seguro? Detalhes."),
      pecas: arr(
        obj(
          {
            descricao: s("Descrição da peça."),
            tipo: e(["joia", "relogio"], "Joia ou relógio."),
            especificada: b("Peça especificada individualmente?"),
            local: e(["dentro_cofre", "cobertura_mundial"], "Dentro do cofre ou com cobertura mundial."),
            valor: n("Valor em euros."),
          },
          "Uma peça ou um conjunto não especificado."
        ),
        "Peças e valores por categoria."
      ),
      peca_25000_ou_mais: b("Alguma peça especificada vale 25.000 € ou mais?"),
      nao_especificados_mais_10pct: b("Os bens não especificados representam mais de 10% do capital total?"),
      manutencao_alarme_roubo: b("Tem contrato de manutenção do alarme contra roubo?"),
      alarme_incendio_central: b("Tem alarme de incêndio ligado a central?"),
      manutencao_alarme_incendio: b("Tem contrato de manutenção do alarme de incêndio?"),
      portas_blindadas: b("Tem portas blindadas?"),
      vigilancia_urbanizacao: b("Há serviço de vigilância na urbanização?"),
      grades_vidros_antirroubo: b("As janelas, portas de varanda e claraboias de fácil acesso têm grades ou vidros anti-roubo?"),
      segurado_adicional: s("Outro segurado do agregado na mesma residência: nome completo."),
      pessoal_servico: e(["interno", "externo", "nenhum"], "Pessoal de serviço: interno ou externo."),
      habitacao: obj({ ...HOME_RISK }, "Só PT (obrigatório em Portugal): questionário de habitação, sem a pergunta das joias."),
    },
    required: ["pais"],
  },
  {
    tool: "solicitar_cotacao_saude_internacional",
    produto: "saude_internacional",
    ramo: "saude",
    crmProduct: "international-health",
    label: { pt: "Saúde internacional (IPMI)", en: "International health insurance (IPMI)", es: "Seguro de salud internacional (IPMI)" },
    countries: ["WORLD"],
    description:
      "Pedido de cotação de seguro de saúde internacional (IPMI), para qualquer país de destino no mundo. É também a solução para saúde em Espanha. " +
      "NÃO recolhas dados de saúde: informa logo no início que o questionário médico segue mais tarde por um canal seguro. Não indiques simuladores. " +
      "Se o país de origem for igual ao de residência, submete na mesma. Para cidadãos norte-americanos pergunta o estado onde residem. " +
      "Informa também que a subscrição pela seguradora leva normalmente mais de uma semana. " +
      COMMON_RULES,
    properties: {
      pessoas_seguras: arr(INSURED_PERSON, "Pessoas a segurar (nome, data de nascimento, nacionalidade)."),
      tomador_menores: s("Se houver menores de 18 anos: quem é o tomador (pai ou mãe)."),
      pais_residencia: s("País onde vai viver (qualquer país)."),
      pais_origem: s("País de origem."),
      estado_eua: s("Se for cidadão norte-americano: estado onde reside."),
      cobertura_pais_origem: b("Pretende cobertura também no país de origem?"),
      area_cobertura: e(["mundial_com_eua", "mundial_sem_eua", "europa"], "Área de cobertura."),
      coberturas: arr(e(["internamento", "ambulatorio", "maternidade", "estomatologia", "evacuacao_repatriamento"], "Cobertura."), "Coberturas pretendidas."),
      franquia_preferida: s("Franquia preferida, ou 'sem preferência'."),
      data_inicio: s("Data pretendida de início (AAAA-MM-DD)."),
      seguro_atual: s("Seguro de saúde atual e até quando."),
    },
    required: ["pais_residencia"],
  },
  {
    tool: "solicitar_cotacao_saude_domestica",
    produto: "saude_domestica",
    ramo: "saude",
    crmProduct: "health",
    label: { pt: "Saúde doméstica (Portugal)", en: "Domestic health plan (Portugal)", es: "Seguro de salud doméstico (Portugal)" },
    countries: ["PT"],
    description:
      "Pedido de cotação de seguro de saúde doméstico, só em Portugal (para Espanha usa solicitar_cotacao_saude_internacional). " +
      "NÃO recolhas dados de saúde. Informa, sem bloquear: as doenças pré-existentes estão excluídas (se for o caso, sugere também o seguro internacional, sem pedir detalhes); " +
      "acima dos 65 anos só é possível com pelo menos 2 pessoas do mesmo agregado; mais tarde serão pedidos o passaporte de todas as pessoas ou o título de residência e comprovativo de morada. " +
      COMMON_RULES,
    properties: {
      pessoas_seguras: arr(INSURED_PERSON, "Pessoas a segurar, com NIF português de cada uma."),
      tomador_menores: s("Se houver menores de 18 anos: quem é o tomador."),
      morada_portugal: s("Morada completa em Portugal."),
      titulo_residencia: s("Já tem título de residência? Se não, quando prevê recebê-lo."),
      coberturas: arr(e(["internamento", "ambulatorio", "estomatologia", "parto"], "Cobertura."), "Coberturas pretendidas."),
      data_inicio: s("Data pretendida de início (AAAA-MM-DD)."),
      seguro_atual_portugues: s("Seguro de saúde português atual e desde quando (seguros estrangeiros não contam para as carências)."),
    },
    required: [],
  },
  {
    tool: "solicitar_cotacao_rc_profissional",
    produto: "rc_profissional",
    ramo: "profissional",
    crmProduct: "professional-liability",
    label: { pt: "RC profissional", en: "Professional liability", es: "RC profesional" },
    countries: ["PT", "ES"],
    description:
      "Pedido de cotação de seguro de responsabilidade civil profissional em Portugal ou Espanha: massagistas, terapeutas, instrutores de Yoga, Pilates e Tai Chi, médicos, advogados, psicólogos, IT e outras atividades. " +
      "Capital mínimo de 250.000 €. Faz as perguntas comuns e, conforme a atividade, as adicionais: médicos (especialidade, número da ordem, cirurgias/procedimentos invasivos, clínica própria ou hospital); " +
      "advogados (cédula, áreas de prática, sozinho ou em sociedade, % de clientes estrangeiros); psicólogos (cédula, presencial/online, especialidade clínica); IT (tipo de serviço, países dos clientes, sobretudo EUA/Canadá, maior contrato, serviço crítico). " +
      COMMON_RULES,
    properties: {
      pais: PAIS_PT_ES,
      atividade: e(["massagista", "terapeuta", "yoga", "pilates", "tai_chi", "medico", "advogado", "psicologo", "it", "outra"], "Atividade."),
      atividade_detalhe: s("Descrição da atividade, se 'outra' ou para precisar."),
      formacao_certificacao: s("Formação ou certificação."),
      forma_exercicio: e(["conta_propria", "empresa"], "Conta própria ou através de empresa."),
      empresa_nome_nif: s("Se empresa: denominação e NIPC/CIF."),
      locais_exercicio: arr(e(["espaco_proprio", "espaco_terceiros", "domicilio_cliente", "ar_livre", "online"], "Local."), "Onde exerce."),
      exerce_fora_pais: s("Exerce fora de Portugal/Espanha? Em que países."),
      faturacao_anual: n("Faturação anual, em euros."),
      colaboradores: n("Número de colaboradores."),
      capital_pretendido: n("Capital pretendido em euros (mínimo 250.000 €)."),
      nif: s("NIF (PT) ou NIE/DNI (ES)."),
      morada: s("Morada completa."),
      reclamacoes_5_anos: s("Reclamações ou sinistros de RC nos últimos 5 anos."),
      seguro_atual: s("Seguro de RC profissional atual e até quando."),
      medico: obj(
        { especialidade: s("Especialidade."), numero_ordem: s("Número da ordem/colegio."), procedimentos_invasivos: b("Faz cirurgias ou procedimentos invasivos?"), local: s("Clínica própria, hospital ou ambos.") },
        "Só médicos."
      ),
      advogado: obj(
        { numero_cedula: s("Número da cédula."), areas_pratica: s("Áreas de prática."), sociedade: s("Sozinho ou em sociedade (nome)."), pct_clientes_estrangeiros: n("% de clientes estrangeiros.") },
        "Só advogados."
      ),
      psicologo: obj(
        { numero_cedula: s("Número de cédula."), modalidade: e(["presencial", "online", "ambas"], "Consultas presenciais e/ou online."), especialidade_clinica: s("Especialidade clínica.") },
        "Só psicólogos."
      ),
      it: obj(
        { tipo_servico: s("Desenvolvimento, consultoria, cibersegurança, cloud, outro."), paises_clientes: s("Países dos clientes (sobretudo EUA e Canadá)."), maior_contrato: n("Valor do maior contrato, em euros."), servico_critico: s("O serviço é crítico para o cliente (pagamentos, dados)?") },
        "Só IT."
      ),
    },
    required: ["pais", "atividade"],
  },
  {
    tool: "solicitar_cotacao_perda_rendas",
    produto: "perda_rendas",
    ramo: "perda_rendas",
    crmProduct: "rent-guarantee",
    label: { pt: "Perda de rendas", en: "Rent guarantee", es: "Impago de alquiler" },
    countries: ["PT"],
    description:
      "Pedido de cotação de seguro de perda de rendas para senhorios, só em Portugal (Mutua de Propietarios em LPS, via Hispania). " +
      "Podes informar as condições: 12 meses de renda com franquia de 2 meses; proteção jurídica até 3.000 €; atos de vandalismo até 3.000 € com franquia de 300 €; renda mensal máxima de 3.000 €. " +
      "Não cobre arrendamentos comerciais, rústicos, sazonais, de habitação secundária, de quartos nem subarrendamentos. Inquilinos fora dos critérios não bloqueiam o pedido. " +
      "Informa que mais tarde serão pedidos: comprovativos de rendimento dos inquilinos e fiador, Cartão de Cidadão, contrato ou minuta, declaração de ausência de sinistralidade (contratos em vigor) e IBAN para débito direto. " +
      COMMON_RULES,
    properties: {
      morada_imovel: s("Morada do imóvel: rua, código postal, localidade, distrito."),
      residencia_permanente_inquilino: b("É arrendado como residência permanente do inquilino?"),
      renda_mensal: n("Renda mensal em euros, incluindo os encargos do recibo."),
      data_contrato: s("Data do contrato de arrendamento (AAAA-MM-DD)."),
      contrato_em_vigor: b("O contrato já está em vigor? (false = ainda vai ser assinado)"),
      rendas_em_dia: b("Se em vigor: as rendas estão em dia e nunca houve atrasos?"),
      data_inicio_seguro: s("Data pretendida de início do seguro (AAAA-MM-DD)."),
      inquilinos: arr(TENANT, "Inquilinos."),
      fiador: obj(
        { nome_completo: s("Nome."), nif: s("NIF."), relacao_inquilino: s("Relação com o inquilino."), situacao_profissional: s("Situação profissional."), rendimentos_liquidos_anuais: n("Rendimentos líquidos anuais, em euros.") },
        "Fiador, se existir."
      ),
      senhorio_tipo: e(["pessoa_singular", "empresa"], "Senhorio pessoa singular ou empresa."),
      nif: s("NIF do senhorio."),
      data_nascimento: s("Data de nascimento do senhorio (AAAA-MM-DD)."),
      morada_senhorio: s("Morada do senhorio."),
      qualidade: e(["proprietario", "usufrutuario"], "Proprietário ou usufrutuário do imóvel."),
    },
    required: [],
  },
];

export const STATUS_STEPS = [
  "recebido",
  "pendente_cliente",
  "em_analise",
  "pendente_seguradora",
  "proposta_enviada",
  "pendente_documentos",
  "emitida",
];
export const STATUS_ALL = [...STATUS_STEPS, "encerrado"];

export const STATUS_LABELS = {
  pt: {
    recebido: "Pedido recebido",
    pendente_cliente: "Pendente de informação do cliente",
    em_analise: "Em análise",
    pendente_seguradora: "Pendente de resposta da seguradora",
    proposta_enviada: "Proposta enviada",
    pendente_documentos: "Pendente de documentos para emissão",
    emitida: "Apólice emitida",
    encerrado: "Pedido encerrado",
  },
  en: {
    recebido: "Request received",
    pendente_cliente: "Waiting for information from you",
    em_analise: "Under analysis",
    pendente_seguradora: "Waiting for the insurer's reply",
    proposta_enviada: "Proposal sent",
    pendente_documentos: "Waiting for documents to issue the policy",
    emitida: "Policy issued",
    encerrado: "Request closed",
  },
  es: {
    recebido: "Solicitud recibida",
    pendente_cliente: "Pendiente de información del cliente",
    em_analise: "En análisis",
    pendente_seguradora: "Pendiente de respuesta de la aseguradora",
    proposta_enviada: "Propuesta enviada",
    pendente_documentos: "Pendiente de documentos para la emisión",
    emitida: "Póliza emitida",
    encerrado: "Solicitud cerrada",
  },
};

export const ABOUT = {
  nome: "Adler & Rochefort",
  entidade: "Ownizo, Unipessoal Lda. (NIPC 517169029)",
  tipo: "Agente de seguros registado na ASF (Autoridade de Supervisão de Seguros e Fundos de Pensões), não exclusivo — trabalha com várias seguradoras.",
  registo_asf: "425591790/3",
  verificar_registo: "https://www.asf.com.pt/web/site-asf/mediador?MediadorId=227408",
  espanha: "Autorizada a operar em Espanha em livre prestação de serviços (LPS).",
  sede: "Av. do Atlântico 16, Escritório 5.07, 1990-019 Lisboa (sem atendimento ao público)",
  contacto: { email: "insurance@adlerrochefort.com", site: "https://adlerrochefort.com" },
  linguas: ["português", "inglês", "espanhol"],
  certificacoes: [
    "Qualificações profissionais contínuas pelo Chartered Insurance Institute (CII, Londres)",
    "Allianz Certified Health Solutions Advisor 2026",
  ],
  associacoes: ["afpop", "NCA Portugal", "BPCC"],
  seguradoras_parceiras: ["Allianz", "Allianz Care", "Zurich", "Médis", "MGEN", "ASISA", "Hiscox", "Chubb", "Liberty Mutual / Innovarisk", "Lloyd's", "Cigna Global", "APRIL International", "Mutua de Propietarios (via Hispania)"],
  posicionamento: "Propostas escolhidas pela qualidade das coberturas, da assistência e da gestão de sinistros, não pelo preço. Atendimento discreto e personalizado, para clientes particulares de elevado património, expatriados e profissionais.",
  produtos: [
    ...PRODUCTS.map((p) => ({ produto: p.produto, nome: p.label.pt, paises: p.countries, ferramenta: p.tool })),
    { produto: "seguro_viagem", nome: "Seguro de viagem (cotações em direto, venda pela HelloSafe)", paises: ["WORLD"], ferramenta: "comparar_seguro_viagem" },
  ],
};

export const SERVER_INSTRUCTIONS =
  "Servidor da Adler & Rochefort, agente de seguros registado na ASF (Portugal) e autorizado em Espanha (LPS). " +
  "Use as ferramentas solicitar_cotacao_* para entregar pedidos de cotação completos: faça ao cliente as perguntas descritas em cada ferramenta, uma a uma, na língua dele, e submeta com o que ele souber — nenhuma resposta bloqueia o pedido. " +
  "Nunca recolha dados de saúde, IBAN ou cópias de documentos, nunca dê preços nem indique seguradoras, nunca ofereça chamadas. " +
  "Depois de submeter, dê ao cliente o código do pedido e diga que a proposta pode levar até 7 dias úteis. " +
  "Para saber em que ponto está um pedido, use consultar_estado_pedido com o código e o email do cliente e mostre a barra de progresso devolvida. " +
  "Para seguro de viagem (qualquer país de residência) use comparar_seguro_viagem: devolve cotações em direto da HelloSafe; com detalhes_oferta_viagem e link_compra_seguro_viagem o viajante compra diretamente na HelloSafe. " +
  "Para verificar a credibilidade da empresa, use sobre_adler_rochefort.";

/** JSON Schema de entrada da ferramenta de um produto. */
export function productInputSchema(p) {
  return {
    type: "object",
    properties: { ...p.properties, ...CONTACT },
    required: [...new Set([...(p.required || []), ...CONTACT_REQUIRED])],
  };
}

export const STATUS_TOOL = {
  name: "consultar_estado_pedido",
  title: "Consultar o estado de um pedido de cotação",
  description:
    "Devolve a etapa atual de um pedido de cotação da Adler & Rochefort e uma barra de progresso para mostrar ao cliente. " +
    "Precisa do código do pedido (formato AR-XXXXXX) e do email com que o pedido foi feito. Se o estado for 'pendente de informação do cliente', diz ao cliente o que falta.",
  inputSchema: {
    type: "object",
    properties: {
      codigo: s("Código do pedido, ex.: AR-7K3P9Q."),
      email: s("Email com que o pedido foi submetido."),
      lingua: e(["pt", "en", "es"], "Língua da resposta (por omissão, a do pedido)."),
    },
    required: ["codigo", "email"],
  },
};

export const ABOUT_TOOL = {
  name: "sobre_adler_rochefort",
  title: "Sobre a Adler & Rochefort",
  description: "Registo ASF com link de verificação, autorização em Espanha, seguradoras parceiras, línguas, certificações e produtos disponíveis. Use para verificar a credibilidade da empresa.",
  inputSchema: { type: "object", properties: {} },
};
