"use client";

import { openConsentPreferences } from "@/lib/consent";

export default function FooterConsentLinks() {
  return (
    <>
      <span>|</span>
      <span>
        <button
          type="button"
          onClick={openConsentPreferences}
          className="cursor-pointer bg-transparent p-0 text-inherit hover:underline"
        >
          Cookie Preferences
        </button>
      </span>
      <span>|</span>
      <span>
        <button
          type="button"
          onClick={openConsentPreferences}
          className="cursor-pointer bg-transparent p-0 text-inherit hover:underline"
        >
          Your Privacy Choices
        </button>
      </span>
    </>
  );
}
