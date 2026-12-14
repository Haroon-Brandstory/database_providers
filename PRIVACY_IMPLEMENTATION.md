# Privacy / consent implementation

Draft operational notes for Database Providers. Not legal advice. Counsel should review copy before publication.

## What shipped

- Custom consent banner with Accept all, Reject all, and Manage preferences
- Google Consent Mode v2 defaults denied before GTM `GTM-WWP5P6K4`
- Footer controls: Cookie Preferences, Your Privacy Choices
- Enquiry notice + optional email marketing checkbox on contact form and lead chat
- Consent evidence stored with enquiry email and monday lead notes
- `/cookie-policy/` rewritten with a placeholder cookie table

## Consent categories

| Category | Default | Maps to |
|---|---|---|
| Necessary | on | consent record, chat session |
| Analytics | off | Google Consent Mode `analytics_storage` |
| Experience | off | Microsoft Clarity `analytics_Storage` |
| Advertising | off | Consent Mode ads signals + Clarity `ad_Storage` |

Global Privacy Control forces advertising off.

## GTM work still required

IDs were not provided. The app gates Google tags through Consent Mode and sends Clarity consent signals. In GTM:

1. Turn on Consent Mode for GA4 / Google tags.
2. Require analytics consent before GA4 fires.
3. Require experience/session consent before Clarity fires. Do not rely on page-view triggers alone.
4. Do not put name, email, phone, company, or message into `dataLayer`.
5. Export the container and complete the cookie scan: no choice, reject, each category, accept all.

## Cookie scan TODO

Run a production scan and replace placeholder rows on `/cookie-policy/`. Do not invent cookie names.

## Legal review TODO

Draft banner and cookie-policy copy uses Database Providers branding. Counsel should approve wording, retention, and vendor statements before go-live.
