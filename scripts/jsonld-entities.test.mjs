import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// JSON-LD is JSON, not HTML: an "&amp;" inside it reaches Google literally
// ("D&amp;O", "Adler &amp; Rochefort" in rich results). Titles copied from
// the HTML must be unescaped before they go into structured data.

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (name.endsWith('.html')) acc.push(p);
  }
  return acc;
}

test('no page carries an HTML entity like &amp; inside its JSON-LD', () => {
  const failures = [];
  for (const file of walk('public')) {
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      if (/&(amp|quot|lt|gt|#39);/.test(m[1])) { failures.push(file); break; }
    }
  }
  assert.deepEqual(failures, []);
});
