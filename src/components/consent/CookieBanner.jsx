"use client";

import { useEffect, useId, useRef } from "react";

const CATEGORY_COPY = [
  {
    id: "necessary",
    title: "Strictly necessary",
    body: "Required for security, consent records, and form operation. Always on.",
    locked: true,
  },
  {
    id: "analytics",
    title: "Analytics",
    body: "Helps us measure visits, page use, and enquiry conversions, including Google Analytics 4.",
    locked: false,
  },
  {
    id: "experience",
    title: "Experience / session analytics",
    body: "Helps us understand page interactions, heatmaps, and session playback, including Microsoft Clarity.",
    locked: false,
  },
  {
    id: "advertising",
    title: "Advertising",
    body: "Used only if advertising tags are installed and you allow them. Kept off when Global Privacy Control is on.",
    locked: false,
  },
];

export default function CookieBanner({
  prefsOpen,
  draft,
  gpcEnabled,
  onDraftChange,
  onAcceptAll,
  onRejectAll,
  onManage,
  onSave,
  onClosePrefs,
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const firstButtonRef = useRef(null);

  useEffect(() => {
    firstButtonRef.current?.focus();
  }, [prefsOpen]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && prefsOpen) {
        onClosePrefs();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prefsOpen, onClosePrefs]);

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 z-[10000] p-3 sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="pointer-events-auto w-full max-w-[min(100vw-1.5rem,420px)] rounded-[20px] border border-[#D6E4FF] bg-white p-4 text-[#151A2D] shadow-[0_16px_40px_rgba(0,22,103,0.18)] sm:max-w-[420px] sm:p-5"
      >
        <h2 id={titleId} className="text-[18px] font-semibold text-[#001667]">
          {prefsOpen ? "Cookie Preferences" : "Cookies and privacy choices"}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-[#393939]">
          We use necessary cookies to run this site. Optional cookies stay off until you Accept all or
          save preferences. Manage preferences starts with categories on; uncheck any you do not want.
          Rejecting optional cookies is as easy as accepting them. Read the{" "}
          <a href="/cookie-policy/" className="text-[#0133E9] underline">
            Cookie Policy
          </a>{" "}
          and{" "}
          <a href="/privacy-policy/" className="text-[#0133E9] underline">
            Privacy Policy
          </a>
          .
        </p>

        {gpcEnabled ? (
          <p className="mt-2 text-[13px] text-[#001667]" role="status">
            Global Privacy Control is on. Advertising cookies stay off.
          </p>
        ) : null}

        {prefsOpen ? (
          <div className="mt-4 space-y-3">
            {CATEGORY_COPY.map((category) => {
              const checked = category.locked ? true : draft[category.id] === true;
              const disabled = category.locked || (category.id === "advertising" && gpcEnabled);
              return (
                <label
                  key={category.id}
                  className="flex cursor-pointer items-start gap-3 rounded-[14px] border border-[#E8ECF6] bg-[#F8FAFF] p-3"
                >
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[#0133E9]"
                    checked={checked}
                    disabled={disabled}
                    onChange={(event) =>
                      onDraftChange((prev) => ({
                        ...prev,
                        necessary: true,
                        [category.id]: event.target.checked,
                      }))
                    }
                  />
                  <span>
                    <span className="block text-[14px] font-medium text-[#001667]">{category.title}</span>
                    <span className="mt-1 block text-[13px] leading-relaxed text-[#51525C]">
                      {category.body}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        ) : null}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {prefsOpen ? (
            <>
              <button
                ref={firstButtonRef}
                type="button"
                onClick={onSave}
                className="min-h-11 flex-1 cursor-pointer rounded-full bg-[#0133E9] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#001444]"
              >
                Save preferences
              </button>
              <button
                type="button"
                onClick={onRejectAll}
                className="min-h-11 flex-1 cursor-pointer rounded-full border border-[#0133E9] px-4 py-2.5 text-[14px] font-medium text-[#0133E9] hover:bg-[#F4F8FF]"
              >
                Reject all
              </button>
              <button
                type="button"
                onClick={onClosePrefs}
                className="min-h-11 cursor-pointer rounded-full px-4 py-2.5 text-[14px] font-medium text-[#51525C] hover:text-[#0133E9]"
              >
                Back
              </button>
            </>
          ) : (
            <>
              <button
                ref={firstButtonRef}
                type="button"
                onClick={onAcceptAll}
                className="min-h-11 flex-1 cursor-pointer rounded-full bg-[#0133E9] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#001444]"
              >
                Accept all
              </button>
              <button
                type="button"
                onClick={onRejectAll}
                className="min-h-11 flex-1 cursor-pointer rounded-full border border-[#0133E9] px-4 py-2.5 text-[14px] font-medium text-[#0133E9] hover:bg-[#F4F8FF]"
              >
                Reject all
              </button>
              <button
                type="button"
                onClick={onManage}
                className="min-h-11 flex-1 cursor-pointer rounded-full border border-[#D8DEEE] px-4 py-2.5 text-[14px] font-medium text-[#151A2D] hover:border-[#0133E9] hover:text-[#0133E9]"
              >
                Manage preferences
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
