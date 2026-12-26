#!/usr/bin/env python3
"""Positioning review, 26 December 2026 (owner decision): Adler & Rochefort is
for expats in Portugal and Spain and for HNW and UHNW families. One description
of the firm everywhere, no retired products in what Google and AI assistants
read, no "free quote" tone, no fixed reply times. Idempotent."""
import glob, json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
O = 'https://adlerrochefort.com'
rd = lambda p: open(p, encoding='utf-8').read()
lang = lambda u: next((l for l in ('en', 'es', 'de', 'nl') if u.startswith(f'/{l}/')), 'en' if u.startswith('/ai-') else 'pt')
exists = lambda u: os.path.isfile('public' + u) or os.path.isfile('public' + u.rstrip('/') + '/index.html')
FOOT = {
 'pt': 'Mediador de seguros para expatriados e para famílias HNW e UHNW em Portugal e Espanha: residências, joias e arte, automóveis, saúde e responsabilidade civil profissional. Sede em Lisboa.',
 'en': 'Insurance broker for expats and for HNW and UHNW families in Portugal and Spain: homes, jewellery and art, cars, health and professional liability. Head office in Lisbon.',
 'es': 'Mediador de seguros para expatriados y para familias HNW y UHNW en España y Portugal: viviendas, joyas y arte, coches, salud y responsabilidad civil profesional. Sede en Lisboa.',
 'de': 'Versicherungsmakler für Expats sowie für HNW- und UHNW-Familien in Portugal und Spanien: Immobilien, Schmuck und Kunst, Autos, Gesundheit und Berufshaftpflicht. Hauptsitz in Lissabon.',
 'nl': 'Verzekeringsadviseur voor expats en voor HNW- en UHNW-families in Portugal en Spanje: woningen, sieraden en kunst, auto’s, zorg en beroepsaansprakelijkheid. Hoofdkantoor in Lissabon.',
}
REG = {'pt': ' Registo ASF n.º 425591790/3; em Espanha, DGSFP (LPS).', 'en': ' Registered with the ASF (no. 425591790/3) and, in Spain, with the DGSFP (LPS).', 'es': ' Registro ASF n.º 425591790/3; en España, DGSFP (LPS).', 'de': ' ASF Nr. 425591790/3; in Spanien DGSFP (LPS).', 'nl': ' ASF nr. 425591790/3; in Spanje DGSFP (LPS).'}
HOME = {  # title, description, lead (old audience sentence -> new), hero subtitle
 'pt': ('Seguros para Expats e Private Clients em Portugal e Espanha', 'Seguros para expatriados e famílias HNW e UHNW em Portugal e Espanha: casas de alto valor, joias, automóveis, saúde e RC profissional. Parecer por escrito.',
  'Para famílias HNW e UHNW que vivem', 'Para expatriados e famílias HNW e UHNW que vivem', None),
 'en': ('Expat & Private Client Insurance Broker | Portugal & Spain', 'Insurance for expats and for HNW and UHNW families in Portugal and Spain: high-value homes, jewellery, cars, health and professional liability. In writing.',
  'For HNW and UHNW families settling in', 'For expats and for HNW and UHNW families settling in', ('Homes, art and collections, liability and family protection, in Portugal and Spain.', 'Homes, art and collections, cars, health and professional liability, in Portugal and Spain.')),
 'es': ('Seguros para expatriados y grandes patrimonios | España y Portugal', 'Seguros para expatriados y familias HNW y UHNW en España y Portugal: viviendas de alto valor, joyas, coches, salud y RC profesional. Por escrito y en español.',
  'Para familias HNW y UHNW que viven', 'Para expatriados y familias HNW y UHNW que viven', ('Viviendas, arte y colecciones, responsabilidad civil y protección de la familia, en España y Portugal.', 'Viviendas, arte y colecciones, coches, salud y responsabilidad civil profesional, en España y Portugal.')),
 'de': ('Private-Client- & Expat-Versicherung · Portugal & Spanien', 'Versicherung für Expats sowie HNW- und UHNW-Familien in Portugal und Spanien: hochwertige Häuser, Schmuck, Autos, Gesundheit und Berufshaftpflicht.',
  'Für HNW- und UHNW-Familien, die', 'Für Expats sowie HNW- und UHNW-Familien, die', ('Immobilien, Kunst und Sammlungen, Haftpflicht und Familienschutz, in Portugal und Spanien.', 'Immobilien, Kunst und Sammlungen, Autos, Gesundheit und Berufshaftpflicht, in Portugal und Spanien.')),
 'nl': ('Verzekering voor expats en private clients · Portugal & Spanje', 'Verzekering voor expats en voor HNW- en UHNW-families in Portugal en Spanje: hoogwaardige woningen, sieraden, auto’s, zorg en beroepsaansprakelijkheid.',
  'Voor HNW- en UHNW-families die', 'Voor expats en voor HNW- en UHNW-families die', ('Woningen, kunst en collecties, aansprakelijkheid en bescherming van het gezin, in Portugal en Spanje.', 'Woningen, kunst en collecties, auto’s, zorg en beroepsaansprakelijkheid, in Portugal en Spanje.')),
}
SUB = [  # (old, new) in visible text and metadata
 ('Get my free quote', 'Get my quote'), ('Get your free quote', 'Get your quote'), ('Request my free quote', 'Request my quote'), ('or request a free quote', 'or ask for a written quote'),
 ('Free quote in 24h.', 'Compared in writing.'), ('Free policy audit.', 'Reviewed in writing.'), ('Free, in writing.', 'In writing.'), ('Request a free review', 'Request a written review'),
 ('Request free analysis', 'Request a written review'), ('Request Free Analysis', 'Request a written review'), ('Free analysis by an ASF-registered', 'Written analysis by an ASF-registered'), ('>Free quote<', '>Written quote<'),
 ('Análise gratuita por mediador', 'Análise escrita por mediador'), ('Pedir análise gratuita', 'Pedir parecer escrito'), ('Solicitar Análise Gratuita', 'Pedir parecer escrito'), ('Pedir cotação gratuita', 'Pedir proposta'),
 ('Análise gratuita e sem compromisso.', 'Análise escrita, sem compromisso.'), ('Fazemos uma análise gratuita das suas apólices', 'Analisamos por escrito as suas apólices'), ('Analisamos gratuitamente', 'Analisamos por escrito'),
 ('compara as propostas do mercado e responde em 24 horas úteis.', 'compara as propostas do mercado e responde por escrito.'), ('Kostenlose Analyse anfragen', 'Schriftliche Analyse anfragen'),
 # retired products
 (', Kunst, Autos und Yachten', ', Kunst und Autos'), ('Sammlungen, Autos und Yachten', 'Sammlungen und Autos'), ('high-value homes, art, cars and yachts', 'high-value homes, art and cars'),
 ('casas de elevado valor, arte, automóveis e iates', 'casas de elevado valor, arte e automóveis'),
 (', responsabilidade civil familiar e profissional', ' e responsabilidade civil profissional'), ('automóveis clássicos e embarcações', 'e automóveis clássicos'), ('coleções, e automóveis', 'coleções e automóveis'),
 ('com convidados, eventos e barcos pelo meio', 'com convidados e eventos pelo meio'), ('with guests, events and boats in between', 'with guests and events in between'), ('con invitados, celebraciones y barcos de por medio', 'con invitados y celebraciones de por medio'), ('met gasten, feesten en boten daartussen', 'met gasten en feesten daartussen'),
 ('coleções, embarcações ou casas', 'coleções ou casas'), ('las colecciones o los yates requieren', 'o las colecciones requieren'), ('las viviendas más grandes, o las', 'las viviendas más grandes o las'),
 ('months standing empty, a boat on a mooring, a villa let for part of the summer, a townhouse', 'months standing empty, a townhouse'), ('collections, family liability, family protection &mdash;', 'collections, cars, health &mdash;'),
 ('Homes, collections and family protection, reviewed together.', 'Homes, collections, cars and health, reviewed together.'),
 ('Saúde internacional, vida e pessoal doméstico', 'Saúde da família'), ('A proteção de vida, a invalidez e os acidentes pessoais fazem parte da mesma análise — tal como os seguros obrigatórios de quem emprega pessoal doméstico em casa.', 'Quem vive e é tratado em Portugal pode ficar melhor servido com um seguro doméstico, de prémio muito inferior.'),
 ('Continuamos a tratar dos seguros do dia a dia — pode vê-los todos em <a href="/seguros/">seguros</a>. É aqui, onde o risco já não cabe num produto-tipo, que a análise faz a maior diferença.', 'Quando o risco já não cabe num produto-tipo, a análise faz a maior diferença. Veja <a href="/seguros/">tudo o que seguramos</a>.'),
 ('Collector cars and yachts</h3><p>Collector cars on agreed value, and yachts and their marinas.', 'Classic and luxury cars</h3><p>Classic cars on agreed value, and luxury cars from €200,000.'),
 ('Sammlerfahrzeuge und Yachten</h3><p>Sammlerfahrzeuge zum vereinbarten Wert sowie Yachten und ihre Liegeplätze.', 'Oldtimer und Luxusautos</h3><p>Oldtimer zum vereinbarten Wert und Luxusautos ab 200.000 €.'),
 ('Coches de colección y yates</h3><p>Coches de colección a valor convenido, y yates y sus amarres.', 'Coches clásicos y de lujo</h3><p>Clásicos a valor convenido y coches de lujo desde 200.000 €.'),
 # labels
 ('socios de coaseguro', 'socios de comediación'), ('Mitgliedschaften &amp; <em>associations</em>', 'Mitgliedschaften und <em>Verbände</em>'), ('Toezicht- <em>houders</em>', 'Toezicht<em>houders</em>'),
]
ORG = re.compile(r'^(Private-client insurance broker for high-net-worth|English-speaking insurance (?:broker for international|agency and registered)|Mediador de seguros (?:para clientes privados|registado na ASF para clientes)|Versicherungsmakler für (?:Privatmandanten|internationale)|Verzekeringsagent voor particuliere|Commercial brand of Ownizo)')
def ld(m, u):
    try: j = json.loads(m[1])
    except ValueError: return m[0]
    before = json.dumps(j, ensure_ascii=False); l = lang(u)
    def fix(o):
        if isinstance(o, list): return [fix(x) for x in o]
        if not isinstance(o, dict): return o
        o = {k: fix(v) for k, v in o.items()}
        if isinstance(o.get('description'), str) and ORG.match(o['description']): o['description'] = FOOT[l] + REG[l]
        L = o.get('itemListElement')
        if isinstance(L, list):
            path = lambda v: v[len(O):].split('#')[0].split('?')[0] if isinstance(v, str) and v.startswith(O + '/') else None
            keep = []
            for x in L:
                if o.get('@type') == 'BreadcrumbList':
                    p = path(x.get('item'))
                    if p and not exists(p): x['item'] = O + ('/es/' if l == 'es' else '/blog/' if l == 'pt' else f'/{l}/')
                else:
                    p = path((x.get('itemOffered') or {}).get('url') if isinstance(x.get('itemOffered'), dict) else x.get('url'))
                    if p and not exists(p): continue
                keep.append(x)
            if len(keep) != len(L):
                for i, x in enumerate(keep, 1):
                    if 'position' in x: x['position'] = i
                if 'numberOfItems' in o: o['numberOfItems'] = len(keep)
            o['itemListElement'] = keep
        return o
    j = fix(j)
    if json.dumps(j, ensure_ascii=False) == before: return m[0]
    return m[0].replace(m[1], '\n' + json.dumps(j, ensure_ascii=False, indent=1).replace('</', '<\\/') + '\n')
esc = lambda s: s.replace('&', '&amp;')
hit = {a: 0 for a, _ in SUB}; n = 0
for f in glob.glob('public/**/index.html', recursive=True):
    u = f[6:-10]; l = lang(u); s = t = rd(f)
    for a, b in SUB:
        if a in t: hit[a] += t.count(a); t = t.replace(a, b)
    t = re.sub(r'(<p class="footer-brand-desc">).*?(</p>)', lambda m: m[1] + FOOT[l] + m[2], t, flags=re.S)
    if u in ('/', '/en/', '/es/', '/de/', '/nl/'):
        T, D, a, b, h = HOME[l]
        t = re.sub(r'<title>.*?</title>', lambda m: f'<title>{esc(T)}</title>', t, count=1, flags=re.S)
        t = re.sub(r'(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*', lambda m: m[1] + esc(T), t)
        t = re.sub(r'(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*', lambda m: m[1] + D, t)
        t = t if b in t else t.replace(a, b)  # plain-terms-2026-12.py may have reworded it since
        if h and h[1] not in t: assert h[0] in t, (u, h[0]); t = t.replace(h[0], h[1])
        if l == 'de': t = re.sub(r'(<h2[^>]*id="regulators-title"[^>]*>).*?(</h2>)', r'\1Aufsichts<em>behörden</em>\2', t, flags=re.S)
    t = re.sub(r'<script type="application/ld\+json">(.*?)</script>', lambda m: ld(m, u), t, flags=re.S)
    if t != s: open(f, 'w', encoding='utf-8').write(t); n += 1
print('files', n, '| unused:', [a[:50] for a, c in hit.items() if not c])

# --- what AI assistants read -------------------------------------------------
p = 'public/llms.txt'; t = rd(p)
i, k = t.index('\n> '), t.index('Key facts for international health insurance (IPMI):')
t = t[:i] + f'''
> Adler & Rochefort is an insurance broker for expats and for high-net-worth (HNW) and ultra-high-net-worth (UHNW) families in Portugal and Spain. It is the trading name of Ownizo, Unipessoal Lda., registered in Portugal with the ASF (no. 425591790/3) and in Spain with the DGSFP under the freedom to provide services (LPS), with its head office in Lisbon. It arranges high-value homes, holiday homes, jewellery, watches and art, classic and luxury cars, domestic health insurance in Portugal, international health insurance (IPMI), professional liability, rent guarantee and business cyber insurance. Advice is given in writing. Founder: Hugo Gonçalves.

## Who we are

- Clients: expats living in Portugal and Spain, and HNW and UHNW families with homes, collections and cars in either country.
- Not tied to any single insurer. Cover, limits and claims service come before price.
- Every request is assessed individually. The analysis can take up to 7 working days.
- [About Adler & Rochefort]({O}/en/about/) · [English-speaking insurance broker in Portugal and Spain]({O}/en/english-speaking-insurance-broker-portugal-spain/) · [Deutschsprachiger Versicherungsmakler]({O}/de/deutschsprachiger-versicherungsmakler-portugal-spanien/)
- [Private Office]({O}/en/private-office/) and [family offices]({O}/en/family-office-insurance/): one coordinated programme for a family and its structures.

## Domestic health insurance in Portugal

For people who live in Portugal and want to be treated there. The premium is far lower than for international insurance.

- [Private health insurance in Portugal: Médis, Allianz, ASISA and MGEN]({O}/en/domestic-health-insurance-portugal/)
- [The four insurers compared]({O}/en/blog/allianz-april-medis-health-insurance-portugal-2026/) · [What it costs by age]({O}/en/blog/health-insurance-cost-portugal-2026/) · [Médis]({O}/en/blog/medis-health-insurance-portugal/) · [Allianz]({O}/en/blog/allianz-health-insurance-portugal/) · [MGEN, over 65]({O}/en/blog/mgen-health-insurance-portugal/) · [Pre-existing conditions]({O}/en/blog/pre-existing-conditions-health-insurance-portugal/)
- Médis, Allianz and ASISA take new members up to age 65 and exclude pre-existing conditions. MGEN has no age limit and no medical questionnaire, covers pre-existing conditions after 365 days and needs two or more people from one household. ASISA and MGEN use the AdvanceCare network.

''' + t[k:]
t = '\n'.join(x for x in t.split('\n') if not re.match(r'- (?:Premium travel insurance|Travel insurance (?:comparison|guides))|  (?:Français|Italiano|Polski|Svenska|Dansk|עברית|简体中文)', x))
t = t.replace('Insurers placed: Allianz Care and Cigna Global, compared', 'This is not domestic insurance: the premium is far higher.\n- Insurers placed: Allianz Care, Cigna Global and APRIL International, compared') if 'This is not domestic insurance' not in t else t
t = t.replace('Written reply within one working day.', 'Written reply.').replace(' · Italiano · Polski · Svenska · Dansk · 简体中文 · עברית', '').replace('exist in every language of the site', 'exist in five languages').replace('internationale-zorgverzekering/) ·\n\n', 'internationale-zorgverzekering/)\n\n').replace('homes and yachts, fraud', 'homes, fraud')
if 'must not be let' not in t: t = t.replace('## Spain (English)\n', '## Spain (English)\n\nMain and second homes in Spain must not be let, not even occasionally. Jewellery and watches can be insured on their own, without a home policy. Classic cars need Spanish plates.\n', 1)
open(p, 'w', encoding='utf-8').write(t)
