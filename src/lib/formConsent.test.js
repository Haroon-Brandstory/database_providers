const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  NOTICE_VERSION,
  sanitizeEnquiryConsent,
  formatConsentEvidence,
} = require("./formConsent");

describe("enquiry consent", () => {
  it("defaults missing marketing consent to false", () => {
    const consent = sanitizeEnquiryConsent({});
    assert.equal(consent.emailMarketingConsent, false);
    assert.equal(consent.noticeVersion, NOTICE_VERSION);
    assert.equal(typeof consent.consentTimestamp, "string");
  });

  it("accepts an explicit marketing opt-in", () => {
    const consent = sanitizeEnquiryConsent({
      emailMarketingConsent: true,
      pageUrl: "https://www.thedatabaseproviders.com/contact-us/?utm_source=google",
    });
    assert.equal(consent.emailMarketingConsent, true);
    assert.equal(consent.pageUrl.includes("utm_source=google"), true);
  });

  it("strips sensitive query values from stored page URLs", () => {
    const consent = sanitizeEnquiryConsent({
      pageUrl: "https://www.thedatabaseproviders.com/contact-us/?email=person@example.com&utm_medium=cpc",
    });
    assert.equal(consent.pageUrl.includes("person@example.com"), false);
    assert.equal(consent.pageUrl.includes("utm_medium=cpc"), true);
  });

  it("formats consent evidence without extra personal fields", () => {
    const text = formatConsentEvidence({
      emailMarketingConsent: false,
      noticeVersion: NOTICE_VERSION,
      consentTimestamp: "2026-12-14T00:00:00.000Z",
      pageUrl: "https://www.thedatabaseproviders.com/contact-us/",
      formId: "contact-form",
    });
    assert.match(text, /notice=/);
    assert.match(text, /email_marketing=false/);
    assert.equal(text.includes("@"), false);
  });
});
