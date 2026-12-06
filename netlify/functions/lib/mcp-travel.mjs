// -----------------------------------------------------------------------------
// mcp-travel.mjs — seguro de viagem no MCP público (cotações em direto).
//
// Cotações e links de compra vêm da API Atlas da HelloSafe (assinatura v2,
// servidor a servidor, mesma integração do MCP do Voyelis). Pagamento, dados
// pessoais e apólice ficam na HelloSafe. Precisa de ATLAS_KEY_ID e
// ATLAS_SIGNING_SECRET no Netlify; sem elas as ferramentas respondem que o
// serviço não está configurado.
//
// A sessão de cotação (parâmetros da viagem e ofertas, sem dados pessoais)
// fica 6 horas no Netlify Blobs.
// -----------------------------------------------------------------------------

import { createHmac, randomBytes } from "node:crypto";
import { getStore } from "@netlify/blobs";

const ATLAS_BASE_URL = "https://atlas.hellosafe.com";
const SESSION_TTL_MS = 6 * 60 * 60 * 1000;

export const TRAVEL_DISCLOSURE =
  "Travel insurance offers, purchase, payment, personal data and after-sales service are handled by HELLO SAFE SAS (HelloSafe), " +
  "insurance broker, ORIAS 21008038. Adler & Rochefort (ASF-registered insurance agent no. 425591790/3) presents these offers and is paid a commission " +
  "by HelloSafe on policies bought through its links; the traveller pays the same price.";

const ATLAS_LANGUAGES = ["bg", "cs", "da", "de", "el", "en", "es", "et", "fi", "fr", "hr", "hu", "is", "it", "lt", "lv", "mt", "nl", "no", "pl", "pt", "ro", "sk", "sl", "sv", "tr"];

const TRIP_TYPES = {
  holiday: "forTourism",
  business: "forTourism",
  schengen_visa: "schengenArea",
  annual_multi_trip: "annual",
  cancellation_only: "cancellation",
  study_internship: "studyInternship",
  working_holiday: "whv",
  cruise: "cruise",
  digital_nomad: "digitalNomad",
  expat: "expat",
  group: "groupTravel",
  au_pair: "auPair",
};

const RESIDENCE_CURRENCY = { GB: "GBP", US: "USD", CA: "CAD", AU: "AUD", NZ: "NZD", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON", BR: "BRL", ZA: "ZAR", AE: "AED", IL: "ILS", JP: "JPY", IN: "INR", MX: "MXN" };

export class TravelInputError extends Error {}

class AtlasError extends Error {
  constructor(status, code, detail) {
    super(`Atlas ${status} ${code}`);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

export function atlasConfigured() {
  return Boolean(process.env.ATLAS_KEY_ID && process.env.ATLAS_SIGNING_SECRET);
}

export function signV2(secret, ts, method, pathname, rawBody) {
  return "v2=" + createHmac("sha256", secret).update(`${ts}.${method}.${pathname}.${rawBody}`).digest("hex");
}

async function atlasRequest(method, pathname, payload, timeoutMs = 25000) {
  const keyId = process.env.ATLAS_KEY_ID;
  const secret = process.env.ATLAS_SIGNING_SECRET;
  const base = process.env.ATLAS_BASE_URL || ATLAS_BASE_URL;
  const rawBody = method === "POST" ? JSON.stringify(payload ?? {}) : "";
  const ts = Math.floor(Date.now() / 1000).toString();
  const res = await fetch(base + pathname, {
    method,
    headers: {
      ...(method === "POST" ? { "content-type": "application/json" } : {}),
      accept: "application/json",
      "x-atlas-key-id": keyId,
      "x-atlas-timestamp": ts,
      "x-atlas-signature": signV2(secret, ts, method, pathname, rawBody),
    },
    body: method === "POST" ? rawBody : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new AtlasError(res.status, "NON_JSON_RESPONSE", text.slice(0, 200));
  }
  if (!res.ok || data?.ok === false) {
    throw new AtlasError(res.status, String(data?.error?.code ?? data?.error ?? data?.code ?? `HTTP_${res.status}`), data?.error?.message ?? data?.message ?? data?.detail);
  }
  return data;
}

function failure(e) {
  if (e instanceof AtlasError) {
    const hint =
      e.status === 429 ? "The quote service is busy; try again in a minute." : e.status === 400 ? "Check the trip details (future dates, end after start, valid country codes)." : "The quote service is temporarily unavailable; try again shortly.";
    return { text: `Quote service error (${e.code}). ${hint}`, isError: true };
  }
  if (e?.name === "TimeoutError" || e?.name === "AbortError") return { text: "The quote service did not answer in time; try again.", isError: true };
  console.error("[mcp-travel] unexpected error", e?.message || e);
  return { text: "Unexpected error while getting travel insurance quotes; try again shortly.", isError: true };
}

// ── sessão de cotação ──────────────────────────────────────────────────────
const store = () => getStore({ name: "adler-mcp-travel-quotes", consistency: "strong" });
const safeKey = (id) => String(id).replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 200);

async function saveSession(id, session) {
  try {
    await store().setJSON(safeKey(id), session);
  } catch (e) {
    console.error("[mcp-travel] session cache unavailable", e?.message || e);
  }
}

async function loadSession(id) {
  if (typeof id !== "string" || !id) throw new TravelInputError("session_id is required: use the session_id returned by comparar_seguro_viagem.");
  let s = null;
  try {
    s = await store().get(safeKey(id), { type: "json" });
  } catch (e) {
    console.error("[mcp-travel] session cache unavailable", e?.message || e);
  }
  if (!s || Date.now() - s.createdAt > SESSION_TTL_MS) throw new TravelInputError("This quote session has expired or is unknown. Run comparar_seguro_viagem again for fresh prices.");
  return s;
}

// ── validação e formatação ─────────────────────────────────────────────────
const isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

function country(v, field) {
  const c = typeof v === "string" ? v.trim().toUpperCase() : "";
  if (!/^[A-Z]{2}$/.test(c)) throw new TravelInputError(`${field} must be an ISO 3166-1 alpha-2 country code (e.g. "PT", "GB", "US").`);
  return c;
}

function language(v) {
  const l = typeof v === "string" ? v.trim().toLowerCase().slice(0, 2) : "en";
  return ATLAS_LANGUAGES.includes(l) ? l : "en";
}

function compactCover(g) {
  const out = {};
  for (const [slug, v] of Object.entries(g ?? {})) {
    if (!v || typeof v !== "object") continue;
    const item = {};
    for (const k of ["state", "value", "franchise", "franchiseDetails"]) if (v[k] !== null && v[k] !== undefined && v[k] !== "") item[k] = v[k];
    out[slug] = item;
  }
  return out;
}

export function formatOffer(o) {
  return {
    offer_id: o.id,
    rank: o.position,
    name: o.name,
    plan: o.plan,
    insurer: o.insurer?.name,
    price: o.price ? { amount: o.price.amount, currency: o.price.currency, is_starting_price: !!o.price.isStartingPrice, period: o.price.period } : undefined,
    cover_currency: o.guaranteeCurrency,
    cover: compactCover(o.guarantees),
    included: o.highlights?.included ?? [],
    excluded: o.highlights?.excluded ?? [],
    documents: { ipid: o.documents?.ipidUrl, terms: o.documents?.cgvUrl },
  };
}

function offerLine(o) {
  const p = o.price ? `${o.price.is_starting_price ? "from " : ""}${o.price.amount} ${o.price.currency}` : "price on request";
  return `- [offer_id ${o.offer_id}] ${o.insurer ?? ""} · ${o.name ?? o.plan ?? ""}: ${p}`;
}

/** Valida os argumentos e constrói o objeto `trip` da API Atlas. Puro. */
export function buildTrip(a) {
  const residence = country(a.residence_country, "residence_country");
  if (!Array.isArray(a.destination_countries) || !a.destination_countries.length) throw new TravelInputError("destination_countries must list at least one ISO alpha-2 country code.");
  const destinations = [...new Set(a.destination_countries.slice(0, 20).map((c) => country(c, "destination_countries")))];
  if (!isDate(a.start_date) || !isDate(a.end_date)) throw new TravelInputError("start_date and end_date must be dates in YYYY-MM-DD format.");
  if (a.end_date < a.start_date) throw new TravelInputError("end_date must be on or after start_date.");
  const ages = a.traveller_ages;
  if (!Array.isArray(ages) || !ages.length || ages.length > 50 || ages.some((n) => !Number.isInteger(n) || n < 0 || n > 120))
    throw new TravelInputError("traveller_ages must list each traveller's age as a whole number between 0 and 120.");
  const tripType = typeof a.trip_type === "string" && TRIP_TYPES[a.trip_type] ? a.trip_type : "holiday";
  const cancellation = !!a.cancellation_cover || tripType === "cancellation_only";
  if (cancellation && !(typeof a.trip_cost === "number" && a.trip_cost >= 0)) throw new TravelInputError("trip_cost (total prepaid trip cost) is required when cancellation cover is requested.");
  const currency = typeof a.currency === "string" && /^[A-Za-z]{3}$/.test(a.currency) ? a.currency.toUpperCase() : RESIDENCE_CURRENCY[residence] ?? "EUR";

  const trip = {
    intent: TRIP_TYPES[tripType],
    startDate: a.start_date,
    endDate: a.end_date,
    countryResidence: residence,
    arrivalCountries: destinations,
    travellers: ages.map((age) => ({ age })),
    currency,
    shouldCoverCancellation: cancellation,
    shouldCoverExtremeSports: !!a.extreme_sports,
    isAnnual: tripType === "annual_multi_trip",
  };
  if (cancellation) trip.tripPrice = a.trip_cost;
  if (isDate(a.trip_booked_date)) trip.tripBoughtDate = a.trip_booked_date;
  return { trip, tripType, cancellation, currency, residence, destinations };
}

// ── ferramentas ────────────────────────────────────────────────────────────
export const TRAVEL_TOOLS = [
  {
    name: "comparar_seguro_viagem",
    title: "Compare travel insurance prices",
    description:
      "Returns real-time travel insurance quotes from several insurers for one trip (HelloSafe marketplace), for travellers resident in any country. " +
      "Inputs: country of residence, destination countries, travel dates and each traveller's age; cancellation cover needs the total prepaid trip cost. " +
      "Each offer has an offer_id, price, cover amounts and excesses, inclusions, exclusions and links to the IPID and policy terms. " +
      "The result includes a session_id for detalhes_oferta_viagem and link_compra_seguro_viagem.",
    inputSchema: {
      type: "object",
      properties: {
        residence_country: { type: "string", description: 'Traveller country of residence, ISO 3166-1 alpha-2 (e.g. "PT").' },
        destination_countries: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 20, description: 'Destination countries, ISO alpha-2 codes (e.g. ["JP","TH"]).' },
        start_date: { type: "string", format: "date", description: "Departure date, YYYY-MM-DD." },
        end_date: { type: "string", format: "date", description: "Return date, YYYY-MM-DD. For annual multi-trip, any date within the year." },
        traveller_ages: { type: "array", items: { type: "integer", minimum: 0, maximum: 120 }, minItems: 1, maxItems: 50, description: "Age of each traveller on the departure date." },
        trip_type: { type: "string", enum: Object.keys(TRIP_TYPES), default: "holiday", description: "Kind of trip or policy." },
        cancellation_cover: { type: "boolean", default: false, description: "Include trip cancellation cover (requires trip_cost)." },
        trip_cost: { type: "number", minimum: 0, description: "Total prepaid trip cost for all travellers, in `currency`. Required with cancellation cover." },
        trip_booked_date: { type: "string", format: "date", description: "Date the trip was booked (optional, YYYY-MM-DD)." },
        extreme_sports: { type: "boolean", default: false, description: "Cover for extreme or adventure sports." },
        currency: { type: "string", description: "ISO 4217 currency for prices and trip cost (default: currency of the residence country, else EUR)." },
        language: { type: "string", description: 'Language of the offers and the HelloSafe purchase page, ISO 639-1 (e.g. "pt", "en", "es"). Default "en".' },
        max_offers: { type: "integer", minimum: 1, maximum: 30, default: 10, description: "Maximum number of offers to return." },
      },
      required: ["residence_country", "destination_countries", "start_date", "end_date", "traveller_ages"],
    },
    annotations: { title: "Compare travel insurance prices", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    async run(a, ctx) {
      const { trip, tripType, cancellation, currency, residence, destinations } = buildTrip(a);
      if (!atlasConfigured()) return { text: "The travel insurance quote service is not configured on this server yet.", isError: true };
      const lang = language(a.language);
      const max = Number.isInteger(a.max_offers) ? Math.min(Math.max(a.max_offers, 1), 30) : 10;
      let data;
      try {
        data = await atlasRequest("POST", "/api/v1/travel/quotes", { trip, language: lang });
      } catch (e) {
        return failure(e);
      }
      const all = (data.offers ?? []).map(formatOffer).sort((x, y) => (x.rank ?? 999) - (y.rank ?? 999));
      await saveSession(data.sessionId, { createdAt: Date.now(), trip, language: lang, offers: all, client: ctx?.agent });
      const offers = all.slice(0, max);
      const structured = {
        session_id: data.sessionId,
        mode: data.mode,
        trip: { residence_country: residence, destination_countries: destinations, start_date: a.start_date, end_date: a.end_date, travellers: a.traveller_ages.length, trip_type: tripType, cancellation_cover: cancellation, currency },
        quote_expires_at: data.quote?.expiresAt,
        offers_total: all.length,
        offers,
        next_step: "When the traveller picks an offer, call link_compra_seguro_viagem with this session_id and the offer_id, and give them the URL exactly as returned.",
        disclosure: TRAVEL_DISCLOSURE,
      };
      const text = all.length
        ? [`${all.length} offer(s) found (showing ${offers.length}). session_id: ${data.sessionId}`, ...offers.map(offerLine), "", "Full cover details are in the structured result.", TRAVEL_DISCLOSURE].join("\n")
        : `No priced offer for this trip. Try other dates or trip type, or see https://adlerrochefort.com/travel-insurance/.\n${TRAVEL_DISCLOSURE}`;
      return { text, structured };
    },
  },
  {
    name: "detalhes_oferta_viagem",
    title: "Travel insurance offer details",
    description: "Returns the full cover details of one offer from a previous comparar_seguro_viagem result: every guarantee with amount and excess, inclusions, exclusions and links to the IPID and policy terms.",
    inputSchema: {
      type: "object",
      properties: {
        session_id: { type: "string", description: "session_id returned by comparar_seguro_viagem." },
        offer_id: { type: "integer", minimum: 1, description: "offer_id of the offer." },
      },
      required: ["session_id", "offer_id"],
    },
    annotations: { title: "Travel insurance offer details", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    async run(a) {
      const s = await loadSession(a.session_id);
      const offer = s.offers.find((o) => o.offer_id === Number(a.offer_id));
      if (!offer) throw new TravelInputError(`offer_id ${a.offer_id} is not in this quote session. Valid ids: ${s.offers.map((o) => o.offer_id).join(", ")}.`);
      const lines = [offerLine(offer), `IPID: ${offer.documents?.ipid ?? "n/a"}`, `Terms: ${offer.documents?.terms ?? "n/a"}`, "", "Cover:"];
      for (const [slug, g] of Object.entries(offer.cover)) lines.push(`- ${slug}: ${[g.state, g.value, g.franchise ? `excess ${g.franchise}` : ""].filter(Boolean).join(" · ")}`);
      lines.push("", TRAVEL_DISCLOSURE);
      return { text: lines.join("\n"), structured: { session_id: a.session_id, offer, disclosure: TRAVEL_DISCLOSURE } };
    },
  },
  {
    name: "link_compra_seguro_viagem",
    title: "Get the purchase link for a travel insurance offer",
    description:
      "Creates a HelloSafe purchase link for one offer from a comparar_seguro_viagem result. The link opens the HelloSafe subscription page for that offer, " +
      "where the traveller enters their details and pays; nothing is bought or charged by this tool. Links expire after 30 days.",
    inputSchema: {
      type: "object",
      properties: {
        session_id: { type: "string", description: "session_id returned by comparar_seguro_viagem." },
        offer_id: { type: "integer", minimum: 1, description: "offer_id chosen by the traveller." },
      },
      required: ["session_id", "offer_id"],
    },
    annotations: { title: "Get the purchase link for a travel insurance offer", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    async run(a, ctx) {
      const s = await loadSession(a.session_id);
      const offer = s.offers.find((o) => o.offer_id === Number(a.offer_id));
      if (!offer) throw new TravelInputError(`offer_id ${a.offer_id} is not in this quote session. Valid ids: ${s.offers.map((o) => o.offer_id).join(", ")}.`);
      if (!atlasConfigured()) return { text: "The travel insurance quote service is not configured on this server yet.", isError: true };
      const client = String(ctx?.agent || s.client || "unknown").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").slice(0, 32) || "unknown";
      // HelloSafe devolve o clickRef no webhook de venda: as vendas com prefixo "mcp-ar:" vieram do MCP da Adler & Rochefort.
      const clickRef = `mcp-ar:${client}:${randomBytes(6).toString("hex")}`;
      let data;
      try {
        data = await atlasRequest("POST", "/api/v1/travel/links", { sessionId: a.session_id, trip: s.trip, language: s.language, offerId: offer.offer_id, clickRef });
      } catch (e) {
        return failure(e);
      }
      return {
        text: [`Purchase link for ${offer.insurer ?? ""} ${offer.name ?? ""} (${offer.price?.amount} ${offer.price?.currency}):`, data.url, `Valid until ${data.expiresAt ?? "n/a"}. The traveller enters their details and pays on HelloSafe.`, "", TRAVEL_DISCLOSURE].join("\n"),
        structured: { purchase_url: data.url, offer: { offer_id: offer.offer_id, name: offer.name, insurer: offer.insurer, price: offer.price, documents: offer.documents }, link_expires_at: data.expiresAt, mode: data.mode, reference: clickRef, disclosure: TRAVEL_DISCLOSURE },
      };
    },
  },
];
