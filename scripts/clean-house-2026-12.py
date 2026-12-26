#!/usr/bin/env python3
"""Clean house, 26 December 2026 (owner decision): yachts and life insurance leave
every page (kidnap and extortion stays), and the leftovers of removed pages go:
links from a page to itself, plain text where a link used to be, forms that still
offered retired lines. Idempotent. The rule is kept by scripts/scope.test.mjs."""
import glob, html, json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
rd = lambda p: open(p, encoding='utf-8').read()
FO = {'public/private-clients/family-offices/index.html', 'public/en/family-office-insurance/index.html', 'public/de/family-office-versicherung/index.html', 'public/es/seguro-family-office/index.html'}
SUB = [
 # Portuguese
 (', casas e iates, fraude e ciber, rapto e extorsão, vida e sucessão', ', casas e coleções, fraude e ciber, rapto e extorsão'), (', casas e iates, fraude, rapto e extorsão, vida e sucessão', ', casas e coleções, fraude, rapto e extorsão'),
 (', seguro iate e casas', ''), (', seguro de vida sucessão Espanha', ''), ('uma apólice por sociedade, por casa, por barco, contratadas', 'uma apólice por sociedade, por casa, por coleção, contratadas'),
 ('Casas, iate e coleções', 'Casas, automóveis e coleções'), ('arte e coleções, automóveis, um iate, por vezes um avião ou uma propriedade rústica', 'arte e coleções, automóveis, por vezes uma propriedade rústica'),
 ('Um programa para casas, iate e coleções', 'Um programa para casas, automóveis e coleções'), ('recheio, arte e um iate num programa', 'recheio e arte num programa'),
 ('os bens e as vidas da família (casas, coleções, iates, K&R, vida)', 'os bens e as pessoas da família (casas, coleções, rapto e extorsão)'),
 ('As casas em Portugal e em Espanha e o iate podem ficar num só programa?', 'As casas em Portugal e em Espanha podem ficar num só programa?'),
 (' O iate segura-se normalmente numa apólice marítima própria, mas limites, responsabilidade civil e pessoas seguras podem ser alinhados.', ''),
 ('Um programa para várias casas, um iate e uma coleção', 'Um programa para várias casas e uma coleção'),
 # English
 ('homes and yachts, fraud, cyber, K&R and succession', 'homes and collections, fraud, cyber, kidnap and extortion'), (', life insurance succession Spain', ''),
 ('a home policy for each house, a yacht insured where it was bought, a life policy arranged years ago by a private bank — none', 'a home policy for each house, a collection insured on its own — none'),
 ('homes and yachts, fraud and cyber, kidnap and extortion, life and succession', 'homes and collections, fraud and cyber, kidnap and extortion'), ('art and collections, cars, a yacht, sometimes an aircraft or a rural estate', 'art and collections, cars, sometimes a rural estate'),
 ('One programme for homes, yachts and collections', 'One programme for homes, cars and collections'), ('contents, art and a yacht under a coordinated', 'contents and art under a coordinated'),
 ('the family’s assets and lives (homes, collections, yachts, K&R, life cover)', 'the family’s assets and people (homes, collections, kidnap and extortion)'),
 ('Can homes in Portugal and Spain and a yacht be insured under one programme?', 'Can homes in Portugal and Spain be insured under one programme?'), (' Yachts are usually insured under a separate marine policy, but the limits, liability and insured persons can be aligned so that nothing falls between the two.', ''),
 ('homes and yachts in one programme, fraud, cyber, K&R and succession', 'homes and collections in one programme, fraud, cyber, kidnap and extortion'), ('homes and yachts, fraud, K&R and succession', 'homes and collections, fraud, kidnap and extortion'),
 ('a pre-existing condition, a boat that is sometimes chartered', 'a pre-existing condition'), (' For your personal and family liability in Spain, see family liability insurance in Spain.', ''),
 # German
 ('Häuser und Yacht, Betrug, Cyber, K&R, Leben und Nachfolge', 'Häuser und Sammlungen, Betrug, Cyber, Entführung und Erpressung'), (', Lebensversicherung Erbschaftsteuer Spanien', ''),
 ('eine Hausversicherung je Immobilie, die Yacht dort versichert, wo sie gekauft wurde', 'eine Hausversicherung je Immobilie, die Sammlung für sich allein'), ('Häuser und Yachten, Betrug und Cyber, Entführung und Erpressung, Leben und Nachfolge', 'Häuser und Sammlungen, Betrug und Cyber, Entführung und Erpressung'),
 ('Fahrzeuge, eine Yacht, manchmal ein Flugzeug oder ein Landgut', 'Fahrzeuge, manchmal ein Landgut'), ('Ein Programm für Häuser, Yacht und Sammlung', 'Ein Programm für Häuser, Autos und Sammlung'), ('Hausrat, Kunst und eine Yacht, koordiniert', 'Hausrat und Kunst, koordiniert'),
 ('Vermögen und Leben der Familie (Häuser, Sammlungen, Yacht, K&R, Leben)', 'Vermögen und Personen der Familie (Häuser, Sammlungen, Entführung und Erpressung)'), ('Können Häuser in Portugal und Spanien und eine Yacht in ein Programm?', 'Können Häuser in Portugal und Spanien in ein Programm?'),
 (' Die Yacht bleibt meist in einer eigenen Marine-Police, wird aber bei Haftung und versicherten Personen abgestimmt.', ''), ('Häuser und Yacht, Betrug, K&R und Nachfolge', 'Häuser und Sammlungen, Betrug, Entführung und Erpressung'), (' · Marinas und Yachten in Portugal und Spanien', ''),
 # Spanish
 ('viviendas y yate, fraude, ciberriesgo, secuestro, vida y sucesión', 'viviendas y colecciones, fraude, ciberriesgo, secuestro y extorsión'), (', seguro de vida impuesto de sucesiones', ''), ('una póliza por sociedad, por casa, por barco, contratadas', 'una póliza por sociedad, por casa, por colección, contratadas'),
 ('viviendas y yates, fraude y ciberriesgo, secuestro y extorsión, vida y sucesión', 'viviendas y colecciones, fraude y ciberriesgo, secuestro y extorsión'), ('vehículos, un yate, a veces un avión o una finca', 'vehículos, a veces una finca'), ('Un programa para viviendas, yate y colecciones', 'Un programa para viviendas, coches y colecciones'),
 ('contenido, arte y un yate, coordinados', 'contenido y arte, coordinados'), ('los bienes y la vida de la familia (casas, colecciones, yate, secuestro, vida)', 'los bienes y las personas de la familia (casas, colecciones, secuestro y extorsión)'),
 ('¿Pueden ir las casas de España y Portugal y el yate en un solo programa?', '¿Pueden ir las casas de España y Portugal en un solo programa?'), (' El yate suele ir en una póliza marítima propia, coordinada en responsabilidad civil y asegurados.', ''), ('casas en Madrid y Cascais, un yate en Palma;', 'casas en Madrid y Cascais;'),
 # agents' partnership pages: only what we place
 ('home, mortgage-related life, condominium', 'home, contents, rent guarantee'), ('for home, mortgage life and condominium insurance', 'for home, contents and rent guarantee insurance'), (', mortgage life insurance, condominium insurance', ', rent guarantee insurance'), ('as home and mortgage life insurance policies renew annually', 'as home insurance policies renew annually'),
 ('habitação, vida associado ao crédito, condomínio', 'habitação, recheio, perda de rendas'), (', seguro vida crédito habitação, seguro condomínio', ', seguro perda de rendas'), ('como os seguros habitação e vida crédito renovam-se anualmente', 'como os seguros de habitação se renovam todos os anos'),
 ('Get a free, no-obligation quote', 'Ask for a written quote'),
 # let homes are not something we place
 ('Moradias arrendadas a hóspedes', 'Moradias sem arrendamento'), ('Arrendar uma moradia muda o risco. Em Portugal, o arrendamento de curta duração exige registo como Alojamento Local e seguro de responsabilidade civil, e a apólice de habitação tem de saber que a casa é arrendada.', 'As apólices que colocamos são para casas usadas pela família e pelos seus convidados. Uma moradia arrendada, mesmo por poucas semanas, não se enquadra.'),
 ('Villas let to guests', 'Villas that are not let'), ('Letting a villa changes the risk. Short-term letting in Portugal requires registration as Alojamento Local and liability cover, and the home policy must know that the villa is let.', 'The policies we place are for homes used by the family and its guests. A villa that is let, even for a few weeks, does not fit.'),
 ('Villas alquiladas', 'Villas sin alquiler'), ('Alquilar una villa cambia el riesgo. En Portugal el alquiler de corta duración exige registro como Alojamento Local y seguro de responsabilidad civil, y la póliza de hogar debe saber que la villa se alquila.', 'Las pólizas que colocamos son para casas que usan la familia y sus invitados. Una villa alquilada, aunque sea unas semanas, no encaja.'),
 ("Verhuurde villa's", "Villa's zonder verhuur"), ('Verhuur verandert het risico. Kortetermijnverhuur vereist in Portugal registratie als Alojamento Local en een aansprakelijkheidsdekking, en de woonverzekering moet weten dat de villa wordt verhuurd.', 'Onze polissen zijn bedoeld voor woningen die het gezin en zijn gasten zelf gebruiken. Een villa die wordt verhuurd, ook al is het maar enkele weken, past daar niet bij.'),
 (', Alojamento Local Versicherung', ''), ('Seguro de saúde, casa, carro e crédito habitação, explicados', 'Seguro de saúde, casas, joias e automóveis, explicados'), ('holiday lets and Alojamento Local, valuables', 'holiday homes, valuables'),
 ('Optional — town, or marina', 'Optional — town'), ('Meer over onze relocation-diensten (in het Engels)', ''),
 ('habitação, vida crédito e condomínio', 'habitação, recheio e perda de rendas'), ('An all-risks policy of its own, for residents of Spain.', 'A policy of its own against theft with force or violence, for residents of Spain.'),
 ('a pool on a terrace, a boat in the marina at Funchal or Calheta: the', 'a pool on a terrace: the'), (' If the house is let, including as <em>alojamento local</em>, that use has to be on the policy.', ' The policies we place are for homes that are not let.'),
 ('Vermietete Villen', 'Villen ohne Vermietung'), ('Die Vermietung verändert das Risiko. Kurzzeitvermietung erfordert in Portugal die Registrierung als Alojamento Local und eine Haftpflichtdeckung, und die Hausversicherung muss wissen, dass die Villa vermietet wird.', 'Unsere Policen sind für Häuser, die die Familie und ihre Gäste selbst nutzen. Eine vermietete Villa, auch nur für einige Wochen, passt nicht dazu.'),
 ('We go through the mechanics in moving to Portugal with a pre-existing condition.', 'We go through the mechanics in <a href="/en/blog/pre-existing-conditions-health-insurance-portugal/">health insurance with a pre-existing condition</a>.'),
 ("For the wider picture on what shared policies miss, read what your condominium insurance doesn't cover, and see our <a href=\"/en/blog/home-insurance-loule-almancil/\">condominium insurance in the Algarve</a> page.", 'For the policy on your own home, see <a href="/en/home-insurance-quote/">high-value home insurance in Portugal</a>.'),
 ('This page is a conversion utility for reaching the right product, not a statement of what any specific policy covers, and not legal, tax or immigration advice.', 'The information on this page is general: it does not describe what any specific policy covers and is not legal, tax or immigration advice.'),
 ('serial numbers, signatures, hull numbers and any', 'serial numbers, signatures and any'), ('>Portugal, a surf nation</a>', '>second homes in Portugal</a>'),
 ('We reply within a few working days', 'We reply within up to 7 working days'),
 # sentences that pointed at pages that no longer exist
 (', check the fiscal representation requirements that come with it', ', tell us, so that the dates of both policies match'), (' Health cover is rarely the only piece of admin waiting for you either — if you are buying property or registering a car before your residency comes through, you will also need to settle fiscal representation.', ''),
 (' See also what the condominium policy does not cover.', ''), (' — see the insurance you are legally required to have', ''), (' See insuring golf resort property.', ''), (' — are set out in our note on how a specialist risk is placed', ' — are explained in writing with each proposal'),
 (' See our full Alojamento Local insurance guide for the detail — it applies here even though the', ' It applies here even though the'), (' and the seguro decenal explained', ''), (' Ciberriesgo familiar.', ''), (' Mehr dazu (Englisch): Directors &amp; Officers insurance.', ''),
]
Q = ['O capital de um seguro de vida paga imposto em Espanha?', 'Is life insurance taxed on death in Spain?', 'Ist eine Lebensversicherung in Spanien erbschaftsteuerpflichtig?', '¿Tributa en España el capital de un seguro de vida?']
CUT = [  # (page test, regex) whole blocks
 (None, r'\s*<p><strong>Vida e sucessão\.</strong>.*?</p>'), (None, r'\s*<p><strong>Seguro de vida por morte\.</strong>.*?</p>'), (None, r'\s*<tr><td>(?:Life insurance on death|Lebensversicherung im Todesfall|Seguro de vida al fallecimiento)</td>.*?</tr>'),
 (None, r'\s*<div class="feature-card"><span class="fc-tag">Nachfolge</span>.*?</div>'), (None, r'\s*<div class="lp-card"><h3>Life (?:cover )?and succession</h3>.*?</div>'), (None, r'\s*<h3>Vida y sucesión</h3>\s*<p>.*?</p>'),
 (None, r'<label for="review-\d"><input type="checkbox"[^>]*value="Vida e sucessão"> Vida e sucessão</label>'), (None, r'<label for="products-\d"><input type="checkbox"[^>]*value="Seguro de vida / crédito habitação">[^<]*</label>'),
 (None, r'\s*<li[^>]*><a [^>]*>Seguro de vida e sucessão em Espanha e Portugal</a>.*?</li>'), (None, r'\s*<li[^>]*>Responsabilidade pessoal dos administradores — .*?</li>'), (None, r'\s*<p>Para los artículos de fondo, en inglés:.*?</p>'),
 (None, r'\s*<li>(?:Mortgage life insurance: mandatory|Condominium insurance: legally|Independent mortgage life insurance|Seguro de vida crédito habitação|Seguro de condomínio: ).*?</li>'), (None, r'\s*<li[^>]*>(?:Organização de Eventos|Multirriscos Empresarial) — .*?</li>'), (None, r'\s*<a href="[^"]*">Lebensversicherung</a>'),
 (None, r'\s*<li><a class="text-link" href="/en/family-office-insurance/">[^<]*\(Englisch\)</a></li>'), (None, r'\s*<option value="Alojamento Local / short-term rental">[^<]*</option>'), (None, r'\s*<div class="field">\s*<label for="f-hv_al">.*?</div>'), (None, r'<li><strong>Landlords</strong> letting long-term or to holidaymakers:.*?</li>'),
 (None, r'\s*<li>Directors &amp; Officers \(D&amp;O\) insurance &mdash; a related but distinct.*?</li>'), (None, r'\s*<section class="section tint"[^>]*id="spezialdeckungen">.*?</section>'), (None, r'\s*<section class="lp-section" id="outras-exposicoes".*?</section>'),
 (None, r'(?:\s*<!-- FURTHER READING -->)?\s*<section class="lp-sec">\s*<h2>Further reading</h2>\s*<ul>\s*</ul>\s*</section>'),
 (None, r'<li><strong>Umzug aus Deutschland</strong>.*?</li>'), (None, r'\s*<p[^>]*>Other concelhos:.*?</p>'), (None, r'\s*(?:<a [^>]*class="related-card">\s*)?<div class="related-card-tag">Legal</div>\s*<div class="related-card-title">Who pays for the dispute[^<]*</div>(?:\s*</a>)?'),
 (None, r'\s*<div class="link-row">\s*</div>'),
]
def faq_cut(t):
    for q in Q:
        e = re.escape(q)
        t = re.sub(r'\s*<details[^>]*>\s*<summary>' + e + r'.*?</details>', '', t, flags=re.S)
        t = re.sub(r'\s*<(div|details)[^>]*class="[^"]*faq-item[^"]*"[^>]*>\s*<(?:summary|h3)[^>]*>' + e + r'.*?</\1>(?:\s*</\1>)?', '', t, flags=re.S) if q in re.sub(r'<script.*?</script>', '', t, flags=re.S) else t
    return t
KEEP_SELF = re.compile(r'lang="|aria-current|hreflang|breadcrumb|category-chip')
def selfs(t, u, log):
    """A link from a page to itself says nothing: drop the item, the card or the anchor."""
    a = t.find('<main'); a = a if a >= 0 else t.find('<h1'); e = t.rfind('<footer'); m = t[a:e]; h = re.escape(u)
    def note(x): log.append((u, re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', x)).strip()[:90])); return ''
    m = re.sub(r'\s*<li\b(?![^>]*breadcrumb)[^>]*>\s*(?:<strong>)?<a (?![^>]*(?:lang=|aria-current))[^>]*href="' + h + r'"[^>]*>(?:(?!</li>).)*</li>', lambda x: note(x[0]), m, flags=re.S)
    m = re.sub(r'\s*<a (?=[^>]*class="[^"]*card)[^>]*href="' + h + r'"[^>]*>.*?</a>', lambda x: note(x[0]), m, flags=re.S)
    m = re.sub(r'\s*<a href="' + h + r'"><b>.*?</a>', lambda x: note(x[0]), m, flags=re.S)
    m = re.sub(r'\s*<a (?![^>]*(?:lang=|aria-current|category-chip))[^>]*href="' + h + r'"[^>]*>(?:Read more|Ler o artigo|Saiba o que|More answers|Weitere Antworten|Zum Vergleich|Read the guide)[^<]*(?:→|&rarr;)?\s*</a>', lambda x: note(x[0]), m, flags=re.S)
    m = re.sub(r'\s*<p[^>]*>\s*</p>', '', m)
    return t[:a] + m + t[e:]
def more(t):
    """'More on this subject: a · b': only items that are still links."""
    def f(m):
        head, rest = m[2], m[3]; items = [x for x in re.split(r'\s*(?:&middot;|·)\s*', rest) if '<a ' in x]
        return f'{m[1]}{head} {" &middot; ".join(x.strip() for x in items)}</p>' if items else ''
    return re.sub(r'(<p[^>]*>)(<strong>(?:More on this subject|Continuar neste tema):</strong>)(.*?)</p>', f, t, flags=re.S)
CARDS = {
 '/blog/seguro-saude-doencas-preexistentes-portugal/': [('Saúde', '/seguros/saude-domestico-portugal/', 'Seguro de saúde doméstico em Portugal'), ('Saúde', '/blog/allianz-april-medis-seguro-saude-portugal-2026/', 'Allianz, APRIL e Médis comparadas')],
 '/en/blog/april-international-health-insurance-portugal/': [('Comparison', '/en/blog/allianz-care-vs-cigna-global-portugal-spain/', 'Allianz Care or Cigna Global'), ('Domestic or international', '/en/blog/portuguese-vs-international-health-insurance/', 'Portuguese or international health insurance')],
 '/en/blog/classic-collector-cars-portugal-matriculation-agreed-value/': [('Classic cars', '/en/classic-car-insurance-portugal/', 'Classic car insurance in Portugal'), ('Classic cars', '/en/classic-car-insurance-spain/', 'Classic car insurance in Spain')],
 '/en/blog/health-insurance-expats-portugal/': [('Domestic health', '/en/domestic-health-insurance-portugal/', 'Domestic health insurance in Portugal'), ('Pre-existing conditions', '/en/blog/pre-existing-conditions-health-insurance-portugal/', 'Health insurance with a pre-existing condition')],
 '/en/blog/home-insurance-loule-almancil/': [('Homes', '/en/home-insurance-quote/', 'High-value home insurance in Portugal'), ('Earthquake', '/en/blog/earthquake-cover-algarve-buildings/', 'Earthquake cover for Algarve condominium buildings')],
 '/en/blog/medical-evacuation-repatriation-cover-portugal/': [('International health', '/en/international-health-insurance/', 'International health insurance'), ('Insurers', '/en/blog/april-international-health-insurance-portugal/', 'APRIL International in Portugal')],
}
G = lambda items: '\n  <div class="lp-guides">\n' + '\n'.join(f'    <a href="{h}"><b>{b}</b>{x}</a>' for h, b, x in items) + '\n  </div>'
D = '/en/destinations/'
PC = '''<!-- PORTUGAL AND SPAIN -->
<section class="lp-sec" id="portugal-spain">
  <h2>Portugal and Spain</h2>
  <p>One adviser and one standard across both countries. The pages below cover each market in detail.</p>
  <h3 class="lp-market" id="portugal">Portugal</h3>''' + G([('/en/home-insurance-quote/', 'Permanent home', 'High-value home insurance in Portugal'), ('/en/second-home-insurance-portugal/', 'Holiday home', 'Second homes used part of the year'), ('/en/luxury-car-insurance-portugal/', 'Luxury cars', 'Luxury car insurance in Portugal'), ('/en/classic-car-insurance-portugal/', 'Classic cars', 'Classic car insurance in Portugal'), ('/en/art-jewellery-watches-insurance/', 'Valuables', 'Art, jewellery and watches'), ('/en/international-health-insurance-portugal/', 'Health', 'International health insurance for the family')]) + '''
  <p class="lp-market-sub">By region</p>''' + G([(D + 'lisboa/', 'Lisbon', 'Apartments and historic buildings'), (D + 'cascais-sintra/', 'Cascais &amp; Sintra', 'Villas and listed buildings'), (D + 'comporta-melides/', 'Comporta &amp; Melides', 'Architect-designed second homes'), (D + 'quinta-do-lago-vale-do-lobo-vilamoura/', 'Algarve', 'Quinta do Lago, Vale do Lobo and Vilamoura'), (D + 'porto-douro/', 'Porto &amp; the Douro', 'Townhouses and quintas'), (D + 'madeira/', 'Madeira', 'Hillside villas and quintas')]) + '''
  <h3 class="lp-market" id="spain">Spain</h3>''' + G([('/en/private-clients-spain/', 'Overview', 'Private client insurance in Spain'), ('/en/home-insurance-spain/', 'Permanent home', 'High-value home insurance in Spain'), ('/en/holiday-home-insurance-spain/', 'Holiday home', 'Holiday homes in Spain that are not let'), ('/en/luxury-car-insurance-spain/', 'Luxury cars', 'Luxury car insurance in Spain'), ('/en/classic-car-insurance-spain/', 'Classic cars', 'Classic car insurance in Spain'), ('/en/jewellery-watch-insurance-spain/', 'Valuables', 'Jewellery and watch insurance in Spain')]) + '''
  <p class="lp-market-sub">By region</p>''' + G([(D + 'madrid/', 'Madrid', 'Homes in the capital'), (D + 'marbella-benahavis-sotogrande/', 'Costa del Sol', 'Marbella, Benahavís and Sotogrande'), (D + 'barcelona-costa-brava-sitges/', 'Catalonia', 'Barcelona, Costa Brava and Sitges'), (D + 'javea-moraira-altea/', 'Costa Blanca', 'Jávea, Moraira and Altea'), (D + 'mallorca/', 'Mallorca', 'Stone houses and coastal villas'), (D + 'ibiza/', 'Ibiza', 'Villas on the island')]) + '''
</section>

<!-- GUIDES -->
<section class="lp-sec">
  <h2>Guides</h2>''' + G([('/en/blog/art-jewellery-cover-beyond-agreed-value/', 'Valuables', 'Art and jewellery: cover beyond the agreed value'), ('/en/blog/luxury-car-insurance-portugal/', 'Luxury cars', 'What to check before insuring a high-value car'), ('/en/blog/classic-collector-cars-portugal-matriculation-agreed-value/', 'Classic cars', 'Matriculation, historic classification and proof of value'), ('/en/earthquake-insurance-portugal/', 'Homes', 'Earthquake cover in Portugal'), ('/en/blog/water-damage-claim-portugal/', 'Homes', 'Water damage: how a claim is handled'), ('/en/family-office-insurance/', 'Family offices', 'One programme for the family and its structures')]) + '''
</section>'''
for h in re.findall(r'href="(/[^"#]*)"', PC) + [h for c in CARDS.values() for _, h, _ in c]: assert os.path.exists('public' + h + 'index.html'), h
def dedupe(t):
    """In one list, one line per page: later lines promised guides that no longer exist."""
    a = t.find('<main'); a = a if a >= 0 else t.find('<h1'); e = t.rfind('<footer'); m = t[a:e]
    def f(x):
        seen = set()
        def li(y):
            h = re.findall(r'href="([^"#?]+)"', y[0])
            if len(h) != 1 or 'lang=' in y[0]: return y[0]
            if h[0] in seen: return ''
            seen.add(h[0]); return y[0]
        return re.sub(r'\s*<li\b(?:(?!</li>).)*</li>', li, x[0], flags=re.S)
    return t[:a] + re.sub(r'<ul\b(?:(?!</?ul\b).)*</ul>', f, m, flags=re.S) + t[e:]
log = []; hit = {a: 0 for a, _ in SUB}; cuts = {r: 0 for _, r in CUT}; n = 0
for p in sorted(glob.glob('public/**/index.html', recursive=True)):
    u = p[6:-10]; s = t = rd(p)
    for _, r in CUT:
        t, k = re.subn(r, '', t, flags=re.S); cuts[r] += k
    t = faq_cut(t)
    for a, b in SUB:
        for x, y in {(a, b), (html.escape(a, quote=False), html.escape(b, quote=False)), (a.replace(' — ', ' &mdash; ').replace('’', '&rsquo;'), b.replace(' — ', ' &mdash; ').replace('’', '&rsquo;'))}:
            if x and x in t: hit[a] += t.count(x); t = t.replace(x, y)
    t = more(selfs(t, u, log))
    if u != '/de/': t = dedupe(t)
    if u in CARDS: t = re.sub(r'<div class="related-grid">\s*</div>', '<div class="related-grid">\n' + '\n'.join(f'    <a href="{h}" class="related-card">\n      <div class="related-card-tag">{g}</div>\n      <div class="related-card-title">{x}</div>\n    </a>' for g, h, x in CARDS[u]) + '\n  </div>', t)
    if u == '/en/private-clients/': t = re.sub(r'<!-- PORTUGAL AND SPAIN -->.*?<!-- GUIDES -->.*?</section>', lambda m: PC, t, flags=re.S); t = t.replace('<a href="/en/home-insurance-quote/">where the condominium', f'<a href="{D}lisboa/">where the condominium').replace('<a href="/en/home-insurance-quote/">villas in Sintra', f'<a href="{D}cascais-sintra/">villas in Sintra').replace('<a href="/en/home-insurance-quote/">Comporta and', f'<a href="{D}comporta-melides/">Comporta and').replace('<a href="/en/home-insurance-quote/">Quinta do Lago and', f'<a href="{D}quinta-do-lago-vale-do-lobo-vilamoura/">Quinta do Lago and')
    if u == '/en/blog/uk-owners-spain-90-180-rule-holiday-home-insurance/': t = re.sub(r'(<span class="spain-subnav-label">[^<]*</span>).*?</div>', r'''\1
  <a href="/en/private-clients-spain/">Overview</a>
  <a href="/en/home-insurance-spain/">Home</a>
  <a href="/en/holiday-home-insurance-spain/">Holiday home</a>
  <a href="/en/jewellery-watch-insurance-spain/">Jewellery</a>
  <a href="/en/luxury-car-insurance-spain/">Luxury cars</a>
  <a href="/en/classic-car-insurance-spain/">Classic cars</a>
  <a href="/en/international-health-insurance/">International health</a>
</div>''', t, count=1, flags=re.S)
    if u == '/es/seguro-responsabilidad-civil-agentes-inmobiliarios/': t = re.sub(r'(Páginas relacionadas</h2>)\s*</div>', r'''\1
    <ul class="related">
      <li><a class="text-link" href="/es/seguro-responsabilidad-profesional-portugal/">Responsabilidad civil profesional en Portugal</a></li>
      <li><a class="text-link" href="/es/seguro-ciberriesgos-empresas-portugal/">Ciberriesgos para empresas en Portugal</a></li>
    </ul>
  </div>''', t)
    for q, a, h, x in (('/es/seguro-hogar-alto-valor/', '</main>', '/es/seguro-terremoto-portugal/', 'Cobertura de terremoto en Portugal'), ('/es/seguro-hogar-alto-valor/', '</main>', '/es/siniestros-portugal/', 'Cómo declarar un siniestro en Portugal'), ('/es/seguro-hogar-alto-valor/', '</main>', '/es/regla-proporcional-seguro-hogar-portugal-espana/', 'La regla proporcional: cuando el capital se queda corto'), ('/nl/woonverzekering-portugal/', '</main>', '/nl/schade-melden-en-betwisten-portugal/', 'Schade melden en betwisten in Portugal')):
        if u == q and f'data-guide href="{h}"' not in t: t = t.replace(a, f'<p style="max-width:1080px;margin:0 auto;padding:0 24px 20px"><a data-guide href="{h}" style="color:#292929;font-weight:600">{x} →</a></p>\n{a}', 1)
    if u.startswith('/nl/'): t = re.sub(r'source=blog%3A(?:aardbevingsdekking-portugal|golf-woningen-portugal-spanje)', 'source=blog%3A' + (u.strip('/').split('/')[-1]), t)
    if any(q in t for q in Q):
        def fix(m):
            j = json.loads(m[1])
            def w(o):
                if isinstance(o, dict):
                    if isinstance(o.get('mainEntity'), list): o['mainEntity'] = [x for x in o['mainEntity'] if x.get('name') not in Q]
                    for v in o.values(): w(v)
                elif isinstance(o, list): [w(v) for v in o]
            w(j); return '<script type="application/ld+json">\n' + json.dumps(j, ensure_ascii=False, indent=1).replace('</', '<\\/') + '\n</script>'
        t = re.sub(r'<script type="application/ld\+json">((?:(?!</script>).)*?(?:' + '|'.join(map(re.escape, Q)) + r').*?)</script>', fix, t, flags=re.S)
    if u == '/en/insurance-review/':
        i = t.rfind('value="Renting out property"'); j = t.find('value="Renting out property"')
        if i != j: k = t.rfind('<label', 0, i); t = t[:k].rstrip() + '\n' + t[t.find('</label>', i) + 8:].lstrip('\n')
    if u == '/en/insurance-review/' and 'Jewellery, watches &amp; art' not in t:
        box = lambda v: f'<label class="contact-form-checkbox"><input type="checkbox" name="insurance_needs" value="{v}" disabled> {v}</label>'
        PT = ['Domestic health insurance', 'International health insurance', 'High-value or holiday home', 'Classic or luxury car', 'Jewellery, watches &amp; art', 'Professional liability', 'Rent guarantee', 'Business cyber insurance', 'Not sure']
        ES = ['International health insurance', 'High-value or holiday home (not let)', 'Classic or luxury car', 'Jewellery, watches &amp; art', 'Professional liability', 'Not sure']
        it = iter((PT, ES))
        t, k = re.subn(r'(?:<label class="contact-form-checkbox"><input type="checkbox" name="insurance_needs"[^>]*>[^<]*</label>\s*)+', lambda m: '\n            '.join(map(box, next(it))) + '\n', t); assert k == 2, k
    if t != s: open(p, 'w', encoding='utf-8').write(t); n += 1
print('files', n); print('not found:', [a[:60] for a, c in hit.items() if not c]); print('cuts 0:', [r[:60] for r, c in cuts.items() if not c])
for x in log: print('self', x)
