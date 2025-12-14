import crypto from "crypto";
import nodemailer from "nodemailer";
import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

// Prefer generic SMTP if provided; fallback to Outlook-specific vars
const smtpUser = process.env.SMTP_USER || process.env.OUTLOOK_SMTP_USER;
const smtpPass = process.env.SMTP_PASS || process.env.OUTLOOK_SMTP_PASS;
const smtpHost =
  process.env.SMTP_HOST ||
  process.env.OUTLOOK_SMTP_HOST ||
  "smtp.office365.com";
const smtpPort = Number(
  process.env.SMTP_PORT || process.env.OUTLOOK_SMTP_PORT || 587
);

const outlookTransporter =
  smtpUser && smtpPass
    ? nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465 ? true : false, // 465 SSL, otherwise STARTTLS
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        tls: {
          ciphers: "TLSv1.2",
        },
      })
    : null;

function getBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_BASE_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000")
  );
}

async function sendWithOutlook(to: string, subject: string, text: string) {
  if (!outlookTransporter) {
    throw new Error("Outlook transporter is not configured");
  }

  await outlookTransporter.sendMail({
    from:
      process.env.SMTP_FROM_EMAIL ||
      process.env.OUTLOOK_FROM_EMAIL ||
      smtpUser ||
      "no-reply@yourdomain.com",
    to,
    subject,
    text,
  });
}

async function sendWithResend(to: string, subject: string, text: string) {
  if (!resend) {
    throw new Error("Resend is not configured");
  }

  const result = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "no-reply@yourdomain.com", // must be verified in Resend
    to,
    subject,
    text,
  });

  if (result.error) {
    throw new Error(result.error.message || "Failed to send email via Resend");
  }
}

/**
 * Generate a secure random token for email verification
 */
export function generateVerificationToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Send verification email (prefers Outlook SMTP, falls back to Resend)
 */
export async function sendVerificationEmail(
  email: string,
  name?: string,
  verificationToken?: string
): Promise<void> {
  if (!email.endsWith("@student.nust.edu.pk")) {
    throw new Error("Only NUST student emails are allowed");
  }

  const verificationUrl = `${getBaseUrl()}/auth/verify-email?token=${verificationToken}`;

  const emailText = `
Hello${name ? ` ${name}` : ""},

Thank you for registering with Lost and Found Hub. Please verify your email address by clicking the link below:

${verificationUrl}

This link will expire in 24 hours.

If you did not create an account, ignore this email.
`;

  const devMode = process.env.NODE_ENV === "development";
  const subject = "Verify your email address";

  if (!outlookTransporter && !resend) {
    if (devMode) {
      console.log("=".repeat(60));
      console.log("📧 EMAIL VERIFICATION (DEV MODE)");
      console.log("To:", email);
      console.log("Verification URL:", verificationUrl);
      console.log("=".repeat(60));
      return;
    }

    throw new Error("No email provider configured for verification emails");
  }

  // Prefer Outlook (student inbox) when configured
  if (outlookTransporter) {
    try {
      await sendWithOutlook(email, subject, emailText);
      return;
    } catch (error) {
      console.error(
        "Outlook email send failed, attempting Resend fallback:",
        error
      );
    }
  }

  if (resend) {
    try {
      await sendWithResend(email, subject, emailText);
      return;
    } catch (error) {
      console.error("Resend email error:", error);
      if (devMode) {
        console.log("=".repeat(60));
        console.log("📧 EMAIL VERIFICATION (DEV MODE FALLBACK)");
        console.log("To:", email);
        console.log("Verification URL:", verificationUrl);
        console.log("=".repeat(60));
        return;
      }
      throw new Error(
        error instanceof Error
          ? `Failed to send verification email: ${error.message}`
          : "Failed to send verification email"
      );
    }
  }

  throw new Error("Failed to send verification email: no provider succeeded");
}
