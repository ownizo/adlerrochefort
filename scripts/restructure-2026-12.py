#!/usr/bin/env python3
"""Site restructure, December 2026 (owner decision, 21 Dec 2026).

One-off, idempotent. Run once from the repository root:
  python3 scripts/restructure-2026-12.py
  1. retires eight language trees (fr it pl se dk il zh br). Health pages 301 to
     the English page declared in their own hreflang set, language homepages 301
     to /en/, everything else answers 410;
  2. retires blog articles and informational pages without visits or enquiries;
  3. removes every selector entry, hreflang tag and link to them.
Retired pages are recorded in data/retired-pages.json, so
scripts/enforce-retired.mjs keeps them out.
"""
import json, os, re, glob, shutil

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PUB = 'public'
O = 'https://adlerrochefort.com'
DEAD = ['fr', 'it', 'pl', 'se', 'dk', 'il', 'zh', 'br']
DEAD_RE = '|'.join(DEAD)

# --- articles that stay ------------------------------------------------------
TRAVEL = re.compile(r'travel-insurance|golf-travel|early-booking|repatriation|medicare')  # travel pages: decision pending
KEEP_EN = set('''health-insurance-expats-portugal retreat-organisers-liability-portugal home-insurance-loule-almancil
classic-collector-cars-portugal-matriculation-agreed-value allianz-care-vs-cigna-global-portugal-spain
importing-registering-a-boat-portugal luxury-car-insurance-portugal water-damage-claim-portugal
massage-spa-therapist-liability-insurance-portugal yoga-instructor-liability-insurance-portugal
family-liability-cover-portugal personal-fraud-and-extortion-cover-portugal uk-owners-spain-90-180-rule-holiday-home-insurance
art-jewellery-cover-beyond-agreed-value home-insurance-madeira marinas-yachts-portugal-spain
real-estate-partnerships-commissions
april-international-health-insurance-portugal earthquake-cover-algarve-buildings portuguese-vs-international-health-insurance'''.split())  # last three: restored the same day, they had impressions
KEEP_PT = set('''seguro-saude-doencas-preexistentes-portugal seguro-responsabilidade-civil-terapeuticas-nao-convencionais
seguro-carros-classicos-alto-valor-portugal-espanha responsabilidade-civil-massagistas arte-joias-alem-do-valor-acordado
subseguro-portugal claims-made-rc-profissional allianz-care-vs-cigna-global-seguro-saude-internacional
marinas-iates-portugal-espanha parcerias-imobiliarias-comissoes'''.split())
PT_TRAVEL = re.compile(r'viagem')

# retired article -> page with the same subject; anything else answers 410
MAP_EN = [
    (r'pilates|complementary-therap|lei-71', '/en/therapists-yoga-pilates-liability-insurance/'),
    (r'professional-indemnity|psychologists', '/en/professional-liability-insurance-portugal/'),
    (r'jewellery|watches|valuables|valuations|safes-alarms|antiques|insuring-art|art-collection|shipping-a-collection', '/en/art-jewellery-watches-insurance/'),
    (r'classic|car-collection|appreciating-asset', '/en/blog/classic-collector-cars-portugal-matriculation-agreed-value/'),
    (r'boat|yacht|marina', '/en/blog/marinas-yachts-portugal-spain/'),
    (r'health-cover|vs-international-health|april-international', '/en/international-health-insurance/'),
    (r'second-home|holiday-home|holiday-let|empty-months', '/en/second-home-insurance-portugal/'),
    (r'high-value|luxury-home|luxury-condo|apartment|property|rebuild|sum-insured|total-loss|waiver-of-average|coastal|earthquake|home-insurance|homes|annexes|solar|swimming|wine-cellar|insured-values', '/en/home-insurance-quote/'),
    (r'family-office|fiduciary|directors', '/en/family-office-insurance/'),
    (r'staff|nanny', '/en/blog/family-liability-cover-portugal/'),
    (r'liability', '/en/blog/family-liability-cover-portugal/'),
    (r'claim', '/en/claims-support/'),
]
MAP_PT = [
    (r'rc-profissional|responsabilidade-civil-profissional|revisao-rc', '/seguros/responsabilidade-civil-profissional/'),
    (r'medicina-tradicional|acupuntores|naturopatas', '/seguros/rc-terapeuticas-nao-convencionais/'),
    (r'family-office|holding|trustees', '/private-clients/family-offices/'),
    (r'casa|golfe|residencias', '/seguros/habitacao/'),
    (r'private-clients|investimento', '/private-clients/'),
]
MAP_DE = [
    (r'oldtimer', '/de/oldtimerversicherung-spanien/'),
    (r'kunst', '/de/schmuck-uhren-versicherung-portugal-spanien/'),
    (r'allianz', '/de/internationale-krankenversicherung/'),
    (r'immobilie|wohnanlagen', '/de/hausversicherung-portugal/'),
]
# informational pages without visits, folded into the sales page of the subject
PAGES = {
    '/de/unterversicherung-hausversicherung-portugal-spanien/': '/de/hausversicherung-portugal/',
    '/de/finca-villa-mallorca-versichern/': '/de/hausversicherung-spanien/',
    '/de/private-client-versicherung-fragen/': '/de/private-clients/',
    '/de/leerstand-ferienhaus-versicherung-portugal-spanien/': '/de/ferienhausversicherung-portugal/',
    '/es/golf-viviendas-lujo-portugal-espana/': '/es/seguro-hogar-alto-valor-espana/',
    '/es/vivienda-vacia-seguro-segunda-residencia/': '/es/seguro-casa-vacaciones-espana/',
    '/es/seguro-alto-patrimonio-preguntas/': '/es/seguro-hogar-alto-valor-espana/',
    '/es/valor-reconstruccion-seguro-hogar/': '/es/seguro-hogar-alto-valor/',
    '/es/seguro-hogar-alto-valor-que-declarar/': '/es/seguro-hogar-alto-valor/',
    '/es/seguro-salud-internacional/': '/es/seguro-medico-internacional/',
    '/nl/evenredigheidsregel-totaal-verlies-portugal/': '/nl/woonverzekering-portugal/',
    '/nl/herbouwwaarde-woonverzekering-portugal/': '/nl/woonverzekering-portugal/',
    '/nl/woonverzekering-hoogwaardige-woning-meldplicht/': '/nl/woonverzekering-portugal/',
    '/nl/golf-woningen-portugal-spanje/': '/nl/woonverzekering-spanje/',
    '/nl/bosbrandrisico-woonverzekering-portugal/': '/nl/woonverzekering-portugal/',
    '/en/private-client-insurance-questions/': '/en/private-clients/',
    '/en/unoccupied-home-insurance-portugal/': '/en/second-home-insurance-portugal/',
    '/seguros/casa-desocupada/': '/seguros/casa-ferias-portugal/',
    # one liability page per language for massage, yoga, pilates and tai chi
    '/seguros/rc-yoga-pilates-bem-estar/': '/seguros/rc-massagistas/',
}

def url(f): return '/' + os.path.relpath(os.path.dirname(f), PUB).replace('\\', '/').rstrip('.').strip('/') + '/' if os.path.dirname(f) != PUB else '/'
def exists(u): return os.path.exists(PUB + u + 'index.html')
read = lambda p: open(p, encoding='utf-8').read()
def write(p, s): open(p, 'w', encoding='utf-8').write(s)

retired = {}          # path -> target or None (410)
homes, health = {}, {}
for l in DEAD:
    for f in glob.glob(f'{PUB}/{l}/**/index.html', recursive=True):
        u = url(f)
        en = re.search(r'hreflang="en-GB" href="%s([^"]+)"' % re.escape(O), read(f))
        en = en.group(1) if en else None
        if u == f'/{l}/': homes[u] = '/en/'
        elif en and re.match(r'/en/(international-health|health-insurance|cancer-cover)', en) and exists(en): health[u] = en
        retired[u] = homes.get(u) or health.get(u)

def pick(slug, rules):
    for pat, target in rules:
        if re.search(pat, slug): return target
    return None

data = json.load(open('data/articles.json', encoding='utf-8'))
def article(u, slug, keep, travel, rules):
    if slug in keep or travel.search(slug): return
    retired[u] = pick(slug, rules)
for f in glob.glob(f'{PUB}/en/blog/*/index.html'):
    slug = f.split('/')[-2]
    article(url(f), slug, KEEP_EN, TRAVEL, MAP_EN)
for f in glob.glob(f'{PUB}/blog/*/index.html'):
    article(url(f), f.split('/')[-2], KEEP_PT, PT_TRAVEL, MAP_PT)
for f in glob.glob(f'{PUB}/de/blog/*/index.html') + glob.glob(f'{PUB}/de/blog/index.html'):
    retired[url(f)] = pick(f.split('/')[-2], MAP_DE) if url(f) != '/de/blog/' else '/de/'
# a target that is itself retired is an error in the lists above
for u, t in PAGES.items():
    if exists(u): retired[u] = t
for u in ('/blog/categoria/', '/blog/pagina/', '/en/blog/category/', '/en/blog/page/'): retired.pop(u, None)
# Category pages and the pagination a short blog no longer needs. The generator
# (scripts/generate-blog.mjs) still writes the categories: run this script again
# after it, or let the Netlify build command remove them.
for f in glob.glob(f'{PUB}/blog/categoria/**/index.html', recursive=True) + glob.glob(f'{PUB}/blog/pagina/*/index.html'): retired[url(f)] = '/blog/'
for f in glob.glob(f'{PUB}/en/blog/category/**/index.html', recursive=True): retired[url(f)] = '/en/blog/'
for f in glob.glob(f'{PUB}/en/blog/page/*/index.html'):
    if int(f.split('/')[-2]) > 3: retired[url(f)] = '/en/blog/'
for u, t in retired.items(): assert t is None or (exists(t) and t not in retired), (u, t)

# --- data/articles.json ------------------------------------------------------
for arts in data['articles'].values():
    for a in arts:
        if a['url'] in retired and a['status'] == 'published': a['status'] = 'merged'
json.dump(data, open('data/articles.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# --- files -------------------------------------------------------------------
for l in DEAD: shutil.rmtree(f'{PUB}/{l}', ignore_errors=True)
for u in retired:
    if exists(u): os.remove(PUB + u + 'index.html')
    d = PUB + u
    if os.path.isdir(d) and not os.listdir(d): os.rmdir(d)

# --- redirects ---------------------------------------------------------------
p = f'{PUB}/_redirects'
s = read(p)
MARK = '# --- Restructure, December 2026'
known = set(re.findall(r'^(/\S+)', s, re.M))
if MARK not in s:
    dead_t = re.compile(r'^/(%s)/' % DEAD_RE)
    out = []
    for line in s.split('\n'):
        c = line.split()
        if len(c) >= 3 and c[0].startswith('/') and c[1].startswith('/'):
            t = c[1].split('#')[0]
            if t in retired or dead_t.match(t):
                n = retired.get(t)
                line = f'{c[0]}  {n}  301!' if n else f'{c[0]}  /410.html  410!'
        out.append(line)
    new = [MARK + ' -------------------------------------------------',
           '# Five languages remain (pt en es de nl). Health pages of the retired languages',
           '# point at the English page of the same subject; the rest answer 410.']
    for u in sorted(retired, key=lambda x: (-x.count("/"), x)):  # deeper paths first, their parents splat
        t = retired[u]; b = u.rstrip('/')
        if u in homes: new += [f'{b}  /en/  301!', f'{u}  /en/  301!']
        elif u in health: new += [f'{b}  {t}  301!', f'{b}/  {t}  301!']
        elif re.match(r'^/(%s)/' % DEAD_RE, u): continue      # covered by the splats below
        else: new += [f'{b}  {t}  301!', f'{b}/*  {t}  301!'] if t else [f'{b}  /410.html  410!', f'{b}/*  /410.html  410!']
    for l in DEAD: new += [f'/{l}/*  /410.html  410!']
    write(p, '\n'.join(new) + '\n\n' + '\n'.join(out))
r = json.load(open('data/retired-pages.json', encoding='utf-8'))
for u, t in retired.items(): r['retired'][u] = t or '410'
for k, v in list(r['retired'].items()):
    if v in retired or re.match(r'^/(%s)/' % DEAD_RE, v or ''): r['retired'][k] = retired.get(v) or '410'
r['prefixes'] = [f'/{l}/' for l in DEAD]
json.dump(r, open('data/retired-pages.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# --- links in the pages that stay -------------------------------------------
# every retired page on record, so a second run also cleans regenerated listings
retired = {**{k: (v if v and v != '410' else None) for k, v in r['retired'].items()}, **retired}
retired = {k: v for k, v in retired.items() if not exists(k)}
n = 0
for f in glob.glob(f'{PUB}/**/*.html', recursive=True):
    s0 = s = read(f)
    s = re.sub(r'[ \t]*<li><a href="(?:%s)?/(?:%s)/[^"]*"[^>]*>(?:(?!</li>).)*</li>\n?' % (re.escape(O), DEAD_RE), '', s, flags=re.S)
    s = re.sub(r'[ \t]*<link rel="alternate" hreflang="[^"]*" href="%s/(?:%s)/[^"]*"\s*/?>\n?' % (re.escape(O), DEAD_RE), '', s)
    def alt(m):
        return '' if m.group(1) in retired else m.group(0)
    s = re.sub(r'[ \t]*<link rel="alternate" hreflang="[^"]*" href="%s(/[^"]*)"\s*/?>\n?' % re.escape(O), alt, s)
    def href(m):
        u = m.group(2); base = re.split(r'[#?]', u)[0]; base = base if base.endswith('/') else base + '/'
        if base not in retired: return m.group(0)
        return f'href="{m.group(1) or ""}{retired[base]}"' if retired[base] else f'data-gone="{u}"'
    s = re.sub(r'href="(%s)?(/[^"]*)"' % re.escape(O), href, s)
    # links to pages with no successor: drop the list entry, else unwrap the link
    s = re.sub(r'[ \t]*<li[^>]*>\s*<a [^>]*data-gone="[^"]*"[^>]*>(?:(?!</li>).)*</li>\n?', '', s, flags=re.S)
    s = re.sub(r'<a [^>]*data-gone="[^"]*"[^>]*>(.*?)</a>', r'\1', s, flags=re.S)
    if s != s0: write(f, s); n += 1
print('retired', len(retired), '301', sum(1 for t in retired.values() if t), '410', sum(1 for t in retired.values() if not t), 'pages cleaned', n)
