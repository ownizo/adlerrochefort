/**
 * The renderer shared by the Polish, Swedish and Danish clusters.
 *
 * The brief was explicit that three parallel component sets must not be
 * created if the existing localisation architecture can carry the markets
 * cleanly. It can: this site's "components" are generator functions, and the
 * German cluster's generator (scripts/generate-de-cluster.mjs) was already the
 * right shape — one market homepage that IS the hub, plus its product and
 * guide pages, one stylesheet, one form. So rather than copying that file three
 * times, everything in it that is not German lives here, and everything that
 * is Polish, Swedish or Danish lives in a market descriptor:
 *
 *   scripts/pl-cluster.data.mjs  ->  scripts/pl-content/*.mjs
 *   scripts/se-cluster.data.mjs  ->  scripts/se-content/*.mjs
 *   scripts/dk-cluster.data.mjs  ->  scripts/dk-content/*.mjs
 *
 * A market descriptor is language codes, interface copy, footer, form identity
 * and eight page objects. Nothing structural. Adding a fourth market is a
 * descriptor, not a generator.
 *
 * Design is not re-invented here. Chrome classes come from the shared
 * public/css/ar-chrome.css, the language selector from public/css/ar-langsel.css,
 * and the body design system from public/css/ar-cluster.css — which is the same
 * design system the German cluster uses, not a new one.
 *
 * Entry point: scripts/generate-market-clusters.mjs.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LANGSEL_CSS_LINK,
  LANGSEL_SCRIPT_TAG,
  THEME_CSS_LINK,
  footerSelectorHtml,
  langSelectorHtml,
  selectorTargets,
  LANG_BY_KEY,
} from './lang-selector.mjs';
import { marketPairs, CLUSTER_X_DEFAULT } from './market-hreflang.mjs';
import { trustpilotBlock } from './trustpilot-reviews.mjs';
import { audienceBand, insurerPanel, nextBand } from './site-sections.mjs';
import { clusterMegaNav, NAV_SCRIPT } from './mega-nav.mjs';
import { livroLink, LIVRO_CSS, LIVRO_SCRIPT } from './livro.mjs';
import plQuoteFormStrings from '../../data/i18n/quote-form/pl.json' with { type: 'json' };
import svQuoteFormStrings from '../../data/i18n/quote-form/sv.json' with { type: 'json' };
import daQuoteFormStrings from '../../data/i18n/quote-form/da.json' with { type: 'json' };
import zhQuoteFormStrings from '../../data/i18n/quote-form/zh.json' with { type: 'json' };
import heQuoteFormStrings from '../../data/i18n/quote-form/he.json' with { type: 'json' };

/**
 * Especificação v2, Parte B — the quote-form i18n strings (labels, errors,
 * success text, nationality datalist), keyed by the JSON files' own
 * language code. A market's own `htmlLang` names which one applies —
 * derived with `.slice(0, 2)` because /zh/'s htmlLang is `zh-CN` — the same
 * lookup netlify/functions/submission-created.mjs and public/js/
 * ar-quote-form.js each do independently from their own `lang` value, so
 * all three sides agree without a shared constant to keep in sync.
 */
const QUOTE_FORM_STRINGS = {
  pl: plQuoteFormStrings,
  sv: svQuoteFormStrings,
  da: daQuoteFormStrings,
  zh: zhQuoteFormStrings,
  he: heQuoteFormStrings,
};
// A market registered later (Spanish, Italian) that opts a page into a wizard
// is read from data/i18n/quote-form/<lang>.json if that file exists, and falls
// back to English otherwise — a missing table must never break generation.
const wizardStrings = (market) => {
  const lang = market.htmlLang.slice(0, 2);
  if (QUOTE_FORM_STRINGS[lang]) return QUOTE_FORM_STRINGS[lang];
  const file = join(ROOT, 'data', 'i18n', 'quote-form', `${lang}.json`);
  return JSON.parse(readFileSync(existsSync(file) ? file : join(ROOT, 'data', 'i18n', 'quote-form', 'en.json'), 'utf8'));
};

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PUBLIC = join(ROOT, 'public');
const ORIGIN = 'https://adlerrochefort.com';

/** The Google Ads conversion the site already fires for a lead. Reused, not
 *  duplicated: the markets are distinguished by the parameters on the
 *  generate_lead event, so the conversion total stays comparable. */
const ADS_CONVERSION = 'AW-18361722533/HxH6CKqa1uEcEKXNxrNE';

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ─────────────── bidirectional text ─────────────── */

/**
 * Isolate a left-to-right run inside a right-to-left page.
 *
 * Every market except Hebrew is left-to-right, so this returns its argument
 * untouched for them and the four existing clusters regenerate byte-identical.
 * On a Hebrew page it wraps the run in <bdi>, which carries
 * `unicode-bidi: isolate` from the HTML rendering rules: the run is ordered
 * internally as left-to-right and treated as a single neutral object by the
 * text around it.
 *
 * It is used for the strings that are Latin in every language and so cannot be
 * localised away — the trading name, the mailbox, the phone number, the Lagos
 * address, the ASF registration. Those are exactly the strings that break
 * without it: "+351 928 226 570" has its digit groups reordered by the
 * algorithm because the spaces between them take the paragraph's direction,
 * and "Varandas de São João 4" loses its house number to the far side of the
 * line. Nothing is reversed by hand anywhere; the isolate marks the boundary
 * and the Unicode algorithm does the ordering, which is the only correct way
 * to do this.
 */
const iso = (market, s) => (market.dir === 'rtl' ? `<bdi>${s}</bdi>` : s);

/**
 * `dir="ltr"` for an input whose content is never Hebrew.
 *
 * Email addresses, phone numbers and URLs are typed left-to-right whatever the
 * surrounding form is. Without this, a visitor typing +972… into a
 * right-to-left input watches the caret and the digit groups jump around. The
 * label, the help text and the error message stay right-to-left — only the
 * value's own direction changes, which is what the reader expects.
 */
const ltrInput = (market) => (market.dir === 'rtl' ? ' dir="ltr"' : '');

/* ─────────────── organisation schema ─────────────── */

/**
 * The organisation node, identical to the one the rest of the site publishes.
 * Every value here is already on the site: the ASF registration number, the
 * Lagos address, the founding year, the three social profiles. Nothing was
 * added for these markets — no partnerships, no awards, no customer counts,
 * and in particular no `knowsLanguage` entry for Polish, Swedish, Danish,
 * Chinese or Hebrew, because the working language is English and claiming
 * otherwise in structured data would be the same false claim as claiming it in
 * prose. There is no Israeli branch node either: the agency's offices are in
 * Lisbon and Lagos, and the /il/ cluster being in Hebrew does not give it a second.
 */
const ORG_LD = {
  '@type': 'InsuranceAgency',
  '@id': `${ORIGIN}/#organization`,
  name: 'Adler & Rochefort',
  legalName: 'Ownizo, Unipessoal Lda.',
  alternateName: 'Ownizo, Unipessoal Lda.',
  telephone: '+351928226570',
  email: 'insurance@adlerrochefort.com',
  url: ORIGIN,
  logo: `${ORIGIN}/images/logo-adler-rochefort-2026.png`,
  foundingDate: '2014',
  knowsLanguage: ['en', 'pt'],
  areaServed: [
    { '@type': 'Country', name: 'Portugal' },
    { '@type': 'Country', name: 'Spain' },
  ],
  address: [
    {
      '@type': 'PostalAddress',
      streetAddress: 'Av. do Atlântico 16, Esc. 5.07',
      addressLocality: 'Lisboa',
      postalCode: '1990-019',
      addressCountry: 'PT',
    },
  ],
  sameAs: [
    'https://www.facebook.com/adlerrochefort',
    'https://www.instagram.com/adlerrochefort/',
    'https://www.linkedin.com/company/adler-rochefort', 'https://x.com/adlerrochefort',
  ],
  identifier: { '@type': 'PropertyValue', name: 'ASF registration', value: '425591790/3' },
};

/* ─────────────── head ─────────────── */

/**
 * hreflang. The set comes from scripts/lib/market-hreflang.mjs, the same module
 * scripts/hreflang.mjs reads, so the block written here is the block the
 * post-processor would write. Pages with no counterpart emit nothing beyond the
 * canonical, which is the rule the rest of the corpus follows.
 */
function hreflangTags(market, page) {
  const pairs = marketPairs(page.url);
  if (!pairs || !Object.keys(pairs).length) return '';
  const out = [];
  for (const [key, path] of Object.entries(pairs)) {
    out.push(`  <link rel="alternate" hreflang="${LANG_BY_KEY[key].hreflang}" href="${ORIGIN}${path}">`);
  }
  out.push(`  <link rel="alternate" hreflang="${market.hreflang}" href="${ORIGIN}${page.url}">`);
  if (page.isHub) out.push(`  <link rel="alternate" hreflang="x-default" href="${ORIGIN}/">`);
  else if (CLUSTER_X_DEFAULT[page.cluster]) out.push(`  <link rel="alternate" hreflang="x-default" href="${ORIGIN}${CLUSTER_X_DEFAULT[page.cluster]}">`);
  return out.join('\n') + '\n';
}

function jsonLd(market, page) {
  const breadcrumb = page.breadcrumb?.length
    ? {
        '@type': 'BreadcrumbList',
        itemListElement: page.breadcrumb.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.name,
          item: `${ORIGIN}${c.url || page.url}`,
        })),
      }
    : null;

  // FAQPage only where the page genuinely answers questions a visitor asked —
  // every page in these clusters carries a real FAQ block, so the markup
  // describes what is on the page rather than decorating it.
  const faq = page.faq?.length
    ? {
        '@type': 'FAQPage',
        mainEntity: page.faq.map((q) => ({
          '@type': 'Question',
          name: q.q,
          acceptedAnswer: { '@type': 'Answer', text: q.a.replace(/<[^>]+>/g, '') },
        })),
      }
    : null;

  const webpage = {
    '@type': page.schemaType || 'WebPage',
    headline: page.h1.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    name: page.title,
    description: page.description,
    inLanguage: market.inLanguage,
    datePublished: page.published,
    dateModified: page.modified || page.published,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${ORIGIN}${page.url}` },
    image: `${ORIGIN}${market.ogImage || "/images/og-adlerrochefort-en.png"}`,
    publisher: { '@id': `${ORIGIN}/#organization` },
  };
  if (page.schemaType === 'Article') {
    webpage.author = {
      '@type': 'Person',
      name: 'Hugo Gonçalves',
      jobTitle: 'Agente de seguros (ASF 425591790/3)',
      worksFor: { '@id': `${ORIGIN}/#organization` },
    };
  }

  // A market whose service genuinely runs in its own language (Spanish) says
  // so via `knowsLanguage` on its descriptor; every other market keeps the
  // organisation node exactly as the rest of the site publishes it.
  const org = market.knowsLanguage ? { ...ORG_LD, knowsLanguage: market.knowsLanguage } : ORG_LD;
  const graph = [org, breadcrumb, faq, webpage].filter(Boolean);
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

/* ─────────────── chrome ─────────────── */

/**
 * One routing helper for every instance of the selector on the page.
 *
 * The header, the mobile drawer and the footer all resolve their nine targets
 * through this function, so a language that has a counterpart for this page
 * links to it from all three and a language that does not falls back to its
 * home page in all three. Giving the footer its own routing would be a second
 * answer to the same question, and the two would eventually disagree.
 */
function langTargets(market, page) {
  return selectorTargets({
    pageLang: market.key,
    pageUrl: page.url,
    pairs: marketPairs(page.url) || {},
  });
}

function langSelector(market, page, { mobile = false, variant = '', id = '', indent = '      ' } = {}) {
  return langSelectorHtml({
    pageLang: market.key,
    targets: langTargets(market, page),
    mobile,
    variant,
    id,
    indent,
  });
}

function breadcrumbHtml(market, page) {
  const trail = page.breadcrumb;
  // No visible trail on the hub (it would be a lone "Home" strip under the
  // header, which the EN/DE homepages don't have); the BreadcrumbList JSON-LD
  // is still emitted.
  if (!trail || trail.length < 2 || page.isHub) return '';
  const items = trail
    .map((c, i) =>
      i === trail.length - 1
        ? `<li><span aria-current="page">${c.name}</span></li>`
        : `<li><a href="${esc(c.url)}">${c.name}</a></li>`
    )
    .join('\n      ');
  return `<nav class="breadcrumb" aria-label="${esc(market.ui.breadcrumbAria)}">
    <ol>
      ${items}
    </ol>
  </nav>`;
}

/**
 * The working-language disclosure, on every page of every cluster.
 *
 * This is the block that keeps the rest of the cluster honest. The pages are
 * written in Polish, Swedish and Danish because that is the language the
 * question is asked in; the service runs in English, in writing, and a claim
 * hearing is the wrong moment to discover that. /nl/ and /de/ both carry the
 * same disclosure, so this is the site's existing convention rather than a new
 * hedge invented for these markets.
 */
function langPolicyHtml(market) {
  const paras = market.langPolicy.body.map((p) => `      <p>${p}</p>`).join('\n');
  return `<div class="lang-policy-band">
  <aside class="lang-policy" aria-labelledby="${market.ui.langPolicyId}">
    <h2 id="${market.ui.langPolicyId}">${market.langPolicy.heading}</h2>
${paras}
  </aside>
</div>`;
}

function faqHtml(market, page) {
  if (!page.faq?.length) return '';
  const items = page.faq
    .map(
      (q) => `      <div class="faq-item">
        <h3>${q.q}</h3>
        <div class="faq-answer">${q.a}</div>
      </div>`
    )
    .join('\n');
  return `<section class="section" aria-labelledby="faq-title" id="${market.ui.faqId}">
  <div class="container narrow">
    <span class="eyebrow">${market.ui.faqEyebrow}</span>
    <h2 id="faq-title">${page.faqTitle || market.ui.faqTitle}</h2>
    <div class="faq-list">
${items}
    </div>
  </div>
</section>`;
}

/* ─────────────── the quote form ─────────────── */

function branchGroupsHtml(market) {
  return market.branches
    .map((b) => {
      const fields = b.fields
        .map(
          (f) => `          <div class="field">
            <label for="f-${f.id}">${f.label}</label>
            <input type="${f.type || 'text'}" id="f-${f.id}" name="${f.id}" placeholder="${esc(f.placeholder)}" disabled>
          </div>`
        )
        .join('\n');
      return `        <div class="form-branch-fields" data-branch="${esc(b.value)}" hidden>
          <span class="form-branch-legend">${b.legend}</span>
${fields}
        </div>`;
    })
    .join('\n');
}

function selectOptions(options, selected) {
  return options
    .map(
      (o) =>
        `          <option value="${esc(o.v)}"${o.v === selected ? ' selected' : ''}>${esc(o.l)}</option>`
    )
    .join('\n');
}

/**
 * The lead form.
 *
 * Same architecture as every other form on the site — a plain Netlify Forms
 * POST with a honeypot, progressively enhanced with per-field validation and
 * AJAX — so nothing competing is introduced and existing processing is
 * untouched. What is new is attribution: `market`, `language`, `landing_page`,
 * `product_interest`, `source` and `source_url` travel with every submission,
 * which is what lets a Swedish car-insurance lead be told apart from a Danish
 * household one without a second analytics stack.
 *
 * The `insurance_type` values are market-tagged ("SE · Motor") because
 * netlify/functions/submission-created.mjs builds the notification subject from
 * that field. The visible option labels are in the visitor's language; the
 * value is the inbox's. The Spain cluster already uses this convention.
 */
/**
 * The optional company field, present only on the short form.
 *
 * Deliberately optional and deliberately last of the identifying fields,
 * matching the "analise-gratuita" (PT), "free-analysis" (EN) and
 * "de-angebot-anfrage" (DE) short forms this shape is taken from — a
 * private individual must never be made to answer it, and a business lead
 * is worth far more when it says so up front.
 */
function companyFieldHtml(f) {
  return `
      <div class="field">
        <label for="f-company">${f.company}</label>
        <input type="text" id="f-company" name="company" autocomplete="organization" placeholder="${esc(f.companyPh)}">
      </div>`;
}

function formHtml(market, page) {
  const ui = market.ui;
  const f = ui.f;
  const selected = page.formBranch;

  return `<section class="section form-section" aria-labelledby="lead-title" id="${ui.formId}">
  <div class="form-shell">
    <h2 id="lead-title">${page.formHeading || ui.formTitle}</h2>
    <p class="form-intro">${page.formIntro}</p>
    <p class="form-lang-note">${ui.formLangNote}</p>

    <form
      class="lead-form"
      id="leadForm"
      name="${market.formName}"
      method="POST"
      data-netlify="true"
      netlify-honeypot="bot-field"
      action="/${market.key}/#${ui.formId}"
      novalidate>

      <input type="hidden" name="form-name" value="${market.formName}"><input type="hidden" name="utm_source" value=""><input type="hidden" name="utm_medium" value=""><input type="hidden" name="utm_campaign" value=""><input type="hidden" name="utm_content" value=""><input type="hidden" name="utm_term" value="">
      <input type="hidden" name="source" value="${esc(page.slug || market.key)}">
      <input type="hidden" name="source_url" value="">
      <input type="hidden" name="landing_page" value="">
      <input type="hidden" name="subject" value="${esc(market.subjectPrefix)}${esc(page.formSubject)}">
      <input type="hidden" name="language" value="${market.languageValue}">
      <input type="hidden" name="market" value="${market.marketValue}">
      <input type="hidden" name="product_interest" value="${esc(selected || '')}">
      <p class="visually-hidden"><label>${esc(ui.honeypot)} <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>

      <div class="field">
        <label for="f-name">${f.name} <span class="req" aria-hidden="true">*</span></label>
        <input type="text" id="f-name" name="name" autocomplete="name"
               required aria-required="true" aria-describedby="err-name">
        <span class="field-error" id="err-name" aria-live="polite"></span>
      </div>

      <div class="field">
        <label for="f-email">${f.email} <span class="req" aria-hidden="true">*</span></label>
        <input type="email" id="f-email" name="email" autocomplete="email" inputmode="email"${ltrInput(market)}
               required aria-required="true" aria-describedby="err-email">
        <span class="field-error" id="err-email" aria-live="polite"></span>
      </div>

      <div class="field">
        <label for="f-phone">${f.phone}</label>
        <p class="field-help" id="help-phone">${f.phoneHelp}</p>
        <input type="tel" id="f-phone" name="phone" autocomplete="tel" inputmode="tel"${ltrInput(market)}
               pattern="[0-9+ ()-]{6,}" aria-describedby="help-phone err-phone">
        <span class="field-error" id="err-phone" aria-live="polite"></span>
      </div>

${market.shortForm ? companyFieldHtml(f) : `
      <div class="field">
        <label for="f-localidade">${f.localidade}</label>
        <input type="text" id="f-localidade" name="localidade" placeholder="${esc(f.localidadePh)}">
      </div>

      <div class="field">
        <label for="f-country">${f.country}</label>
        <input type="text" id="f-country" name="country" autocomplete="country-name" placeholder="${esc(f.countryPh)}">
      </div>

      <div class="field">
        <label for="f-residence">${f.residence}</label>
        <select id="f-residence" name="residence_status">
          <option value="" selected>${esc(f.selectPlaceholder)}</option>
${selectOptions(f.residenceOptions)}
        </select>
      </div>`}

      <div class="field">
        <label for="f-type">${f.type} <span class="req" aria-hidden="true">*</span></label>
        <select id="f-type" name="insurance_type"${market.shortForm ? '' : ' data-branch-select'} required aria-required="true" aria-describedby="err-type">
          <option value="" disabled${selected ? '' : ' selected'}>${esc(f.selectPlaceholder)}</option>
${selectOptions(
  market.branches.map((b) => ({ v: b.value, l: b.label })).concat([{ v: market.otherValue, l: f.typeOther }]),
  selected
)}
        </select>
        <span class="field-error" id="err-type" aria-live="polite"></span>
      </div>

${market.shortForm ? '' : `${branchGroupsHtml(market)}\n`}

${market.shortForm ? '' : `
      <div class="field">
        <label for="f-start">${f.startDate}</label>
        <input type="text" id="f-start" name="start_date" placeholder="${esc(f.startDatePh)}">
      </div>

      <div class="field">
        <label for="f-preflang">${f.prefLang}</label>
        <select id="f-preflang" name="preferred_language">
${selectOptions(f.prefLangOptions)}
        </select>
      </div>`}

      <div class="field">
        <label for="f-message">${f.message}</label>
        <textarea id="f-message" name="message" rows="6"
                  placeholder="${esc(page.formPlaceholder || f.messagePh)}"></textarea>
      </div>

      <div class="field consent-block">
        <div class="consent">
          <input type="checkbox" id="f-consent" name="consent" value="${esc(market.consentValue)}"
                 required aria-required="true" aria-describedby="err-consent">
          <label for="f-consent">${f.consent}</label>
        </div>
        <span class="field-error" id="err-consent" aria-live="polite"></span>
      </div>

      <button type="submit" class="form-submit" id="leadSubmit">${page.formCta || ui.formSubmit}</button>
      <p class="form-footnote">${ui.formFootnote}</p>
    </form>
    <div class="form-success" id="leadSuccess">
      <div class="tick">&#10003;</div>
      <h3>${ui.successHeading}</h3>
      <p>${ui.successBody}</p>
    </div>
  </div>
</section>`;
}

function nationalityDatalist(countries) {
  return Object.entries(countries)
    .map(([code, name]) => `<option value="${esc(name)}" data-code="${code}"></option>`)
    .join('');
}

/**
 * Especificação v2, Parte B — the dedicated wizard form for a page that
 * opts in via `page.wizard`. Same three-step shape as every other
 * converted ramo (DE, NL): a shared transversal block (Passo 1), the
 * ramo's own fields (Passo 2, supplied by the page as raw HTML — same
 * "page owns its own content" contract `page.sections` already has, not a
 * new one), and confirmation (Passo 3). `formHtml` above is untouched and
 * still serves every page without a `wizard` config (hub, moving, buying
 * a property, the guide) — the shared de-angebot-anfrage/nl-offerte-
 * aanvraag-style branch-select form those keep for now.
 *
 * Field names are the same language-neutral set used by every converted
 * ramo across DE/NL (nome/nif/data_nascimento/morada/localidade/
 * codigo_postal/telefone/email/nacionalidade_nome+nacionalidade/
 * residente_fiscal/data_inicio/rgpd) — this is what lets netlify/functions/
 * submission-created.mjs's renderAllFields/QUOTE_LABELS_* stay generic
 * across every language rather than branching per market.
 *
 * `w.microNote` is trusted markup, same contract as `page.sections` and
 * `w.fieldsHtml` above — every market's copy embeds a real
 * `<a href="/en/privacy-policy">` link (IL's also wraps GDPR in `<bdi>`).
 * Bug fixed here (Especificação v2, Parte C): this was passed through
 * `esc()`, which escaped that link to literal visible text on every
 * PL/SE/DK/ZH wizard page already shipped — found live on the IL page
 * while doing this part's RTL verification pass. DE/NL's own hand-built
 * equivalent never goes through `esc()` and so never had the bug.
 */
function wizardFormHtml(market, page) {
  const w = page.wizard;
  const t = wizardStrings(market);
  const c = t.common;
  const ui = market.ui;
  const idp = w.idPrefix;
  // Especificação v2, Parte C — arrow glyphs are literal characters, not
  // text the Unicode bidi algorithm reorders, so `dir="rtl"` alone does not
  // flip them. "Forward" points left and "back" points right when the
  // reading direction itself is right-to-left — swapped here rather than
  // left for the algorithm to get wrong silently.
  const fwdArrow = market.dir === 'rtl' ? '←' : '→';
  const backArrow = market.dir === 'rtl' ? '→' : '←';
  const steps = [c.wizard.passo_1, w.stepLabel2, c.wizard.passo_3];
  const stepCount = steps.length;

  const progressItems = steps
    .map(
      (label, i) =>
        `<li class="wizard-progress-item" data-wizard-progress-item><div class="wizard-progress-item-bar"></div><span class="wizard-progress-item-label">${i + 1}. ${esc(label)}</span></li>`
    )
    .join('\n        ');

  return `<section class="section form-section" aria-labelledby="${ui.formId}-title" id="${ui.formId}">
  <div class="form-shell lp-form-card">
    <h2 id="${ui.formId}-title">${esc(w.heading)}</h2>
    <p class="form-intro">${esc(w.intro)}</p>

    <form name="${w.formName}" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-quote-form data-wizard action="/${market.key}/#${ui.formId}">
      <input type="hidden" name="form-name" value="${w.formName}"><input type="hidden" name="utm_source" value=""><input type="hidden" name="utm_medium" value=""><input type="hidden" name="utm_campaign" value=""><input type="hidden" name="utm_content" value=""><input type="hidden" name="utm_term" value="">
      <input type="hidden" name="ramo" value="${esc(w.ramo)}">
      <input type="hidden" name="source_url" id="${idp}-source" value="">
      <input type="hidden" name="dados_dinamicos" value="">
      <p class="contact-form-honeypot"><label>${esc(ui.honeypot)} <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>

      <ol class="wizard-progress" data-wizard-progress aria-valuemin="1" aria-valuemax="${stepCount}" aria-valuenow="1">
        ${progressItems}
      </ol>

      <div data-wizard-step>
        <div class="contact-form-field"><label for="${idp}-nome">${esc(c.fields.nome_completo)} *</label><input type="text" id="${idp}-nome" name="nome" autocomplete="name" required></div>
        <div class="contact-form-field"><label for="${idp}-nif">${esc(c.fields.nif)} *</label><input type="text" id="${idp}-nif" name="nif" placeholder="NIF / NIE" required${ltrInput(market)}></div>
        <div class="contact-form-field"><label for="${idp}-nascimento">${esc(c.fields.data_nascimento)} *</label><input type="date" id="${idp}-nascimento" name="data_nascimento" data-validate="${w.adultBirthDate ? 'birth-date-adult' : 'birth-date'}" required></div>
        <div class="contact-form-field"><label for="${idp}-morada">${esc(c.fields.morada)} *</label><input type="text" id="${idp}-morada" name="morada" autocomplete="street-address" required></div>
        <div class="contact-form-field"><label for="${idp}-localidade">${esc(c.fields.localidade)} *</label><input type="text" id="${idp}-localidade" name="localidade" autocomplete="address-level2" required></div>
        <div class="contact-form-field"><label for="${idp}-cp">${esc(c.fields.codigo_postal)} *</label><input type="text" id="${idp}-cp" name="codigo_postal" autocomplete="postal-code" required${ltrInput(market)}></div>
        <div class="contact-form-field"><label for="${idp}-telefone">${esc(c.fields.telefone)} *</label><input type="tel" id="${idp}-telefone" name="telefone" autocomplete="tel" required${ltrInput(market)}></div>
        <div class="contact-form-field"><label for="${idp}-email">${esc(c.fields.email)} *</label><input type="email" id="${idp}-email" name="email" autocomplete="email" required${ltrInput(market)}></div>
        <div class="contact-form-field">
          <label for="${idp}-nacionalidade">${esc(c.fields.nacionalidade)} *</label>
          <input type="text" id="${idp}-nacionalidade" name="nacionalidade_nome" list="nationality-list" data-code-target="${idp}-nacionalidade-code" autocomplete="off" required>
          <input type="hidden" name="nacionalidade" id="${idp}-nacionalidade-code">
        </div>
        <div class="contact-form-field">
          <label for="${idp}-residente-fiscal">${esc(c.fields.residente_fiscal)} *</label>
          <select id="${idp}-residente-fiscal" name="residente_fiscal" data-required-copy="residenteFiscal" required>
            <option value="">${esc(ui.f.selectPlaceholder)}</option>
            <option value="sim">${esc(c.fields.residente_fiscal_sim)}</option>
            <option value="nao">${esc(c.fields.residente_fiscal_nao)}</option>
          </select>
        </div>
        <p class="wizard-helper" id="${idp}-residente-fiscal-info" hidden>${esc(c.helpers.residente_fiscal_nao_info)}</p>
        <div class="wizard-nav"><button type="button" class="wizard-nav-next" data-wizard-next>${esc(c.wizard.seguinte)} ${fwdArrow}</button></div>
      </div>

      <div data-wizard-step hidden>
${w.fieldsHtml}
        <div class="wizard-nav"><button type="button" class="wizard-nav-back" data-wizard-back>${backArrow} ${esc(c.wizard.anterior)}</button><button type="button" class="wizard-nav-next" data-wizard-next>${esc(c.wizard.seguinte)} ${fwdArrow}</button></div>
      </div>

      <div data-wizard-step hidden>
        <div class="contact-form-field"><label for="${idp}-inicio">${esc(c.fields.data_inicio)} *</label><input type="date" id="${idp}-inicio" name="data_inicio" data-validate="start-date" required></div>
        <div class="contact-form-field">
          <label class="contact-form-checkbox" for="${idp}-rgpd"><input type="checkbox" id="${idp}-rgpd" name="rgpd" value="sim" data-required-copy="rgpd" required> ${esc(c.fields.rgpd_consentimento)} *</label>
        </div>
        <div class="wizard-nav"><button type="button" class="wizard-nav-back" data-wizard-back>${backArrow} ${esc(c.wizard.anterior)}</button><button type="submit" class="contact-form-submit">${esc(w.submitLabel || ui.formSubmit)} ${fwdArrow}</button></div>
      </div>

      <p class="lp-form-micro">${w.microNote}</p>
    </form>
    <div class="contact-form-success" id="${idp}Success">
      <div class="contact-form-success-icon"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg></div>
      <h3>${esc(c.success.titulo)}</h3>
      <p>${esc(c.success.corpo)}</p>
    </div>
    <datalist id="nationality-list">${nationalityDatalist(t.countries)}</datalist>
  </div>
</section>`;
}


/**
 * Parte C bug fix: `extra` (quote-health-persons.js, quote-field-toggle.js)
 * used to load BEFORE quote-wizard.js here — backwards from the order
 * every hand-built page (PT's /seguros/saude/, EN, DE, NL) already uses.
 * `defer` scripts run in document order before DOMContentLoaded, at which
 * point document.readyState is 'interactive', not 'loading' — so
 * quote-health-persons.js's own `if (document.readyState === 'loading') …
 * else init()` took the `else` branch and called init() synchronously,
 * before quote-wizard.js (running after it) had created
 * window.QuoteWizard.instances[0]. Its own `if (!wizard) return;` guard
 * then silently no-opped: no first person block ever got added, and the
 * "+ add person" button's click listener never got attached either — the
 * Saúde wizard's step 2 was an empty, non-functional dead end on every
 * PL/SE/DK/ZH Health page already shipped. Found live, by hand, verifying
 * IL's own Saúde page — the wizard-required-fields-test.mjs jsdom harness
 * never caught it because its own `scripts` array happens to list
 * quote-wizard.js before quote-health-persons.js, the reverse of what was
 * actually shipped, which accidentally worked and masked the bug.
 * quote-field-toggle.js has no window.QuoteWizard dependency, so moving
 * quote-wizard.js first is safe for it too.
 */
function wizardScript(page) {
  const extra = (page.wizard.scripts || []).map((s) => `<script defer src="/js/${s}"></script>`).join('\n');
  return `<script defer src="/js/lead-branch-fields.js"></script>
<script defer src="/js/quote-validators.js"></script>
<script defer src="/js/ar-quote-form.js"></script>
<script defer src="/js/quote-nationality.js"></script>
<script defer src="/js/quote-wizard.js"></script>${extra ? '\n' + extra : ''}`;
}

/* ─────────────── client script ─────────────── */

function formScript(market) {
  const v = market.ui.v;
  return `<script>
  /*
   * Validation and attribution for the ${market.name} lead form. The form works
   * without JavaScript — this replaces the browser's generic bubbles with
   * messages in the visitor's language next to the field that caused them, and
   * stamps the two attribution fields the rest of the site already uses
   * (source_url, landing_page; see /js/ar-analytics-tracker.js). No second
   * analytics stack, no extra conversion: one generate_lead event carrying the
   * market and language, plus the site's existing lead conversion.
   */
  (function () {
    "use strict";
    var form = document.getElementById("leadForm");
    if (!form) return;

    var submitBtn = document.getElementById("leadSubmit");
    var EMAIL_RE = /^[^\\s@]+@[^\\s@]+\\.[a-z]{2,}$/i;
    var PHONE_RE = /^[+]?[0-9 ()-]{6,}$/;

    var RULES = [
      { id: "f-name", error: "err-name", validate: function (value) {
          if (!value) return ${JSON.stringify(v.name)};
          if (value.length < 2) return ${JSON.stringify(v.nameShort)};
          return null; } },
      { id: "f-email", error: "err-email", validate: function (value) {
          if (!value) return ${JSON.stringify(v.email)};
          if (!EMAIL_RE.test(value)) return ${JSON.stringify(v.emailBad)};
          return null; } },
      { id: "f-phone", error: "err-phone", validate: function (value) {
          if (!value) return null; // optional since Oct 2026 — asked for later by email
          if (!PHONE_RE.test(value)) return ${JSON.stringify(v.phoneBad)};
          return null; } },
      { id: "f-type", error: "err-type", validate: function (value) {
          if (!value) return ${JSON.stringify(v.type)};
          return null; } },
      { id: "f-consent", error: "err-consent", checkbox: true, validate: function (checked) {
          if (!checked) return ${JSON.stringify(v.consent)};
          return null; } }
    ];

    function valueOf(rule, field) {
      return rule.checkbox ? field.checked : String(field.value || "").trim();
    }

    function setError(rule, message) {
      var field = document.getElementById(rule.id);
      var box = document.getElementById(rule.error);
      if (!field || !box) return;
      if (message) {
        box.textContent = message;
        box.classList.add("show");
        field.setAttribute("aria-invalid", "true");
      } else {
        box.textContent = "";
        box.classList.remove("show");
        field.removeAttribute("aria-invalid");
      }
    }

    function check(rule) {
      var field = document.getElementById(rule.id);
      if (!field) return true;
      var message = rule.validate(valueOf(rule, field));
      setError(rule, message);
      return !message;
    }

    RULES.forEach(function (rule) {
      var field = document.getElementById(rule.id);
      if (!field) return;
      var revalidate = function () {
        if (field.getAttribute("aria-invalid") === "true") check(rule);
      };
      field.addEventListener("input", revalidate);
      field.addEventListener("change", revalidate);
      field.addEventListener("blur", function () {
        if (valueOf(rule, field)) check(rule);
      });
    });

    var typeSelect = document.getElementById("f-type");
    var productField = form.querySelector('input[name="product_interest"]');
    if (typeSelect && productField) {
      typeSelect.addEventListener("change", function () {
        productField.value = typeSelect.value;
      });
    }

    function stampAttribution() {
      var source = form.querySelector('input[name="source_url"]');
      if (source && !source.value) source.value = window.location.href;
      var landing = form.querySelector('input[name="landing_page"]');
      if (landing && !landing.value) {
        var stored = null;
        try { stored = window.sessionStorage.getItem("ar_landing_page"); } catch (err) {}
        landing.value = stored || window.location.href;
      }
    }
    stampAttribution();

    form.addEventListener("submit", function (event) {
      var firstInvalid = null;
      RULES.forEach(function (rule) {
        if (!check(rule) && !firstInvalid) firstInvalid = document.getElementById(rule.id);
      });
      if (firstInvalid) {
        event.preventDefault();
        firstInvalid.focus();
        return;
      }
      event.preventDefault();
      var originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = ${JSON.stringify(market.ui.formSending)};
      var data = new URLSearchParams(new FormData(form)).toString();
      fetch("/${market.key}/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: data,
      }).then(function (response) { if (!response.ok) throw new Error("HTTP " + response.status);
        form.style.display = "none";
        var success = document.getElementById("leadSuccess");
        if (success) success.classList.add("show");
        if (window.gtag) {
          window.gtag("event", "generate_lead", {
            form_name: ${JSON.stringify(market.gtagName)},
            market: ${JSON.stringify(market.marketValue)},
            language: ${JSON.stringify(market.languageValue)},
            insurance_product: productField ? productField.value : "",
            landing_page: form.querySelector('input[name="landing_page"]').value
          });
          window.gtag("event", "conversion", { send_to: "${ADS_CONVERSION}", value: 1.0, currency: "EUR" });
        }
      }).catch(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
        alert(${JSON.stringify(market.ui.submitError)});
      });
    });
  })();
</script>`;
}

function cookieBanner(market) {
  const c = market.ui.cookie;
  return `<div class="cookie-banner" id="cookieBanner">
  <div class="cookie-banner-content">
    <div class="cookie-banner-text">
      <strong>${c.title}</strong>
      <p>${c.body}</p>
    </div>
    <div class="cookie-banner-actions">
      <button class="cookie-btn cookie-btn-reject" onclick="respondCookies(false)">${c.reject}</button>
      <button class="cookie-btn cookie-btn-accept" onclick="respondCookies(true)">${c.accept}</button>
    </div>
  </div>
</div>
<script>
  (function () {
    var b = document.getElementById('cookieBanner');
    if (b && !localStorage.getItem('cookie_consent')) b.classList.add('show');
  })();
  function respondCookies(accepted) {
    localStorage.setItem('cookie_consent', accepted ? 'accepted' : 'rejected'); if (typeof gtag === 'function') { var arV = accepted ? 'granted' : 'denied'; gtag('consent', 'update', {ad_storage: arV, ad_user_data: arV, ad_personalization: arV, analytics_storage: arV}); }
    document.getElementById('cookieBanner').classList.remove('show');
  }
</script>`;
}

/* ─────────────── footer ─────────────── */

const SOCIAL_SVGS = `<div class="footer-social">
            <a href="https://www.facebook.com/adlerrochefort" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M24 12.073c0-6.627-5.373-12-12-12S0 5.446 0 12.073c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"></path></svg>
            </a>
            <a href="https://www.instagram.com/adlerrochefort/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12s.014 3.668.072 4.948c.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24s3.668-.014 4.948-.072c4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948s-.014-3.667-.072-4.947c-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"></path></svg>
            </a>
            <a href="https://www.linkedin.com/company/adler-rochefort" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"></path></svg>
            </a>
            <a href="https://x.com/adlerrochefort" target="_blank" rel="noopener noreferrer" aria-label="X">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path></svg>
            </a>
          </div>`;

/**
 * The footer language column.
 *
 * It used to be nine bordered chips in a `.footer-col-links` list, which the
 * footer's own `flex-direction: column` stacked into a tall ladder — one
 * language per line, most of the column's height spent on a control. It is now
 * the same selector the header carries, built by the same module and routed
 * through the same targets, so the column is one button deep and the two
 * controls cannot send a visitor to different places.
 */
function footerLangs(market, page) {
  return footerSelectorHtml({
    pageLang: market.key,
    targets: langTargets(market, page),
    indent: '      ',
  });
}

function footerHtml(market, page) {
  const ft = market.ui.footer;
  return `<footer class="on-dark">
  <div class="footer-top">
    <div>
      <div class="footer-brand-name"><img src="/images/logo-adler-rochefort-white-2026.png?v=20261118" alt="Adler &amp; Rochefort" class="footer-logo-img" width="1500" height="127" loading="lazy" decoding="async"></div>
      <p class="footer-brand-desc">${ft.desc}</p>
      <div class="footer-badge">
        <span class="footer-badge-dot" aria-hidden="true"></span>
        ${ft.badge}
      </div>
    </div>
    <div>
      <div class="footer-col-title">${ft.coverTitle}</div>
      <ul class="footer-col-links">
${ft.coverLinks.map((l) => `        <li><a href="${l.url}">${l.label}</a></li>`).join('\n')}
      </ul>
    </div>
    <div>
      <div class="footer-col-title">${ft.langsTitle}</div>
${footerLangs(market, page)}
    </div>
    <div>
      <div class="footer-col-title">${ft.contactTitle}</div>
      <ul class="footer-col-links">
        <li><a href="mailto:insurance@adlerrochefort.com">${iso(market, 'insurance@adlerrochefort.com')}</a></li>
        <li><a href="tel:+351928226570">${iso(market, '+351 928 226 570')}</a></li>
        <li><span>${iso(market, 'Av. do Atlântico 16, Esc. 5.07<br>1990-019 Lisboa, Portugal')}</span></li>
        <li><span>${iso(market, 'Av. do Atlântico 16, Esc. 5.07<br>1990-019 Lisboa, Portugal')}</span></li>
        <li><a href="#${market.ui.formId}">${ft.contactCta}</a></li>
        <li>
          ${SOCIAL_SVGS}
        </li>
      </ul>
    </div>
  </div>
  <div class="footer-bottom">
    <div class="footer-copy">${iso(market, '&copy; 2026 Adler &amp; Rochefort')} · ${ft.copy}</div>
    <div class="footer-legal">
      <a href="/en/privacy-policy" hreflang="en">${ft.privacy}</a>
      <a href="/en/terms-and-conditions" hreflang="en">${ft.terms}</a>
      ${livroLink(ft.complaints)}
      <a href="https://www.asf.com.pt/canal-de-den%C3%BAncias" target="_blank" rel="noopener noreferrer">${ft.asfChannel}</a>
    </div>
  </div>
  <div class="footer-regulatory">
${ft.regulatory.map((p) => `    <p>${p}</p>`).join('\n')}
  </div>
</footer>`;
}

/* ─────────────── page assembly ─────────────── */

export function renderPage(market, page) {
  const ui = market.ui;
  const mega = clusterMegaNav(market, {
    switcher: `<div class="lang-switcher">
${langSelector(market, page)}
      </div>`,
    mobileSwitcher: langSelector(market, page, { mobile: true, id: 'arLangselMobile', indent: '    ' }),
    ctaHref: `#${ui.formId}`,
  });

  const related = page.related?.length
    ? `<section class="section plain" aria-labelledby="related-title">
  <div class="container narrow">
    <h2 id="related-title">${ui.relatedTitle}</h2>
    <ul class="related">
${page.related.map((r) => `      <li><a class="text-link" href="${esc(r.url)}">${r.label}</a></li>`).join('\n')}
    </ul>
  </div>
</section>`
    : '';

  /*
   * The portrait band and the insurer row. Both are shared components
   * (scripts/lib/site-sections.mjs) and both are opt-in per page: only the
   * homepages carry the copy for them, so the seven cluster articles are
   * unchanged. The bands continue the page's own cream/white alternation
   * rather than a fixed pair, so each market keeps its rhythm.
   */
  const audienceHtml = page.audience
    ? audienceBand({ ...page.audience, id: 'audience-title', band: nextBand(page.sections) })
    : '';
  const insurersHtml = page.insurers
    ? insurerPanel({ ...page.insurers, id: 'insurers-title', band: nextBand(page.sections + audienceHtml) })
    : '';

  // Joined here rather than interpolated one per line so that a page without
  // these sections keeps exactly the blank-line rhythm it had before.
  // Trustpilot reviews on the hub only (see scripts/lib/trustpilot-reviews.mjs).
  const reviewsHtml = page.isHub ? trustpilotBlock(market.key) : '';
  const extraSections = [audienceHtml, reviewsHtml, insurersHtml].filter(Boolean).map((h) => `\n${h}\n`).join('');

  const quote = page.pullquote
    ? `<section class="pullquote-band" aria-label="${esc(ui.pullquoteAria)}">
  <blockquote class="pullquote">
    ${page.pullquote}
    <cite>${iso(market, 'Adler &amp; Rochefort · Lisboa')}</cite>
  </blockquote>
</section>`
    : '';

  return `<!DOCTYPE html>
<html lang="${market.htmlLang}"${market.dir ? ` dir="${market.dir}"` : ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#292929">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="keywords" content="${esc(page.keywords)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="author" content="Hugo Gonçalves">
<link rel="canonical" href="${ORIGIN}${page.url}">
${hreflangTags(market, page)}<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/images/favicon.png">
<link rel="apple-touch-icon" sizes="180x180" href="/images/apple-touch-icon.png">
<meta property="og:type" content="${page.isHub ? 'website' : 'article'}">
<meta property="og:url" content="${ORIGIN}${page.url}">
<meta property="og:title" content="${esc(page.ogTitle || page.title)}">
<meta property="og:description" content="${esc(page.ogDescription || page.description)}">
<meta property="og:image" content="${ORIGIN}${market.ogImage || "/images/og-adlerrochefort-en.png"}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${market.ogLocale}">
<meta property="og:site_name" content="Adler &amp; Rochefort">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.ogTitle || page.title)}">
<meta name="twitter:description" content="${esc(page.ogDescription || page.description)}">
<meta name="twitter:image" content="${ORIGIN}${market.ogImage || "/images/og-adlerrochefort-en.png"}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Ubuntu:ital,wght@0,400;0,500;0,700;1,400;1,500&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

<script type="application/ld+json">
${jsonLd(market, page)}
</script>

<link rel="stylesheet" href="/css/ar-cluster.css">
<link rel="stylesheet" href="/css/ar-chrome.css">
${LIVRO_CSS}
${page.wizard ? '<link rel="stylesheet" href="/css/ar-property.css">\n<link rel="stylesheet" href="/css/ar-quote-wizard.css">\n' : ''}${LANGSEL_CSS_LINK}
<!-- ar-analytics: consent-mode v2 -->
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500});
  try { if (localStorage.getItem('cookie_consent') === 'accepted') gtag('consent', 'update', {ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted'}); } catch (e) {}
</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Y31W0QJ9WH"></script>
<script>
  gtag('js', new Date());
  gtag('config', 'G-Y31W0QJ9WH');
  gtag('config', 'AW-18361722533');
</script>
${THEME_CSS_LINK}
</head>
<body>

<a class="skip-link" href="#main">${ui.skipLink}</a>

<div class="asf-top-bar on-dark">${ui.asfBar}</div>

<header class="site-header">
${mega.nav}
</header>

${mega.mobile}

${breadcrumbHtml(market, page)}

<main id="main">

<article>
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-inner">
    <span class="eyebrow">${page.eyebrow}</span>
    <h1 id="hero-title">${page.h1}</h1>
    <p class="hero-subtitle">${page.standfirst}</p>
    <p class="hero-meta">${page.heroMeta || ui.heroMeta}</p>
    <a href="#${ui.formId}" class="btn-cta">${page.heroCta || ui.heroCta} <svg viewBox="0 0 24 24"><path d="M16.01 11H4v2h12.01v3L20 12l-3.99-4z"/></svg></a>
  </div>
</section>

${langPolicyHtml(market)}

${page.sections}
${extraSections}
${quote}

${faqHtml(market, page)}

${related}

${page.wizard ? wizardFormHtml(market, page) : formHtml(market, page)}
</article>

</main>

${footerHtml(market, page)}

<div class="mobile-cta">
  <a href="#${ui.formId}">${ui.mobileCta}</a>
</div>

${page.wizard ? wizardScript(page) : `${formScript(market)}${market.shortForm ? '' : '\n<script defer src="/js/lead-branch-fields.js"></script>'}`}
<script defer src="/js/ar-analytics-tracker.js"></script>
${NAV_SCRIPT}
${LIVRO_SCRIPT}
${LANGSEL_SCRIPT_TAG}
<script defer src="/js/insurance-chat-widget.js" data-lang="${market.htmlLang.slice(0, 2)}"></script>
${cookieBanner(market)}
</body>
</html>
`;
}

/** Write one market's pages to public/. Returns the paths written. */
export async function writeMarket(market) {
  const written = [];
  for (const page of market.pages) {
    const dir = join(PUBLIC, page.url.replace(/^\/|\/$/g, ''));
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'index.html'), renderPage(market, page), 'utf8');
    written.push(page.url);
  }
  return written;
}
