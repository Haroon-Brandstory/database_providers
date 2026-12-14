const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  CONSENT_VERSION,
  defaultCategories,
  acceptedCategories,
  createConsentRecord,
  parseConsentRecord,
  toGoogleConsentState,
  applyGpc,
  hasCategoryConsent,
  buildGenerateLeadEvent,
} = require("./consent");

describe("consent defaults", () => {
  it("keeps optional categories off until the visitor chooses", () => {
    assert.deepEqual(defaultCategories(), {
      necessary: true,
      analytics: false,
      experience: false,
      advertising: false,
    });
  });

  it("maps a fresh visit to Consent Mode v2 denied", () => {
    assert.deepEqual(toGoogleConsentState(defaultCategories()), {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
  });

  it("opens cookie preferences with every category accepted", () => {
    assert.deepEqual(acceptedCategories(), {
      necessary: true,
      analytics: true,
      experience: true,
      advertising: true,
    });
  });
});

describe("consent records", () => {
  it("creates a record with version, timestamp, and category choices", () => {
    const record = createConsentRecord({
      analytics: true,
      experience: false,
      advertising: false,
      gpc: false,
      source: "banner",
    });

    assert.equal(record.version, CONSENT_VERSION);
    assert.equal(record.categories.necessary, true);
    assert.equal(record.categories.analytics, true);
    assert.equal(record.categories.experience, false);
    assert.equal(record.source, "banner");
    assert.match(record.id, /^[a-z0-9-]+$/i);
    assert.equal(Number.isNaN(Date.parse(record.timestamp)), false);
  });

  it("rejects stored records from an older banner version", () => {
    const parsed = parseConsentRecord(
      JSON.stringify({
        id: "abc",
        version: "old",
        timestamp: new Date().toISOString(),
        categories: { necessary: true, analytics: true, experience: true, advertising: true },
      })
    );
    assert.equal(parsed, null);
  });

  it("rejects malformed stored consent", () => {
    assert.equal(parseConsentRecord("not-json"), null);
    assert.equal(parseConsentRecord("{}"), null);
  });
});

describe("GPC and category gates", () => {
  it("forces advertising off when Global Privacy Control is enabled", () => {
    const next = applyGpc(
      { necessary: true, analytics: true, experience: true, advertising: true },
      true
    );
    assert.equal(next.advertising, false);
    assert.equal(next.analytics, true);
  });

  it("does not change categories when GPC is off", () => {
    const categories = {
      necessary: true,
      analytics: true,
      experience: false,
      advertising: true,
    };
    assert.deepEqual(applyGpc(categories, false), categories);
  });

  it("treats analytics as granted only after analytics consent", () => {
    const record = createConsentRecord({
      analytics: true,
      experience: false,
      advertising: false,
      gpc: false,
      source: "preferences",
    });
    assert.equal(hasCategoryConsent(record, "analytics"), true);
    assert.equal(hasCategoryConsent(record, "experience"), false);
    assert.equal(hasCategoryConsent(null, "analytics"), false);
  });
});

describe("analytics events", () => {
  it("builds a generate_lead event without personal data", () => {
    const event = buildGenerateLeadEvent({
      formId: "contact-form",
      pageType: "contact",
    });
    assert.deepEqual(event, {
      event: "generate_lead",
      form_id: "contact-form",
      page_type: "contact",
    });
    assert.equal("email" in event, false);
    assert.equal("name" in event, false);
    assert.equal("phone" in event, false);
  });
});
