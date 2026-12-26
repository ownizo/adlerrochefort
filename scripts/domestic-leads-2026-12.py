#!/usr/bin/env python3
"""Leads update, 26 December 2026 (owner decision). Idempotent. Run order:
  python3 scripts/domestic-leads-2026-12.py --restore   (retired list and redirects)
  python3 scripts/build-sales-pages.py
  python3 scripts/domestic-leads-2026-12.py
1. brings eight domestic health guides back at their old addresses;
2. says on every international health page that it is not domestic cover;
3. puts a short lead form on every page that had none;
4. home pages: domestic health first, then the four Spanish products.
"""
import glob, json, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); os.chdir(ROOT); sys.dont_write_bytecode = True
sys.path.insert(0, 'scripts/sales'); sys.path.insert(0, 'scripts')
import importlib
import health_guides, homes, highvalue, jewels, classics
from ui import UI
B = importlib.import_module('build-sales-pages'); LANGS = B.LANGS
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, s):
    if rd(p) != s: open(p, 'w', encoding='utf-8').write(s); return 1
    return 0
lang = lambda u: next((l for l in ('en', 'es', 'de', 'nl') if u.startswith(f'/{l}/')), 'en' if u.startswith('/ai-') else 'pt')

# --- 1. restored addresses, and Spanish addresses that led to Portuguese pages
BACK = [d['u'] for g in health_guides.GUIDES for d in g.values()]
MOVE = {'/en/blog/mgen-medis-allianz-april-acceptance-comparison/': '/en/blog/allianz-april-medis-health-insurance-portugal-2026/',
        '/en/blog/allianz-april-medis-healthinsurance-portugal-2026/': '/en/blog/allianz-april-medis-health-insurance-portugal-2026/',
        '/en/blog/moving-to-portugal-pre-existing-condition-health-cover/': '/en/blog/pre-existing-conditions-health-insurance-portugal/',
        '/en/blog/classic-high-value-car-insurance-spain/': '/en/classic-car-insurance-spain/',
        '/en/blog/second-home-insurance-spain/': '/en/holiday-home-insurance-spain/'}
def restore():
    J = json.loads(rd('data/retired-pages.json')); out = []
    for u in BACK: J['retired'].pop(u, None)
    for u, t in MOVE.items():
        if u in J['retired']: J['retired'][u] = t
    for line in rd('public/_redirects').split('\n'):
        c = line.split()
        if len(c) >= 3 and c[0].startswith('/'):
            src = (c[0][:-2] if c[0].endswith('/*') else c[0].rstrip('/')) + '/'
            if src in BACK: continue
            if src in MOVE: line = f'{c[0]}  {MOVE[src]}  301!'
        out.append(line)
    wr('public/_redirects', '\n'.join(out)); wr('data/retired-pages.json', json.dumps(J, ensure_ascii=False, indent=2))

    # article records: sitemap, feeds and listings read them
    A = json.loads(rd('data/articles.json')); by = {d['u']: d for g in health_guides.GUIDES for d in g.values()}
    for l in ('pt', 'en'):
        for a in A['articles'][l]:
            d = by.get(a['url'])
            if d: a.update(status='published', title=d['h'], metaTitle=d['t'], description=d['d'], excerpt=d['d'], imageAlt=d['h'], modified='2026-12-26T09:00:00+00:00')
    wr('data/articles.json', json.dumps(A, ensure_ascii=False, indent=2))

DOM = {l: d['u'] for l, d in __import__('health_pt').HEALTH.items()}
INTL = dict(pt='/seguros/saude-internacional/', en='/en/international-health-insurance/', es='/es/seguro-medico-internacional/', de='/de/internationale-krankenversicherung/', nl='/nl/internationale-zorgverzekering/')

# --- 2. international is not domestic ----------------------------------------
G = {
 'pt': dict(h='Atenção: este não é um seguro de saúde doméstico', p='É um seguro internacional, para quem vive fora do país da sua nacionalidade. O prémio é muito superior ao de um seguro doméstico. Se vive e quer ser tratado em Portugal, o doméstico costuma bastar.',
  c=('', 'Doméstico', 'Internacional'), r=[('Onde é tratado', 'Em Portugal', 'Em qualquer país da área que escolher'), ('Quem pode aderir', 'Quem tem NIF e morada em Portugal', 'Quem vive fora do país da sua nacionalidade'), ('Prémio', '50 € a 250 € por mês, por adulto entre 30 e 60 anos', '5.241 € a 14.027 € por ano, numa proposta para uma pessoa de 64 anos, só Europa'), ('Repatriamento', 'Não incluído', 'Incluído ou opcional, conforme o plano')],
  n='Valores indicativos. Em Espanha, por agora, só temos seguro de saúde internacional.', a='Vivo em Portugal: ver o doméstico', b='Quero o internacional', k='Percebo que é um seguro internacional, com um prémio muito superior ao de um seguro doméstico. *'),
 'en': dict(h='Please note: this is not domestic health insurance', p='This is international cover, for people living outside their country of nationality. The premium is far higher than for a domestic plan. If you live in Portugal and want to be treated there, a domestic plan is usually enough.',
  c=('', 'Domestic', 'International'), r=[('Where you are treated', 'In Portugal', 'In any country within the area you choose'), ('Who can join', 'Residents with a NIF and an address in Portugal', 'People living outside their country of nationality'), ('Premium', '€50 to €250 a month, per adult aged 30 to 60', '€5,241 to €14,027 a year, in one quote for a person aged 64, Europe only'), ('Repatriation', 'Not included', 'Included or optional, depending on the plan')],
  n='Indicative figures. In Spain, for now, we only offer international health insurance.', a='I live in Portugal: see domestic', b='I want international cover', k='I understand this is international insurance, with a far higher premium than domestic cover. *'),
 'es': dict(h='Atención: este no es un seguro de salud nacional', p='Es un seguro internacional, para quien vive fuera del país de su nacionalidad. La prima es muy superior a la de un seguro nacional. Si vive en Portugal y quiere que le atiendan allí, el nacional suele bastar.',
  c=('', 'Nacional', 'Internacional'), r=[('Dónde le atienden', 'En Portugal', 'En cualquier país de la zona que elija'), ('Quién puede contratarlo', 'Quien tiene NIF y dirección en Portugal', 'Quien vive fuera del país de su nacionalidad'), ('Prima', 'De 50 € a 250 € al mes, por adulto de 30 a 60 años', 'De 5.241 € a 14.027 € al año, en una propuesta para una persona de 64 años, solo Europa'), ('Repatriación', 'No incluida', 'Incluida u opcional, según el plan')],
  n='Importes orientativos. En España, por ahora, solo ofrecemos seguro de salud internacional.', a='Vivo en Portugal: ver el nacional', b='Quiero el internacional', k='Entiendo que es un seguro internacional, con una prima muy superior a la de un seguro nacional. *'),
 'de': dict(h='Bitte beachten: Das ist keine inländische Krankenversicherung', p='Es ist ein internationaler Tarif für Menschen, die außerhalb des Landes ihrer Staatsangehörigkeit leben. Die Prämie liegt weit über der einer inländischen Versicherung. Wenn Sie in Portugal leben und dort behandelt werden möchten, reicht meist der inländische Tarif.',
  c=('', 'Inländisch', 'International'), r=[('Wo Sie behandelt werden', 'In Portugal', 'In jedem Land des gewählten Geltungsbereichs'), ('Wer beitreten kann', 'Wer NIF und Adresse in Portugal hat', 'Wer außerhalb des Landes seiner Staatsangehörigkeit lebt'), ('Prämie', '50 € bis 250 € im Monat, je Erwachsenem zwischen 30 und 60', '5.241 € bis 14.027 € im Jahr, in einem Angebot für eine Person von 64 Jahren, nur Europa'), ('Rücktransport', 'Nicht enthalten', 'Enthalten oder wählbar, je nach Tarif')],
  n='Beträge zur Orientierung. In Spanien bieten wir derzeit nur internationale Krankenversicherungen an.', a='Ich lebe in Portugal: zum inländischen Tarif', b='Ich möchte den internationalen', k='Mir ist klar, dass es eine internationale Versicherung ist und die Prämie weit über der einer inländischen liegt. *'),
 'nl': dict(h='Let op: dit is geen binnenlandse zorgverzekering', p='Dit is een internationale verzekering voor mensen die buiten het land van hun nationaliteit wonen. De premie ligt veel hoger dan bij een binnenlandse polis. Woont u in Portugal en wilt u daar behandeld worden, dan volstaat meestal de binnenlandse.',
  c=('', 'Binnenlands', 'Internationaal'), r=[('Waar u behandeld wordt', 'In Portugal', 'In elk land binnen het gebied dat u kiest'), ('Wie kan zich aanmelden', 'Wie een NIF en een adres in Portugal heeft', 'Wie buiten het land van zijn nationaliteit woont'), ('Premie', '€ 50 tot € 250 per maand, per volwassene van 30 tot 60', '€ 5.241 tot € 14.027 per jaar, in een offerte voor één persoon van 64, alleen Europa'), ('Repatriëring', 'Niet inbegrepen', 'Inbegrepen of optioneel, afhankelijk van het plan')],
  n='Indicatieve bedragen. In Spanje bieden wij voorlopig alleen internationale zorgverzekeringen aan.', a='Ik woon in Portugal: bekijk de binnenlandse', b='Ik wil de internationale', k='Ik begrijp dat dit een internationale verzekering is, met een veel hogere premie dan een binnenlandse. *'),
}
def gate(l, target):
    g = G[l]; row = lambda x: f'<tr><th scope="row">{x[0]}</th><td>{x[1]}</td><td>{x[2]}</td></tr>'
    return (f'<!-- ar-ipmi-gate --><aside class="ars-gate ars-gate2"><h2>{g["h"]}</h2><p>{g["p"]}</p><table><thead><tr><td></td><th scope="col">{g["c"][1]}</th><th scope="col">{g["c"][2]}</th></tr></thead><tbody>'
            + ''.join(map(row, g['r'])) + f'</tbody></table><p>{g["n"]}</p><div class="row"><a class="b1" href="{DOM[l]}">{g["a"]}</a><a class="b2" href="{target}">{g["b"]}</a></div></aside>')
BOTH = re.compile(r'portuguese-vs-international|domestic-or-international|domestico-ou-internacional|domestico-o-internacional|inlaendisch-oder|binnenlands-of')
IPMI = re.compile(r'^/(?:en/international-health-insurance|seguros/saude-internacional|es/seguro-medico-internacional|de/internationale-krankenversicherung|nl/internationale-zorgverzekering)|allianz-care-vs-cigna|/en/blog/april-international-health')
def gated(t, u):
    l = lang(u)
    f = re.search(r'<form\b[^>]*>', t); anchor = None
    if f:
        ids = [m for m in re.finditer(r'<(?:div|section|aside|form)\b[^>]*\bid="([^"]+)"[^>]*>', t) if m.start() <= f.start()]
        near = [m[1] for m in ids if f.start() - m.start() < 1800]
        if near: anchor = near[-1]
        else: t = t.replace(f[0], f[0][:-1] + ' id="ar-intl-form">', 1); anchor = 'ar-intl-form'
    x = gate(l, '#' + anchor if anchor else INTL[l] + '#ar-quote-form')
    if 'class="article-body' in t: t = re.sub(r'\n?<!-- ar-ipmi-gate --><aside.*?</aside>\n?', '', t, flags=re.S)
    if '<!-- ar-ipmi-gate -->' in t: t = re.sub(r'<!-- ar-ipmi-gate --><aside.*?</aside>', lambda m: x, t, count=1, flags=re.S)
    else:
        h = t.index('</h1>')
        if 'class="article-body' in t:
            m = re.search(r'<div class="article-body[^>]*>', t); i = m.end()
        else:
            m = re.search(r'</header>|</section>', t[h:]); i = h + m.end()
        t = t[:i] + '\n' + x + '\n' + t[i:]
    # the same point, confirmed before sending
    def box(m):
        if 'name="confirmacao"' in m[0]: return m[0]
        c = f'<label class="ar-intl-ok" style="display:flex;gap:10px;align-items:flex-start;margin:4px 0 16px;font-size:14px;line-height:1.5;font-weight:500;text-transform:none;letter-spacing:0"><input type="checkbox" name="confirmacao" value="sim" required style="width:18px;height:18px;margin:2px 0 0;flex:0 0 auto"> <span>{G[l]["k"]}</span></label>\n'
        i = m[0].rfind('<button'); return m[0][:i] + c + m[0][i:] if i > 0 else m[0]
    return re.sub(r'<form\b.*?</form>', box, t, flags=re.S)

# --- 3. a form on every page -------------------------------------------------
LEAD = {'pt': ('Peça uma proposta', 'Ex.: saúde para um casal em Cascais, ou uma casa em Marbella'), 'en': ('Ask for a quote', 'E.g. health cover for a couple in Cascais, or a home in Marbella'), 'nl': ('Offerte aanvragen', 'Bijv. een woning in Marbella, of zorgverzekering voor een stel')}
def lead(t, u):
    l = lang(u); kind = 'health' if 'zorgverzekering' in u else 'home' if 'bestemmingen' in u else 'private'
    d = dict(u=u, b=LEAD[l][0], ph=LEAD[l][1])
    f = B.loc(B.form(l, d, kind), 'en')
    x = f'<!-- ar-lead --><div class="ars" style="max-width:760px;margin:40px auto">{f}</div>\n'
    i = t.rindex('</main>'); t = t[:i] + x + t[i:]
    if 'id="ar-quick-contact-js"' not in t: j = t.rindex('</body>'); t = t[:j] + B.JS + '\n' + t[j:]
    return t

# --- 4. home pages and Spain -------------------------------------------------
H = {
 'pt': ('Seguro de saúde em Portugal', 'Vive em Portugal? Comece pelo seguro doméstico.', 'Médis, Allianz, ASISA e MGEN comparadas por escrito. Até aos 65 anos há quatro opções; depois dos 65, a MGEN aceita duas ou mais pessoas do mesmo agregado.', 'Comparar as quatro seguradoras →', 'Não é um seguro doméstico: o prémio é muito superior.'),
 'en': ('Health insurance in Portugal', 'Living in Portugal? Start with domestic health insurance.', 'Médis, Allianz, ASISA and MGEN compared in writing. Up to age 65 you have four options; over 65, MGEN takes two or more people from one household.', 'Compare the four insurers →', 'This is not domestic insurance: the premium is far higher.'),
 'es': ('Seguro de salud en Portugal', '¿Vive en Portugal? Empiece por el seguro nacional.', 'Médis, Allianz, ASISA y MGEN comparadas por escrito. Hasta los 65 años hay cuatro opciones; después, MGEN acepta a dos o más personas del mismo hogar.', 'Comparar las cuatro aseguradoras →', 'No es un seguro nacional: la prima es muy superior.'),
 'de': ('Krankenversicherung in Portugal', 'Sie leben in Portugal? Beginnen Sie mit dem inländischen Tarif.', 'Médis, Allianz, ASISA und MGEN schriftlich verglichen. Bis 65 haben Sie vier Möglichkeiten, danach nimmt MGEN zwei oder mehr Personen aus einem Haushalt auf.', 'Die vier Versicherer vergleichen →', 'Das ist keine inländische Versicherung: Die Prämie liegt weit höher.'),
 'nl': ('Zorgverzekering in Portugal', 'Woont u in Portugal? Begin met een binnenlandse zorgverzekering.', 'Médis, Allianz, ASISA en MGEN schriftelijk vergeleken. Tot 65 jaar hebt u vier opties; daarna neemt MGEN twee of meer personen uit één huishouden aan.', 'Vergelijk de vier verzekeraars →', 'Dit is geen binnenlandse verzekering: de premie ligt veel hoger.'),
}
S = {
 'pt': ('Espanha: casas, joias e clássicos', 'Quatro apólices que tratamos todas as semanas, com exemplos reais de 2026.', [('Casa de alto valor', 'Principal ou segunda habitação, sem arrendamento'), ('Casa de férias', 'Desde 395,44 € por ano, só uso próprio'), ('Joias e relógios', 'Anel de 24.000 €: 542,43 € por ano, sem segurar a casa'), ('Carros clássicos', 'Clássico de 55.000 €: 543,04 € por ano')]),
 'en': ('Spain: homes, jewellery and classic cars', 'Four policies with real 2026 examples.', [('High-value home', 'Main or second home, not let'), ('Holiday home', 'From €395.44 a year, own use only'), ('Jewellery and watches', '€24,000 ring: €542.43 a year, no home policy needed'), ('Classic cars', '€55,000 classic: €543.04 a year')]),
 'es': ('España: casas, joyas y clásicos', 'Cuatro pólizas con ejemplos reales de 2026.', [('Vivienda de alto valor', 'Habitual o segunda residencia, sin alquiler'), ('Casa de vacaciones', 'Desde 395,44 € al año, solo uso propio'), ('Joyas y relojes', 'Anillo de 24.000 €: 542,43 € al año, sin asegurar la casa'), ('Coches clásicos', 'Clásico de 55.000 €: 543,04 € al año')]),
 'de': ('Spanien: Häuser, Schmuck und Oldtimer', 'Vier Policen mit echten Beispielen von 2026.', [('Hochwertiges Haus', 'Haupt- oder Zweitwohnsitz, nicht vermietet'), ('Ferienhaus', 'Ab 395,44 € im Jahr, nur Eigennutzung'), ('Schmuck und Uhren', 'Ring für 24.000 €: 542,43 € im Jahr, ohne Hausversicherung'), ('Oldtimer', 'Oldtimer für 55.000 €: 543,04 € im Jahr')]),
 'nl': ('Spanje: woningen, sieraden en klassiekers', 'Vier polissen met echte voorbeelden uit 2026.', [('Hoogwaardige woning', 'Hoofd- of tweede woning, niet verhuurd'), ('Vakantiewoning', 'Vanaf € 395,44 per jaar, alleen eigen gebruik'), ('Sieraden en horloges', 'Ring van € 24.000: € 542,43 per jaar, zonder woonverzekering'), ('Klassieke auto’s', 'Klassieker van € 55.000: € 543,04 per jaar')]),
}
S['pt'] = (S['pt'][0], 'Quatro apólices com exemplos reais de 2026.', S['pt'][2])
def spain(l):
    h, p, c = S[l]; urls = [m[l]['u'] for m in (highvalue.VES, homes.HES, jewels.SPAIN, classics.CES)]
    return (f'<!-- ar-spain-picks --><section class="ar-spain" aria-label="{h}"><div class="ar-spain-in"><h2>{h}</h2><p>{p}</p><div class="ar-spain-g">'
            + ''.join(f'<a href="{u}"><strong>{a}</strong><span>{b}</span></a>' for u, (a, b) in zip(urls, c)) + '</div></div></section><!-- /ar-spain-picks -->\n')
def band(l):
    e, h, p, b, _ = H[l]
    return f'''<!-- DOMESTIC-HEALTH-BAND -->
<section class="ipmi-band ar-dom-band" aria-label="{e}">
  <div class="ipmi-band-inner">
    <div class="ipmi-band-text">
      <div class="ipmi-band-eyebrow">{e}</div>
      <h2>{h}</h2>
      <p>{p}</p>
      <div class="ipmi-band-logos">Médis · Allianz · ASISA · MGEN</div>
    </div>
    <div class="ipmi-band-actions"><a class="ipmi-band-btn" href="{DOM[l]}">{b}</a></div>
  </div>
</section>
<!-- /DOMESTIC-HEALTH-BAND -->
'''
CSS = '''
/* 26 Dec 2026: domestic and international side by side, Spanish products */
html body .ars-gate2 thead th{font-weight:600;border-top:0}html body .ars-gate2 tbody th{font-weight:600;width:24%}
html body .ars-gate2 td,html body .ars-gate2 td:last-child{white-space:normal;font-weight:400;width:38%}html body .ars-gate2 thead th{width:38%}html body .ars-gate2 thead td,html body .ars-gate2 thead td:last-child{border-top:0;width:24%}
html body .ar-spain{padding:0 16px;margin:32px auto;max-width:1248px;box-sizing:border-box;font-family:'Inter',sans-serif}
html body .ar-spain-in{background:#fff;border-radius:24px;padding:36px 40px;color:#161616}
html body .ar-spain h2{font-size:28px;line-height:1.2;font-weight:600;margin:0 0 8px;color:#161616;text-align:left}
html body .ar-spain p{font-size:16px;line-height:1.6;margin:0 0 20px;color:rgba(22,22,22,.78);text-align:left}
html body .ar-spain-g{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
html body .ar-spain-g a{display:block;background:#F7F4F1;border-radius:18px;padding:20px;text-decoration:none;color:#161616}
html body .ar-spain-g a:hover,html body .ar-spain-g a:focus-visible{outline:2px solid #FF6300}
html body .ar-spain-g strong{display:block;font-size:17px;margin-bottom:6px}html body .ar-spain-g span{font-size:14.5px;line-height:1.5;color:rgba(22,22,22,.78)}
@media(max-width:900px){html body .ar-spain-g{grid-template-columns:1fr 1fr}}
@media(max-width:640px){html body .ar-spain-g{grid-template-columns:1fr}html body .ar-spain-in{padding:26px 20px}
 html body .ars-gate2 :is(table,tbody,tr,td,th){display:block;width:auto!important}html body .ars-gate2 thead{display:none}html body .ars-gate2 tbody td{border-top:0!important;padding:2px 0 8px!important}
 html body .ars-gate2 tbody td::before{content:attr(data-h) ": ";font-weight:600}}
'''
def cards(t, l):
    """Restored guides first in the blog listing, cloned from the card that is there."""
    k = re.search(r'    <a href="[^"]*" class="blog-card[^>]*>(?:(?!</a>).)*?<img (?:(?!</a>).)*?</a>\n', t, re.S)
    A = {a['url']: a for a in json.loads(rd('data/articles.json'))['articles'][l]}; new = ''
    for g in health_guides.GUIDES:
        if l not in g or f'href="{g[l]["u"]}"' in t: continue
        d = g[l]; a = A[d['u']]; e = lambda x: x.replace('&', '&amp;') if '&amp;' not in x else x; c = k[0]
        for pat, v in ((r'(<a href=")[^"]*', d['u']), (r'(<img src=")[^"]*', a['image']), (r'(alt=")[^"]*', e(d['h'])), (r'(blog-card-tag">)[^<]*', d['e']), (r'(blog-card-date">)[^<]*', 'December 2026' if l == 'en' else 'Dezembro 2026'), (r'(blog-card-title">)[^<]*', e(d['h'])), (r'(blog-card-excerpt">)[^<]*', e(d['d']))):
            c, n = re.subn(pat, lambda m: m[1] + v, c, count=1); assert n, pat
        new += c + '\n'
    if new: i = t.index('    <a href="', t.index('class="blog-card') - 400); i = t.rindex('    <a href="', 0, t.index('class="blog-card')); t = t[:i] + new + t[i:]
    return re.sub(r'(class="category-chip-count">)\d+', lambda m: m[1] + str(t.count('class="blog-card ')), t, count=1)
def main():
    p = 'public/css/ar-sales.css'; s = rd(p)
    if '.ars-gate2' not in s: wr(p, s.rstrip() + CSS)
    ng = nl_ = nh = ns = 0
    for f in sorted(glob.glob('public/**/index.html', recursive=True)):
        u = f[6:-10]; s = t = rd(f); l = lang(u)
        if 'http-equiv="refresh"' in t: continue
        if IPMI.search(u) and not BOTH.search(u): t = gated(t, u); ng += 1
        if u == '/en/blog/health-insurance-expats-portugal/':
            if 'AdvanceCare network.' not in t: t = t.replace('New members up to age 65. One person can join alone.', 'New members up to age 65. One person can join alone. AdvanceCare network.').replace('No age limit and no medical questionnaire. Two or more people from one household.', 'No age limit and no medical questionnaire. Two or more people from one household. AdvanceCare network.')
            if 'health-insurance-cost-portugal-2026' not in t:
                k = '<p>Everyone insured needs a Portuguese tax number'; assert k in t
                st = 'style="color:#B84700;text-decoration:underline"'
                t = t.replace(k, '<p>Read more: ' + ', '.join(f'<a href="{health_guides.U[a]}" {st}>{b}</a>' for a, b in (('cmp', 'the four insurers compared'), ('cost', 'what it costs by age'), ('med', 'Médis'), ('al', 'Allianz'), ('mg', 'MGEN over 65'), ('pre', 'pre-existing conditions'))) + '.</p>\n    ' + k, 1)
        if u in ('/blog/', '/en/blog/'): t = cards(t, l)
        if u in ('/', '/en/', '/es/', '/de/', '/nl/'):
            t = re.sub(r'<!-- (?:/?DOMESTIC-HEALTH-BAND) -->.*?<!-- /DOMESTIC-HEALTH-BAND -->\n|<!-- ar-spain-picks -->.*?<!-- /ar-spain-picks -->\n', '', t, flags=re.S)
            t = t.replace('<!-- IPMI-BAND -->', band(l) + spain(l) + '<!-- IPMI-BAND -->', 1)
            i = t.index('<!-- IPMI-BAND -->'); j = t.index('</section>', i); b = t[i:j]
            if H[l][4] not in b: b = b.replace('</p>', f' <strong style="color:#fff">{H[l][4]}</strong></p>', 1); t = t[:i] + b + t[j:]
            nh += 1
        elif re.search(r'^/(?:en|es|de|nl)?/?(?:destinos|destinations|destinationen|bestemmingen)/(?:marbella|mallorca|ibiza|barcelona|javea|madrid)|^/en/private-clients-spain/$|^/de/private-clients-spanien/$', u) and '</main>' in t:
            t = re.sub(r'<!-- ar-spain-picks -->.*?<!-- /ar-spain-picks -->\n', '', t, flags=re.S)
            i = t.find('<!-- ar-lead -->'); i = i if i > 0 else t.rindex('</main>')
            t = t[:i] + spain(l) + t[i:]; ns += 1
        if not re.search(r'<form\b', t) and 'name="robots" content="noindex' not in t and '</main>' in t: t = lead(t, u); nl_ += 1
        if re.search(r'ars-gate|ar-spain-picks|<!-- ar-lead -->', t):
            t = re.sub(r'/css/ar-sales\.css\?v=\w+', '/css/ar-sales.css?v=20261226', t)
            if '/css/ar-sales.css' not in t: i = t.index('</head>'); t = t[:i] + B.CSS + '\n' + t[i:]
        for m in set(re.findall(r'<aside class="ars-gate ars-gate2">.*?</aside>', t, re.S)):   # labels for the stacked mobile table
            g = G[l]; x = re.sub(r'(</th>)<td>(.*?)</td><td>', lambda k: f'{k[1]}<td data-h="{g["c"][1]}">{k[2]}</td><td data-h="{g["c"][2]}">', m); t = t.replace(m, x)
        if t != s: wr(f, t)
    print('gates', ng, '| new forms', nl_, '| homes', nh, '| Spain links', ns)
if __name__ == '__main__': restore() if '--restore' in sys.argv else main()
