"use client";

export default function EnquiryConsentFields({
  emailMarketingConsent,
  onEmailMarketingChange,
  idPrefix = "enquiry",
}) {
  const checkboxId = `${idPrefix}-email-marketing`;

  return (
    <div className="space-y-3">
      <p className="text-[13px] leading-relaxed text-[#51525C]">
        By submitting this form, you agree that Database Providers may use the information you
        provide to respond to your enquiry and manage the potential business relationship. Your
        information will be stored in monday CRM and handled as described in our{" "}
        <a href="/privacy-policy/" className="text-[#0133E9] underline">
          Privacy Policy
        </a>
        .
      </p>
      <label htmlFor={checkboxId} className="flex cursor-pointer items-start gap-2 text-[13px] leading-relaxed text-[#222]">
        <input
          id={checkboxId}
          type="checkbox"
          checked={emailMarketingConsent === true}
          onChange={(event) => onEmailMarketingChange(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#0133E9]"
        />
        <span>
          I would like to receive useful marketing insights, service updates and invitations from
          Database Providers by email. I can unsubscribe at any time.
        </span>
      </label>
    </div>
  );
}
