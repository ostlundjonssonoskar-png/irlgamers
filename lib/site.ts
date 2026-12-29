const PRODUCTION_ORIGIN = "https://www.irlgamers.se";

function originFromEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function siteOrigin(): string {
  const configured = originFromEnv(process.env.SITE_URL);
  if (configured) {
    return configured;
  }

  if (process.env.SITE_URL?.trim()) {
    console.error("SITE_URL är ogiltig. Använder den fasta sajtadressen i stället.");
  }

  if (
    process.env.VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production"
  ) {
    return PRODUCTION_ORIGIN;
  }

  return "http://localhost:3000";
}
