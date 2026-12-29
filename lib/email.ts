const DEFAULT_EMAIL_FROM = "IRLGamers <noreply@irlgamers.se>";

export function getEmailFrom(): string {
  const configured = process.env.EMAIL_FROM?.trim();
  return configured || DEFAULT_EMAIL_FROM;
}

function extractEmailAddress(from: string): string | null {
  const angled = from.match(/<([^>]+)>/);
  const email = (angled?.[1] ?? from).trim().toLowerCase();
  return email.includes("@") ? email : null;
}

export function isAllowedSender(from: string): boolean {
  const email = extractEmailAddress(from);
  if (!email) {
    return false;
  }

  const domain = email.split("@")[1];
  return domain === "irlgamers.se" || Boolean(domain?.endsWith(".irlgamers.se"));
}

export function hasResendApiKey(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export async function sendEmail(input: SendEmailInput): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = getEmailFrom();

  if (!apiKey) {
    console.error("RESEND_API_KEY saknas. Kunde inte skicka e-post.");
    return false;
  }

  if (!isAllowedSender(from)) {
    console.error("EMAIL_FROM måste vara en adress på irlgamers.se.");
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: input.html,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("Resend kunde inte skicka e-post.", response.status, detail);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Kunde inte skicka e-post via Resend.", error);
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
): Promise<boolean> {
  const subject = "Återställ ditt lösenord på IRLGamers";
  const safeUrl = escapeHtml(resetUrl);
  const text = [
    "Hej!",
    "",
    "Någon har begärt att återställa lösenordet för ditt IRLGamers-konto.",
    "",
    "Öppna länken nedan för att välja ett nytt lösenord. Länken gäller i en timme och kan bara användas en gång.",
    "",
    resetUrl,
    "",
    "Om du inte begärde detta kan du ignorera mejlet. Ditt lösenord ändras inte.",
    "",
    "IRLGamers",
  ].join("\n");

  const html = `
    <p>Hej!</p>
    <p>Någon har begärt att återställa lösenordet för ditt IRLGamers-konto.</p>
    <p>Öppna länken nedan för att välja ett nytt lösenord. Länken gäller i en timme och kan bara användas en gång.</p>
    <p><a href="${safeUrl}">Välj nytt lösenord</a></p>
    <p>Om du inte begärde detta kan du ignorera mejlet. Ditt lösenord ändras inte.</p>
    <p>IRLGamers</p>
  `;

  return sendEmail({ to, subject, text, html });
}
