/*
 * Adler & Rochefort — travel insurance comparison (HelloSafe widget, November 2026).
 * Replaces the previous quote tool built on the HelloSafe Atlas API.
 *
 * Each travel page carries <div id="ar-tq" data-lang data-residence data-intent>.
 * This script loads the official HelloSafe widget inside that element, preset
 * to the page's language, residence country and trip type. Comparison,
 * subscription and payment all happen inside the embedded widget, without
 * leaving the page. Sales are credited through the partner ref below and
 * reported by netlify/functions/travel-sales-webhook.mjs.
 */
(function () {
  'use strict';
  var root = document.getElementById('ar-tq');
  if (!root || root.getAttribute('data-hs-mounted')) return;
  root.setAttribute('data-hs-mounted', '1');

  var REF = 'cr6sfs7s-iipedwct';

  // Site language codes → languages the widget supports (others fall back to English).
  var LANG = { en: 'en', pt: 'pt', de: 'de', es: 'es', fr: 'fr', it: 'it', nl: 'nl', pl: 'pl', se: 'sv', dk: 'da' };
  // Trip types the widget accepts; close equivalents are mapped, the rest open on the default.
  var INTENT = {
    forTourism: 'forTourism', annual: 'annual', schengenArea: 'schengenArea', cancellation: 'cancellation',
    studyInternship: 'studyInternship', whv: 'whv', humanitarian: 'humanitarian',
    cruise: 'forTourism', groupTravel: 'forTourism'
  };

  var lang = LANG[root.getAttribute('data-lang') || 'en'] || 'en';
  var residence = (root.getAttribute('data-residence') || '').toUpperCase();
  var intent = INTENT[root.getAttribute('data-intent') || ''] || '';

  var s = document.createElement('script');
  s.src = 'https://atlas.hellosafe.com/widget.js';
  s.async = true;
  s.setAttribute('data-ref', REF);
  s.setAttribute('data-lang', lang);
  if (/^[A-Z]{2}$/.test(residence)) s.setAttribute('data-residence', residence);
  if (intent) s.setAttribute('data-intent', intent);
  s.setAttribute('data-bg', 'transparent');
  s.setAttribute('data-contact', 'off');
  s.setAttribute('data-height', '780');
  root.appendChild(s);

  // Widget events (quote_viewed, offer_clicked, sale_confirmed) → GA4 as hellosafe_<name>; a sale also as "purchase".
  window.addEventListener('message', function (event) {
    if (event.origin !== 'https://hellosafe.com') return;
    var msg = event.data;
    if (!msg || msg.type !== 'hellosafe:embed:event') return;
    var data = msg.data || {};
    // The site uses gtag.js (GA4), which reads gtag() calls rather than plain dataLayer objects.
    if (typeof window.gtag === 'function') window.gtag('event', 'hellosafe_' + msg.name, data);
    else { window.dataLayer = window.dataLayer || []; window.dataLayer.push(Object.assign({ event: 'hellosafe_' + msg.name }, data)); }
    // A confirmed sale also goes out as GA4's standard "purchase" event (key event, revenue).
    if (msg.name === 'sale_confirmed' && typeof window.gtag === 'function') {
      var value = Number(pick(data, ['amount', 'value', 'price', 'total', 'premium']));
      var currency = pick(data, ['currency', 'currencyCode', 'currency_code']);
      var orderId = pick(data, ['orderNumber', 'order_number', 'orderId', 'order_id', 'reference', 'saleId', 'sale_id', 'id']);
      var insurer = pick(data, ['insurer', 'insurerName', 'insurer_name', 'provider']);
      var item = { item_name: 'Travel insurance', item_category: intent || 'travel' };
      if (insurer) item.item_brand = String(insurer);
      var p = { items: [item] };
      if (orderId) p.transaction_id = String(orderId);
      if (isFinite(value)) p.value = value;
      if (currency) p.currency = String(currency).toUpperCase();
      window.gtag('event', 'purchase', p);
    }
  });

  function pick(d, keys) {
    for (var i = 0; i < keys.length; i++) {
      var v = d[keys[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return undefined;
  }
})();
