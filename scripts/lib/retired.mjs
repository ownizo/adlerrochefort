// Retired pages, for tests.
//
// Same rule as scripts/enforce-retired.mjs (the Netlify build command): a page
// is retired when its path is the source of a 301 or 410 rule in
// public/_redirects, or a key in data/retired-pages.json. Retired pages are
// deleted from public/ on every build and never come back, so tests that list
// pages by hand skip them instead of failing on a missing file.
//
// isRetired() accepts a URL ("/blog/x/") or a file path
// ("public/blog/x/index.html").
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const norm = (p) =>
  '/' +
  p
    .replace(/^https?:\/\/[^/]+/, '')
    .replace(/^public\//, '')
    .replace(/index\.html$/, '')
    .replace(/\*$/, '')
    .replace(/^\/+|\/+$/g, '') +
  '/';

function load() {
  const out = new Set();
  for (const line of readFileSync(join(ROOT, 'public', '_redirects'), 'utf8').split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p.length >= 3 && p[0].startsWith('/') && /^(301|410)!?$/.test(p[2])) {
      const n = norm(p[0]);
      if (n !== '/') out.add(n);
    }
  }
  const file = join(ROOT, 'data', 'retired-pages.json');
  if (existsSync(file)) {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    for (const k of Object.keys(data.retired || {})) if (norm(k) !== '/') out.add(norm(k));
  }
  return out;
}

const RETIRED = load();

const PREFIXES = JSON.parse(readFileSync(join(ROOT, 'data', 'retired-pages.json'), 'utf8')).prefixes || [];

export const isRetired = (pathOrUrl) =>
  RETIRED.has(norm(pathOrUrl)) || PREFIXES.some((p) => norm(pathOrUrl).startsWith(p));
export const live = (list) => list.filter((p) => !isRetired(p));
