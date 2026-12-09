#!/usr/bin/env python3
"""
Seguro de perda de rendas (Mutua de Propietarios, via Hispania) — dez. 2026.

Gera duas páginas a partir de templates existentes do site (chrome, nav,
footer e CSS iguais aos das restantes páginas):

  PT  /seguros/perda-de-rendas/                     (template: /seguros/casa-desocupada/)
  EN  /en/rent-guarantee-insurance-portugal/        (template: /en/art-jewellery-watches-insurance/)

Todo o conteúdo assenta na Ficha de Produto v2 (18/03/2023), no IPID, nas
Condições Gerais/Especiais e no modelo de Condições Particulares da Mutua de
Propietarios, e nas indicações do Hugo (taxa de esforço até 40%, advogado
próprio até 3.000 €, inquilinos já instalados com 12 meses + declaração).

Idempotente: correr de novo reescreve as duas páginas.
Run: python3 scripts/build-perda-rendas-pages.py
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from perda_rendas_i18n import T as I18N, TENANCY_VALUES, TENANT_VALUES  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent / "public"
SITE = "https://adlerrochefort.com"
PT_PATH = "/seguros/perda-de-rendas/"
EN_PATH = "/en/rent-guarantee-insurance-portugal/"
MODIFIED = "2026-12-09"

LANGS = [
    # (href pt-page, href en-page, href other, lang, dir, hreflang, label)
    ("pt-PT", "ltr", "pt-PT", "Português"),
    ("en", "ltr", "en-GB", "English"),
    ("nl", "ltr", "nl", "Nederlands"),
    ("fr", "ltr", "fr", "Français"),
    ("de", "ltr", "de", "Deutsch"),
    ("es", "ltr", "es", "Español"),
    ("it", "ltr", "it-IT", "Italiano"),
    ("pl", "ltr", "pl-PL", "Polski"),
    ("sv", "ltr", "sv-SE", "Svenska"),
    ("da", "ltr", "da-DK", "Dansk"),
    ("zh-CN", "ltr", "zh-CN", "简体中文"),
    ("he", "rtl", "he-IL", "עברית"),
]
HOMES = {
    "nl": "/nl/", "fr": "/fr/", "de": "/de/", "es": "/es/", "it": "/it/", "pl": "/pl/",
    "sv": "/se/", "da": "/dk/", "zh-CN": "/zh/", "he": "/il/",
}


def lang_path(lang):
    if lang == "pt-PT":
        return PT_PATH
    if lang == "en":
        return EN_PATH
    return I18N[lang]["path"]


def langsel_items(current, home_note=None):
    out = []
    for lang, d, hl, label in LANGS:
        cur = ' aria-current="true"' if lang == current else ""
        out.append(f'<li><a href="{lang_path(lang)}" lang="{lang}" dir="{d}" hreflang="{hl}"{cur}><span>{label}</span></a></li>')
    return "\n          ".join(out)


def noscript_items(current):
    out = []
    for lang, d, hl, label in LANGS:
        cur = ' aria-current="true"' if lang == current else ""
        out.append(f'<li><a href="{lang_path(lang)}" lang="{lang}"{cur}>{label}</a></li>')
    return "\n          ".join(out)


def esc(s):
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")


def build(template, out_path, *, lang_code, current, home_note, title, desc, path, main, jsonld, og_locale=None, extra_head=""):
    s = (ROOT / template).read_text(encoding="utf-8")
    url = SITE + path

    s = re.sub(r"<title>.*?</title>", f"<title>{esc(title)}</title>", s, count=1, flags=re.S)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(desc)}">', s, count=1)
    s = re.sub(r'<meta name="keywords" content="[^"]*">\n?', "", s)
    s = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{esc(title)}">', s)
    s = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{esc(desc)}">', s)
    s = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}">', s)
    s = re.sub(r'<meta name="twitter:title" content="[^"]*">', f'<meta name="twitter:title" content="{esc(title)}">', s)
    s = re.sub(r'<meta name="twitter:description" content="[^"]*">', f'<meta name="twitter:description" content="{esc(desc)}">', s)

    # hreflang: every language version of this product page.
    s = re.sub(r'[ \t]*<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n', "", s)
    alts = "".join(f'<link rel="alternate" hreflang="{hl}" href="{SITE}{lang_path(lang)}">\n' for lang, d, hl, label in LANGS)
    alts += f'<link rel="alternate" hreflang="x-default" href="{SITE}{EN_PATH}">\n'
    s = re.sub(r'<link rel="canonical" href="[^"]*">\n', f'<link rel="canonical" href="{url}">\n' + alts, s, count=1)

    # structured data: drop the template's, add ours
    s = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', "", s, flags=re.S)
    s = s.replace("</head>", f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>\n</head>', 1)

    # template-specific form scripts (guarded, but irrelevant here)
    s = re.sub(r"<script>\s*\(function \(\) \{\s*var nat = document\.getElementById\('ihq-nationality'\).*?</script>\n?", "", s, flags=re.S)

    # language selectors
    items = langsel_items(current, home_note)
    s = re.sub(r'(<ul class="ar-langsel-menu"[^>]*>)(.*?)(</ul>)', lambda m: m.group(1) + "\n          " + items + "\n        " + m.group(3), s, flags=re.S)
    s = re.sub(r'(<ul class="footer-col-links footer-langs ar-langsel-fallback">)(.*?)(</ul>)', lambda m: m.group(1) + "\n          " + noscript_items(current) + "\n        " + m.group(3), s, flags=re.S)

    # breadcrumb that some templates render between the nav and <main>
    i = s.find("<main")
    pre, post = s[:i], s[i:]
    pre = re.sub(r'<nav class="breadcrumb"[^>]*>.*?</nav>\s*$', "", pre, flags=re.S)
    s = pre + post

    # main
    s = re.sub(r"<main[^>]*>.*?</main>", lambda m: main, s, count=1, flags=re.S)
    if extra_head:
        s = s.replace("</head>", extra_head + "\n</head>", 1)

    out = ROOT / out_path.strip("/") / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8")
    print("wrote", out.relative_to(ROOT.parent))


def faq_ld(faqs):
    return {
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", a)}}
            for q, a in faqs
        ],
    }


def graph(lang, path, title, desc, service_name, crumbs, faqs):
    url = SITE + path
    return {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "InsuranceAgency", "@id": f"{SITE}/#organization", "name": "Adler & Rochefort", "url": f"{SITE}/",
             "identifier": {"@type": "PropertyValue", "name": "Registo ASF", "value": "425591790/3"}},
            {"@type": "Person", "@id": f"{SITE}/#hugo-goncalves", "name": "Hugo Gonçalves",
             "jobTitle": "Founder & Risk Management Specialist", "worksFor": {"@id": f"{SITE}/#organization"}},
            {"@type": "Service", "@id": f"{url}#service", "name": service_name, "description": desc, "url": url,
             "serviceType": service_name, "provider": {"@id": f"{SITE}/#organization"},
             "areaServed": [{"@type": "Country", "name": "Portugal"}]},
            {"@type": "WebPage", "@id": f"{url}#webpage", "url": url, "name": title, "description": desc,
             "inLanguage": lang, "dateModified": MODIFIED, "author": {"@id": f"{SITE}/#hugo-goncalves"},
             "reviewedBy": {"@id": f"{SITE}/#hugo-goncalves"}, "about": {"@id": f"{url}#service"}},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + p} for i, (n, p) in enumerate(crumbs)]},
            faq_ld(faqs),
        ],
    }


def faq_html(faqs):
    return "\n    ".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in faqs)


# ---------------------------------------------------------------------------
# PT
# ---------------------------------------------------------------------------
PT_TITLE = "Seguro de Perda de Rendas para Senhorios | Adler & Rochefort"
PT_DESC = ("Seguro de perda de rendas para proprietários em Portugal: até 12 meses de renda se o inquilino deixar de pagar, "
           "despejo tratado pelos advogados da seguradora e proteção jurídica. Mediador de seguros registado na ASF.")

PT_FAQ = [
    ("O seguro paga logo a partir da primeira renda em falta?",
     "Não. Os dois primeiros meses em falta são a franquia e ficam a cargo do proprietário. A partir daí, o seguro paga as rendas em falta até ao limite de 12 meses."),
    ("Quando é que recebo o dinheiro?",
     "As rendas são regularizadas quando existir sentença ou título executivo do Balcão Nacional do Arrendamento. Se o procedimento de despejo for iniciado até 3 meses depois da primeira renda em falta, pode pedir à seguradora um adiantamento das rendas acima da franquia e, depois, adiantamentos mensais até ao limite garantido."),
    ("Posso escolher o meu próprio advogado?",
     "Pode. Por defeito, o despejo e a reclamação das rendas são tratados pelos advogados da seguradora. Se preferir um advogado da sua escolha, as despesas ficam garantidas até 3.000 €."),
    ("Posso fazer o seguro com um inquilino que já lá vive?",
     "Sim, desde que o inquilino esteja no imóvel há pelo menos 12 meses e as rendas estejam em dia. Basta assinar a Declaração de Ausência de Sinistralidade, que confirma que nunca houve faltas nem atrasos de pagamento."),
    ("O seguro serve para alojamento local, quartos ou casas de férias?",
     "Não. Destina-se apenas a contratos de arrendamento habitacional ao abrigo do NRAU. Ficam excluídos arrendamentos de temporada, de quartos, de habitações secundárias, comerciais, rústicos, subarrendamentos e imóveis sem condições legais de habitabilidade."),
    ("Qual é a renda máxima que posso segurar?",
     "3.000 € por mês. O capital seguro é o valor total do recibo mensal de renda, incluindo os encargos que nele constem."),
    ("Que prazo tenho para comunicar a falta de pagamento?",
     "Até 45 dias a contar da primeira renda em falta. A participação é feita por nosso intermédio."),
    ("E se o rendimento do inquilino não chegar para a taxa de esforço?",
     "Com uma taxa de esforço acima de 40%, o risco pode ser aceite com dois inquilinos no contrato, cujos rendimentos se somam, ou com um fiador."),
]

PT_MAIN = f"""<main>
<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Início</a><span>&rsaquo;</span><a href="/seguros/">Seguros</a><span>&rsaquo;</span>Perda de rendas</nav>

<section class="lp-hero">
  <div class="lp-hero-inner">
    <div>
      <h1>Seguro de <em>perda de rendas</em></h1>
      <p class="lp-hero-sub">Para proprietários que arrendam habitação em Portugal. Se o inquilino deixar de pagar, o seguro paga as rendas em falta até 12 meses, e os advogados da seguradora tratam do despejo e do processo em tribunal. Analisamos o inquilino antes de contratar e acompanhamos o sinistro do princípio ao fim.</p>
      <div class="lp-hero-actions">
        <a href="#pedido" class="btn-primary">Pedir proposta</a>
        <a href="https://wa.me/351928226570?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20seguro%20de%20perda%20de%20rendas." class="btn-ghost" rel="noopener" target="_blank">Falar com um mediador de seguros</a>
      </div>
      <div class="lp-trust">
        <div>Até 12 rendas</div>
        <div>Despejo e tribunal incluídos</div>
        <div>ASF n.º 425591790/3</div>
      </div>
    </div>
    <div id="pedido">
<div class="lp-form-card fade-up">
  <h2>Pedir proposta</h2>
  <p class="lp-form-sub">Comece pelo essencial. Depois pedimos-lhe por email os dados e documentos do inquilino. Por se tratar de propostas específicas, que exigem uma análise detalhada do risco, os prazos de resposta podem variar.</p>
  <form name="cotacao-perda-rendas" method="POST" data-netlify="true" netlify-honeypot="bot-field" action="/obrigado/">
    <input type="hidden" name="form-name" value="cotacao-perda-rendas"><input type="hidden" name="utm_source" value=""><input type="hidden" name="utm_medium" value=""><input type="hidden" name="utm_campaign" value=""><input type="hidden" name="utm_content" value=""><input type="hidden" name="utm_term" value="">
    <input type="hidden" name="ramo" value="Perda de rendas">
    <input type="hidden" name="source" value="landing:perda-de-rendas">
    <input type="hidden" name="source_url" id="cotacao-perda-rendas-source" value="{SITE}{PT_PATH}">
    <p style="display:none"><label>Don't fill this out: <input name="bot-field"></label></p>
    <div class="lp-form-grid">
      <div class="field"><label for="pr-nome">Nome *</label><input type="text" id="pr-nome" name="nome" autocomplete="name" placeholder="O seu nome" required></div>
      <div class="field"><label for="pr-email">Email *</label><input type="email" id="pr-email" name="email" autocomplete="email" placeholder="o.seu@email.com" required></div>
      <div class="field"><label for="pr-tel">Telefone / WhatsApp *</label><input type="tel" id="pr-tel" name="telefone" autocomplete="tel" placeholder="+351 …" required></div>
      <div class="field"><label for="pr-local">Localidade do imóvel</label><input type="text" id="pr-local" name="localidade_imovel" placeholder="Ex.: Lisboa, Porto, Faro"></div>
      <div class="field"><label for="pr-renda">Renda mensal (€)</label><input type="number" id="pr-renda" name="renda_mensal" min="0" max="100000" step="1" inputmode="numeric" placeholder="Ex.: 1200"></div>
      <div class="field"><label for="pr-contrato">Contrato de arrendamento</label><select id="pr-contrato" name="situacao_contrato"><option value="">Seleccione…</option><option value="Novo, ainda por assinar">Novo, ainda por assinar</option><option value="Em vigor há 12 meses ou mais">Em vigor há 12 meses ou mais</option><option value="Em vigor há menos de 12 meses">Em vigor há menos de 12 meses</option></select></div>
      <div class="field full"><label for="pr-inq">Situação profissional do(s) inquilino(s)</label><select id="pr-inq" name="situacao_inquilinos"><option value="">Seleccione…</option><option value="Trabalhador por conta de outrem">Trabalhador por conta de outrem</option><option value="Trabalhador independente">Trabalhador independente</option><option value="Reformado">Reformado</option><option value="Empresa ou associação">Empresa ou associação</option><option value="Estudante, com fiador">Estudante, com fiador</option><option value="Outra / não sei">Outra / não sei</option></select></div>
      <div class="field full"><label for="pr-msg">Contexto adicional</label><textarea id="pr-msg" name="mensagem" rows="3" placeholder="Ex.: número de inquilinos, se há fiador, data prevista de início"></textarea></div>
    </div>
    <div class="lp-check-grid" style="grid-template-columns:1fr;margin-top:14px;"><label for="pr-rgpd" style="align-items:flex-start;font-size:13px;"><input type="checkbox" id="pr-rgpd" name="rgpd" value="sim" required style="margin-top:3px;"> Aceito que os meus dados sejam usados para preparar esta proposta, ao abrigo do RGPD. *</label></div>
    <button type="submit" class="lp-form-submit">Pedir proposta →</button>
    <p class="lp-form-micro">Dados tratados ao abrigo do RGPD — consulte a <a href="/politica-de-privacidade/">Política de Privacidade</a>.</p>
  </form>
</div>
    </div>
  </div>
</section>
<!-- AR-AUTHOR -->
<div class="ar-author"><div class="ar-author-inner"><picture><source srcset="/images/hugo-goncalves-avatar.webp" type="image/webp"><img src="/images/hugo-goncalves-avatar.jpg" alt="Hugo Gonçalves" width="48" height="48" loading="lazy" decoding="async"></picture><p class="ar-author-text">Revisto por <strong>Hugo Gonçalves</strong>, fundador e especialista em gestão de risco da Adler &amp; Rochefort · Licenciado em Gestão de Empresas (University of Hertfordshire) · Formação contínua no Chartered Insurance Institute (CII), Londres.</p></div></div>

<section class="lp-section">
  <h2>As rendas fazem parte do seu património</h2>
  <p>Para quem tem um ou vários imóveis arrendados em Portugal — muitas vezes geridos à distância ou a partir do estrangeiro — um inquilino que deixa de pagar custa muito mais do que uma renda: são meses de rendimento perdido, um despejo em tribunal e, por vezes, um imóvel devolvido com danos. Este seguro coloca uma seguradora especializada e os seus advogados entre si e esse risco: o inquilino é analisado antes de assinar, as rendas são pagas até 12 meses e o despejo é conduzido por si.</p>
</section>

<section class="lp-section" style="background:var(--cream2);max-width:none;">
  <div style="max-width:1100px;margin:0 auto;">
  <h2>O que o seguro cobre</h2>
  <p>As quatro garantias são contratadas em conjunto, numa única apólice anual.</p>
  <div class="lp-grid">
    <div class="lp-card"><h3>Falta de pagamento de rendas</h3><p>Até <strong>12 rendas mensais</strong>, a 100% da renda segura. Franquia de <strong>2 meses</strong>, a cargo do proprietário. A renda segura é o valor total do recibo, incluindo os encargos que nele constem, até 3.000 € por mês.</p></div>
    <div class="lp-card"><h3>Proteção jurídica e despejo</h3><p>O despejo e a reclamação das rendas, em tribunal ou através do Balcão Nacional do Arrendamento, são conduzidos pelos <strong>advogados da seguradora</strong>. Se preferir um advogado da sua escolha, as despesas ficam garantidas até <strong>3.000 €</strong>. Inclui também outros litígios ligados ao contrato e ao imóvel e aconselhamento jurídico por telefone.</p></div>
    <div class="lp-card"><h3>Atos de vandalismo</h3><p>Danos causados pelo inquilino na estrutura do imóvel, até <strong>3.000 €</strong>, com franquia de 300 €. Aplica-se quando a seguradora tenha indemnizado as rendas em falta.</p></div>
    <div class="lp-card"><h3>Ligação a profissionais</h3><p>Acesso a canalizadores, eletricistas, serralheiros, pintores e outros profissionais qualificados para reparações no imóvel, alguns com serviço urgente 24 horas. O custo do serviço fica a cargo do proprietário.</p></div>
  </div>
  </div>
</section>

<section class="lp-section">
  <h2>A franquia de dois meses e a caução</h2>
  <p>Os dois primeiros meses de renda em falta ficam a cargo do proprietário. Na prática, quando o inquilino entregou uma caução — que nos contratos de arrendamento costuma corresponder a dois meses de renda —, esse período fica em grande parte coberto por ela, e a franquia quase não se sente.</p>
</section>

<section class="lp-section">
  <h2>O que acontece quando o inquilino deixa de pagar</h2>
  <ul class="lp-list">
    <li><strong>Comunique-nos a falta de pagamento</strong> até 45 dias a contar da primeira renda em falta. Tratamos da participação junto da seguradora.</li>
    <li><strong>A seguradora tenta primeiro a via amigável</strong> e, se não resultar, avança com o despejo e a reclamação das rendas em tribunal ou no Balcão Nacional do Arrendamento.</li>
    <li><strong>Adiantamento das rendas:</strong> se o procedimento de despejo for iniciado até 3 meses depois da primeira renda em falta, pode pedir um adiantamento das rendas já vencidas acima da franquia e, a seguir, adiantamentos mensais até ao limite de 12 rendas.</li>
    <li><strong>Regularização final</strong> com a sentença ou o título executivo do Balcão Nacional do Arrendamento. Se o inquilino vier a pagar o que deve, as rendas adiantadas são devolvidas à seguradora.</li>
    <li><strong>A prestação termina</strong> quando o inquilino volta a pagar ou quando o proprietário recupera o imóvel.</li>
  </ul>
</section>

<section class="lp-section" style="background:var(--cream2);max-width:none;">
  <div style="max-width:1100px;margin:0 auto;">
  <h2>Contrato novo ou inquilino já em casa</h2>
  <div class="lp-grid">
    <div class="lp-card"><h3>Contrato novo</h3><p>O seguro é contratado com o novo arrendamento. Analisamos o inquilino antes da assinatura, com base no contrato ou na sua minuta e nos comprovativos de rendimento.</p></div>
    <div class="lp-card"><h3>Inquilino já instalado</h3><p>Também é possível segurar um contrato em vigor, com um inquilino no imóvel há pelo menos 12 meses e as rendas em dia. Basta assinar a <strong>Declaração de Ausência de Sinistralidade</strong>, que confirma que nunca houve faltas nem atrasos de pagamento.</p></div>
  </div>
  <p style="margin-top:18px;">Rendas em falta antes do início do seguro e conflitos com o inquilino anteriores à apólice não ficam cobertos.</p>
  </div>
</section>

<section class="lp-section">
  <h2>Como é analisado o inquilino</h2>
  <p>A seguradora só aceita o contrato depois de analisar quem vai pagar a renda. É esta análise que dá valor ao seguro: um inquilino bem selecionado é o melhor ponto de partida.</p>
  <ul class="lp-list">
    <li><strong>Taxa de esforço até 40%:</strong> a renda não deve ultrapassar 40% do rendimento líquido do inquilino. Acima disso, o risco pode ser aceite com <strong>dois inquilinos</strong>, cujos rendimentos se somam, ou com <strong>um fiador</strong>.</li>
    <li><strong>Trabalhadores por conta de outrem:</strong> contrato sem termo com pelo menos 3 meses de antiguidade, ou outro tipo de contrato com mais de um ano.</li>
    <li><strong>Trabalhadores independentes e empresas:</strong> pelo menos um ano de atividade, em setores aceites pela seguradora — confirmamos consigo caso a caso.</li>
    <li><strong>Reformados:</strong> é considerada a pensão.</li>
    <li><strong>Estudantes sem rendimentos:</strong> com fiador familiar direto.</li>
    <li><strong>Fiador:</strong> com contrato de trabalho sem termo ou reformado.</li>
    <li><strong>Sem historial</strong> de faltas de pagamento de rendas.</li>
  </ul>
</section>

<section class="lp-section" style="background:var(--cream2);max-width:none;">
  <div style="max-width:1100px;margin:0 auto;">
  <h2>O que precisamos para a proposta</h2>
  <div class="lp-grid">
    <div class="lp-card"><h3>Do proprietário</h3><p>Nome completo, morada, NIF, data de nascimento, email e telefone, e o IBAN para débito direto. Morada do imóvel e valor da renda.</p></div>
    <div class="lp-card"><h3>Do(s) inquilino(s) e do fiador</h3><p>Cartão de Cidadão, situação profissional e rendimento líquido anual, com os últimos recibos de vencimento e/ou a declaração de IRS do ano anterior. Trabalhadores independentes: declaração de IRS e comprovativo de início de atividade. Reformados: comprovativo da pensão.</p></div>
    <div class="lp-card"><h3>Do contrato</h3><p>Contrato de arrendamento ou minuta. Nos contratos já em vigor, a Declaração de Ausência de Sinistralidade assinada.</p></div>
  </div>
  </div>
</section>

<section class="lp-section">
  <h2>Quem pode contratar e o que fica de fora</h2>
  <div class="lp-grid">
    <div class="lp-card"><h3>Pode contratar</h3><p>O proprietário ou usufrutuário de uma habitação em Portugal, arrendada ao abrigo do NRAU como residência do inquilino, com renda até 3.000 € por mês. O inquilino e o fiador não podem ser tomadores do seguro.</p></div>
    <div class="lp-card"><h3>Fica de fora</h3><p>Arrendamentos comerciais, rústicos, de temporada, de habitações secundárias e de quartos; subarrendamentos; imóveis sem condições legais de habitabilidade.</p></div>
  </div>
</section>

<section class="lp-section" style="background:var(--cream2);max-width:none;">
  <div style="max-width:1100px;margin:0 auto;">
  <h2>Custo e pagamento</h2>
  <ul class="lp-list">
    <li><strong>Prémio:</strong> 4,5% da renda anual, impostos incluídos.</li>
    <li><strong>Pagamento</strong> por débito direto. Anual; acima de 400 €, também semestral (+2%) ou trimestral (+4%).</li>
    <li><strong>Duração</strong> de um ano, com renovação automática. Na renovação, a renda segura e os limites são atualizados pelo índice de preços no consumidor.</li>
  </ul>
  </div>
</section>

<section class="lp-section">
  <h2>A seguradora</h2>
  <p>O seguro é da <strong>Mutua de Propietarios</strong>, seguradora espanhola especializada em proprietários, que opera em Portugal em livre prestação de serviços (registo ASF n.º 5058), com subscrição da <strong>Hispania Global Underwriting</strong>. A Adler &amp; Rochefort faz a análise do inquilino, prepara a proposta e acompanha a apólice e os sinistros.</p>
</section>

<section class="lp-section" id="faq">
  <h2>Perguntas frequentes</h2>
  <div class="lp-faq">
    {faq_html(PT_FAQ)}
  </div>
</section>

<section class="lp-section" aria-label="Leitura relacionada">
  <h2>Leitura relacionada</h2>
  <ul>
      <li style="margin-bottom:12px;"><a href="/seguros/casa-desocupada/" style="color:var(--primary);font-weight:600;">Casa desocupada entre inquilinos</a></li>
      <li style="margin-bottom:12px;"><a href="/seguros/habitacao/" style="color:var(--primary);font-weight:600;">Seguro multirriscos habitação</a></li>
  </ul>
</section>

<section class="lp-section">
  <div class="lp-card lp-card--muted"><p class="lp-form-micro">A Adler &amp; Rochefort é uma marca comercial da Ownizo, Unipessoal Lda., registada na ASF com o n.º 425591790/3. Informação geral sobre o Seguro de Perda de Rendas da Mutua de Propietarios, que não substitui a leitura do documento de informação do produto e das condições gerais, especiais e particulares da apólice. Todas as coberturas estão sujeitas à aceitação do risco pela seguradora.</p></div>
</section>

<section class="cta-strip" aria-label="Contacto">
  <div class="cta-strip-text">
    <h2 class="cta-strip-title">Pedir proposta<br><em>de perda de rendas</em></h2>
    <p class="cta-strip-sub">Diga-nos a renda e a situação do inquilino. Por se tratar de propostas específicas, que exigem uma análise detalhada do risco, os prazos de resposta podem variar.</p>
    <div style="margin-top:36px;display:flex;gap:18px;flex-wrap:wrap;align-items:center;">
      <a href="#pedido" class="btn-primary">Preencher o formulário</a>
      <a href="https://wa.me/351928226570?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20seguro%20de%20perda%20de%20rendas." class="btn-ghost" rel="noopener" target="_blank">Falar por WhatsApp</a>
    </div>
  </div>
  <div class="cta-strip-actions">
    <div class="cta-contact-item"><div><div class="cta-contact-label">Telefone</div><div class="cta-contact-value"><a href="tel:+351928226570" style="color:inherit;text-decoration:none;">+351 928 226 570</a></div></div></div>
    <div class="cta-contact-item"><div><div class="cta-contact-label">Email</div><div class="cta-contact-value"><a href="mailto:insurance@adlerrochefort.com" style="color:inherit;text-decoration:none;">insurance@adlerrochefort.com</a></div></div></div>
  </div>
</section>
</main>"""

# ---------------------------------------------------------------------------
# EN
# ---------------------------------------------------------------------------
EN_TITLE = "Rent Guarantee Insurance for Landlords in Portugal | Adler & Rochefort"
EN_DESC = ("Rent guarantee insurance for landlords in Portugal: up to 12 months of rent if the tenant stops paying, "
           "eviction handled by the insurer's lawyers, and legal protection. ASF-registered insurance broker.")

EN_FAQ = [
    ("Does the policy pay from the first missed month?",
     "No. The first two months of unpaid rent are the excess and stay with the landlord. After that, the policy pays the unpaid rent up to 12 months."),
    ("When is the rent actually paid?",
     "Rent is settled once there is a court ruling or an enforcement order from the Balcão Nacional do Arrendamento (Portugal's national tenancy office). If eviction proceedings start within 3 months of the first missed payment, you can ask the insurer to advance the rent due above the excess, and then monthly advances up to the limit."),
    ("Can I use my own lawyer?",
     "Yes. By default the eviction and the rent claim are handled by the insurer's lawyers. If you prefer a lawyer of your choice, their costs are covered up to €3,000."),
    ("Can I insure a tenancy that is already running?",
     "Yes, as long as the tenant has been in the property for at least 12 months and the rent is up to date. You sign a declaration confirming there have never been missed or late payments."),
    ("Does it work for holiday lets, rooms or second homes?",
     "No. It only covers residential tenancies under Portugal's urban tenancy law (NRAU). Seasonal lets, rooms, second homes, commercial and rural leases, sublets and properties without legal habitability are excluded."),
    ("What is the maximum rent that can be insured?",
     "€3,000 a month. The sum insured is the full monthly rent receipt, including any service charges shown on it."),
    ("How long do I have to report unpaid rent?",
     "Up to 45 days from the first missed payment. The claim is reported through us."),
]

EN_MAIN = f"""<main id="main">
<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/en/">Home</a><span>&rsaquo;</span>Rent guarantee insurance</nav>

<section class="lp-hero">
  <div class="lp-hero-inner">
    <div>
      <h1>Rent guarantee insurance <em>for landlords in Portugal</em></h1>
      <p class="lp-hero-sub">For owners who let a home in Portugal on a long-term residential tenancy. If the tenant stops paying, the policy pays the missing rent for up to 12 months, and the insurer's lawyers handle the eviction and the court case. We vet the tenant before cover starts and stay with you through any claim, in English.</p>
      <div class="lp-hero-actions">
        <a href="#quote" class="btn-primary">Ask for a quote</a>
        <a href="https://wa.me/351928226570?text=Hello%2C%20I%27d%20like%20to%20know%20more%20about%20rent%20guarantee%20insurance%20in%20Portugal." class="btn-ghost" rel="noopener" target="_blank">Talk to a broker</a>
      </div>
      <div class="lp-trust">
        <div>Up to 12 months' rent</div>
        <div>Eviction and court costs</div>
        <div>ASF n.º 425591790/3</div>
      </div>
    </div>
    <div id="quote">
<div class="lp-form-card fade-up">
  <h2>Ask for a quote</h2>
  <p class="lp-form-sub">Start with the essentials. We will then ask by email for the tenant's details and documents. As these are specific proposals that need a detailed analysis of the risk, response times may vary.</p>
  <form name="rent-guarantee-quote" method="POST" data-netlify="true" netlify-honeypot="bot-field" action="/en/thank-you/">
    <input type="hidden" name="form-name" value="rent-guarantee-quote"><input type="hidden" name="utm_source" value=""><input type="hidden" name="utm_medium" value=""><input type="hidden" name="utm_campaign" value=""><input type="hidden" name="utm_content" value=""><input type="hidden" name="utm_term" value="">
    <input type="hidden" name="ramo" value="Rent guarantee"><input type="hidden" name="lang" value="EN">
    <input type="hidden" name="source" value="landing:rent-guarantee-insurance-portugal">
    <input type="hidden" name="source_url" value="{SITE}{EN_PATH}">
    <p style="display:none"><label>Don't fill this out: <input name="bot-field"></label></p>
    <div class="lp-form-grid">
      <div class="field"><label for="rg-name">Name *</label><input type="text" id="rg-name" name="name" autocomplete="name" placeholder="Your name" required></div>
      <div class="field"><label for="rg-email">Email *</label><input type="email" id="rg-email" name="email" autocomplete="email" placeholder="you@email.com" required></div>
      <div class="field"><label for="rg-phone">Phone / WhatsApp *</label><input type="tel" id="rg-phone" name="phone" autocomplete="tel" placeholder="+44 …" required></div>
      <div class="field"><label for="rg-loc">Where is the property?</label><input type="text" id="rg-loc" name="property_location" placeholder="E.g. Lisbon, Porto, Algarve"></div>
      <div class="field"><label for="rg-rent">Monthly rent (€)</label><input type="number" id="rg-rent" name="monthly_rent" min="0" max="100000" step="1" inputmode="numeric" placeholder="E.g. 1200"></div>
      <div class="field"><label for="rg-tenancy">Tenancy</label><select id="rg-tenancy" name="tenancy_status"><option value="">Select…</option><option value="New, not yet signed">New, not yet signed</option><option value="Running for 12 months or more">Running for 12 months or more</option><option value="Running for less than 12 months">Running for less than 12 months</option></select></div>
      <div class="field full"><label for="rg-tenant">Tenant's employment</label><select id="rg-tenant" name="tenant_employment"><option value="">Select…</option><option value="Employed">Employed</option><option value="Self-employed">Self-employed</option><option value="Retired">Retired</option><option value="Company or association">Company or association</option><option value="Student, with guarantor">Student, with guarantor</option><option value="Other / not sure">Other / not sure</option></select></div>
      <div class="field full"><label for="rg-msg">Anything else</label><textarea id="rg-msg" name="message" rows="3" placeholder="E.g. number of tenants, guarantor, intended start date"></textarea></div>
    </div>
    <div class="lp-check-grid" style="grid-template-columns:1fr;margin-top:14px;"><label for="rg-consent" style="align-items:flex-start;font-size:13px;"><input type="checkbox" id="rg-consent" name="consent" value="yes" required style="margin-top:3px;"> I agree that my data may be used to prepare this proposal, under the GDPR. *</label></div>
    <button type="submit" class="lp-form-submit">Ask for a quote →</button>
    <p class="lp-form-micro">Data handled under the GDPR — see our <a href="/en/privacy-policy/">Privacy Policy</a>.</p>
  </form>
</div>
    </div>
  </div>
</section>
<!-- AR-AUTHOR -->
<div class="ar-author"><div class="ar-author-inner"><picture><source srcset="/images/hugo-goncalves-avatar.webp" type="image/webp"><img src="/images/hugo-goncalves-avatar.jpg" alt="Hugo Gonçalves" width="48" height="48" loading="lazy" decoding="async"></picture><p class="ar-author-text">Reviewed by <strong>Hugo Gonçalves</strong>, Founder &amp; Risk Management Specialist at Adler &amp; Rochefort · BA in Business Management (University of Hertfordshire) · Ongoing professional development with the Chartered Insurance Institute (CII), London.</p></div></div>

<section class="lp-section">
  <h2>Rental income is part of your wealth</h2>
  <p>For owners with one or several properties let in Portugal — often managed from a distance or from abroad — a tenant who stops paying costs far more than one month's rent: it means months of lost income, an eviction run through the Portuguese courts and, at times, a property handed back damaged. This policy puts a specialist insurer and its lawyers between you and that risk: the tenant is vetted before signing, the rent is paid for up to 12 months, and the eviction is handled for you.</p>
</section>

<section class="lp-section">
  <h2>What the policy covers</h2>
  <p>All four covers come together, in a single annual policy.</p>
  <div class="lp-grid">
    <div class="lp-card"><h3>Unpaid rent</h3><p>Up to <strong>12 monthly rents</strong>, at 100% of the insured rent. A <strong>2-month excess</strong> stays with the landlord. The insured rent is the full rent receipt, including any service charges on it, up to €3,000 a month.</p></div>
    <div class="lp-card"><h3>Legal protection and eviction</h3><p>The eviction and the rent claim, in court or through the national tenancy office, are handled by the <strong>insurer's lawyers</strong>. If you prefer your own lawyer, their costs are covered up to <strong>€3,000</strong>. It also covers other disputes linked to the tenancy and the property, and legal advice by phone.</p></div>
    <div class="lp-card"><h3>Malicious damage</h3><p>Damage caused by the tenant to the structure of the property, up to <strong>€3,000</strong>, with a €300 excess. It applies once the insurer has paid the unpaid rent.</p></div>
    <div class="lp-card"><h3>Trades referral</h3><p>Access to plumbers, electricians, locksmiths, painters and other qualified trades for repairs at the property, some with a 24-hour urgent service. The cost of the work is paid by the landlord.</p></div>
  </div>
</section>

<section class="lp-section" style="background:var(--cream2);max-width:none;">
  <div style="max-width:1100px;margin:0 auto;">
  <h2>The two-month excess and the deposit</h2>
  <p>The first two months of unpaid rent stay with the landlord. In practice, where the tenant paid a deposit — usually two months' rent on Portuguese tenancies — that period is largely covered by it, and the excess is barely felt.</p>
  </div>
</section>

<section class="lp-section">
  <h2>What happens when the tenant stops paying</h2>
  <ul class="lp-list">
    <li><strong>Tell us about the unpaid rent</strong> within 45 days of the first missed payment. We report the claim to the insurer.</li>
    <li><strong>The insurer first tries to settle amicably</strong> and, if that fails, starts the eviction and the rent claim in court or through the national tenancy office.</li>
    <li><strong>Rent advances:</strong> if eviction proceedings start within 3 months of the first missed payment, you can ask for an advance of the rent already due above the excess, followed by monthly advances up to the 12-month limit.</li>
    <li><strong>Final settlement</strong> follows the court ruling or the enforcement order. If the tenant later pays what they owe, the advanced rent goes back to the insurer.</li>
    <li><strong>Payments stop</strong> when the tenant resumes paying or the landlord gets the property back.</li>
  </ul>
</section>

<section class="lp-section" style="background:var(--cream2);max-width:none;">
  <div style="max-width:1100px;margin:0 auto;">
  <h2>New tenancy or a tenant already in place</h2>
  <div class="lp-grid">
    <div class="lp-card"><h3>New tenancy</h3><p>Cover is taken out with the new lease. We vet the tenant before signing, from the contract or its draft and the proof of income.</p></div>
    <div class="lp-card"><h3>Tenant already in place</h3><p>A running tenancy can also be insured, if the tenant has been in the property for at least 12 months and the rent is up to date. You sign a declaration confirming there have never been missed or late payments.</p></div>
  </div>
  <p style="margin-top:18px;">Rent missed before the policy starts, and disputes with the tenant that pre-date it, are not covered.</p>
  </div>
</section>

<section class="lp-section">
  <h2>How the tenant is assessed</h2>
  <p>The insurer only accepts the tenancy after assessing who will pay the rent. That assessment is what gives the cover its value: a well-chosen tenant is the best starting point.</p>
  <ul class="lp-list">
    <li><strong>Rent up to 40% of income:</strong> the rent should not exceed 40% of the tenant's net income. Above that, the risk can be accepted with <strong>two tenants</strong>, whose incomes are added together, or with <strong>a guarantor</strong>.</li>
    <li><strong>Employed tenants:</strong> a permanent contract with at least 3 months' service, or another type of contract held for more than a year.</li>
    <li><strong>Self-employed tenants and companies:</strong> at least one year of activity, in sectors the insurer accepts — we confirm this with you case by case.</li>
    <li><strong>Retired tenants:</strong> the pension is taken into account.</li>
    <li><strong>Students without income:</strong> with a close family member as guarantor.</li>
    <li><strong>Guarantor:</strong> on a permanent employment contract, or retired.</li>
    <li><strong>No history</strong> of unpaid rent.</li>
  </ul>
</section>

<section class="lp-section" style="background:var(--cream2);max-width:none;">
  <div style="max-width:1100px;margin:0 auto;">
  <h2>What we need for the proposal</h2>
  <div class="lp-grid">
    <div class="lp-card"><h3>From the landlord</h3><p>Full name, address, Portuguese tax number (NIF), date of birth, email and phone, and an IBAN for direct debit. The property address and the rent.</p></div>
    <div class="lp-card"><h3>From the tenant(s) and guarantor</h3><p>ID, employment and annual net income, with recent payslips and/or last year's tax return. Self-employed: tax return and proof of when the activity started. Retired: proof of pension.</p></div>
    <div class="lp-card"><h3>About the tenancy</h3><p>The tenancy contract or its draft. For running tenancies, the signed no-arrears declaration.</p></div>
  </div>
  </div>
</section>

<section class="lp-section">
  <h2>Who can take it out, and what is excluded</h2>
  <div class="lp-grid">
    <div class="lp-card"><h3>Eligible</h3><p>The owner (or usufructuary) of a home in Portugal let under the urban tenancy law (NRAU) as the tenant's residence, with rent up to €3,000 a month. Tenants and guarantors cannot be the policyholder.</p></div>
    <div class="lp-card"><h3>Excluded</h3><p>Commercial, rural and seasonal lets; second homes and rooms; sublets; properties without legal habitability.</p></div>
  </div>
</section>

<section class="lp-section" style="background:var(--cream2);max-width:none;">
  <div style="max-width:1100px;margin:0 auto;">
  <h2>Cost and payment</h2>
  <ul class="lp-list">
    <li><strong>Premium:</strong> 4.5% of the annual rent, taxes included.</li>
    <li><strong>Payment</strong> by direct debit. Annual; above €400, also half-yearly (+2%) or quarterly (+4%).</li>
    <li><strong>One-year term</strong>, renewing automatically. At renewal, the insured rent and limits are updated in line with consumer price inflation.</li>
  </ul>
  </div>
</section>

<section class="lp-section">
  <h2>The insurer</h2>
  <p>The policy is underwritten by <strong>Mutua de Propietarios</strong>, a Spanish insurer specialised in property owners, operating in Portugal on a freedom-to-provide-services basis (ASF registration 5058), through the underwriting agency <strong>Hispania Global Underwriting</strong>. The policy documents are in Portuguese; Adler &amp; Rochefort vets the tenant, prepares the proposal and handles the policy and any claim with you in English.</p>
</section>

<section class="lp-section" id="faq">
  <h2>Frequently asked questions</h2>
  <div class="lp-faq">
    {faq_html(EN_FAQ)}
  </div>
</section>

<section class="lp-section" aria-label="Related reading">
  <h2>Related reading</h2>
  <ul>
      <li style="margin-bottom:12px;"><a href="/en/unoccupied-home-insurance-portugal/" style="color:var(--primary);font-weight:600;">Insuring a property between tenants</a></li>
      <li style="margin-bottom:12px;"><a href="/en/home-insurance-quote/" style="color:var(--primary);font-weight:600;">Home insurance in Portugal</a></li>
  </ul>
</section>

<section class="lp-section">
  <div class="lp-card lp-card--muted"><p class="lp-form-micro">Adler &amp; Rochefort is a trading name of Ownizo, Unipessoal Lda., registered with Portugal's insurance supervisor (ASF) under n.º 425591790/3. General information about the Mutua de Propietarios rent guarantee policy; it does not replace the product information document and the policy's general, special and particular conditions. All cover is subject to the insurer's acceptance of the risk.</p></div>
</section>

<section class="lp-section"><p><a href="#quote" class="btn-primary">Ask for a rent guarantee quote</a></p></section>
</main>"""


# ---------------------------------------------------------------------------
# Restantes línguas: componente com estilo próprio (.rgx), para ficar igual
# às páginas PT/EN dentro do chrome (nav/rodapé) de cada língua.
# ---------------------------------------------------------------------------
HOME_LABEL = {"nl": "Home", "fr": "Accueil", "de": "Startseite", "es": "Inicio", "it": "Home", "pl": "Strona główna",
              "sv": "Startsida", "da": "Forside", "zh-CN": "首页", "he": "דף הבית"}
LANG_DIR = {"nl": "/nl/", "fr": "/fr/", "de": "/de/", "es": "/es/", "it": "/it/", "pl": "/pl/", "sv": "/se/",
            "da": "/dk/", "zh-CN": "/zh/", "he": "/il/"}

RGX_CSS = """<style id="rgx-style">
.rgx{--rgx-ink:#292929;--rgx-ink2:#333332;--rgx-muted:#6B6763;--rgx-cream:#F7F6F5;--rgx-cream2:#EBE9E8;--rgx-border:#D1CFCE;--rgx-accent:#FF6300;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--rgx-ink2);font-size:16px;line-height:1.65}
.rgx *{box-sizing:border-box}
.rgx h1,.rgx h2,.rgx h3{font-family:Inter,system-ui,sans-serif;color:var(--rgx-ink);letter-spacing:-.01em;margin:0;text-align:start;text-transform:none}
.rgx p{margin:0 0 12px}
.rgx a{color:inherit}
.rgx-crumb{max-width:1300px;margin:0 auto;padding:18px 44px 14px;font-size:14px;color:var(--rgx-muted)}
.rgx-crumb a{text-decoration:none;color:var(--rgx-muted)}.rgx-crumb span{margin:0 8px}
.rgx-hero{background:#292929;border-radius:32px;margin:0 16px;padding:56px 60px;color:#fff;background-image:radial-gradient(1200px 400px at 100% 0,rgba(255,99,0,.18),transparent 60%)}
.rgx-hero-inner{max-width:1180px;margin:0 auto;display:grid;grid-template-columns:1.15fr 1fr;gap:56px;align-items:start}
.rgx-eyebrow{display:inline-block;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.7);margin-bottom:16px}
.rgx-hero h1{color:#fff;font-size:clamp(32px,4.2vw,54px);line-height:1.1;font-weight:500;margin-bottom:22px}
.rgx-hero h1 em{font-style:normal;color:var(--rgx-accent)}
.rgx-hero .rgx-sub{color:rgba(255,255,255,.85);font-size:17px;line-height:1.7;margin-bottom:28px}
.rgx-actions{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:28px}
.rgx-btn{display:inline-flex;align-items:center;justify-content:center;padding:14px 26px;border-radius:999px;font-size:14px;font-weight:600;text-decoration:none;border:1px solid transparent;cursor:pointer;line-height:1.2}
.rgx-btn-primary{background:var(--rgx-accent);color:#fff!important}
.rgx-btn-ghost{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.3);color:#fff!important}
.rgx-trust{display:flex;flex-wrap:wrap;gap:10px 26px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.65)}
.rgx-card-form{background:#fff;color:var(--rgx-ink2);border-radius:24px;padding:30px 30px 24px}
.rgx-card-form h2{font-size:21px;font-weight:600;margin-bottom:6px}
.rgx-card-form .rgx-fsub{font-size:13px;color:var(--rgx-muted);margin-bottom:18px;line-height:1.55}
.rgx-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.rgx-f{display:flex;flex-direction:column}.rgx-f.full{grid-column:1/-1}
.rgx-f label{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--rgx-muted);margin-bottom:6px}
.rgx-f input,.rgx-f select,.rgx-f textarea{width:100%;padding:11px 13px;border:1px solid var(--rgx-border);border-radius:12px;background:var(--rgx-cream);font:inherit;font-size:14px;color:var(--rgx-ink)}
.rgx-f textarea{min-height:76px;resize:vertical}
.rgx-ok{display:flex;gap:9px;align-items:flex-start;font-size:13px;color:var(--rgx-ink2);margin:14px 0 4px;text-transform:none;letter-spacing:0;font-weight:400}
.rgx-ok input{margin-top:3px;width:auto;flex:0 0 auto}
.rgx-submit{width:100%;margin-top:12px;padding:14px;border:0;border-radius:999px;background:var(--rgx-ink);color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.rgx-micro{font-size:12px;color:var(--rgx-muted);margin:10px 0 0}
.rgx-sec{max-width:1100px;margin:0 auto;padding:56px 28px}
.rgx-sec.tint{max-width:none;background:var(--rgx-cream2);border-radius:32px;margin:0 16px}
.rgx-sec.tint>.rgx-in{max-width:1044px;margin:0 auto}
.rgx-sec h2{font-size:clamp(26px,3vw,36px);font-weight:500;line-height:1.2;margin-bottom:16px}
.rgx-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-top:18px}
.rgx-card{background:#fff;border:1px solid var(--rgx-cream2);border-radius:20px;padding:24px 26px}
.rgx-card h3{font-size:17px;font-weight:600;margin-bottom:8px}
.rgx-card p{font-size:15px;margin:0}
.rgx ul.rgx-list{list-style:disc;padding-inline-start:22px;margin:8px 0 0}
.rgx ul.rgx-list li{margin:0 0 10px;padding:0;border:0;display:list-item}
.rgx ul.rgx-list li:before{content:none}
.rgx-faq details{border-bottom:1px solid var(--rgx-border);padding:16px 0}
.rgx-faq summary{cursor:pointer;font-weight:600;color:var(--rgx-ink);list-style:revert}
.rgx-faq details p{margin:10px 0 0}
.rgx-note{font-size:13px;color:var(--rgx-muted);background:var(--rgx-cream);border:1px solid var(--rgx-cream2);border-radius:16px;padding:18px 22px}
.rgx-author{max-width:1100px;margin:24px auto 0;padding:0 24px}
@media (max-width:900px){.rgx-hero{padding:36px 22px;border-radius:24px;margin:0 8px}.rgx-hero-inner{grid-template-columns:1fr;gap:32px}.rgx-grid2{grid-template-columns:1fr}.rgx-sec{padding:40px 20px}.rgx-sec.tint{margin:0 8px;border-radius:24px}.rgx-crumb{padding:14px 20px}}
html[dir="rtl"] .rgx,.rgx[dir="rtl"]{text-align:right}
</style>"""


def esc_attr(x):
    return x.replace("&", "&amp;").replace('"', "&quot;")


def render_generic(code, L):
    from urllib.parse import quote
    dir_attr = ' dir="rtl"' if code == "he" else ""
    wa = "https://wa.me/351928226570?text=" + quote(L["wa_text"])
    tenancy = "".join(f'<option value="{esc_attr(v)}">{t}</option>' for v, t in zip(TENANCY_VALUES, L["f_tenancy_opts"]))
    tenant = "".join(f'<option value="{esc_attr(v)}">{t}</option>' for v, t in zip(TENANT_VALUES, L["f_tenant_opts"]))
    cards = lambda items: '<div class="rgx-cards">' + "".join(f'<div class="rgx-card"><h3>{t}</h3><p>{p}</p></div>' for t, p in items) + "</div>"
    lis = lambda items: '<ul class="rgx-list">' + "".join(f"<li>{x}</li>" for x in items) + "</ul>"
    faq = "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in L["faq"])
    priv = {"nl": "/nl/", "fr": "/fr/", "de": "/de/", "es": "/es/"}.get(code)
    priv_href = "/politica-de-privacidade/" if code == "es" else "/en/privacy-policy/"
    url = SITE + L["path"]
    author_src = (ROOT / L["template"]).read_text(encoding="utf-8")
    m = re.search(r'<div class="ar-author"[^>]*>.*?</div></div>', author_src, re.S)
    author = m.group(0) if m else ""
    return f"""<main id="main" class="rgx"{dir_attr}>
<nav class="rgx-crumb" aria-label="Breadcrumb"><a href="{LANG_DIR[code]}">{HOME_LABEL[code]}</a><span>&rsaquo;</span>{L['crumb']}</nav>
<section class="rgx-hero">
  <div class="rgx-hero-inner">
    <div>
      <span class="rgx-eyebrow">{L['eyebrow']}</span>
      <h1>{L['h1']}</h1>
      <p class="rgx-sub">{L['sub']}</p>
      <div class="rgx-actions"><a href="#rg-form" class="rgx-btn rgx-btn-primary">{L['cta']}</a><a href="{wa}" class="rgx-btn rgx-btn-ghost" rel="noopener" target="_blank">{L['wa']}</a></div>
      <div class="rgx-trust">{''.join(f'<div>{t}</div>' for t in L['trust'])}</div>
    </div>
    <div id="rg-form" class="rgx-card-form">
      <h2>{L['f_title']}</h2>
      <p class="rgx-fsub">{L['f_intro']}</p>
      <form name="rent-guarantee-quote" method="POST" data-netlify="true" netlify-honeypot="bot-field" action="{L['thanks']}">
        <input type="hidden" name="form-name" value="rent-guarantee-quote"><input type="hidden" name="utm_source" value=""><input type="hidden" name="utm_medium" value=""><input type="hidden" name="utm_campaign" value=""><input type="hidden" name="utm_content" value=""><input type="hidden" name="utm_term" value="">
        <input type="hidden" name="ramo" value="Rent guarantee"><input type="hidden" name="lang" value="{code.split('-')[0].upper()}">
        <input type="hidden" name="source" value="landing:{L['path'].strip('/')}">
        <input type="hidden" name="source_url" value="{url}">
        <p style="display:none"><label>Bot: <input name="bot-field"></label></p>
        <div class="rgx-grid2">
          <div class="rgx-f"><label for="rg-name">{L['f_name']} *</label><input type="text" id="rg-name" name="name" autocomplete="name" required></div>
          <div class="rgx-f"><label for="rg-email">{L['f_email']} *</label><input type="email" id="rg-email" name="email" autocomplete="email" required></div>
          <div class="rgx-f"><label for="rg-phone">{L['f_phone']} *</label><input type="tel" id="rg-phone" name="phone" autocomplete="tel" required></div>
          <div class="rgx-f"><label for="rg-loc">{L['f_loc']}</label><input type="text" id="rg-loc" name="property_location" placeholder="{esc_attr(L['f_loc_ph'])}"></div>
          <div class="rgx-f"><label for="rg-rent">{L['f_rent']}</label><input type="number" id="rg-rent" name="monthly_rent" min="0" max="100000" step="1" inputmode="numeric"></div>
          <div class="rgx-f"><label for="rg-tenancy">{L['f_tenancy']}</label><select id="rg-tenancy" name="tenancy_status"><option value="">{L['f_select']}</option>{tenancy}</select></div>
          <div class="rgx-f full"><label for="rg-tenant">{L['f_tenant']}</label><select id="rg-tenant" name="tenant_employment"><option value="">{L['f_select']}</option>{tenant}</select></div>
          <div class="rgx-f full"><label for="rg-msg">{L['f_msg']}</label><textarea id="rg-msg" name="message" rows="3" placeholder="{esc_attr(L['f_msg_ph'])}"></textarea></div>
        </div>
        <label class="rgx-ok" for="rg-consent"><input type="checkbox" id="rg-consent" name="consent" value="yes" required> <span>{L['f_consent']} *</span></label>
        <button type="submit" class="rgx-submit">{L['f_submit']}</button>
        <p class="rgx-micro">{L['f_privacy']} <a href="{priv_href}">{L['f_privacy_link']}</a>.</p>
      </form>
    </div>
  </div>
</section>
<div class="rgx-author">{author}</div>
<section class="rgx-sec"><h2>{L['hnw_h']}</h2><p>{L['hnw_p']}</p></section>
<section class="rgx-sec tint"><div class="rgx-in"><h2>{L['cover_h']}</h2><p>{L['cover_intro']}</p>{cards(L['cover'])}</div></section>
<section class="rgx-sec"><h2>{L['excess_h']}</h2><p>{L['excess_p']}</p></section>
<section class="rgx-sec tint"><div class="rgx-in"><h2>{L['claim_h']}</h2>{lis(L['claim'])}</div></section>
<section class="rgx-sec"><h2>{L['new_h']}</h2>{cards(L['new_cards'])}<p style="margin-top:18px;">{L['new_note']}</p></section>
<section class="rgx-sec tint"><div class="rgx-in"><h2>{L['tenant_h']}</h2><p>{L['tenant_p']}</p>{lis(L['tenant'])}</div></section>
<section class="rgx-sec"><h2>{L['docs_h']}</h2>{cards(L['docs'])}</section>
<section class="rgx-sec tint"><div class="rgx-in"><h2>{L['elig_h']}</h2>{cards(L['elig'])}</div></section>
<section class="rgx-sec"><h2>{L['cost_h']}</h2>{lis(L['cost'])}</section>
<section class="rgx-sec tint"><div class="rgx-in"><h2>{L['insurer_h']}</h2><p>{L['insurer_p']}</p></div></section>
<section class="rgx-sec" id="faq"><h2>{L['faq_h']}</h2><div class="rgx-faq">{faq}</div></section>
<section class="rgx-sec"><p class="rgx-note">{L['disclaimer']}</p><p style="margin-top:22px;"><a href="#rg-form" class="rgx-btn rgx-btn-primary">{L['cta_bottom']}</a></p></section>
</main>"""


def build_generic(code):
    L = I18N[code]
    build(
        L["template"], L["path"], lang_code=L["html_lang"], current=code, home_note=None,
        title=L["title"], desc=L["desc"], path=L["path"], main=render_generic(code, L), extra_head=RGX_CSS,
        jsonld=graph(L["html_lang"], L["path"], L["title"], L["desc"], L["crumb"],
                     [(HOME_LABEL[code], LANG_DIR[code]), (L["crumb"], L["path"])], L["faq"]),
    )


def main():
    build(
        "seguros/casa-desocupada/index.html", PT_PATH,
        lang_code="pt-PT", current="pt-PT", home_note="página inicial",
        title=PT_TITLE, desc=PT_DESC, path=PT_PATH, main=PT_MAIN,
        jsonld=graph("pt-PT", PT_PATH, PT_TITLE, PT_DESC, "Seguro de perda de rendas",
                     [("Início", "/"), ("Seguros", "/seguros/"), ("Perda de rendas", PT_PATH)], PT_FAQ),
    )
    build(
        "en/art-jewellery-watches-insurance/index.html", EN_PATH,
        lang_code="en-GB", current="en", home_note="home page",
        title=EN_TITLE, desc=EN_DESC, path=EN_PATH, main=EN_MAIN,
        jsonld=graph("en-GB", EN_PATH, EN_TITLE, EN_DESC, "Rent guarantee insurance",
                     [("Home", "/en/"), ("Rent guarantee insurance", EN_PATH)], EN_FAQ),
    )


    for code in I18N:
        build_generic(code)


if __name__ == "__main__":
    main()
