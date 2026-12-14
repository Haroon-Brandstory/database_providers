import nodemailer from "nodemailer";
import { formatConsentEvidence, sanitizeEnquiryConsent } from "@/lib/formConsent";
import { appendLeadToSheet, normalizeLeadSource } from "@/lib/leadSheet";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function teamEmailHtml({ name, businessEmail, mobileNumber, companyName, message, consentEvidence, source }) {
  const year = new Date().getFullYear();
  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #333; background-color: #f4f6fb; padding: 30px;">
    <div style="max-width: 640px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.08);">
      <div style="background-color: #001667; color: #fff; padding: 22px 30px;">
        <p style="margin: 0 0 4px; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.85;">The Database Providers</p>
        <h2 style="margin: 0; font-size: 22px; font-weight: 600;">New Website Lead</h2>
      </div>
      <div style="padding: 28px 30px;">
        <p style="margin: 0 0 18px; color: #555; font-size: 15px; line-height: 1.5;">
          A new enquiry was submitted from the website. Details below:
        </p>
        <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; width: 140px; color: #001667; font-weight: 600; vertical-align: top;">Source</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #222;">${source}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; width: 140px; color: #001667; font-weight: 600; vertical-align: top;">Name</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #222;">${name}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #001667; font-weight: 600; vertical-align: top;">Email</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee;">
              <a href="mailto:${businessEmail}" style="color: #0133E9; text-decoration: none;">${businessEmail}</a>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #001667; font-weight: 600; vertical-align: top;">Phone</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #222;">${mobileNumber}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #001667; font-weight: 600; vertical-align: top;">Company</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #eee; color: #222;">${companyName}</td>
          </tr>
        </table>
        <p style="margin: 22px 0 8px; color: #001667; font-weight: 600;">Message</p>
        <div style="background: #f6f8fc; padding: 14px 16px; border-radius: 8px; border-left: 4px solid #0133E9; color: #222; line-height: 1.6; white-space: pre-wrap;">${message}</div>
        <p style="margin: 22px 0 8px; color: #001667; font-weight: 600;">Consent record</p>
        <div style="background: #f6f8fc; padding: 14px 16px; border-radius: 8px; color: #222; line-height: 1.6;">${consentEvidence}</div>
      </div>
      <div style="background-color: #f0f2f7; padding: 16px 30px; font-size: 12px; text-align: center; color: #666;">
        <p style="margin: 0;">Auto-generated from thedatabaseproviders.com.</p>
        <p style="margin: 6px 0 0;">© ${year} The Database Providers. All rights reserved.</p>
      </div>
    </div>
  </div>`;
}

function thankYouEmailHtml({ name }) {
  const year = new Date().getFullYear();
  const firstName = name.split(/\s+/)[0] || name;
  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #333; background-color: #f4f6fb; padding: 30px;">
    <div style="max-width: 640px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.08);">
      <div style="background-color: #001667; color: #fff; padding: 22px 30px;">
        <p style="margin: 0 0 4px; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.85;">The Database Providers</p>
        <h2 style="margin: 0; font-size: 22px; font-weight: 600;">Thank you for reaching out</h2>
      </div>
      <div style="padding: 28px 30px; line-height: 1.65; font-size: 15px; color: #333;">
        <p style="margin: 0 0 14px;">Hi ${firstName},</p>
        <p style="margin: 0 0 14px;">
          Thank you for contacting <strong>The Database Providers</strong>. We have received your message and our team will get back to you shortly.
        </p>
        <p style="margin: 0 0 14px;">
          In the meantime, if you have any additional details to share, feel free to reply to this email.
        </p>
        <p style="margin: 24px 0 0;">
          Best regards,<br />
          <strong>The Database Providers Team</strong><br />
          <a href="https://thedatabaseproviders.com" style="color: #0133E9; text-decoration: none;">thedatabaseproviders.com</a>
        </p>
      </div>
      <div style="background-color: #f0f2f7; padding: 16px 30px; font-size: 12px; text-align: center; color: #666;">
        <p style="margin: 0;">This is an automated confirmation of your contact form submission.</p>
        <p style="margin: 6px 0 0;">© ${year} The Database Providers. All rights reserved.</p>
      </div>
    </div>
  </div>`;
}

export async function POST(req) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const businessEmail = String(body.businessEmail ?? "").trim();
    const mobileNumber = String(body.mobileNumber ?? "").trim();
    const companyName = String(body.companyName ?? "").trim();
    const message = String(body.message ?? "").trim();
    const source = normalizeLeadSource(body.source, body.formId);
    const consent = sanitizeEnquiryConsent(body);

    if (!name || !businessEmail || !mobileNumber || !companyName || !message) {
      return Response.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(businessEmail)) {
      return Response.json({ error: "Invalid email address" }, { status: 400 });
    }

    const safe = {
      name: escapeHtml(name),
      businessEmail: escapeHtml(businessEmail),
      mobileNumber: escapeHtml(mobileNumber),
      companyName: escapeHtml(companyName),
      message: escapeHtml(message),
      consentEvidence: escapeHtml(formatConsentEvidence(consent)),
      source: escapeHtml(source),
    };

    const sheetResult = await appendLeadToSheet({
      timestamp: new Date().toISOString(),
      source,
      name,
      email: businessEmail,
      phone: mobileNumber,
      company: companyName,
      message,
      pageUrl: consent.pageUrl,
      formId: consent.formId,
      emailMarketingConsent: consent.emailMarketingConsent,
      consentTimestamp: consent.consentTimestamp,
    });

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return Response.json(
        { error: "Email is not configured", sheetSaved: sheetResult.ok },
        { status: 500 }
      );
    }

    const transporter = createTransporter();
    const from = `"The Database Providers" <${process.env.SMTP_USER}>`;
    const sourceLabel = source === "isChatbot" ? "Chatbot" : "Contact Us";

    await Promise.all([
      transporter.sendMail({
        from,
        to: "leads@brandstory.in,bala@brandstory.in",
        cc: "sales@thedatabaseproviders.com,madhavan@brandstory.in,sapthagiri@brandstory.in",
        replyTo: businessEmail,
        subject: `New ${sourceLabel} Enquiry — ${name}`,
        html: teamEmailHtml(safe),
      }),
      transporter.sendMail({
        from,
        to: businessEmail,
        subject: "Thank you for contacting The Database Providers",
        html: thankYouEmailHtml(safe),
      }),
    ]);

    return Response.json({ success: true, sheetSaved: sheetResult.ok });
  } catch (error) {
    console.error("Contact email error:", error);
    return Response.json({ error: error.message || "Error sending email" }, { status: 500 });
  }
}
