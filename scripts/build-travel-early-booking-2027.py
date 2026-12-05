#!/usr/bin/env python3
"""
Seasonal travel article — early booking for summer 2027 (5 December 2026).

  EN  /en/blog/early-booking-summer-2027-travel-insurance-villas-premium-trips/
  DE  /de/fruehbucher-sommer-2027-reiseversicherung-ferienvilla/

Copy in scripts/travel_blog_summer2027.py. Rendered with the functions of
scripts/build-travel-blog-articles.py (same templates and rules), with this
article's own publication date. Adds the EN entry to data/articles.json and
puts the article first in the guides block of /en/travel-insurance/ and
/de/reiseversicherung/.

Run: python3 scripts/build-travel-early-booking-2027.py
Then: node scripts/generate-blog.mjs && node scripts/generate-sitemap.mjs
      && python3 scripts/build-llms-full.py
"""
import importlib.util, json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
spec = importlib.util.spec_from_file_location('travel_builder', HERE / 'build-travel-blog-articles.py')
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
from travel_blog_summer2027 import EN, DE  # noqa: E402

PUBLISHED = '2026-12-05'
b.PUBLISHED = PUBLISHED
b.EN_CATEGORY[EN['slug']] = 'personal-family'

if __name__ == '__main__':
    p, entry = b.build_en(EN)
    t = p.read_text(encoding='utf-8').replace(
        f'<time datetime="{PUBLISHED}T09:00:00+00:00">November 2026</time>',
        f'<time datetime="{PUBLISHED}T09:00:00+00:00">December 2026</time>')
    p.write_text(t, encoding='utf-8')
    entry['dateLabel'] = 'December 2026'
    print('wrote', p.relative_to(b.ROOT))
    print('wrote', b.build_de(DE).relative_to(b.ROOT))

    dpath = b.ROOT / 'data/articles.json'
    d = json.loads(dpath.read_text(encoding='utf-8'))
    d['articles']['en'] = [x for x in d['articles']['en'] if x['slug'] != EN['slug']] + [entry]
    dpath.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('data/articles.json: EN entry', EN['slug'])

    b.GUIDES['en'][2].insert(0, (f'/en/blog/{EN["slug"]}/', EN['title']))
    b.GUIDES['de'][2].insert(0, (f'/de/{DE["slug"]}/', DE['title']))
    for lang in ('en', 'de'):
        print('guides block:', b.add_guides(lang).relative_to(b.ROOT))
