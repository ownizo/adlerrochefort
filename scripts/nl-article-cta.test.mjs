import test from 'node:test';
const stripQuick = (h) => h.replace(/<!-- ar-quick-contact -->[\s\S]*?<\/form>/g, ''); // Oct 2026 quick-contact blocks are additive, not the page's own form

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGES as ALL_PAGES } from './nl-cluster.data.mjs';
import { isRetired } from './lib/retired.mjs';

// Retired pages are deleted on every build and are not checked.
const PAGES = ALL_PAGES.filter((page) => !isRetired(page.url));

// NL articles do not collect. They link to the ramo wizard, or to the
// homepage short form when there is no pillar or the page crosses ramos.
// The generator skips any page with ctaRoutesTo; this test is what keeps
// a later run from being the only thing that would notice a regression.

const routed = PAGES.filter((page) => page.ctaRoutesTo);

test('every NL page that declares ctaRoutesTo publishes that link and no form', () => {
  // 13 when written; most NL articles have since been retired.
  assert.ok(routed.length > 0, 'expected at least one live NL article that declares ctaRoutesTo');
  const failures = [];
  for (const page of routed) {
    const path = `public${page.url}index.html`;
    const html = stripQuick(readFileSync(path, 'utf8'));
    if (/<form\b/.test(html)) failures.push(`${page.url}: still has a <form>`);
    if (html.includes('nl-offerte-aanvraag')) failures.push(`${page.url}: still names the generic form`);
    if (!html.includes(page.ctaRoutesTo)) failures.push(`${page.url}: missing ${page.ctaRoutesTo}`);
    // The fixed 24h SLA gave way site-wide to "response times vary" wording.
    if (!html.includes('24 uur') && !html.includes('reactietijden variëren')) failures.push(`${page.url}: CTA must state the response time (24 uur or reactietijden variëren)`);
    if (/3 offertes|drie offertes/i.test(html)) failures.push(`${page.url}: promises a quote count`);
  }
  assert.deepEqual(failures, []);
});

test('no published Dutch page still collects nl-offerte-aanvraag', () => {
  const leftovers = [];
  for (const page of PAGES) {
    const html = readFileSync(`public${page.url}index.html`, 'utf8');
    if (html.includes('name="nl-offerte-aanvraag"') || html.includes('value="nl-offerte-aanvraag"')) {
      leftovers.push(page.url);
    }
  }
  assert.deepEqual(leftovers, []);
});
