import type { Context, Config } from "@netlify/edge-functions";

/**
 * Language router for the homepage only (Bloco A).
 *
 * Goal: visitors whose browser is NOT in Portuguese (English expats, but also
 * German/French/Dutch/etc. speakers) land on the English site at `/en/`, while
 * Portuguese-language visitors stay on the PT homepage at `/`.
 *
 * SEO safety:
 *  - Runs ONLY on the root `/`. Deep pages (/blog/..., /en/blog/..., landings)
 *    are never redirected.
 *  - Googlebot normally sends no `Accept-Language` header, so it falls through
 *    to the PT homepage (the x-default version). No cloaking, no bot detection.
 *  - All language redirects are 302 (temporary), never 301.
 *
 * User preference (Bloco C): an explicit `ar_lang` cookie set by the language
 * switcher always wins over the browser-language heuristic.
 */
// Builds the redirect target, carrying the visitor's query string over
// (e.g. ?source=blog:<slug> from a blog CTA) — new URL(path, url) on its own
// drops it, since it replaces the whole pathname+search+hash with `path`.
// The fragment needs no handling here: it never reaches the server at all,
// so the edge function never sees it — the browser keeps it by itself on a
// redirect whose Location has no fragment of its own.
function withQuery(path: string, url: URL): URL {
  const target = new URL(path, url);
  target.search = url.search;
  return target;
}

export default async (request: Request, _context: Context) => {
  const url = new URL(request.url);

  // Safety net — this should only ever be invoked for "/" via the config path,
  // but guard explicitly so deep pages are never redirected.
  if (url.pathname !== "/") return;

  // Explicit user choice (PT|EN switcher) always prevails.
  // ar_lang is written by js/ar-langsel.js on any language-selector click and
  // holds a site segment (pt, en, es, it, de, ...). The older nf_lang cookie
  // was also set by default on a first visit to any English page, so it is no
  // longer read: it pinned Spanish and Italian visitors to /en/.
  const cookie = request.headers.get("cookie") || "";
  const pref = cookie.match(/(?:^|;\s*)ar_lang=(pt|en|es|de|nl)(?:;|$)/i);
  if (pref) {
    const seg = pref[1].toLowerCase();
    if (seg === "pt") return; // explicit PT -> stay on the PT homepage.
    return Response.redirect(withQuery(`/${seg}/`, url), 302);
  }

  // Primary browser language. No Accept-Language (e.g. Googlebot) -> stay on PT.
  const accept = request.headers.get("accept-language") || "";
  const primary = accept.split(",")[0].trim().toLowerCase(); // e.g. "en-gb", "de"
  const lang = primary.split("-")[0]; // e.g. "en", "de"

  // Localized landings. December 2026: the site keeps five languages; every
  // other non-Portuguese browser falls through to English.
  const landing: Record<string, string> = {
    // Spanish, including every Latin American variant (es-MX, es-AR, es-CO,
    // es-419 ...), and the other languages of Spain, whose speakers read the
    // Spanish site far more readily than the English one.
    es: "/es/",
    ca: "/es/",
    gl: "/es/",
    eu: "/es/",
    de: "/de/",
    nl: "/nl/",
    en: "/en/",
  };

  if (lang && lang !== "pt") {
    return Response.redirect(withQuery(landing[lang] || "/en/", url), 302);
  }

  // Portuguese browser (or unknown) -> continue to the PT homepage (x-default).
};

export const config: Config = {
  path: "/",
};
