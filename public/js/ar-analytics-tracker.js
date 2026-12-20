(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  var path = window.location.pathname || "/";
  if (path.startsWith("/vault/")) return;
  if (path.startsWith("/.netlify/") || path.startsWith("/api/")) return;

  // The owner's own browsing should not count: opening any page once with
  // ?nao-contar=1 switches this browser off for good (?contar=1 undoes it).
  try {
    var q = window.location.search || "";
    if (/[?&]nao-contar=1\b/.test(q)) window.localStorage.setItem("ar_analytics_optout", "1");
    if (/[?&]contar=1\b/.test(q)) window.localStorage.removeItem("ar_analytics_optout");
    if (window.localStorage && window.localStorage.getItem("ar_analytics_optout") === "1") return;
    // Visitors who rejected cookies in the banner are not counted either
    // (see the privacy policy, section 11).
    if (window.localStorage && window.localStorage.getItem("cookie_consent") === "rejected") return;
  } catch (_) {}

  var sessionKey = "ar_metrics_session_id";
  var visitPrefix = "ar_metrics_visit_";
  var landingPageKey = "ar_landing_page";

  // Phase 9 (brief §21/§22): first-touch landing-page attribution. Written
  // once per session, the first time this script runs — read back by
  // ar-quote-form.js so a lead submitted from /en/insurance-review/ after
  // arriving from a blog article records the article as landing_page and
  // the review page as the separate submission page (source_url), rather
  // than only ever knowing where the form itself lived. First-party
  // sessionStorage only, under the same cookie/consent model as the rest
  // of this site's analytics — see brief §23.
  try {
    if (!window.sessionStorage.getItem(landingPageKey)) {
      window.sessionStorage.setItem(landingPageKey, window.location.href);
    }
  } catch (_) {}

  function safeUUID() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "v-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  function getSessionId() {
    try {
      var existing = window.sessionStorage.getItem(sessionKey);
      if (existing) return existing;
      var created = safeUUID();
      window.sessionStorage.setItem(sessionKey, created);
      return created;
    } catch (_) {
      return safeUUID();
    }
  }

  var startedAt = new Date();
  var dateKey = startedAt.toISOString().slice(0, 10);
  var visitId = safeUUID();
  var sessionId = getSessionId();
  var visitStorageKey = visitPrefix + path;

  try {
    var previousVisit = window.sessionStorage.getItem(visitStorageKey);
    if (previousVisit) {
      visitId = previousVisit;
    } else {
      window.sessionStorage.setItem(visitStorageKey, visitId);
    }
  } catch (_) {}

  // Shared with ar-travel-quote.js, which links the HelloSafe comparator events to this page view
  // (CRM funnel). Not set when this browser is opted out of counting, so those events are skipped too.
  window.arVisit = { visitId: visitId, sessionId: sessionId };

  function postJSON(payload, useBeacon) {
    var endpoint = "/api/metrics/track";

    if (useBeacon && navigator.sendBeacon) {
      try {
        var blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        navigator.sendBeacon(endpoint, blob);
        return;
      } catch (_) {}
    }

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: !!useBeacon,
    }).catch(function () {});
  }

  postJSON({
    action: "visit-start",
    visitId: visitId,
    sessionId: sessionId,
    path: path,
    url: window.location.href,
    referrer: document.referrer || "",
    startedAt: startedAt.toISOString(),
    clientHour: new Date().getHours(),
  }, false);

  var sentEnd = false;
  function sendVisitEnd() {
    if (sentEnd) return;
    sentEnd = true;

    var endedAt = new Date();
    var seconds = Math.round((endedAt.getTime() - startedAt.getTime()) / 1000);
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    if (seconds > 7200) seconds = 7200;

    postJSON({
      action: "visit-end",
      visitId: visitId,
      dateKey: dateKey,
      durationSeconds: seconds,
      endedAt: endedAt.toISOString(),
    }, true);
  }

  window.addEventListener("pagehide", sendVisitEnd);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") sendVisitEnd();
  });
})();
