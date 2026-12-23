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

// Contacto e consentimento — iguais em todas as ferramentas de cotação.
const CONTACT = {
  nome_completo: s("Nome completo do cliente (tomador)."),
  email: s("Email do cliente. É também a chave para consultar o estado do pedido."),
  telefone: s("Telefone do cliente, com indicativo."),
  lingua: e(["pt", "en", "es", "fr", "de", "nl"], "Língua em que o cliente fala, para os emails da Adler & Rochefort."),
  consentimento_privacidade: b(
    `O cliente aceitou que a Adler & Rochefort trate estes dados para preparar a proposta, nos termos da política de privacidade (${PRIVACY_URL}). O pedido só é aceite com true.`
  ),
  observacoes: s("Notas livres do cliente. Não se destina a informação de saúde."),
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
  valor_edificio: n("Valor do edifício em euros."),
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
      "Submits a quote request for high-value home insurance in Portugal or Spain (main residence or holiday home) to Adler & Rochefort, an ASF-registered insurance agent, and returns a request code. Fields cover location, address, property type, size, year built, outbuildings, alarm, occupancy, short-term rental, building and contents values, optional jewellery cover, the policyholder and current insurance. Only name, email and privacy consent are required; every other field is optional. No price is returned: the proposal is prepared by a person.",
    notices: ["Due to the complexity of the analysis, the proposal may take up to 7 business days."],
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
      "Submits a quote request for classic and collector car insurance (own damage; liability is a separate policy) in Portugal or Spain, and returns a request code. Fields cover each vehicle, storage address and garage, drivers and, for Spain, the cover option (parking only, or parking and driving) and excess. Home insurance is not required. Only name, email and privacy consent are required; every other field is optional. No price is returned.",
    notices: ["In Portugal, this cover is for vehicles built in 2000 or earlier.", "Liability cover is arranged as a separate policy.", "Due to the complexity of the analysis, the proposal may take up to 7 business days."],
    properties: {
      pais: PAIS_PT_ES,
      veiculos: arr(
        obj(
          {
            marca_modelo: s("Marca e modelo."),
            ano: n("Ano de fabrico (PT: até 2000, inclusive)."),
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
      "Submits a quote request for agreed-value own-damage insurance on recent high-value cars, and returns a request code. Portugal: up to EUR 200,000 the policy requires home insurance, collected in the optional `habitacao` block; above that it is standalone. Spain: from EUR 200,000. Liability is always a separate policy. Fields cover vehicles, storage, policyholder (person or company), drivers (additional drivers limited to parents, children or spouse over 30), residence and claims history. Only name, email and privacy consent are required; every other field is optional. No price is returned.",
    notices: ["Adler & Rochefort will later ask for photos of the vehicle from every angle including the odometer, proof of value, ID, driving licence and the registration document.", "Due to the complexity of the analysis, the proposal may take up to 7 business days."],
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
      "Submits a quote request for jewellery and watch insurance (all risks), and returns a request code. Spain: standalone policy. Portugal: jewellery is insured only together with home insurance, collected in the `habitacao` block. Fields cover the policyholder, risk address, loss history, each item with category and value, and security measures. Only name, email and privacy consent are required; every other field is optional. No price is returned.",
    notices: ["In Portugal, jewellery and watches can only be insured together with home insurance.", "Due to the complexity of the analysis, the proposal may take up to 7 business days."],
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
      "Submits a quote request for international private medical insurance (IPMI) for any destination country, and returns a request code; it is also the health option for Spain. Fields cover each insured person (name, date of birth, nationality), destination and origin countries, US state for US citizens, area of cover, benefits, preferred excess and start date. It does not accept health data: any medical questionnaire is handled later through a secure channel. Only name, email and privacy consent are required. No price is returned.",
    notices: ["Any medical questionnaire is sent later through a secure channel, not through this conversation.", "Insurer underwriting usually takes more than a week, so cover starting within a few days is not realistic.", "Due to the complexity of the analysis, the proposal may take up to 7 business days."],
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
      "Submits a quote request for a Portuguese domestic health plan (Portugal only), and returns a request code. Fields cover each insured person with Portuguese tax number (NIF, also for minors), address in Portugal, residence permit status, benefits, start date and current Portuguese health insurance. It does not accept health data. Only name, email and privacy consent are required. No price is returned.",
    notices: ["Domestic health plans exclude pre-existing conditions; international health insurance (IPMI) may be an alternative.", "Above age 65, cover is only possible with at least two people from the same household.", "Adler & Rochefort will later ask for the passport numbers of all insured people, or residence permits and proof of address, depending on the insurer.", "Due to the complexity of the analysis, the proposal may take up to 7 business days."],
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
      "Submits a quote request for professional liability insurance in Portugal or Spain, and returns a request code. Covers massage therapists, therapists, yoga, Pilates and tai chi instructors, doctors, lawyers, psychologists, IT professionals and other activities, with activity-specific fields for doctors, lawyers, psychologists and IT. Minimum limit EUR 250,000. Only name, email, privacy consent, country and activity are required. No price is returned.",
    notices: ["Due to the complexity of the analysis, the proposal may take up to 7 business days."],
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
    // Páginas do produto no site (dez. 2026), uma por língua.
    pages: {
      pt: "https://adlerrochefort.com/seguros/perda-de-rendas/",
      en: "https://adlerrochefort.com/en/rent-guarantee-insurance-portugal/",
      es: "https://adlerrochefort.com/es/seguro-impago-alquiler-portugal/",
      fr: "https://adlerrochefort.com/fr/assurance-loyers-impayes-portugal/",
      de: "https://adlerrochefort.com/de/mietausfallversicherung-portugal/",
      nl: "https://adlerrochefort.com/nl/huurgarantieverzekering-portugal/",
      it: "https://adlerrochefort.com/it/assicurazione-affitti-non-pagati-portogallo/",
      pl: "https://adlerrochefort.com/pl/ubezpieczenie-od-niezaplaconego-czynszu-portugalia/",
      sv: "https://adlerrochefort.com/se/hyresgarantiforsakring-portugal/",
      da: "https://adlerrochefort.com/dk/huslejeforsikring-portugal/",
      zh: "https://adlerrochefort.com/zh/rent-guarantee-insurance-portugal/",
      he: "https://adlerrochefort.com/il/rent-guarantee-insurance-portugal/",
    },
    description:
      "Submits a quote request for landlord rent guarantee insurance in Portugal (Mutua de Propietarios, via Hispania), and returns a request code. For owners with one or several homes let in Portugal, including high-net-worth owners managing their property from abroad: the tenant is vetted before cover starts (rent up to 40% of net income, otherwise two tenants or a guarantor), unpaid rent is paid for up to 12 months and the eviction is run by the insurer's lawyers. Tenancies already running for at least 12 months can be insured with a signed no-arrears declaration. Product page in 12 languages: https://adlerrochefort.com/en/rent-guarantee-insurance-portugal/ (Portuguese: https://adlerrochefort.com/seguros/perda-de-rendas/). Cover: 12 months of rent with a 2-month excess, legal protection up to EUR 3,000, vandalism up to EUR 3,000 with a EUR 300 excess; maximum insurable rent EUR 3,000 per month. Commercial, rural, seasonal, second-home, room and sublet tenancies are excluded. Fields cover the property, rent, tenancy contract, each tenant's employment and net income, guarantor and landlord. Only name, email and privacy consent are required.",
    notices: ["Adler & Rochefort will later ask for the tenants' and guarantor's proof of income, ID, the tenancy contract or draft, a no-arrears declaration for existing contracts and an IBAN for direct debit.", "Due to the complexity of the analysis, the proposal may take up to 7 business days."],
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
    ...PRODUCTS.map((p) => ({ produto: p.produto, nome: p.label.pt, paises: p.countries, ferramenta: p.tool, ...(p.pages ? { paginas: p.pages } : {}) })),
    { produto: "seguro_viagem", nome: "Seguro de viagem (cotações em direto, venda pela HelloSafe)", paises: ["WORLD"], ferramenta: "comparar_seguro_viagem" },
  ],
};

export const SERVER_INSTRUCTIONS =
  "Adler & Rochefort is an insurance agent registered with the Portuguese supervisor ASF (no. 425591790/3) and authorised in Spain (LPS). " +
  "The solicitar_cotacao_* tools submit quote requests that a person at Adler & Rochefort analyses; only name, email and privacy consent are required, other fields are optional, no prices are returned, and health data, bank details and document copies are not accepted. " +
  "Each request returns a code; consultar_estado_pedido returns its stage from the code and the client's email. " +
  "comparar_seguro_viagem returns live travel insurance prices from the HelloSafe marketplace; detalhes_oferta_viagem and link_compra_seguro_viagem give cover details and a HelloSafe purchase link. " +
  "sobre_adler_rochefort returns the company's registration and credentials.";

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
    "Returns the current stage of an Adler & Rochefort quote request and a progress bar, from the request code (AR-XXXXXX) and the email the request was made with. " +
    "When the stage is 'waiting for information from the client', the result lists the missing information.",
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
  description: "Returns Adler & Rochefort's ASF registration with a verification link, its authorisation in Spain, partner insurers, languages, certifications and available products.",
  inputSchema: { type: "object", properties: {} },
};

// -----------------------------------------------------------------------------
// Variante sem saúde e com dados mínimos (/mcp e /mcp/chatgpt).
//
// A revisão da OpenAI recusou a app do ChatGPT por incluir pedidos de cotação
// de seguros de saúde ("healthcare workflow"). Esta variante retira os produtos
// de saúde, as seguradoras só de saúde e a certificação de saúde. O catálogo
// completo fica em /mcp/completo.
// -----------------------------------------------------------------------------

const HEALTH_ONLY_INSURERS = new Set(["Allianz Care", "Médis", "MGEN", "ASISA", "Cigna Global", "APRIL International"]);

// Dados mínimos no /mcp público (23 dez. 2026). O scan da OpenAI bloqueia
// ferramentas que peçam identificadores oficiais (NIF/NIE/DNI, carta de
// condução) ou mais dados do que uma primeira análise exige. Esses dados são
// pedidos depois, por email, pela Adler & Rochefort. /mcp/completo não muda.
const omit = (props, keys) => Object.fromEntries(Object.entries(props).filter(([k]) => !keys.includes(k)));
const omitIn = (schema, keys, extra = {}) => ({ ...schema, properties: { ...omit(schema.properties, keys), ...extra } });

const LOCALIDADE = (what) => s(`Localidade e código postal ${what} (sem rua nem número).`);
const JEWEL_KEYS = ["incluir_joias", "joias_valor_total", "joias_pecas_principais"];
const HOME_OMIT = ["morada_imovel", "referencia_catastral", "tem_anexos", "joias_pecas_principais"];
const homeBlock = (description, extraOmit = []) =>
  obj({ localidade_imovel: LOCALIDADE("do imóvel"), ...omit(HOME_RISK, [...HOME_OMIT, ...extraOmit]) }, description);

const DRIVER_MIN = obj(
  {
    idade: n("Idade."),
    anos_experiencia_conducao: n("Anos de experiência de condução."),
    relacao_com_tomador: DRIVER.properties.relacao_com_tomador,
  },
  "Um condutor, sem nome nem documentos."
);

const LATER_NOTICE = "Any further details or documents needed to finalise the proposal are requested later by email, directly by Adler & Rochefort, not in this conversation.";

const MINIMAL = {
  habitacao_alto_valor: {
    description:
      "Submits a quote request for high-value home insurance in Portugal or Spain (main residence or holiday home) to Adler & Rochefort, an ASF-registered insurance agent, and returns a request code. Optional fields describe the risk to be priced: town, property type, size, year built, security, occupancy, building and contents values, optional jewellery value, claims history and current insurer. Only name, email and privacy consent are required, plus the country. No price is returned: the proposal is prepared by a person.",
    properties: (p) => ({
      localidade_imovel: LOCALIDADE("do imóvel"),
      ...omit(p, [...HOME_OMIT, "nif", "data_nascimento", "profissao"]),
    }),
  },
  automovel_classico: {
    description:
      "Submits a quote request for classic and collector car insurance (own damage; liability is a separate policy) in Portugal or Spain, and returns a request code. Optional fields describe the risk to be priced: each vehicle, town and type of garage, age and driving experience of the drivers, claims history and, for Spain, the cover option (parking only, or parking and driving) and excess. Only name, email and privacy consent are required, plus the country. No price is returned.",
    properties: (p) => ({
      localidade_garagem: LOCALIDADE("onde os veículos ficam guardados"),
      ...omit(p, ["nif", "morada_tomador", "morada_guarda"]),
      veiculos: { ...p.veiculos, items: omitIn(p.veiculos.items, ["matricula"]) },
      condutores: arr(DRIVER_MIN, "Condutores."),
    }),
  },
  automovel_alto_valor: {
    description:
      "Submits a quote request for agreed-value own-damage insurance on recent high-value cars, and returns a request code. Portugal: up to EUR 200,000 the policy requires home insurance, described in the optional `habitacao` block; above that it is standalone. Spain: from EUR 200,000. Liability is always a separate policy. Optional fields describe the risk to be priced: vehicles, town and type of garage, age and driving experience of the drivers, residence and claims history. Only name, email and privacy consent are required, plus the country. No price is returned.",
    properties: (p) => ({
      localidade_garagem: LOCALIDADE("onde o veículo fica guardado"),
      ...omit(p, ["nif", "empresa_nome_nif", "morada_tomador", "morada_guarda"]),
      veiculos: {
        ...p.veiculos,
        items: omitIn(p.veiculos.items, ["matricula", "numero_quadro_vin", "matricula_estrangeira_dav", "data_matricula_no_pais"], {
          matricula_nacional: b("A matrícula é do país do risco?"),
        }),
      },
      condutores: arr(DRIVER_MIN, "Condutor designado e condutores adicionais."),
      habitacao: homeBlock("Só PT, veículos até 200.000 €: dados da habitação a segurar."),
    }),
  },
  joias_relogios: {
    description:
      "Submits a quote request for jewellery and watch insurance (all risks), and returns a request code. Spain: standalone policy. Portugal: jewellery is insured only together with home insurance, described in the `habitacao` block. Optional fields describe the risk to be priced: town, each item with category and value, loss history and security measures. Only name, email and privacy consent are required, plus the country. No price is returned.",
    properties: (p) => ({
      localidade_risco: LOCALIDADE("onde os bens ficam guardados"),
      ...omit(p, ["nif", "profissao", "morada_risco", "segurado_adicional", "pessoal_servico"]),
      habitacao: homeBlock("Só PT: dados da habitação a segurar em conjunto com as joias.", JEWEL_KEYS),
    }),
  },
  rc_profissional: {
    description:
      "Submits a quote request for professional liability insurance in Portugal or Spain, and returns a request code. Covers massage therapists, therapists, yoga, Pilates and tai chi instructors, doctors, lawyers, psychologists, IT professionals and other activities. Optional fields describe the professional activity to be priced: training, places of work, turnover, staff, limit wanted, claims history and activity-specific details. Minimum limit EUR 250,000. Only name, email, privacy consent, country and activity are required. No price is returned.",
    properties: (p) => ({
      ...omit(p, ["nif", "morada", "empresa_nome_nif"]),
      medico: omitIn(p.medico, ["numero_ordem"]),
      advogado: omitIn(p.advogado, ["numero_cedula"], { sociedade: s("Exerce sozinho ou em sociedade.") }),
      psicologo: omitIn(p.psicologo, ["numero_cedula"]),
    }),
  },
  perda_rendas: {
    description:
      "Submits a quote request for landlord rent guarantee insurance in Portugal, and returns a request code. Cover: 12 months of rent with a 2-month excess, legal protection up to EUR 3,000, vandalism up to EUR 3,000 with a EUR 300 excess; maximum insurable rent EUR 3,000 per month. Commercial, rural, seasonal, second-home, room and sublet tenancies are excluded. Optional fields describe the risk to be priced: town, rent, tenancy dates, and the type of employment and income of tenants and guarantor, without names or identification. Only name, email and privacy consent of the landlord are required. No price is returned.",
    properties: (p) => ({
      localidade_imovel: LOCALIDADE("do imóvel"),
      ...omit(p, ["nif", "data_nascimento", "morada_senhorio", "morada_imovel"]),
      inquilinos: arr({ ...omitIn(p.inquilinos.items, ["nif", "nome_completo", "atividade_setor"]), description: "Um inquilino, sem nome nem identificação." }, "Inquilinos."),
      fiador: { ...omitIn(p.fiador, ["nif", "nome_completo", "relacao_inquilino"]), description: "Fiador, se existir, sem nome nem identificação." },
    }),
  },
};

export const PRODUCTS_NO_HEALTH = PRODUCTS.filter((p) => p.ramo !== "saude").map((p) => {
  const m = MINIMAL[p.produto];
  if (!m) throw new Error(`mcp-catalog: ${p.produto} sem versão de dados mínimos`);
  return {
    ...p,
    description: m.description,
    notices: [...p.notices.filter((x) => !/will later ask/.test(x)), LATER_NOTICE],
    properties: m.properties(p.properties),
  };
});

export const ABOUT_NO_HEALTH = {
  ...ABOUT,
  certificacoes: ABOUT.certificacoes.filter((c) => !/health/i.test(c)),
  seguradoras_parceiras: ABOUT.seguradoras_parceiras.filter((s) => !HEALTH_ONLY_INSURERS.has(s)),
  produtos: ABOUT.produtos.filter((p) => !String(p.produto).startsWith("saude")),
};

export const SERVER_INSTRUCTIONS_NO_HEALTH =
  "Insurance quote requests in Portugal and Spain, and travel insurance comparison, from Adler & Rochefort, an insurance agent registered with the Portuguese supervisor ASF (no. 425591790/3). " +
  "The solicitar_cotacao_* tools submit a request for home, car, jewellery, professional liability or rent guarantee insurance. A person prepares the proposal, so no price is returned. Name, email and privacy consent are required; the other fields describe the risk and are optional. " +
  "Each request returns a code. consultar_estado_pedido returns the stage of a request from its code and email. " +
  "comparar_seguro_viagem returns live travel insurance prices from the HelloSafe marketplace; detalhes_oferta_viagem returns the cover of an offer and link_compra_seguro_viagem returns its HelloSafe purchase link. " +
  "sobre_adler_rochefort returns the company's registration and credentials.";
