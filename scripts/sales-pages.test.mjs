import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { HANDLED_FORMS } from '../netlify/functions/submission-created.mjs';

const walk = (d) => readdirSync(d).flatMap((n) => (statSync(`${d}/${n}`).isDirectory() ? walk(`${d}/${n}`) : `${d}/${n}`));
const PAGES = walk('public').filter((f) => f.endsWith('index.html')).map((f) => ({ f, url: f.slice(6, -10), html: readFileSync(f, 'utf8') })).filter((p) => p.html.includes('<!-- ar-sales: '));
const plain = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').trim();

test('47 sales pages: one H1, one form the backend handles, consent required', () => {
  assert.equal(PAGES.length, 47);
  for (const { url, html } of PAGES) {
    assert.equal((html.match(/<h1\b/g) || []).length, 1, url);
    const forms = [...html.matchAll(/<form name="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(forms.length, 1, `${url}: ${forms}`);
    assert.ok(HANDLED_FORMS[forms[0]], `${url}: ${forms[0]} not handled`);
    assert.match(html, /<input type="checkbox" name="(?!confirmacao)[^"]+" value="[^"]+" required>/, `${url}: consent`);
    assert.ok(html.includes('id="ar-quick-contact-js"'), `${url}: form script`);
  }
});

test('sales pages: canonical, reciprocal hreflang and FAQ in step with JSON-LD', () => {
  for (const { url, html } of PAGES) {
    assert.ok(html.includes(`<link rel="canonical" href="https://adlerrochefort.com${url}">`), url);
    for (const [, href] of html.matchAll(/<link rel="alternate" hreflang="[^"]+" href="https:\/\/adlerrochefort\.com([^"]+)">/g)) {
      const other = PAGES.find((p) => p.url === href);
      assert.ok(other, `${url} -> ${href}`);
      assert.ok(other.html.includes(`href="https://adlerrochefort.com${url}">`), `${href} does not point back to ${url}`);
    }
    const graph = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])['@graph']);
    const faq = graph.find((n) => n['@type'] === 'FAQPage').mainEntity.map((q) => q.name);
    const seen = [...html.matchAll(/<summary>([\s\S]*?)<\/summary>/g)].map((m) => plain(m[1]));
    assert.deepEqual(seen, faq, url);
  }
});

test('sales pages: every internal link resolves', () => {
  for (const { url, html } of PAGES) {
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    for (const [, href] of main.matchAll(/href="(\/[^"#?]*)/g)) assert.ok(existsSync(`public${href}index.html`), `${url}: ${href}`);
  }
});
