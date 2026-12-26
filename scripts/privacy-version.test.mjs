/** The consent recorded with each request names the privacy policy version in force:
 *  the date in the code must be the date printed on the published policy. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (d, m, y) => `${y}-${String(m + 1).padStart(2, '0')}-${d.padStart(2, '0')}`;
test('consent is stamped with the date of the published privacy policy', () => {
  const pt = read('public/politica-de-privacidade/index.html').match(/Última atualização: (\d+) de (\S+) de (\d{4})/);
  const en = read('public/en/privacy-policy/index.html').match(/Last updated: (\d+) (\w+) (\d{4})/);
  const date = iso(pt[1], MONTHS.indexOf(pt[2]), pt[3]);
  assert.equal(iso(en[1], EN.indexOf(en[2]), en[3]), date);
  for (const f of ['mcp-requests', 'quote-requests-sync']) assert.equal(read(`netlify/functions/lib/${f}.mjs`).match(/PRIVACY_POLICY_VERSION = "([^"]+)"/)[1], date, f);
});
