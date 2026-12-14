const CONSENT_VERSION = "2026-12-14";
const CONSENT_STORAGE_KEY = "dp_consent_v1";
const CONSENT_COOKIE_NAME = "dp_consent";
const CONSENT_OPEN_EVENT = "dp:open-consent";
const CONSENT_CHANGE_EVENT = "dp:consent-change";

const OPTIONAL_COOKIES = [
  "_ga",
  "_gid",
  "_gat",
  "_gcl_au",
  "_gcl_aw",
  "_clck",
  "_clsk",
  "CLID",
  "MUID",
  "ANONCHK",
  "MR",
  "SM",
];

function defaultCategories() {
  return {
    necessary: true,
    analytics: false,
    experience: false,
    advertising: false,
  };
}

function acceptedCategories() {
  return {
    necessary: true,
    analytics: true,
    experience: true,
    advertising: true,
  };
}

function normalizeCategories(input) {
  const source = input && typeof input === "object" ? input : {};
  return {
    necessary: true,
    analytics: source.analytics === true,
    experience: source.experience === true,
    advertising: source.advertising === true,
  };
}

function applyGpc(categories, gpcEnabled) {
  const next = normalizeCategories(categories);
  if (gpcEnabled) {
    next.advertising = false;
  }
  return next;
}

function createConsentId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function createConsentRecord({
  analytics = false,
  experience = false,
  advertising = false,
  gpc = false,
  source = "banner",
} = {}) {
  const categories = applyGpc(
    { necessary: true, analytics, experience, advertising },
    gpc
  );

  return {
    id: createConsentId(),
    version: CONSENT_VERSION,
    timestamp: new Date().toISOString(),
    categories,
    gpc: gpc === true,
    source: String(source || "banner"),
  };
}

function parseConsentRecord(raw) {
  if (!raw || typeof raw !== "string") return null;

  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;
    if (data.version !== CONSENT_VERSION) return null;
    if (!data.id || !data.timestamp || !data.categories) return null;
    if (Number.isNaN(Date.parse(data.timestamp))) return null;

    return {
      id: String(data.id),
      version: CONSENT_VERSION,
      timestamp: data.timestamp,
      categories: normalizeCategories(data.categories),
      gpc: data.gpc === true,
      source: String(data.source || "banner"),
    };
  } catch {
    return null;
  }
}

function toGoogleConsentState(categories) {
  const next = normalizeCategories(categories);
  const ads = next.advertising ? "granted" : "denied";
  return {
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
    analytics_storage: next.analytics ? "granted" : "denied",
  };
}

function hasCategoryConsent(record, category) {
  if (!record?.categories) return false;
  if (category === "necessary") return true;
  return record.categories[category] === true;
}

function buildGenerateLeadEvent({ formId, pageType }) {
  return {
    event: "generate_lead",
    form_id: String(formId || "unknown"),
    page_type: String(pageType || "unknown"),
  };
}

function readGpcEnabled() {
  if (typeof navigator === "undefined") return false;
  return navigator.globalPrivacyControl === true;
}

function readStoredConsent() {
  if (typeof window === "undefined") return null;

  try {
    const fromStorage = parseConsentRecord(
      window.localStorage.getItem(CONSENT_STORAGE_KEY)
    );
    if (fromStorage) return fromStorage;
  } catch {
    /* ignore private mode */
  }

  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CONSENT_COOKIE_NAME}=`));

  if (!cookie) return null;
  return parseConsentRecord(decodeURIComponent(cookie.split("=").slice(1).join("=")));
}

function persistConsent(record) {
  if (typeof window === "undefined" || !record) return;

  const payload = JSON.stringify(record);
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, payload);
  } catch {
    /* ignore quota / private mode */
  }

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE_NAME}=${encodeURIComponent(payload)}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

function clearOptionalFirstPartyCookies() {
  if (typeof document === "undefined") return;

  const hostname = window.location.hostname;
  const domains = ["", hostname, `.${hostname}`];

  OPTIONAL_COOKIES.forEach((name) => {
    domains.forEach((domain) => {
      const domainPart = domain ? `; Domain=${domain}` : "";
      document.cookie = `${name}=; Path=/; Max-Age=0${domainPart}`;
    });
  });
}

function ensureGtag() {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }
}

function applyVendorConsent(record) {
  if (typeof window === "undefined") return;

  const categories = applyGpc(record?.categories || defaultCategories(), readGpcEnabled());
  const googleState = toGoogleConsentState(categories);

  ensureGtag();
  window.gtag("consent", "update", googleState);
  window.dataLayer.push({
    event: "dp_consent_update",
    consent_id: record?.id || null,
    consent_version: CONSENT_VERSION,
    analytics: categories.analytics,
    experience: categories.experience,
    advertising: categories.advertising,
  });

  window.clarity =
    window.clarity ||
    function clarityQueue() {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };

  window.clarity("consentv2", {
    ad_Storage: categories.advertising ? "granted" : "denied",
    analytics_Storage: categories.experience ? "granted" : "denied",
  });

  if (!categories.experience) {
    window.clarity("consent", false);
  }

  if (!categories.analytics && !categories.experience && !categories.advertising) {
    clearOptionalFirstPartyCookies();
  }
}

function emitConsentChange(record) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(CONSENT_CHANGE_EVENT, { detail: record })
  );
}

function openConsentPreferences() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}

module.exports = {
  CONSENT_VERSION,
  CONSENT_STORAGE_KEY,
  CONSENT_COOKIE_NAME,
  CONSENT_OPEN_EVENT,
  CONSENT_CHANGE_EVENT,
  defaultCategories,
  acceptedCategories,
  normalizeCategories,
  applyGpc,
  createConsentRecord,
  parseConsentRecord,
  toGoogleConsentState,
  hasCategoryConsent,
  buildGenerateLeadEvent,
  readGpcEnabled,
  readStoredConsent,
  persistConsent,
  applyVendorConsent,
  emitConsentChange,
  openConsentPreferences,
  clearOptionalFirstPartyCookies,
};
