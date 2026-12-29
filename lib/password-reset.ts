import { createHash, randomBytes } from "crypto";
import { query } from "@/lib/db";

const TOKEN_TTL_MS = 60 * 60 * 1000;
const MIN_REQUEST_INTERVAL_MS = 60 * 1000;
const REQUEST_WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 5;

type ResetTokenRow = {
  user_id: string;
  email: string;
};

type ThrottleRow = {
  window_started_at: Date;
  request_count: number;
  last_requested_at: Date;
};

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createResetToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function allowPasswordResetRequest(email: string): Promise<boolean> {
  const existing = await query<ThrottleRow>(
    `SELECT window_started_at, request_count, last_requested_at
     FROM password_reset_requests
     WHERE email = $1`,
    [email],
  );
  const row = existing.rows[0];
  const now = Date.now();

  if (row) {
    const lastRequested = new Date(row.last_requested_at).getTime();
    const windowStarted = new Date(row.window_started_at).getTime();
    const inWindow = now - windowStarted < REQUEST_WINDOW_MS;

    if (now - lastRequested < MIN_REQUEST_INTERVAL_MS) {
      return false;
    }
    if (inWindow && row.request_count >= MAX_REQUESTS_PER_WINDOW) {
      return false;
    }

    if (inWindow) {
      await query(
        `UPDATE password_reset_requests
         SET request_count = request_count + 1, last_requested_at = now()
         WHERE email = $1`,
        [email],
      );
    } else {
      await query(
        `UPDATE password_reset_requests
         SET window_started_at = now(), request_count = 1, last_requested_at = now()
         WHERE email = $1`,
        [email],
      );
    }
    return true;
  }

  await query(
    `INSERT INTO password_reset_requests (email, window_started_at, request_count, last_requested_at)
     VALUES ($1, now(), 1, now())
     ON CONFLICT (email) DO NOTHING`,
    [email],
  );
  return true;
}

export async function storePasswordResetToken(
  userId: string,
  tokenHash: string,
): Promise<void> {
  await query(
    `UPDATE password_reset_tokens
     SET used_at = now()
     WHERE user_id = $1 AND used_at IS NULL`,
    [userId],
  );

  const expires = new Date(Date.now() + TOKEN_TTL_MS);
  await query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expires.toISOString()],
  );
}

export async function findValidPasswordReset(
  token: string,
): Promise<ResetTokenRow | null> {
  if (!token) {
    return null;
  }

  const result = await query<ResetTokenRow>(
    `SELECT password_reset_tokens.user_id::text, users.email
     FROM password_reset_tokens
     JOIN users ON users.id = password_reset_tokens.user_id
     WHERE password_reset_tokens.token_hash = $1
       AND password_reset_tokens.used_at IS NULL
       AND password_reset_tokens.expires_at > now()`,
    [hashResetToken(token)],
  );

  return result.rows[0] ?? null;
}

export async function consumePasswordResetToken(
  token: string,
): Promise<ResetTokenRow | null> {
  if (!token) {
    return null;
  }

  const result = await query<ResetTokenRow>(
    `UPDATE password_reset_tokens
     SET used_at = now()
     FROM users
     WHERE password_reset_tokens.token_hash = $1
       AND password_reset_tokens.used_at IS NULL
       AND password_reset_tokens.expires_at > now()
       AND users.id = password_reset_tokens.user_id
     RETURNING password_reset_tokens.user_id::text, users.email`,
    [hashResetToken(token)],
  );

  return result.rows[0] ?? null;
}
