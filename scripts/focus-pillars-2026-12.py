#!/usr/bin/env python3
"""Focus on the product pillars (owner decision, 26 Dec 2026). Idempotent.

  python3 scripts/focus-pillars-2026-12.py

Pillars: classic cars, luxury cars, holiday homes, high-value homes, international health,
domestic health in Portugal, professional liability (above all massage and non-conventional
therapies), jewellery and watches, rent guarantee. Business cyber stays by the owner's choice.
Pages about private clients as a whole (family offices, private office, destinations) stay.

Leaves the site: travel insurance, boats, family liability, kidnap and ransom, family cyber
and fraud. Retired paths go to data/retired-pages.json and public/_redirects, so
scripts/enforce-retired.mjs keeps them out. Also points older redirects at the page that now
covers their subject, and answers 410 where a redirect led to an unrelated page.
"""
import glob, json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
sys.path.insert(0, 'scripts/lib')
from htmlcut import P, walk, cut
PUB, O = 'public', 'https://adlerrochefort.com'
read = lambda p: open(p, encoding='utf-8').read()
def write(p, s): open(p, 'w', encoding='utf-8').write(s)
exists = lambda u: os.path.exists(f'{PUB}{u}index.html')
pages = lambda: sorted(glob.glob(f'{PUB}/**/index.html', recursive=True))
url = lambda f: f[len(PUB):-len('index.html')]

OUT = re.compile(r'travel-insurance|reiseversicherung|reiseruecktritt|seguro-de-viaje|reisverzekering|seguro-viagem|golf-travel|golfreise|gkv-ehic|versicherungsluecke-ankunft|digitale-nomaden-visum|medicare-coverage|repatriation-cover-residents'
  r'|marinas|importing-registering-a-boat|puertos-deportivos|jachthavens'
  r'|responsabilidade-civil-familiar|family-liability|responsabilidad-civil-familiar|/es/seguro-responsabilidad-civil-espana/|privathaftpflicht|aansprakelijkheidsverzekering-spanje'
  r'|kidnap|entfuehrung|secuestro|family-cyber|cyber-betrug|ciber-fraude-familiar|personal-fraud'
  r'|^/en/blog/page/')
IP = dict(pt='/seguros/saude-internacional/', en='/en/international-health-insurance/', es='/es/seguro-medico-internacional/', de='/de/internationale-krankenversicherung/', nl='/nl/internationale-zorgverzekering/')
FO = dict(pt='/private-clients/family-offices/', en='/en/family-office-insurance/', es='/es/seguro-family-office/', de='/de/family-office-versicherung/')
lang = lambda u: u[1:3] if re.match(r'/(en|es|de|nl)/', u) else 'pt'
def successor(u):
    """The page that answers the same need, or None (410)."""
    l = lang(u)
    if u.startswith('/en/blog/page/'): return '/en/blog/'
    if re.search(r'kidnap|entfuehrung|secuestro|family-cyber|cyber-betrug|ciber-fraude-familiar|personal-fraud', u): return FO[l]
    if 'repatriation-cover-residents' in u: return '/en/blog/medical-evacuation-repatriation-cover-portugal/'
    if re.search(r'nomad|nomaden|nomadas', u) and l in ('en', 'es', 'de'): return IP[l] + dict(en='digital-nomads/', es='nomadas-digitales/', de='digitale-nomaden/')[l]
    if re.search(r'long-stay|langzeitreise|estancias-largas|lang-verblijf|estadias-longas|versicherungsluecke', u): return IP[l] + dict(pt='estadias-curta-duracao/', en='short-term-stays/', es='estancias-cortas/', de='kurzzeitaufenthalte/', nl='kort-verblijf/')[l]
    if re.search(r'vs-international-health|oder-internationale-kranken|d7-d8', u): return IP[l]
    if 'jewellery-watches-limits' in u: return '/en/art-jewellery-watches-insurance/'
    if 'schmuck-uhren-grenzen' in u: return '/de/schmuck-uhren-versicherung-portugal-spanien/'
    return None

J = json.load(open('data/retired-pages.json', encoding='utf-8'))
new = {url(f): None for f in pages() if OUT.search(url(f)) and url(f) != '/en/blog/medical-evacuation-repatriation-cover-portugal/'}
for u in new: new[u] = successor(u)
for u, t in new.items(): assert t is None or (exists(t) and t not in new), (u, t)

# --- blog listing: every English card on one page ---------------------------
if exists('/en/blog/page/2/'):
    cards = []
    for n in sorted(int(f.split('/')[-2]) for f in glob.glob(f'{PUB}/en/blog/page/*/index.html')):
        t = read(f'{PUB}/en/blog/page/{n}/index.html')
        cards += [t[k.start:k.end] for k in walk(P(t).root) if k.tag == 'a' and 'blog-card' in (k.attrs.get('class') or '').split()]
    p = f'{PUB}/en/blog/index.html'; t = read(p)
    g = next(k for k in walk(P(t).root) if (k.attrs.get('class') or '') == 'blog-grid')
    e = t.rindex('</div>', g.start, g.end); have = t[g.start:g.end]
    add = [c for c in cards if re.search(r'href="([^"]+)"', c)[1] not in have]
    t = t[:e].rstrip() + '\n\n    ' + '\n\n    '.join(add) + '\n  ' + t[e:]
    write(p, re.sub(r'(?s)<nav class="pagination".*?</nav>\n?', '', t))

# --- records -----------------------------------------------------------------
data = json.load(open('data/articles.json', encoding='utf-8'))
for arts in data['articles'].values():
    for a in arts:
        if a['url'] in new and a['status'] == 'published': a['status'] = 'merged'
write('data/articles.json', json.dumps(data, ensure_ascii=False, indent=2))
for u, t in new.items(): J['retired'][u] = t or '410'
for u in new:
    os.remove(f'{PUB}{u}index.html')
for u in sorted(new, key=len, reverse=True):
    if os.path.isdir(PUB + u) and not os.listdir(PUB + u): os.rmdir(PUB + u)
for d in (f'{PUB}/en/blog/page',):
    if os.path.isdir(d) and not os.listdir(d): os.rmdir(d)

# --- older redirects: closest page of the pillars, or 410 when unrelated -----
DH = dict(en='/en/domestic-health-insurance-portugal/', pt='/seguros/saude-domestico-portugal/')
GUIDE = '/en/blog/health-insurance-expats-portugal/'
AGAIN = [
  (r'^/en/blog/(allianz-april-medis|allianz-health-insurance-portugal|medis-health|mgen-|health-cover-70-75|retiring-algarve-health|health-insurance-waiting|declined-health|pre-existing-conditions-health|private-health-insurance-pre-existing|relocating-with-chronic|moving-to-portugal-pre-existing)', DH['en']),
  (r'^/en/blog/(health-insurance-cost-portugal|health-insurance-portugal|sns-vs-private|best-health)', GUIDE),
  (r'^/blog/(allianz-april-medis|seguro-saude-portugal|seguro-saude-expatriados|plano-de-saude-portugal)', DH['pt']),
  (r'^/seguros/saude$', DH['pt']),
  (r'^/nl/zorgverzekering-(bestaande-aandoening-)?portugal$', '/nl/binnenlandse-zorgverzekering-portugal/'),
  (r'^/es/seguro-salud-preexistencias-portugal$', '/es/seguro-salud-domestico-portugal/'),
  (r'^/de/krankenversicherung-portugal$', '/de/inlaendische-krankenversicherung-portugal/'),
  (r'^/en/blog/(home-insurance-protect-property|allianz-home-insurance|best-home-insurance)', '/en/home-insurance-quote/'),
  (r'^/blog/(multirriscos-habitacao|seguro-habitacao-legalizacao)', '/seguros/habitacao/'),
  # led to a page about something else
  (r'tvde|hotel|restaurante|bares|condominio|alojamento-local|obra-construcao|evento|seguros-obrigatorios|cavalli|pferde|seguro-auto|seguro-automovel|cnh-carta|/seguros/auto|car-insurance|importing-a-car|travel-insurance-expats', None),
]
def again(src, tgt):
    if exists(src.rstrip('/') + '/') or not re.match(r'^/(en|blog|seguros|es|de|nl)\b', src): return tgt
    for pat, t in AGAIN:
        if re.search(pat, src):
            if t is None and re.search(r'luxury|classic|classico|high-value|alto-valor', src): return tgt
            return t
    return tgt
p = f'{PUB}/_redirects'; out = []
for line in read(p).split('\n'):
    c = line.split()
    if len(c) >= 3 and c[0].startswith('/') and re.match(r'30[12]!?$', c[2]) and c[1].startswith('/'):
        src = c[0][:-2] if c[0].endswith('/*') else c[0].rstrip('/'); t = c[1].split('#')[0]
        n = again(src, t)
        if n in new: n = new[n]
        elif n and n.endswith('/') and J['retired'].get(n) == '410' and not exists(n): n = None
        if n != t:
            line = f'{c[0]}  {n}  301!' if n else f'{c[0]}  /410.html  410!'
            k = src + '/'
            if k in J['retired']: J['retired'][k] = n or '410'
    out.append(line)
# a splat that hid the live page /seguros/saude/cobertura-cancro/, and targets that no longer exist
out = [x for x in out if not re.match(r'/seguros/saude/\*\s', x)]
out = [re.sub(r'(\s)/en/blog/(?:hiscox|liberty-mutual)-home-insurance-portugal/(\s)', r'\1/en/home-insurance-quote/\2', x) for x in out]
out = [re.sub(r'(\s)/blog/categoria/empresas/(\s)', r'\1/blog/\2', x) for x in out]
s = '\n'.join(out); MARK = '# --- Product pillars, 26 December 2026'
if MARK not in s and new:
    L = [MARK + ' -----------------------------------------', '# Travel, boats, family liability, kidnap and family cyber leave the site.']
    for u in sorted(new, key=lambda x: (-x.count('/'), x)):
        t, b = new[u], u.rstrip('/')
        L += [f'{b}  {t}  301!', f'{b}/*  {t}  301!'] if t else [f'{b}  /410.html  410!', f'{b}/*  /410.html  410!']
    s = '\n'.join(L) + '\n\n' + s
write(p, s)
write('data/retired-pages.json', json.dumps(J, ensure_ascii=False, indent=2))

# --- pages that stay ---------------------------------------------------------
gone = {k: (None if v == '410' else v) for k, v in J['retired'].items() if not exists(k)}
WHOLE = re.compile(r'family-office|private-office|familias-alto-patrimonio')   # overview pages may name these risks
# card titles of what left, for cards that carry no link
TITLE = re.compile(r'^(?:\d+\s*[—-]\s*)?(?:Embarca[çc][õo]es(?: e iates)?|Iates.*|Yachts? (?:&|and) boats|Boats (?:&|and) yachts|Yates y embarcaciones|Yachten (?:&|und) Boote|Boote (?:&|und) Yachten|Jachten (?:&|en) boten'
  r'|Responsabilidade civil familiar|RC familiar|Family liability.*|Responsabilidad civil familiar|RC familiar|Privathaftpflicht|Gezinsaansprakelijkheid'
  r'|(?:Rapto|Kidnap|Secuestro|Entführung|Ontvoering).*|Marine)$', re.I)
CARD = re.compile(r'card|item|tile', re.I)
plain = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', s)).replace('&amp;', '&').strip()
base = lambda h: re.split(r'[#?]', h.replace(O, ''))[0]
def box(n):
    """Smallest card around a node."""
    q = n
    while q and q.tag not in ('main', 'body', 'section', '#'):
        c = q.attrs.get('class') or ''
        if q.tag in ('div', 'article') and CARD.search(c) and 'country-card' not in c and 'grid' not in c and len(c) < 60: return q
        q = q.parent
changed = 0
for f in pages():
    u = url(f); s0 = t = read(f); L = lang(u); home = '/' if L == 'pt' else f'/{L}/'
    t = re.sub(r'[ \t]*<link rel="alternate" hreflang="[^"]*" href="([^"]*)"\s*/?>\n?', lambda m: '' if base(m[1]) in gone else m[0], t)
    t = re.sub(r'<option value="(?:Yacht|Family liability|Travel insurance|Embarca[^"]*|Responsabilidade [Cc]ivil [Ff]amiliar|Español · Yate[^"]*|Privathaftpflicht[^"]*)"[^>]*>[^<]*(?:</option>)?\s*', '', t)
    spans = []
    for n in walk(P(t).root):
        k = n.attrs.get('class') or ''
        if n.tag == 'a' and base(n.attrs.get('href') or '') in gone:
            anc, q = [], n.parent
            while q: anc.append(q); q = q.parent
            menu = any(q.tag == 'nav' or re.search(r'mobile-nav|nav-panel|mobile-accordion', q.attrs.get('class') or '') for q in anc)
            li = next((q for q in anc[:3] if q.tag == 'li'), None)
            cls = ' '.join((q.attrs.get('class') or '') for q in anc)
            if any('footer-langs' in (q.attrs.get('class') or '') or q.tag == 'ul' and 'ar-langsel' in (q.attrs.get('class') or '') for q in anc):
                spans.append((n.start, n.open_end, re.sub(r'href="[^"]*"', 'href="%s"' % ({'pt': '/'}.get(lang(base(n.attrs['href'])), f"/{lang(base(n.attrs['href']))}/")), t[n.start:n.open_end]))); continue
            text = plain(t[li.start:li.end]) if li else ''
            prose = li and len(text) > len(plain(t[n.start:n.end])) + 90 and 'lp-list' not in cls
            if li and not prose: spans.append((li.start, li.end, '')); continue
            if n.parent.tag == 'p' and 'lp-form-micro' in (n.parent.attrs.get('class') or ''): spans.append((n.parent.start, n.parent.end, '')); continue
            if n.parent.tag in ('p', 'li') or 'callout' in (n.parent.attrs.get('class') or '') or (WHOLE.search(u) and not menu):
                c = box(n)
                head = next((plain(t[h.start:h.end]) for h in walk(c) if h.tag in ('h2', 'h3', 'h4')), '') if c else ''
                if c and not WHOLE.search(u) and TITLE.match(head): spans.append((c.start, c.end, '')); continue
                if re.match(r'(Leitfaden|Mehr|Marine cover|Read the guide|Read more|Ver la cobertura|See )', plain(t[n.start:n.end])):   # pointer sentence
                    e = n.end + (1 if t[n.end:n.end+1] == '.' else 0); a = n.start
                    while t[a-1] == ' ': a -= 1
                    spans.append((a, e, ''))
                else: spans.append((n.start, n.end, t[n.open_end:n.end - 4]))
                continue
            c = None if menu else box(n)
            if c and re.search(r'ar-oss-card|feature-card|lp-grid-item|line-card', c.attrs.get('class') or ''): spans.append((c.start, c.end, '')); continue
            spans.append((n.start, n.end, ''))
        elif n.tag in ('h2', 'h3', 'h4', 'strong', 'b', 'summary') and not WHOLE.search(u) and TITLE.match(plain(t[n.start:n.end])):
            c = box(n) if n.tag in ('h2', 'h3', 'h4') else None
            a = n
            while a and a.tag not in ('a', 'li', '#', 'div', 'p'): a = a.parent
            if c: spans.append((c.start, c.end, ''))
            elif n.parent.tag in ('a', 'li', 'details') or (a and a.tag in ('a', 'li')): q = a if a and a.tag in ('a', 'li') else n.parent; spans.append((q.start, q.end, ''))
    if spans: t = cut(t, sorted(spans, key=lambda x: (x[0], -x[1])))
    t = re.sub(r'[ \t]*<ul[^>]*>\s*</ul>\n?', '', t)
    if u == '/en/blog/': t = re.sub(r'<link rel="next"[^>]*>\n?', '', t)
    if t != s0: write(f, t); changed += 1

# --- wording, menus and home tiles ------------------------------------------
SUB = [
 # Portuguese
 (r'arte, automóveis e embarcações', 'arte e automóveis'), (r'coleções, automóveis e embarcações', 'coleções e automóveis'), (r'Automóveis de coleção e embarcações', 'Automóveis de coleção'),
 (r'automóveis clássicos, embarcações, saúde', 'automóveis clássicos, saúde'), (r'arte, responsabilidade civil familiar e saúde', 'arte, automóveis e saúde'), (r', responsabilidade civil familiar(?=,)', ''),
 (r'\s*<li>(?:Responsabilidade civil familiar|Rapto e extorsão|Fraude e riscos cibernéticos da família)</li>', ''), (r'automóveis de valor, talvez uma embarcação, e uma família', 'automóveis de valor e uma família'),
 (r'saúde, viagem e responsabilidade', 'saúde e responsabilidade'), (r'\s*<li><a href="/private-clients/#embarcacoes">[^<]*</a></li>', ''),
 (r'(?s)<section class="lp-section" id="embarcacoes".*?</section>\s*', ''),
 # English
 (r'art, cars and yachts', 'art and cars'), (r'collector cars, yachts, international', 'collector cars, international'), (r', family liability insurance(?=,)', ''), (r'art and collections, family liability and international health', 'art and collections, cars and international health'),
 (r'jewellery and collections, family liability (?=—|&mdash;)', 'jewellery and collections '), (r'art and collections, family liability and protection', 'art and collections'), (r'valuables and collections, boats, cross-border', 'valuables and collections, cross-border'),
 (r'jewellery, boats and items', 'jewellery and items'), (r'homes, collections and yachts take', 'homes and collections take'), (r'a high-value home, a collection or a family liability exposure', 'a high-value home or a collection'), (r'health, travel and professional', 'health and professional'),
 (r'Health, travel (&amp;|&) liability', r'Health \1 liability'), (r'Health (&amp;|&) travel', 'Health'),
 # Spanish
 (r'arte, coches y yates', 'arte y coches'), (r'colecciones, coches y yates', 'colecciones y coches'), (r'salud, viaje y responsabilidad', 'salud y responsabilidad'), (r'Salud, viaje y responsabilidad', 'Salud y responsabilidad'), (r'Salud y viaje', 'Salud'),
 # German
 (r'Gesundheit, Reisen und Berufshaftpflicht', 'Gesundheit und Berufshaftpflicht'), (r'Gesundheit, Reisen (&amp;|&) Haftung', r'Gesundheit \1 Haftung'), (r'Gesundheit (&amp;|&) Reisen', 'Gesundheit'), (r'Kunst, Privathaftpflicht und internationale', 'Kunst, Autos und internationale'),
 (r', Privathaftpflicht (?:und|&amp;) Familienschutz', ''), (r'Kunst und Sammlungen, Privathaftpflicht, Familienschutz', 'Kunst und Sammlungen'), (r', Privathaftpflicht (?:Portugal|Spanien)(?=,)', ''), (r'(?m)^[ \t]*Yachten &amp; Boote[ \t]*\n', ''), (r'<strong>Yachten &amp; Boote</strong><span>[^<]*</span>', ''),
 (r' · Privathaftpflicht in Spanien', ''), (r', für die Haftung der Familie Privathaftpflicht in Spanien', ''),
 # Dutch
 (r"kunst, auto(['’]|&[#a-z0-9]+;)s en jachten", r'kunst en auto\1s'), (r"collecties, auto(['’]|&[#a-z0-9]+;)s en jachten", r'collecties en auto\1s'), (r'gezondheid, reizen en beroeps', 'gezondheid en beroeps'), (r'Gezondheid, reizen (&amp;|&) aansprakelijkheid', r'Gezondheid \1 aansprakelijkheid'), (r'Gezondheid (&amp;|&) reizen', 'Gezondheid'),
 # home strips and country cards
 (r'(marquee-item">|<span>)Responsabilidade [Cc]ivil [Ff]amiliar(?=\s*<)', r'\1RC Profissional'), (r'(marquee-item">)Embarcações(?=\s*<)', r'\1Perda de Rendas'), (r'(marquee-item">)Pessoal Doméstico(?=\s*<)', r'\1Casas de Férias'),
 (r'(marquee-item">|<span>)Family [Ll]iability(?=\s*<)', r'\1Professional liability'), (r'(marquee-item">)Yachts(?=\s*<)', r'\1Rent Guarantee'), (r'(marquee-item">)Household Staff(?=\s*<)', r'\1Holiday Homes'),
 (r'(marquee-item">|<span>)Responsabilidad [Cc]ivil [Ff]amiliar(?=\s*<)', r'\1RC profesional'), (r'(marquee-item">)Yates(?=\s*<)', r'\1Impago de alquiler'), (r'(marquee-item">)Personal [Dd]oméstico(?=\s*<)', r'\1Casas de vacaciones'),
 (r'(marquee-item">|<span>)Privathaftpflicht(?=\s*<)', r'\1Berufshaftpflicht'), (r'(marquee-item">)Yachten(?=\s*<)', r'\1Mietausfall'), (r'(marquee-item">)Hauspersonal(?=\s*<)', r'\1Ferienhäuser'), (r'Private Clients &amp; Privathaftpflicht', 'Private Clients'),
 (r'(marquee-item">|<span>)Gezinsaansprakelijkheid(?=\s*<)', r'\1Beroepsaansprakelijkheid'), (r'(marquee-item">)Jachten(?=\s*<)', r'\1Huurgarantie'), (r'(marquee-item">)Huispersoneel(?=\s*<)', r'\1Vakantiewoningen'),
 (r'<strong style="[^"]*">Yachten &amp; Boote</strong><span style="[^"]*">[^<]*</span>', ''),
 # private client overviews
 (r'\s*<li>(?:Boats and yachts|Personal and family liability, including exposure connected to a second home or staff)</li>', ''), (r'(</a>) and marinas and yachts in Portugal and Spain\.', r'\1.'), (r'A boat, a car collection or a risk', 'A car collection or a risk'),
 (r'(?s)<section class="lp-sec" id="family-liability">.*?</section>\s*', ''), (r'(?s)<section class="section [a-z]+" aria-labelledby="privathaftpflicht-t" id="privathaftpflicht">.*?</section>\s*', ''),
 (r'\s*<li><a [^>]*href="[^"]*#(?:privathaftpflicht|family-liability|embarcacoes)"[^>]*>[^<]*</a>[^<]*</li>', ''),
 (r', boat insurance Portugal(?=,)', ''), (r', family liability insurance Spain(?=,)', ''), (r'art and collections, family liability and family protection', 'art and collections'), (r', collections — together with family liability and family protection', ', collections'),
 (r'Sammlungen — zusammen mit Privathaftpflicht und Familienschutz', 'Sammlungen'), (r'collections, cars and yachts', 'collections and cars'), (r'Sammlungen oder Yachten', 'Sammlungen'), (r'collecties of jachten', 'collecties'), (r'coleções (?:e|ou) iates', 'coleções'), (r'colecciones (?:y|o) yates', 'colecciones'), (r'coleções ou embarcações', 'coleções'),
 (r'larger homes, collections and yachts', 'larger homes and collections'), (r'Larger homes, collections and yachts', 'Larger homes and collections'),
 (r'(?s)<section class="lp-section" id="responsabilidade-civil">.*?</section>\s*', ''), (r'arte, automóveis clássicos e embarcações', 'arte, joias e automóveis clássicos'), (r'recheio, responsabilidade civil familiar e cláusula de desocupação', 'recheio e cláusula de desocupação'),
 (r'una vivienda de alto valor, una colección o una responsabilidad civil familiar', 'una vivienda de alto valor o una colección'), (r'een hoogwaardige woning, een collectie of een gezinsaansprakelijkheid', 'een hoogwaardige woning of een collectie'), (r'kunst en collecties, gezinsaansprakelijkheid en', 'kunst en collecties en'),
 # five pillars, minus travel
 (r'Os cinco pilares', 'Os quatro pilares'), (r'dos cinco pilares', 'dos quatro pilares'), (r'não cinco apólices', 'não quatro apólices'), (r'he five pillars', 'he four pillars'), (r'not five policies', 'not four policies'), (r'os cinco pilares', 'os cuatro pilares'),
 (r'no cinco pólizas', 'no cuatro pólizas'), (r'ie fünf Säulen', 'ie vier Säulen'), (r'keine fünf Policen', 'keine vier Policen'), (r'nicht fünf Policen', 'nicht vier Policen'), (r'e vijf pijlers', 'e vier pijlers'), (r'geen vijf polissen', 'geen vier polissen'), (r'(ar-oss-card-top"><span>)05 —', r'\g<1>04 —'),
 # form choices
 (r'<label[^>]*>\s*<input[^>]*value="(?:Embarca[^"]*|Yacht[^"]*|Boat[^"]*|Yate[^"]*|Jacht[^"]*)"[^>]*>[^<]*</label>', ''), (r'<option value="Español · (?:Secuestro y extorsión|Ciberriesgo y fraude)">[^<]*</option>\s*', ''),
 # filler that crowds the offer out of the search snippet
 (r'(content="[^"]{60,}?[.!?]) (?:As each proposal is specific|Por se tratar de propostas específicas|Por tratarse de propuestas específicas|Al tratarse de propuestas|Da jedes Angebot|Omdat elk voorstel|Omdat elke offerte)[^"]*(?=")', r'\1'),
]
A = lambda u, a, b: (u, a, b)
NEW = {
 'pt': dict(hol='/seguros/casa-ferias-espanha/', car='/private-clients/automoveis-classicos/', classic=('/private-clients/automoveis-classicos/', 'Automóveis clássicos'), lux=('/seguros/carros-luxo-portugal/', 'Automóveis de luxo — Portugal', 'Danos próprios a partir de 200.000 €, com a responsabilidade civil à parte.'),
   hub='/seguros/saude-portugal-espanha/', dom=('/seguros/saude-domestico-portugal/', 'Seguro de saúde em Portugal', 'Médis, Allianz, ASISA e MGEN comparadas, também depois dos 65 anos.'),
   therapy='/seguros/rc-massagistas/', rent=('/seguros/perda-de-rendas/', 'Perda de rendas', 'Até 12 meses de renda se o inquilino deixar de pagar.'), cyber=('/seguros/riscos-ciberneticos/', 'Riscos cibernéticos'), jew='/private-clients/arte-joias-relogios/'),
 'en': dict(hol='/en/second-home-insurance-portugal/', car='/en/blog/luxury-car-insurance-portugal/', classic=('/en/classic-car-insurance-portugal/', 'Classic cars'), lux=('/en/luxury-car-insurance-portugal/', 'Luxury cars — Portugal', 'Own damage from €200,000, with liability in its own policy.'),
   hub='/en/health-insurance-portugal-spain/', dom=('/en/domestic-health-insurance-portugal/', 'Health insurance in Portugal', 'Médis, Allianz, ASISA and MGEN compared, over 65 included.'),
   therapy='/en/therapists-yoga-pilates-liability-insurance/', rent=('/en/rent-guarantee-insurance-portugal/', 'Rent guarantee', 'Up to 12 months of rent if the tenant stops paying.'), cyber=('/en/cyber-insurance-business-portugal/', 'Business cyber')),
 'es': dict(hol='/es/seguro-casa-vacaciones-portugal/', car='/es/seguro-coches-clasicos-alto-valor-portugal-espana/', classic=('/es/seguro-coches-clasicos-alto-valor-portugal-espana/', 'Coches clásicos'), lux=('/es/seguro-coche-lujo-portugal/', 'Coches de lujo — Portugal', 'Daños propios desde 200.000 €, con la responsabilidad civil aparte.'),
   hub='/es/seguro-salud-espana-portugal/', dom=('/es/seguro-salud-domestico-portugal/', 'Seguro de salud en Portugal', 'Médis, Allianz, ASISA y MGEN comparadas, también después de los 65.'),
   therapy='/es/seguro-responsabilidad-civil-terapeutas-yoga-pilates/', rent=('/es/seguro-impago-alquiler-portugal/', 'Impago de alquiler', 'Hasta 12 meses de renta si el inquilino deja de pagar.'), cyber=('/es/seguro-ciberriesgos-empresas-portugal/', 'Ciberriesgos para empresas')),
 'de': dict(hol='/de/ferienhausversicherung-portugal/', car='/de/oldtimerversicherung-spanien/', classic=('/de/oldtimerversicherung-portugal/', 'Oldtimer'), lux=('/de/luxusauto-versicherung-portugal/', 'Luxusautos — Portugal', 'Kasko ab 200.000 €, die Haftpflicht in eigener Police.'),
   hub='/de/krankenversicherung-portugal-spanien/', dom=('/de/inlaendische-krankenversicherung-portugal/', 'Krankenversicherung in Portugal', 'Médis, Allianz, ASISA und MGEN im Vergleich, auch über 65.'),
   therapy='/de/berufshaftpflicht-therapeuten-wellness-portugal/', rent=('/de/mietausfallversicherung-portugal/', 'Mietausfall', 'Bis zu 12 Monatsmieten, wenn der Mieter nicht mehr zahlt.'), cyber=('/de/cyberversicherung-unternehmen-portugal/', 'Cyber für Unternehmen')),
 'nl': dict(hol='/nl/vakantiewoning-verzekering-portugal/', car='/nl/klassieke-auto-verzekering-portugal-spanje/', classic=('/nl/klassieke-auto-verzekering-portugal-spanje/', "Klassieke auto's"), lux=('/nl/luxe-auto-verzekering-portugal/', "Luxe auto's — Portugal", 'Casco vanaf € 200.000, met de aansprakelijkheid in een eigen polis.'),
   hub='/nl/zorgverzekering-portugal-spanje/', dom=('/nl/binnenlandse-zorgverzekering-portugal/', 'Zorgverzekering in Portugal', 'Médis, Allianz, ASISA en MGEN vergeleken, ook boven de 65.'),
   therapy='/nl/aansprakelijkheid-therapeuten-yoga-pilates/', rent=('/nl/huurgarantieverzekering-portugal/', 'Huurgarantie', 'Tot 12 maanden huur als de huurder niet meer betaalt.'), cyber=('/nl/cyberverzekering-bedrijven-portugal/', 'Cyber voor bedrijven')),
}
BOAT = re.compile(r'embarca|\biates?\b|yacht|\bboats?\b|\byates?\b|jacht|\bboot\b|\bboten\b|\bboote?\b', re.I)
def menus(t, l):
    """Pillar links in the Portugal menus (desktop and mobile); cloned from the neighbouring link."""
    c = NEW[l]; spans = []
    for n in walk(P(t).root):
        k = (n.attrs.get('class') or '').split()
        if n.tag != 'div' or not ({'nav-panel', 'mobile-accordion-panel'} & set(k)): continue
        links = [a for a in walk(n) if a.tag == 'a']; hrefs = {a.attrs.get('href') for a in links}
        def clone(a, u, label): return re.sub(r'href="[^"]*"', f'href="{u}"', t[a.start:a.open_end], count=1) + label + '</a>'
        def after(a, items):
            i = a.start
            while t[i-1] in ' \t': i -= 1
            pad = '\n' + t[i:a.start]
            return ''.join(pad + clone(a, u, x) for u, x in items if u not in hrefs)
        main = c['hol'] in hrefs
        for a in links:
            h = a.attrs.get('href')
            if main and h == c['car'] and c['lux'][0] not in hrefs:
                spans.append((a.start, a.end, clone(a, *c['classic']) + after(a, [c['lux'][:2]])))
            elif main and h == c['hub']: spans.append((a.end, a.end, after(a, [c['dom'][:2]])))
            elif l == 'pt' and main and h == c['hol']: spans.append((a.end, a.end, after(a, [c['rent'][:2]])))
            elif h == c['therapy'] and (main or l == 'pt'): spans.append((a.end, a.end, after(a, ([c['rent'][:2]] if l != 'pt' else []) + [c['cyber']])))
    return cut(t, [x for x in spans if x[0] != x[1] or x[2]]) if spans else t
for f in pages():
    u = url(f); s0 = t = read(f); l = lang(u); c = NEW[l]
    whole = bool(WHOLE.search(u))
    for a, b in SUB:
        if whole and re.search(r'Rapto|Secuestro', a): continue
        t = re.sub(a, b, t)
    if re.search(r'/(destinos|destinations|destinationen|bestemmingen)/[a-z]', u):
        sp = []
        for n in walk(P(t).root):
            if n.tag == 'h3' and n.parent.tag == 'div':
                nxt = [k for k in n.parent.kids if k.start >= n.end][:1]
                body = t[n.start:nxt[0].end] if nxt and nxt[0].tag == 'p' else ''
                if body and BOAT.search(plain(body)): sp.append((n.parent.start, n.parent.end, '') if 'lp-grid-item' in (n.parent.attrs.get('class') or '') else (n.start, nxt[0].end, ''))
            elif n.tag == 'li' and n.kids and n.kids[0].tag == 'strong' and BOAT.search(plain(t[n.start:n.end])): sp.append((n.start, n.end, ''))
        if sp: t = cut(t, sp)
    t = menus(t, l)
    if u in ('/', '/en/', '/es/', '/de/', '/nl/'):
        i = t.index('class="ar-lines"'); e = t.index('</section>', i); b = t[i:e]
        m0 = re.search(r'<a href="[^"]*" (style="[^"]*")>', b)[1]
        card = lambda x: f'<a href="{x[0]}" {m0}><strong style="display:block;font-size:16px;margin-bottom:6px">{x[1]}</strong><span style="font-size:14px;line-height:1.55;opacity:.8">{x[2]}</span></a>'
        cards = re.findall(r'<a href="[^"]*" style="display:block;border.*?</a>', b)
        def put(key, x):
            global b
            if f'href="{x[0]}"' in b: return
            k = next(c0 for c0 in cards if key(c0)); b = b.replace(k, k + card(x), 1)
        put(lambda c0: re.search(r'automoveis-classicos|luxury-car|classic-car|coches-clasicos|oldtimer|klassieke', c0), c['lux'])
        put(lambda c0: IP[l] in c0, c['dom'])
        put(lambda c0: 'cyber' in c0 or 'ciber' in c0, c['rent'])
        t = t[:i] + b + t[e:]
        i = t.index('ar-oss-beyond-h'); i = t.index('ar-oss-pane-pt', i); e = t.index('</section>', i); b = t[i:e]
        if c['rent'][0] not in b:
            tile = ''.join(f'<a class="ar-oss-tile" href="{x[0]}"><strong>{x[1]}</strong><span>{x[2]}</span></a>' for x in (c['rent'],))
            fo = b.index('<a class="ar-oss-tile" href="%s"' % (FO.get(l) or '/nl/family-office-verzekering/'))
            t = t[:i] + b[:fo] + tile + b[fo:] + t[e:]
    if u == '/en/blog/luxury-car-insurance-portugal/':
        t = t.replace('<strong>Only available together with a home insurance policy with the same insurer</strong>, subject to that insurer’s own requirements for the home policy.', '<strong>Cars worth €200,000 or more, hybrids excluded.</strong> No home insurance policy is needed.')
        if c['lux'][0] not in t.split('Car kept in Spain?')[0][-600:]:
            t = t.replace('<p><strong>Car kept in Spain?</strong>', '<p><strong>Ready for a quote?</strong> See <a href="/en/luxury-car-insurance-portugal/">luxury car insurance in Portugal</a>: what is covered, what is not and what we need from you.</p>\n<p><strong>Car kept in Spain?</strong>', 1)
    if u == GUIDE and 'who-accepts-you' not in t:
        a = t.index('<p>This article was written with you in mind'); e = t.index('<blockquote>', a)
        t = t[:a] + """<p>This guide explains how the Portuguese public system (SNS) and private insurance work together, and which of the four domestic insurers we place &mdash; <strong>M&eacute;dis, Allianz, ASISA and MGEN</strong> &mdash; is likely to accept you.</p>

    <h2 id="who-accepts-you" style="margin:36px 0 12px">Which Portuguese health insurer will accept you?</h2>
    <p>Before you compare benefits, check three things: your age, your medical history and how many people are joining. They decide which insurers are open to you.</p>
    <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:15px;margin:8px 0 28px">
      <thead><tr><th scope="col" style="text-align:left;padding:12px 14px 12px 0;border-bottom:2px solid #282828">Your situation</th><th scope="col" style="text-align:left;padding:12px 14px 12px 0;border-bottom:2px solid #282828">M&eacute;dis, Allianz, ASISA</th><th scope="col" style="text-align:left;padding:12px 14px 12px 0;border-bottom:2px solid #282828">MGEN</th></tr></thead>
      <tbody>
        <tr><th scope="row" style="text-align:left;padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA;font-weight:600">Up to 65, joining alone</th><td style="padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA">Yes</td><td style="padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA">No, two people minimum</td></tr>
        <tr><th scope="row" style="text-align:left;padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA;font-weight:600">Over 65</th><td style="padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA">No new members</td><td style="padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA">Yes, with two or more from one household</td></tr>
        <tr><th scope="row" style="text-align:left;padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA;font-weight:600">Pre-existing condition</th><td style="padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA">Condition excluded</td><td style="padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA">Covered after a 365-day wait</td></tr>
        <tr><th scope="row" style="text-align:left;padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA;font-weight:600">Repatriation for a visa</th><td style="padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA">Not included</td><td style="padding:12px 14px 12px 0;border-bottom:1px solid #E5E1DA">Not included</td></tr>
      </tbody>
    </table></div>
    <p>Everyone insured needs a Portuguese tax number (NIF) and an address in Portugal. See the full comparison on our page about <a href="/en/domestic-health-insurance-portugal/" style="color:#B84700;text-decoration:underline">private health insurance in Portugal</a>. If your life is split between countries, or you want planned treatment abroad, look at <a href="/en/international-health-insurance/" style="color:#B84700;text-decoration:underline">international health insurance</a> instead.</p>

    """ + t[e:]
        t = re.sub(r'(<title>)[^<]*(</title>)', r'\1Health Insurance Portugal for Expats: Who Accepts You (2027)\2', t)
        t = re.sub(r'(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*', r'\1Health insurance in Portugal for expats: how the SNS and private cover fit together, and which insurer takes you over 65 or with a pre-existing condition.', t)
    if u == GUIDE and re.search(r'advancecare', t, re.I):
        def one(a, b, n=1):
            global t
            assert len(re.findall(a, t, re.S)) >= 1, a
            t = re.sub(a, lambda m: b, t, flags=re.S)
        one(r'Health insurance for expats in Portugal: Allianz, Medis (?:&amp;|&) AdvanceCare', 'Health insurance for expats in Portugal')
        one(r'Health insurance for expats in Portugal - Allianz, Medis and AdvanceCare', 'Doctor using a phone: health insurance for expats in Portugal')
        one(r'Compare%20Allianz%2C%20Medis%20%26%20AdvanceCare%20%E2%80%94%20The%20Definitive%20Guide', 'Which%20insurer%20will%20accept%20you')
        one(r'advancecare portugal, ', 'mgen portugal, asisa portugal, ')
        one(r'What is the difference between Allianz, Medis and AdvanceCare for expats\?', 'What is the difference between Médis, Allianz, ASISA and MGEN for expats?')
        one(r'Allianz stands out for its international network.*?depending on the expat\'s profile\.', 'Médis, Allianz and ASISA accept new members up to age 65, including people joining alone, and exclude pre-existing conditions. MGEN has no age limit and no medical questionnaire, covers pre-existing conditions after a 365-day waiting period, and requires at least two people from the same household.')
        one(r'our-partnerships-allianz-medis-and-advancecare', 'the-four-insurers')
        one(r'Our partnerships: Allianz, Medis and AdvanceCare', 'The four insurers we compare')
        one(r'<p>At Adler &amp; Rochefort we are not tied to a single insurer\. For expat health.*?</p>', '<p>At Adler &amp; Rochefort we are not tied to a single insurer. For people who live in Portugal and want treatment here, we compare <strong>M&eacute;dis</strong>, <strong>Allianz</strong>, <strong>ASISA</strong> and <strong>MGEN</strong>.</p>')
        one(r'Global presence\. International network\. Ideal for expats[^<]*', 'New members up to age 65. Modular plans.')
        one(r'(?<=partner-card-desc">)Portugal\'s largest private hospital network through the CUF group[^<]*', 'New members up to age 65. Access to the CUF hospitals and clinics.')
        one(r'<div class="partner-card-name">AdvanceCare</div>\s*<div class="partner-card-desc">[^<]*</div>\s*</div>', """<div class="partner-card-name">ASISA</div>
        <div class="partner-card-desc">New members up to age 65. One person can join alone.</div>
      </div>
      <div class="partner-card">
        <div class="partner-card-name">MGEN</div>
        <div class="partner-card-desc">No age limit and no medical questionnaire. Two or more people from one household.</div>
      </div>""")
        one(r'Allianz: global protection for those living between two worlds', 'Allianz: modular plans for life in Portugal')
        one(r'<p>Allianz is one of the world\'s largest insurers.*?</p>', '<p>Allianz is one of the world&rsquo;s largest insurers. Its Portuguese health plans suit people who live here, are up to 65 when they join and want to choose their cover module by module.</p>')
        one(r'\s*<li><strong>International network:</strong>.*?</li>', '')
        one(r' for treatment in Portugal, with travel cover attached', ' for treatment in Portugal, and repatriation is not included')
        one(r'advancecare-the-countrys-largest-provider-network', 'mgen-over-65-or-pre-existing-conditions')
        one(r'AdvanceCare: the country(?:&rsquo;)?s largest provider network', 'MGEN: over 65, or with a pre-existing condition')
        one(r'<p>AdvanceCare is Portugal\'s largest health network manager.*?</ul>', """<p>MGEN is the domestic option when age or medical history closes the other doors. It has its own conditions:</p>
    <ul>
      <li><strong>No age limit:</strong> Among the domestic insurers we work with, it is the only one that takes new members over 65.</li>
      <li><strong>No medical questionnaire:</strong> Pre-existing conditions are covered after a 365-day waiting period.</li>
      <li><strong>Two people minimum:</strong> At least two people from the same household join, on the same plan.</li>
      <li><strong>Previous cover:</strong> Only a Portuguese domestic health policy counts towards the waiting periods, not cover from another country.</li>
    </ul>""")
        one(r'Especially relevant for expats who travel home frequently\. Allianz is particularly strong in this area\.', 'Domestic plans are built for treatment in Portugal and do not include repatriation. If you want planned treatment abroad, you need an international plan.')
        one(r'A client with type 2 diabetes, for instance.*?</p>', 'A client with type 2 diabetes, for instance, would have the condition excluded by M&eacute;dis, Allianz or ASISA, and covered by MGEN after 365 days.</p>')
        one(r'\s*<li><strong>Adult aged 65\+:</strong>.*?</li>', '')
        one(r'concrete quotes from all three insurers — Allianz, Medis and AdvanceCare — tailored', 'concrete quotes from the insurers that accept you, tailored')
        one(r'Allianz, Medis, AdvanceCare and other insurers', 'M&eacute;dis, Allianz, ASISA and MGEN')
        one(r'We compare Allianz, Médis, APRIL and AdvanceCare for', 'We compare Médis, Allianz, ASISA and MGEN for')
        one(r'\s*<li><strong>Continuity of care:</strong>.*?</li>', '')
    t = re.sub(r'(Health insurance for expats in Portugal): Allianz, M[eé]dis (?:&amp;|&|and) AdvanceCare', r'\1: who accepts you', t, flags=re.I)
    t = t.replace('Allianz, Médis, APRIL, AdvanceCare and others', 'Médis, Allianz, ASISA and MGEN').replace('Comparamos Allianz, Médis, APRIL e AdvanceCare e', 'Comparamos Médis, Allianz, ASISA e MGEN e').replace('Not tied to one insurer — Allianz, Médis, APRIL &amp; AdvanceCare', 'Not tied to one insurer')
    if u == '/en/private-clients/':
        t = re.sub(r'(?m)^\s*<h3>Cover away from home</h3><p>.*?<span>Read the guide</span>\n', '', t)
        t = re.sub(r'(?m)^\s*<b>(?:Instruments|Away from home|Legal|Placement)</b>[^<\n]*\n', '', t)
    if u == '/en/family-office-insurance/':
        t = re.sub(r'(?m)^\s*<div class="related-card-tag">(?:K&amp;R|Cyber &amp; fraud)</div><div class="related-card-title">[^<]*</div>\n', '', t)
    if u == '/':
        t = t.replace('Residências, arte e coleções, responsabilidade civil e proteção da família, em Portugal', 'Residências, arte e coleções, automóveis, saúde e responsabilidade civil profissional, em Portugal').replace('<li>Proteção familiar e pessoal doméstico</li>', '<li>Joias e relógios</li>')
    if u == '/seguros/' and c['dom'][0] not in t.split('Património privado</h2>')[1]:
        i = t.index('<div class="lp-grid">', t.index('Património privado</h2>')) + len('<div class="lp-grid">')
        t = t[:i] + ''.join(f'\n<a href="{x[0]}" class="lp-card fade-up" style="text-decoration:none;color:inherit;display:block;">\n<h3>{x[1]}</h3>\n<p>{x[2]}</p>\n<p style="margin-top:14px;color:var(--primary);font-weight:600;font-size:13px;">Ver detalhes &rarr;</p>\n</a>' for x in (c['dom'], c['lux'])) + t[i:]
    if t != s0: write(f, t); changed += 1
print('retired now', len(new), '| 301', sum(1 for v in new.values() if v), '| 410', sum(1 for v in new.values() if not v), '| files written', changed)

# --- llms.txt ----------------------------------------------------------------
p = f'{PUB}/llms.txt'; t = read(p)
t = re.sub(r'(?m)^### (?:Italiano|Polski|Svenska|Dansk|简体中文|עברית|Français)\n\n?', '', t)
t = t.replace('art and collections, family liability.', 'art and collections.').replace('high-value home, art, car and yacht insurance', 'high-value home, art and car insurance').replace('The same page exists in eleven languages', 'The same page exists in five languages')
row = lambda k: ' · '.join(f'[{n}]({O}{NEW[l][k][0]})' for l, n in (('pt', 'Português'), ('en', 'English'), ('de', 'Deutsch'), ('es', 'Español'), ('nl', 'Nederlands')))
if NEW['en']['dom'][0] not in t:
    t = t.replace('- Cyber insurance for businesses in Portugal', '- Domestic health insurance in Portugal (Médis, Allianz and ASISA up to age 65; MGEN with no age limit, two people minimum, 365-day wait for pre-existing conditions): ' + row('dom')
      + '\n- Luxury cars in Portugal (own damage from €200,000, hybrids excluded, third-party liability in a separate policy): ' + row('lux') + '\n- Cyber insurance for businesses in Portugal', 1)
write(p, t)

# --- blog feeds: only articles that still exist, and the new guide summary ----
for p in glob.glob(f'{PUB}/**/feed.xml', recursive=True) + [f'{PUB}/en/blog/index.html']:
    t = read(p)
    if p.endswith('.xml'):
        def keep(m):
            u = re.search(r'<link>https?://[^/<]+(/[^<]*)</link>', m[0])
            return m[0] if not u or os.path.exists(f'{PUB}{u[1]}index.html') else ''
        t = re.sub(r'\s*<item>.*?</item>', keep, t, flags=re.S)
        t = re.sub(r'(Health insurance for expats in Portugal): Allianz, M[eé]dis (?:&amp;|&|and) AdvanceCare', r'\1: who accepts you', t, flags=re.I)
    write(p, re.sub(r'what Allianz, M[eé]dis and AdvanceCare cover', 'which insurers will accept you', t))
