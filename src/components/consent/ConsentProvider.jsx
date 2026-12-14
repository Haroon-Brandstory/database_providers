"use client";

import {
  CONSENT_CHANGE_EVENT,
  CONSENT_OPEN_EVENT,
  applyVendorConsent,
  createConsentRecord,
  defaultCategories,
  emitConsentChange,
  persistConsent,
  readGpcEnabled,
  readStoredConsent,
} from "@/lib/consent";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import CookieBanner from "./CookieBanner";

const ConsentContext = createContext(null);

export function useConsent() {
  const value = useContext(ConsentContext);
  if (!value) {
    throw new Error("useConsent must be used within ConsentProvider");
  }
  return value;
}

export default function ConsentProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [record, setRecord] = useState(null);
  const [bannerOpen, setBannerOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [draft, setDraft] = useState(defaultCategories());

  const persistAndApply = useCallback((nextRecord) => {
    persistConsent(nextRecord);
    applyVendorConsent(nextRecord);
    emitConsentChange(nextRecord);
    setRecord(nextRecord);
    setDraft(nextRecord.categories);
    setBannerOpen(false);
    setPrefsOpen(false);
  }, []);

  const saveChoices = useCallback(
    (categories, source) => {
      const nextRecord = createConsentRecord({
        analytics: categories.analytics === true,
        experience: categories.experience === true,
        advertising: categories.advertising === true,
        gpc: readGpcEnabled(),
        source,
      });
      persistAndApply(nextRecord);
    },
    [persistAndApply]
  );

  useEffect(() => {
    const stored = readStoredConsent();
    if (stored) {
      applyVendorConsent(stored);
      setRecord(stored);
      setDraft(stored.categories);
      setBannerOpen(false);
    } else {
      setBannerOpen(true);
      setDraft(defaultCategories());
    }
    setReady(true);

    const openPrefs = () => {
      const current = readStoredConsent();
      setDraft(current?.categories || defaultCategories());
      setPrefsOpen(true);
      setBannerOpen(true);
    };

    window.addEventListener(CONSENT_OPEN_EVENT, openPrefs);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, openPrefs);
  }, []);

  const value = useMemo(
    () => ({
      ready,
      record,
      hasChoice: Boolean(record),
      openPreferences: () => {
        setDraft(record?.categories || defaultCategories());
        setPrefsOpen(true);
        setBannerOpen(true);
      },
    }),
    [ready, record]
  );

  return (
    <ConsentContext.Provider value={value}>
      {children}
      {ready && bannerOpen ? (
        <CookieBanner
          prefsOpen={prefsOpen}
          draft={draft}
          gpcEnabled={readGpcEnabled()}
          onDraftChange={setDraft}
          onAcceptAll={() =>
            saveChoices(
              { necessary: true, analytics: true, experience: true, advertising: true },
              "accept_all"
            )
          }
          onRejectAll={() =>
            saveChoices(
              { necessary: true, analytics: false, experience: false, advertising: false },
              "reject_all"
            )
          }
          onManage={() => setPrefsOpen(true)}
          onSave={() => saveChoices(draft, "preferences")}
          onClosePrefs={() => {
            if (record) {
              setPrefsOpen(false);
              setBannerOpen(false);
              setDraft(record.categories);
            } else {
              setPrefsOpen(false);
            }
          }}
        />
      ) : null}
    </ConsentContext.Provider>
  );
}

export { CONSENT_CHANGE_EVENT };
