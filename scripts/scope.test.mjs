/** What the firm does not sell stays off the pages (owner decision, 26 December 2026):
 *  yachts, life and mortgage insurance, landlord or condominium policies as an offer,
 *  and links from a page to itself in the related lists. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const PUB = new URL('../public/', import.meta.url).pathname;
const pages = readdirSync(PUB, { recursive: true }).map(String).filter((p) => p.endsWith('index.html'));
const BANNED = [/\biates?\b/i, /\byachts?\b/i, /\byates?\b/i, /\bYachten\b/, /life and succession/i, /life insurance/i, /vida e sucess/i, /vida y sucesi/i, /Leben und Nachfolge/i, /Lebensversicherung/i, /seguro de vida(?!s)/i, /mortgage (?:protection|life)/i, /vida crédito/i, /landlord insurance/i, /organização de eventos/i];
test('no page offers yachts, life, mortgage or landlord insurance', () => {
  const bad = [];
  for (const p of pages) {
    const t = readFileSync(join(PUB, p), 'utf8').replace(/<style[\s\S]*?<\/style>/g, '');
    for (const r of BANNED) if (r.test(t)) bad.push(`${p}: ${t.match(r)[0]}`);
  }
  assert.deepEqual(bad, []);
});
test('related lists and cards never link to their own page', () => {
  const bad = [];
  for (const p of pages) {
    const url = '/' + p.replace(/index\.html$/, '');
    const t = readFileSync(join(PUB, p), 'utf8');
    for (const m of t.matchAll(/<a [^>]*class="[^"]*(?:related-card|text-link)[^"]*"[^>]*>/g)) if (m[0].includes(`href="${url}"`)) bad.push(p);
  }
  assert.deepEqual(bad, []);
});
