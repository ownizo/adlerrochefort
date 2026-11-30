import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyWebhook } from './atlas.mjs';

test('verifyWebhook accepts v1 signatures, also during rotation', () => {
  const raw = '{"id":"evt_1"}';
  const sig = createHmac('sha256', 'wh').update(`1000.${raw}`).digest('hex');
  assert.equal(verifyWebhook(raw, '1000', `v1=${sig}`, 'wh', 1100), true);
  assert.equal(verifyWebhook(raw, '1000', `v1=deadbeef, v1=${sig}`, 'wh', 1100), true);
  assert.equal(verifyWebhook(raw, '1000', `v1=${sig}`, 'wh', 2000), false);
  assert.equal(verifyWebhook(raw + ' ', '1000', `v1=${sig}`, 'wh', 1100), false);
});
