import { createTransport } from "nodemailer";

/**
 * Sends the unlock code. Uses Gmail SMTP when GMAIL_USER and GMAIL_APP_PASSWORD
 * are set (app password from Google account > Security > App passwords), else
 * Resend when RESEND_API_KEY is set. Server only.
 */
export async function sendUnlockCode(to: string, code: string, ttlMinutes: number) {
  const subject = `AvaDash unlock code: ${code}`;
  const text = [
    `Your code to unlock all data in the AvaDash dashboard:`,
    ``,
    `    ${code}`,
    ``,
    `The code is valid for ${ttlMinutes} minutes. If you did not request it, ignore this e-mail.`,
  ].join("\n");

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (gmailUser && gmailPass) {
    const transport = createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: gmailUser, pass: gmailPass },
    });
    await transport.sendMail({ from: `AvaDash <${gmailUser}>`, to, subject, text });
    return;
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM?.trim() || "AvaDash <onboarding@resend.dev>",
        to: [to],
        subject,
        text,
      }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    return;
  }

  // Local development without mail credentials: print the code to the server log
  if (process.env.NODE_ENV === "development") {
    console.info(`[unlock] no mailer configured, code for ${to}: ${code}`);
    return;
  }

  throw new Error("No mailer configured: set GMAIL_USER + GMAIL_APP_PASSWORD or RESEND_API_KEY");
}
