/**
 * HelloSafe Atlas — sales webhook verification (November 2026).
 *
 * The travel insurance pages now embed the official HelloSafe widget
 * (public/js/ar-travel-quote.js); the server-side quote API integration was
 * removed. Only the signature check for the sales webhook remains, used by
 * netlify/functions/travel-sales-webhook.mjs.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

/** Webhook: X-Atlas-Signature is "v1=" + hex HMAC of `${ts}.${rawBody}`; may carry two values during a rotation. */
export function verifyWebhook(rawBody, ts, header, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (!ts || !header || !secret || Math.abs(nowSec - Number(ts)) > 300) return false;
  const expected = createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
  return String(header).split(',').map((s) => s.trim().replace(/^v1=/, ''))
    .some((sig) => sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected)));
}
