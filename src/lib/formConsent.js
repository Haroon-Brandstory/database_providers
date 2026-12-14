const NOTICE_VERSION = "enquiry-notice-2026-12-14";
const ALLOWED_QUERY_KEYS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
]);

function sanitizePageUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";

  try {
    const url = new URL(raw, "https://www.thedatabaseproviders.com");
    const clean = new URL(url.origin + url.pathname);
    url.searchParams.forEach((paramValue, key) => {
      if (ALLOWED_QUERY_KEYS.has(key)) {
        clean.searchParams.set(key, paramValue.slice(0, 120));
      }
    });
    return clean.toString();
  } catch {
    return "";
  }
}

function sanitizeEnquiryConsent(input = {}) {
  const emailMarketingConsent = input.emailMarketingConsent === true;
  const consentTimestamp =
    typeof input.consentTimestamp === "string" &&
    !Number.isNaN(Date.parse(input.consentTimestamp))
      ? input.consentTimestamp
      : new Date().toISOString();

  return {
    noticeVersion: NOTICE_VERSION,
    emailMarketingConsent,
    consentTimestamp,
    pageUrl: sanitizePageUrl(input.pageUrl),
    formId: String(input.formId || "unknown").slice(0, 80),
  };
}

function formatConsentEvidence(consent) {
  const safe = sanitizeEnquiryConsent(consent);
  return [
    `notice=${safe.noticeVersion}`,
    `email_marketing=${safe.emailMarketingConsent}`,
    `consent_at=${safe.consentTimestamp}`,
    `form_id=${safe.formId}`,
    safe.pageUrl ? `page=${safe.pageUrl}` : "",
  ]
    .filter(Boolean)
    .join(" | ");
}

module.exports = {
  NOTICE_VERSION,
  sanitizePageUrl,
  sanitizeEnquiryConsent,
  formatConsentEvidence,
};
