import {
  buildGenerateLeadEvent,
  hasCategoryConsent,
  readStoredConsent,
} from "./consent";

export function trackGenerateLead({ formId, pageType }) {
  if (typeof window === "undefined") return;
  if (!hasCategoryConsent(readStoredConsent(), "analytics")) return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(buildGenerateLeadEvent({ formId, pageType }));
}
