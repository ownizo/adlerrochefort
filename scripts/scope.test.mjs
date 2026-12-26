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
test('travel insurance is one comparator page per language, and fiscal representation is gone', () => {
  const hubs = ['seguros/seguro-viagem/', 'en/travel-insurance/', 'es/seguro-de-viaje/', 'de/reiseversicherung/', 'nl/reisverzekering/'];
  for (const h of hubs) assert.match(readFileSync(join(PUB, h, 'index.html'), 'utf8'), /id="tq"[\s\S]*ar-travel-quote\.js/, h);
  assert.deepEqual(pages.filter((p) => hubs.some((h) => p.startsWith(h) && p !== h + 'index.html')), []);
  assert.deepEqual(pages.filter((p) => /fiscal representation|representação fiscal/i.test(readFileSync(join(PUB, p), 'utf8'))), []);
});
test('pages use the words people search with, not industry labels', () => {
  const LABEL = /\bU?HNW\b|high[- ]net[- ]worth|\bluxury\b|\bluxo\b|\blujo\b|\bLuxus|\bluxe\b|high-value|(?:alto|elevado) valor|hochwertig|hoogwaardig|private[- ]client/i;
  const bad = [];
  for (const p of pages) {
    const t = readFileSync(join(PUB, p), 'utf8')
      .replace(/<style\b[\s\S]*?<\/style>|<script\b(?![^>]*ld\+json)[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '')
      .replace(/\b(?:href|src|srcset|class|id|for|name|value|action|imagesrcset|data-[\w-]+)="[^"]*"|https?:\/\/[^\s"<)]+/g, '');
    if (LABEL.test(t)) bad.push(`${p}: ${t.match(LABEL)[0]}`);
  }
  assert.deepEqual(bad, []);
});
