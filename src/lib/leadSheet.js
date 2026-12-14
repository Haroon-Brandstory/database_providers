import "server-only";

import { GoogleAuth } from "google-auth-library";
import { sheets } from "@googleapis/sheets";

const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const LEADS_TAB = "Leads";
const HEADER_ROW = [
    "Timestamp",
    "Source",
    "Name",
    "Email",
    "Phone",
    "Company",
    "Message",
    "Page URL",
    "Form ID",
    "Email Marketing Consent",
    "Consent Timestamp",
];

let sheetsClientPromise = null;

export function normalizeLeadSource(source, formId) {
    if (source === "isChatbot" || source === "isContactUs") return source;
    if (String(formId || "") === "lead-chat") return "isChatbot";
    return "isContactUs";
}

function getGoogleCredentials() {
    const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

    if (!clientEmail || !privateKey) return null;

    return {
        client_email: clientEmail,
        private_key: privateKey,
    };
}

function getLeadsSpreadsheetId() {
    return (
        process.env.GOOGLE_LEADS_SPREADSHEET_ID ||
        process.env.GOOGLE_SHEETS_SPREADSHEET_ID ||
        ""
    );
}

function getLeadsRange() {
    return process.env.GOOGLE_LEADS_SHEET_RANGE || `${LEADS_TAB}!A:K`;
}

async function getSheetsClient() {
    if (sheetsClientPromise) return sheetsClientPromise;

    const credentials = getGoogleCredentials();
    if (!credentials) return null;

    sheetsClientPromise = (async () => {
        const auth = new GoogleAuth({
            credentials,
            scopes: [SHEETS_SCOPE],
        });
        return sheets({ version: "v4", auth });
    })();

    return sheetsClientPromise;
}

async function ensureLeadsTab(client, spreadsheetId) {
    const meta = await client.spreadsheets.get({
        spreadsheetId,
        fields: "sheets.properties.title",
    });
    const titles = (meta.data.sheets || []).map((sheet) => sheet.properties?.title);
    if (titles.includes(LEADS_TAB)) return;

    await client.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
            requests: [{ addSheet: { properties: { title: LEADS_TAB } } }],
        },
    });
}

async function ensureHeaderRow(client, spreadsheetId) {
    const headerRange = `${LEADS_TAB}!A1:K1`;
    const existing = await client.spreadsheets.values.get({
        spreadsheetId,
        range: headerRange,
    });
    const first = existing.data.values?.[0] || [];
    if (first.length > 0) return;

    await client.spreadsheets.values.update({
        spreadsheetId,
        range: headerRange,
        valueInputOption: "RAW",
        requestBody: { values: [HEADER_ROW] },
    });
}

export async function appendLeadToSheet(lead) {
    const spreadsheetId = getLeadsSpreadsheetId();
    const client = await getSheetsClient();

    if (!spreadsheetId || !client) {
        return { ok: false, error: "Google Sheets is not configured" };
    }

    try {
        await ensureLeadsTab(client, spreadsheetId);
        await ensureHeaderRow(client, spreadsheetId);

        await client.spreadsheets.values.append({
            spreadsheetId,
            range: getLeadsRange(),
            valueInputOption: "USER_ENTERED",
            insertDataOption: "INSERT_ROWS",
            requestBody: {
                values: [
                    [
                        lead.timestamp || new Date().toISOString(),
                        lead.source,
                        lead.name,
                        lead.email,
                        lead.phone,
                        lead.company,
                        lead.message,
                        lead.pageUrl || "",
                        lead.formId || "",
                        lead.emailMarketingConsent ? "yes" : "no",
                        lead.consentTimestamp || "",
                    ],
                ],
            },
        });

        return { ok: true };
    } catch (error) {
        console.error("Lead sheet append error:", error?.message || error);
        return { ok: false, error: error?.message || "Failed to store lead" };
    }
}
