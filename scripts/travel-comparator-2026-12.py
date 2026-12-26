#!/usr/bin/env python3
"""Travel insurance is one comparator page per language, with no guides around it and
no MCP tools (owner decision, 26 December 2026). This adds the footer link. Idempotent."""
import glob, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
L = {
 'pt': (r'<li>\s*<a href="/seguros/habitacao/">Seguro Habitação</a>\s*</li>', '/seguros/seguro-viagem/', 'Seguro de viagem: comparador'),
 'en': (r'<li>\s*<a href="/en/home-insurance-quote/">[^<]*</a>\s*</li>', '/en/travel-insurance/', 'Travel insurance comparison'),
 'es': (r'<li>\s*<a href="/es/seguro-hogar-alto-valor/">[^<]*</a>\s*</li>', '/es/seguro-de-viaje/', 'Seguro de viaje: comparador'),
 'de': (r'<li>\s*<a href="/de/hausversicherung-(?:portugal|spanien)/">Hausversicherung</a>\s*</li>', '/de/reiseversicherung/', 'Reiseversicherung vergleichen'),
 'nl': (r'<li>\s*<a href="[^"]*"[^>]*>Vraag een offerte aan</a>\s*</li>', '/nl/reisverzekering/', 'Reisverzekering vergelijken'),
}
n = {}
for p in glob.glob('public/**/index.html', recursive=True):
    l = p.split('/')[1]; l = l if l in L else 'pt'; t = open(p, encoding='utf-8').read(); i = t.rfind('<footer'); r, h, x = L[l]
    if i < 0 or f'<a href="{h}">{x}</a>' in t[i:]: continue
    f, k = re.subn(r, lambda m: m[0] + f'\n        <li><a href="{h}">{x}</a></li>', t[i:], count=1)
    n[l, k] = n.get((l, k), 0) + 1
    if k: open(p, 'w', encoding='utf-8').write(t[:i] + f)
print(n)
