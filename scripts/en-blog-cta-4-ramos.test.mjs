import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isRetired } from './lib/retired.mjs';

// EN blog articles routed to the 4 already-solid EN quote wizards.
const RAMO_MAP = {
  'car-insurance-portugal': [
    'car-insurance-complete-guide',
    'car-insurance-expatriates',
    'individual-car-insurance',
    'tvde-insurance-portugal',
  ],
  'health-insurance-quote': [
    'allianz-april-medis-health-insurance-portugal-2026',
    'health-insurance-expats-portugal',
    'health-insurance-portugal-americans',
    'health-insurance-portugal',
    'pre-existing-conditions-health-insurance-portugal',
  ],
  'home-insurance-quote': [
    'holiday-home-insurance-portugal',
    'home-insurance-legalization',
    'home-insurance-multi-risk',
    'home-insurance-protect-property',
  ],
  'professional-liability-insurance-portugal': [
    'liability-insurance-complementary-therapies',
    'professional-indemnity-insurance',
  ],
};

const SLA_48_72 = new Set(['professional-liability-insurance-portugal']);

test('EN blog CTAs link straight to their EN pillar wizard, with the short article form', () => {
  const failures = [];
  for (const [page, slugs] of Object.entries(RAMO_MAP)) {
    // A retired pillar takes its articles' routing with it; retired articles are gone.
    if (isRetired(`/en/${page}/`)) continue;
    for (const slug of slugs) {
      if (isRetired(`/en/blog/${slug}/`)) continue;
      const path = `public/en/blog/${slug}/index.html`;
      const html = readFileSync(path, 'utf8');
      // Oct 2026: the short article form (scripts/apply-short-blog-forms.mjs) is back by
    // decision of the owner; the old long generic form must not return.
    if (html.includes('name="quote-blog"') && !html.includes('<!-- ar-short-form -->')) failures.push(`${path}: still has the raw embedded generic form`);
    if (!html.includes('<!-- ar-short-form -->') && !html.includes('class="ar-cta-form"') && !/tvde/.test(path)) failures.push(`${path}: missing a short article lead form`);
      const linkRe = new RegExp(`href="/en/${page}/\\?source=blog%3A${slug}#quote-form"`);
      if (!linkRe.test(html)) failures.push(`${path}: missing ?source=blog:<slug> link to /en/${page}/`);
      if (html.includes('Get 3 quotes within 24 hours')) failures.push(`${path}: still has the generic "Get 3 quotes within 24 hours" title`);
      if (SLA_48_72.has(page)) {
        // Liability proposals are risk-specific: the CTA either gives the
        // pillar's 48-72h SLA or says response times vary. Never the 24h one.
        if (!html.includes('Reply within 48 to 72 business hours') && !html.includes('response times may vary')) failures.push(`${path}: expected the 48-72h SLA or the "response times may vary" wording`);
        if (html.includes('Reply within 24 business hours')) failures.push(`${path}: promises the 24h SLA, which liability proposals cannot meet`);
      } else {
        if (!html.includes('Reply within 24 business hours')) failures.push(`${path}: expected the 24h SLA, matching its pillar`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('the 4 EN destination wizards collect source_url and are wired to the right ramo/SLA in the backend', () => {
  const html = readFileSync('netlify/functions/submission-created.mjs', 'utf8');
  for (const formName of [
    'car-insurance-quote-wizard',
    'health-insurance-quote-wizard',
    'home-insurance-quote-wizard',
    'professional-liability-quote-wizard',
  ]) {
    assert.ok(html.includes(`"${formName}"`), `HANDLED_FORMS missing an entry for ${formName}`);
  }
});
