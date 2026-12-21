#!/usr/bin/env python3
"""Owner rules of 21 Dec 2026 on pages that keep their own layout. Idempotent.
- International health (IPMI): warning, indicative price, two routes.
- High-end cars: from 200.000 EUR, no hybrids; below that, an ordinary motor policy.
- Homes: no minimum rebuild value any more (the old 700.000 EUR threshold)."""
import glob, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public'))
CSS = '<link rel="stylesheet" href="/css/ar-sales.css?v=20261221b">'
rd = lambda f: open(f, encoding='utf-8').read()
def wr(f, s): open(f, 'w', encoding='utf-8').write(s)
def put(f, key, block, after):
    s = rd(f)
    s = re.sub(r'<!-- %s -->.*?<!-- /%s -->\n?' % (key, key), '', s, flags=re.S)
    if '/css/ar-sales.css' not in s: s = s.replace('</head>', CSS + '\n</head>', 1)
    i = after(s); assert i > 0, f
    wr(f, s[:i] + f'\n<!-- {key} -->{block}<!-- /{key} -->\n' + s[i:])
def end_of(tag, start='<main'):
    return lambda s: s.index(tag, s.index(start) if start in s else 0) + len(tag)
before = lambda tag: lambda s: s.index(tag)

IPMI = {
'seguros/saude-internacional': ('</header>', '#ipmi-pedido', '/seguros/saude-portugal-espanha/',
 'Este é um seguro internacional. Se vive em Portugal ou Espanha, pode não precisar dele.',
 'É um produto completo, válido no mundo inteiro, e custa mais do que um seguro nacional. Geralmente a partir de 200 € por mês e por pessoa (valor indicativo). O preço depende da idade, do país e das coberturas. Exemplos da Cigna para uma pessoa de 20 anos a viver na Indonésia, em dezembro de 2026, sem EUA e sem franquia:',
 ['Silver, só internamento','Silver com ambulatório e evacuação médica','Gold com todos os módulos','Platinum com todos os módulos'], '{} € por mês',
 'A aceitação depende da nacionalidade, do país de residência e do questionário médico.', 'Receber proposta para o meu país', 'Quero um seguro nacional'),
'en/international-health-insurance': ('</section>', '#ar-quote-form', '/en/health-insurance-portugal-spain/',
 'This is international cover. If you live in Portugal or Spain, you may not need it.',
 'It is a complete product, valid worldwide, and it costs more than a national policy. Usually from €200 a month per person (indicative). The price depends on age, country and cover. Cigna examples for a 20-year-old living in Indonesia, December 2026, excluding the USA, no deductible:',
 ['Silver, hospital only','Silver with out-patient and medical evacuation','Gold with all modules','Platinum with all modules'], '€{} a month',
 'Acceptance depends on nationality, country of residence and the medical questionnaire.', 'Get a quote for my country', 'I want a national policy'),
'es/seguro-medico-internacional': ('</section>', '#ar-quote-form', '/es/seguro-salud-espana-portugal/',
 'Este es un seguro internacional. Si vive en Portugal o en España, quizá no lo necesite.',
 'Es un producto completo, válido en todo el mundo, y cuesta más que un seguro nacional. Generalmente desde 200 € al mes por persona (valor orientativo). El precio depende de la edad, del país y de las coberturas. Ejemplos de Cigna para una persona de 20 años que vive en Indonesia, en diciembre de 2026, sin EE. UU. y sin franquicia:',
 ['Silver, solo hospitalización','Silver con consultas externas y evacuación médica','Gold con todos los módulos','Platinum con todos los módulos'], '{} € al mes',
 'La aceptación depende de la nacionalidad, del país de residencia y del cuestionario médico.', 'Recibir propuesta para mi país', 'Quiero un seguro nacional'),
'de/internationale-krankenversicherung': ('</section>', '#ar-quote-form', '/de/krankenversicherung-portugal-spanien/',
 'Dies ist ein internationaler Tarif. Wenn Sie in Portugal oder Spanien leben, brauchen Sie ihn vielleicht nicht.',
 'Der Schutz ist umfassend, gilt weltweit und kostet mehr als ein nationaler Tarif. In der Regel ab 200 € pro Monat und Person (Richtwert). Der Preis hängt von Alter, Land und Leistungen ab. Beispiele von Cigna für eine 20-jährige Person mit Wohnsitz in Indonesien, Dezember 2026, ohne USA und ohne Selbstbehalt:',
 ['Silver, nur stationär','Silver mit ambulanten Leistungen und Evakuierung','Gold mit allen Modulen','Platinum mit allen Modulen'], '{} € pro Monat',
 'Die Annahme hängt von Staatsangehörigkeit, Wohnsitzland und Gesundheitsfragen ab.', 'Angebot für mein Land anfordern', 'Ich möchte einen nationalen Tarif'),
'nl/internationale-zorgverzekering': ('</header>', '#ipmi-pedido', '/nl/zorgverzekering-portugal-spanje/',
 'Dit is een internationale verzekering. Woont u in Portugal of Spanje, dan hebt u die misschien niet nodig.',
 'Het is een compleet product, wereldwijd geldig, en het kost meer dan een nationale polis. Meestal vanaf € 200 per maand per persoon (indicatief). De prijs hangt af van leeftijd, land en dekking. Voorbeelden van Cigna voor iemand van 20 die in Indonesië woont, december 2026, zonder VS en zonder eigen risico:',
 ['Silver, alleen ziekenhuis','Silver met poliklinische zorg en medische evacuatie','Gold met alle modules','Platinum met alle modules'], '€ {} per maand',
 'Acceptatie hangt af van nationaliteit, woonland en de medische vragenlijst.', 'Offerte voor mijn land', 'Ik wil een nationale polis'),
}
for p, (tag, form, nat, h, txt, rows, fmt, note, b1, b2) in IPMI.items():
    v = ['113.58','204.42','380.71','515.22']
    if not p.startswith('en/'): v = [x.replace('.', ',') for x in v]
    t = ''.join(f'<tr><td>{a}</td><td>{fmt.format(x)}</td></tr>' for a, x in zip(rows, v))
    assert os.path.exists(nat[1:] + 'index.html'), nat
    put(p + '/index.html', 'ar-ipmi-gate', f'<aside class="ars-gate"><h2>{h}</h2><p>{txt}</p><table><tbody>{t}</tbody></table><p>{note}</p><div class="row"><a class="b1" href="{form}">{b1}</a><a class="b2" href="{nat}">{b2}</a></div></aside>', end_of(tag))

CARS = {
 'pt': ('Que carros aceitamos', 'Carros a partir de 200.000 €, que não sejam híbridos. Abaixo desse valor, trata-se de uma apólice automóvel genérica, que não é este produto.'),
 'en': ('Which cars we accept', 'Cars worth €200,000 or more, excluding hybrids. Below that value it is a generic motor policy, which is a different product.'),
 'es': ('Qué coches aceptamos', 'Coches desde 200.000 €, que no sean híbridos. Por debajo de ese valor es una póliza de auto genérica, que es otro producto.'),
 'de': ('Welche Autos wir annehmen', 'Autos ab 200.000 €, keine Hybride. Darunter ist es eine gewöhnliche Kfz-Police, also ein anderes Produkt.'),
 'nl': ('Welke auto’s wij accepteren', 'Auto’s vanaf € 200.000, geen hybrides. Daaronder gaat het om een gewone autopolis, en dat is een ander product.'),
}
for f, l, w in [('seguros/carros-luxo-espanha','pt',0),('en/luxury-car-insurance-spain','en',0),('es/seguro-coche-lujo-espana','es',0),('de/luxusauto-versicherung-spanien','de',0),('nl/luxe-auto-verzekering-spanje','nl',0),
             ('en/blog/luxury-car-insurance-portugal','en',1),('blog/seguro-carros-classicos-alto-valor-portugal-espanha','pt',1)]:
    a, b = CARS[l]
    put(f + '/index.html', 'ar-cars-gate', f'<aside class="ars-gate"><h2>{a}</h2><p style="margin:0">{b}</p></aside>', before('<section class="ar-motor"') if w else end_of('</section>', '<main' if '<main' in rd(f + '/index.html') else '<h1'))

R = [
 (' (desde 700.000 € de reconstrucción)', ''), (' (desde 700.000 € de reconstrução)', ''), (' (reconstrução desde 700.000 €)', ''), (' (rebuild value from €700,000)', ''),
 ('(desde 700.000 € de reconstrucción)', ''),
 ('Trabalhamos casas com valor de reconstrução acima de 700.000 €', 'Não há valor mínimo para o edifício. Trabalhamos casas de alto valor'),
 ('We work with homes whose rebuild value is above €700,000', 'There is no minimum value for the building. We work with high-value homes'),
 ('Trabajamos con viviendas con un valor de reconstrucción superior a 700.000 €', 'No hay valor mínimo para el edificio. Trabajamos con viviendas de alto valor'),
 ('Wir arbeiten mit Immobilien mit einem Wiederaufbauwert über 700.000 €', 'Für das Gebäude gibt es keinen Mindestwert. Wir arbeiten mit hochwertigen Häusern'),
 ('Wij werken met woningen met een herbouwwaarde boven € 700.000', 'Er is geen minimumwaarde voor de opstal. Wij werken met hoogwaardige woningen'),
 ('Häuser mit einem Wiederaufbauwert über 700.000 €', 'Hochwertige Häuser'),
 ('homes with a rebuild value above €700,000', 'high-value homes'), ('homes with a rebuild value from €700,000', 'high-value homes'),
 ('residências com valor de reconstrução acima de 700.000 €', 'residências de alto valor'),
 ('Abaixo de 700.000 €, uma', 'Numa casa simples, uma'), ('Below €700,000, a', 'For a simpler home, a'), ('Por debajo de 700.000 €, una', 'Para una casa sencilla, una'), ('Onder € 700.000 is', 'Voor een eenvoudige woning is'),
 (', reconstrução desde 700.000 €', ''), (', rebuild value from €700,000', ''), (', reconstrucción desde 700.000 €', ''), (', herbouwwaarde vanaf € 700.000', ''),
 (' (a partir de 700.000 €)', ''), (' (from €700,000)', ''), (' (desde 700.000 €)', ''), (' (ab 700.000 €)', ''), (' (vanaf € 700.000)', ''),
 ('Segundas habitações a partir de 700.000 € de valor de reconstrução, pensadas', 'Segundas habitações, com um seguro pensado'),
 ('Second homes from €700,000 of rebuild value, written', 'Second homes, with cover written'),
 ('Segundas residencias desde 700.000 € de valor de reconstrucción, pensadas', 'Segundas residencias, con un seguro pensado'),
 ('Zweitwohnsitze ab 700.000 € Wiederaufbauwert, versichert', 'Zweitwohnsitze, versichert'),
 ('Tweede woningen vanaf € 700.000 herbouwwaarde, ingericht', 'Tweede woningen, met een polis ingericht'),
 (' ab 700.000 € Wiederaufbauwert', ''), (' — bei uns ab einem Wiederaufbauwert von 700.000 € —,', ','),
 ('We work with holiday homes in Spain with a rebuild value from €700,000', 'We work with holiday homes in Spain, with no minimum building value'),
 (' with a rebuild value from €700,000, the market we work in', ''),
 (' a partir de 700.000 € de valor de reconstrução', ''), (' (below our threshold)', ''),
]
SALES = {'/' + f[:-10] for f in glob.glob('**/index.html', recursive=True) if '<!-- ar-sales: ' in rd(f)}
n = 0
for f in glob.glob('**/*.html', recursive=True):
    s = o = rd(f)
    s = re.sub(r'(€)(?:&nbsp;|\u00a0|\u202f)700', r'\1 700', s) if '700.000' in s else s
    s = re.sub(r'700\.000(?:&nbsp;|\u00a0|\u202f)€', '700.000 €', s)
    for a, b in R: s = s.replace(a, b)
    # one page now covers massage, yoga and pilates
    Y = '<a href="/seguros/rc-massagistas/">Yoga, Pilates e Bem-Estar</a>'
    s = re.sub(r'(?:<li>%s</li>|%s)\s*' % (Y, Y), '', s) if '>Massagistas</a>' in s else s
    s = s.replace('<a href="/seguros/rc-massagistas/">Massagistas</a>', '<a href="/seguros/rc-massagistas/">Massagem, yoga e pilates</a>')
    s = re.sub(r'href="(/[^"#?]*)(\?[^"#]*)?#(?:quote-form|solicitud|angebot|offerte|quote)"', lambda m: f'href="{m[1]}{m[2] or ""}#pedido"' if m[1] in SALES else m[0], s)
    s = s.replace('/domestic-or-international/" style="font-weight:600;', '/domestic-or-international/" style="color:inherit;font-weight:600;').replace('/domestico-o-internacional/" style="font-weight:600;', '/domestico-o-internacional/" style="color:inherit;font-weight:600;').replace('/inlaendisch-oder-international/" style="font-weight:600;', '/inlaendisch-oder-international/" style="color:inherit;font-weight:600;')
    if s != o: wr(f, s); n += 1
print('threshold wording:', n, 'pages')
