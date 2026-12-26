#!/usr/bin/env python3
"""Sales pages, December 2026 (owner decision, 21 Dec 2026).

Rewrites <main>, head metadata, hreflang and structured data of the product
pages listed in scripts/sales/*.py, in five languages. Header, footer, consent
and tracking stay as they are on each page. Idempotent:
  python3 scripts/build-sales-pages.py
Figures come from real 2026 quotes; change them in scripts/sales/ only.
Amounts are written the English way (€1,234.50) and localised here.
"""
import json, os, re, sys, html
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.join(ROOT, 'scripts', 'sales')); os.chdir(ROOT)
sys.dont_write_bytecode = True
import rc, jewels, homes, highvalue, classics, cyber, health_pt, luxury_pt, health_guides
from ui import UI, FORM
O = 'https://adlerrochefort.com'
LANGS = ['pt', 'en', 'es', 'de', 'nl']
HL = dict(pt='pt-PT', en='en-GB', es='es', de='de', nl='nl')
CSS = '<link rel="stylesheet" href="/css/ar-sales.css?v=20261226">'
D = dict(pt='/destinos/', en='/en/destinations/', es='/es/destinos/', de='/de/destinationen/', nl='/nl/bestemmingen/')
DP = [('lisboa','Lisboa'),('cascais-sintra','Cascais, Sintra'),('comporta-melides','Comporta, Melides'),('quinta-do-lago-vale-do-lobo-vilamoura','Quinta do Lago, Vale do Lobo, Vilamoura'),('porto-douro','Porto, Douro'),('madeira','Madeira')]
DS = [('marbella-benahavis-sotogrande','Marbella, Sotogrande'),('mallorca','Mallorca'),('ibiza','Ibiza'),('barcelona-costa-brava-sitges','Barcelona, Costa Brava, Sitges'),('javea-moraira-altea','Jávea, Moraira, Altea'),('madrid','Madrid')]
GROUPS = [(rc.P, rc.KIND, None), (jewels.SPAIN, 'private', None), (jewels.PORTUGAL, 'private', None),
          (homes.HPT, 'home', DP), (homes.HES, 'home', DS), (highvalue.VPT, 'private', DP), (highvalue.VES, 'private', DS),
          (classics.CPT, 'private', None), (classics.CES, 'private', None), (cyber.CYBER, cyber.KIND, None),
          (health_pt.HEALTH, health_pt.KIND, None), (luxury_pt.LUX, luxury_pt.KIND, None),
          *[(g, health_guides.KIND, None) for g in health_guides.GUIDES]]

def loc(s, l):
    """€1,234.50 -> 1.234,50 € (pt es de) or € 1.234,50 (nl); plain 3,000 -> 3.000."""
    if l == 'en': return s
    sw = lambda n: n.replace(',', '_').replace('.', ',').replace('_', '.')
    s = re.sub(r'€(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)', lambda m: ('€\u00a0' + sw(m[1])) if l == 'nl' else sw(m[1]) + '\u00a0€', s)
    return re.sub(r'(?<![\d.,])(\d{1,3}(?:,\d{3})+)(?![\d,])', lambda m: m[1].replace(',', '.'), s)
MONTH = dict(pt='de dezembro de', en='December', es='de diciembre de', de='Dezember', nl='december')
def author(l, d):
    """Review line. The day follows the page's own review date (default 21 Dec 2026)."""
    day = d.get('date', '2026-12-21')
    assert day.startswith('2026-12-'), 'extend MONTH for reviews outside December 2026'
    a = UI[l]['author']
    b = re.sub(r'21(\.?) (' + MONTH[l] + r') 2026', lambda m: f'{int(day[-2:])}{m[1]} {m[2]} 2026', a)
    assert day == '2026-12-21' or a != b, l
    if d.get('unreviewed'):   # not yet read by Hugo: name the adviser, claim no review
        b = re.sub(r'^.*?(?=<strong>)', '', b)
        b, n = re.subn(r',[^,·]*' + MONTH[l] + r' 2026', '', b); assert n == 1, l
    return b
att = lambda s: html.escape(re.sub(r'<[^>]+>', '', s), quote=True)

def form(l, d, kind):
    u, f = UI[l], FORM[l]
    src = d['u'].strip('/')
    hid = {'form-name': f['form'], 'utm_source': '', 'utm_medium': '', 'utm_campaign': '', 'utm_content': '', 'utm_term': '', **f['hidden'], f['type']: f['types'][kind],
           'source': 'sales:' + src, 'source_url': O + d['u'], 'subject': f'{l.upper()} — {d["b"]}'}
    if l == 'es': hid['product_interest'] = f['types'][kind]
    h = ''.join(f'<input type="hidden" name="{k}" value="{att(v)}">' for k, v in hid.items())
    conf = f'<label class="ok"><input type="checkbox" name="confirmacao" value="sim" required> <span>{d["confirm"]}</span></label>' if d.get('confirm') else ''
    return f'''<div class="arsf ars-form" id="pedido" data-arqc="sales_page" data-thanks="{att(u['thanks'])}" data-err="{att(u['err'])}">
      <h2>{u['form_h']}</h2>
      <p class="arsf-sub">{u['form_s']}</p>
      <form name="{f['form']}" method="POST" action="{f['action']}" data-netlify="true" netlify-honeypot="bot-field">
        {h}
        <p style="display:none"><label>Bot: <input name="bot-field"></label></p>
        <div class="f"><label for="ars-n">{u['name']}</label><input id="ars-n" type="text" name="{f['name']}" autocomplete="name" required></div>
        <div class="f"><label for="ars-e">{u['email']}</label><input id="ars-e" type="email" name="email" autocomplete="email" required></div>
        <div class="f"><label for="ars-p">{u['phone']}</label><input id="ars-p" type="tel" name="{f['phone']}" autocomplete="tel"></div>
        <div class="f"><label for="ars-m">{u['msg']}</label><textarea id="ars-m" name="{f['msg']}" placeholder="{att(d['ph'])}"></textarea></div>
        {conf}
        <label class="ok"><input type="checkbox" name="{f['consent'][0]}" value="{f['consent'][1]}" required> <span>{u['ok']}</span></label>
        <button type="submit">{u['cta']}</button>
      </form>
    </div>'''

def main(l, d, kind, dest):
    u = UI[l]
    li = lambda xs: ''.join(f'<li>{x}</li>' for x in xs)
    prices = ''.join(f'<div class="ars-price"><span>{a}</span><strong>{b}</strong><span>{c}</span></div>' for a, b, c in d['p'])
    ch = d['ch']; wide = len(ch) > 2
    head = '<thead><tr>' + ''.join(f'<th scope="col">{c}</th>' if c else '<td></td>' for c in ch) + '</tr></thead>' if wide else ''
    rows = ''.join('<tr><th scope="row">' + r[0] + '</th>' + ''.join(f'<td data-h="{att(ch[i+1])}">{c}</td>' for i, c in enumerate(r[1:])) + '</tr>' for r in d['cov'])
    ex = ''.join(f'<div><h3>{a}</h3><p>{b}</p>' + (f'<p class="v">{c}</p>' if c else '') + '</div>' for a, b, c in d['ex'])
    faq = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in d['faq'])
    rel = ''.join(f'<li><a href="{h}">{t}</a></li>' for h, t in d['rel'])
    dst = f'<div class="ars-rel"><h3>{u["dest"]}</h3><ul class="ars-links">' + ''.join(f'<li><a href="{D[l]}{s}/">{n}</a></li>' for s, n in dest) + '</ul></div>' if dest else ''
    return loc(f'''<main id="main">
<!-- ar-sales: scripts/build-sales-pages.py -->
<div class="ars">
  <nav class="ars-crumb" aria-label="Breadcrumb"><a href="{u['home'][1]}">{u['home'][0]}</a><span>›</span>{d['b']}</nav>
  <section class="ars-hero"><div class="ars-hero-in">
    <div>
      <p class="ars-eyebrow">{d['e']}</p>
      <h1>{d['h']}</h1>
      <p class="ars-sub">{d['s']}</p>
      <div class="ars-prices">{prices}</div>
      <a class="ars-btn" href="#pedido">{u['cta']}</a>
      <ul class="ars-trust">{li(u['trust'])}</ul>
    </div>
    {form(l, d, kind)}
  </div></section>
  <div class="ars-author"><img src="/images/hugo-goncalves-avatar.jpg" alt="Hugo Gonçalves" width="48" height="48" loading="lazy"><p>{author(l, d)}</p></div>
  <section class="ars-block"><div class="ars-in ars-two">
    <div><h2>{u['yes']}</h2><ul class="tick">{li(d['yes'])}</ul></div>
    <div><h2>{d.get('noh', u['no'])}</h2><ul class="tick no">{li(d['no'])}</ul></div>
  </div></section>
  <section class="ars-block alt"><div class="ars-in">
    <h2>{d.get('covh', u['cov'])}</h2>
    <p class="lead">{d['ci']}</p>
    <div class="ars-tw"><table{' class="wide"' if wide else ''}>{head}<tbody>{rows}</tbody></table></div>
    <p class="after">{d['cn']}</p>
  </div></section>
  <section class="ars-block"><div class="ars-in">
    <h2>{d.get('exh', u['ex'])}</h2>
    <div class="ars-ex">{ex}</div>
    <p class="note">{d.get('note', u['note'])}</p>
  </div></section>
  <section class="ars-block alt"><div class="ars-in ars-two">
    <div><h2>{u['data']}</h2><ul class="tick">{li(d['data'])}</ul><p class="after">{u['data_s']}</p></div>
    <div><h2>{u['lim']}</h2><ul class="tick no">{li(d['lim'])}</ul></div>
  </div></section>
  <section class="ars-block" id="faq"><div class="ars-in">
    <h2>{u['faq']}</h2>
    {faq}
    {dst}
    <div class="ars-rel"><h3>{u['rel']}</h3><ul class="ars-links">{rel}</ul></div>
  </div></section>
  <section class="ars-end"><h2>{u['end']}</h2><a class="ars-btn" href="#pedido">{u['cta']}</a></section>
</div>
</main>''', l)

def ld(l, d):
    strip = lambda s: html.unescape(re.sub(r'<[^>]+>', '', loc(s, l)))
    url = O + d['u']
    return '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': [
        {'@type': 'Person', '@id': O + '/#hugo-goncalves', 'name': 'Hugo Gonçalves', 'jobTitle': 'Founder & Risk Management Specialist', 'worksFor': {'@id': O + '/#organization'}, 'image': O + '/images/hugo-goncalves-640.jpg', 'alumniOf': {'@type': 'CollegeOrUniversity', 'name': 'University of Hertfordshire'}},
        {'@type': 'WebPage', '@id': url, 'url': url, 'name': d['t'], 'inLanguage': HL[l], **({} if d.get('unreviewed') else {'reviewedBy': {'@id': O + '/#hugo-goncalves'}}), 'dateModified': d.get('date', '2026-12-21')},
        {'@type': 'Service', 'name': strip(d['h']), 'description': strip(d['d']), 'url': url, 'provider': {'@type': 'InsuranceAgency', '@id': O + '/#organization', 'name': 'Adler & Rochefort', 'url': O + '/'}, 'areaServed': d.get('area', ['PT', 'ES'])},
        {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': UI[l]['home'][0], 'item': O + UI[l]['home'][1]}, {'@type': 'ListItem', 'position': 2, 'name': d['b'], 'item': url}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': strip(q), 'acceptedAnswer': {'@type': 'Answer', 'text': strip(a)}} for q, a in d['faq']]},
    ]}, ensure_ascii=False).replace('</', '<\\/') + '</script>'

JS = re.search(r'const JS = `(<script id="ar-quick-contact-js">.*?</script>)`;', open('scripts/apply-quick-contact.mjs', encoding='utf-8').read(), re.S).group(1)

def meta(s, pat, val):
    return re.sub(pat, lambda m: m.group(1) + att(val) + m.group(2), s)

def build(group, kind, dest):
    urls = {l: group[l]['u'] for l in LANGS if l in group}
    for l, d in group.items():
        path = 'public' + d['u'] + 'index.html'
        src = path if os.path.exists(path) else 'public' + d['tpl'] + 'index.html'
        s = open(src, encoding='utf-8').read()
        url = O + d['u']
        s = re.sub(r'<title>.*?</title>', lambda m: '<title>' + att(d['t']) + '</title>', s, count=1, flags=re.S)
        s = meta(s, r'(<meta name="description" content=")[^"]*(")', d['d'])
        s = meta(s, r'(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*(")', d['t'])
        s = meta(s, r'(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*(")', d['d'])
        s = meta(s, r'(<meta property="og:url" content=")[^"]*(")', url)
        s = meta(s, r'(<link rel="canonical" href=")[^"]*(")', url)
        # wording a new page would otherwise inherit from its template
        if d.get('kw'): s = meta(s, r'(<meta name="keywords" content=")[^"]*(")', d['kw'])
        if d.get('bar'): s = re.sub(r'(<div class="asf-top-bar">.*?<a href="[^"]*">).*?(</a>)', lambda m: m[1] + d['bar'] + m[2], s, count=1, flags=re.S)
        s = re.sub(r'[ \t]*<link rel="alternate" hreflang="[^>]*>\n?', '', s)
        alts = ''.join(f'<link rel="alternate" hreflang="{HL[k]}" href="{O}{v}">\n' for k, v in urls.items())
        alts += f'<link rel="alternate" hreflang="x-default" href="{O}{urls.get("en") or next(iter(urls.values()))}">\n'
        s = re.sub(r'(<link rel="canonical"[^>]*>\n?)', lambda m: m.group(1).rstrip('\n') + '\n' + alts, s, count=1)
        s = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', '', s, flags=re.S)
        s = re.sub(r'<link rel="stylesheet" href="/css/ar-sales\.css[^>]*>\n?', '', s)
        i = s.index('</head>'); s = s[:i].rstrip() + '\n' + CSS + '\n' + ld(l, d) + '\n' + s[i:]
        a, b = s.index('<main'), s.index('</main>') + 7
        s = s[:a] + main(l, d, kind, dest) + s[b:]
        a = s.index('<main'); top = s[s.index('<body'):a]
        top2 = re.sub(r'<(nav|div)[^>]*class="(?:breadcrumb|lp-crumb)[^"]*"[^>]*>.*?</\1>\n?', '', top, flags=re.S)
        s = s.replace(top, top2, 1)
        # language selector: point every entry at this page's counterpart
        for k in LANGS:
            home = UI[k]['home'][1]
            def row(m):
                if k not in urls: return re.sub(r'href="[^"]*"', f'href="{home}"', m.group(0), count=1)
                r = re.sub(r'href="[^"]*"', f'href="{urls[k]}"', m.group(0), count=1)
                return re.sub(r'<span class="ar-langsel-note">.*?</span>', '', r)
            s = re.sub(r'<li><a href="[^"]*" lang="%s"[^>]*hreflang="%s".*?</li>' % (dict(pt='pt-PT').get(k, k), HL[k]), row, s, flags=re.S)
        # old sticky bars pointed at forms that no longer exist
        s = re.sub(r'<a class="lp-sticky-cta".*?</a>\n?|<div class="mobile-cta">.*?</div>\n?', '', s, flags=re.S)
        ids = set(re.findall(r'id="([^"]+)"', s))
        s = re.sub(r'href="#([^"]+)"', lambda m: m.group(0) if m.group(1) in ids else 'href="#pedido"', s)
        if 'id="ar-quick-contact-js"' not in s:
            j = s.rindex('</body>'); s = s[:j] + JS + '\n' + s[j:]
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, 'w', encoding='utf-8').write(s); yield d['u'], len(d['t']), len(d['d'])

if __name__ == '__main__':
    n = 0
    for g, kind, dest in GROUPS:
        for u, t, dd in build(g, kind, dest):
            n += 1
            if t > 66 or dd > 160: print('long meta', u, t, dd)
    # llms files: title and description of every sales page, in step with the page
    done = {d['u']: (l, d) for g, _, _ in GROUPS for l, d in g.items()}
    p = 'public/llms-full.txt'; t = open(p, encoding='utf-8').read()
    line = lambda d: f'- [{d["t"]}]({O}{d["u"]}): {d["d"]}'
    for u, (l, d) in done.items():
        pat = re.compile(r'^- \[[^\]]*\]\(' + re.escape(O + u) + r'\):.*$', re.M)
        if pat.search(t): t = pat.sub(lambda m: line(d), t)
        elif d.get('tpl'):
            sib = re.compile(r'^- \[[^\]]*\]\(' + re.escape(O + d['tpl']) + r'\):.*$', re.M)
            t = sib.sub(lambda m: m.group(0) + '\n' + line(d), t, count=1)
    open(p, 'w', encoding='utf-8').write(t)
    print('sales pages:', n)
