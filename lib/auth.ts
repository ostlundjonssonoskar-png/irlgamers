import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { OWNER_EMAIL, SESSION_COOKIE, SESSION_DAYS } from "@/lib/constants";
import { hasDatabaseUrl, query } from "@/lib/db";
import { normalizeEmail } from "@/lib/urls";

export type SessionUser = {
  id: string;
  email: string;
  isAdmin: boolean;
};

type UserRow = {
  id: string;
  email: string;
  is_admin: boolean;
  password_hash: string;
};

function getAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  return secret && secret.length >= 16 ? secret : null;
}

export function hasAuthSecret(): boolean {
  return getAuthSecret() !== null;
}

function signSessionId(sessionId: string, secret: string): string {
  return createHmac("sha256", secret).update(sessionId).digest("base64url");
}

function encodeCookie(sessionId: string, secret: string): string {
  return `${sessionId}.${signSessionId(sessionId, secret)}`;
}

function decodeCookie(value: string, secret: string): string | null {
  const separator = value.lastIndexOf(".");
  if (separator <= 0) {
    return null;
  }

  const sessionId = value.slice(0, separator);
  const signature = value.slice(separator + 1);
  const expected = signSessionId(sessionId, secret);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  return sessionId;
}

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires,
  };
}

export async function createSession(userId: string): Promise<void> {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error("AUTH_SECRET saknas");
  }

  const sessionId = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await query(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)",
    [sessionId, userId, expires.toISOString()],
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, encodeCookie(sessionId, secret), cookieOptions(expires));
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const secret = getAuthSecret();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;

  if (raw && secret && hasDatabaseUrl()) {
    const sessionId = decodeCookie(raw, secret);
    if (sessionId) {
      await query("DELETE FROM sessions WHERE id = $1", [sessionId]);
    }
  }

  cookieStore.set(SESSION_COOKIE, "", {
    ...cookieOptions(new Date(0)),
    maxAge: 0,
  });
}

async function readSessionUser(): Promise<SessionUser | null> {
  if (!hasDatabaseUrl()) {
    return null;
  }

  const secret = getAuthSecret();
  if (!secret) {
    return null;
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) {
    return null;
  }

  const sessionId = decodeCookie(raw, secret);
  if (!sessionId) {
    return null;
  }

  const result = await query<UserRow>(
    `SELECT users.id::text, users.email, users.is_admin, users.password_hash
     FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.id = $1 AND sessions.expires_at > now()`,
    [sessionId],
  );

  const row = result.rows[0];
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    isAdmin: row.is_admin,
  };
}

export const getSessionUser = cache(readSessionUser);

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("Du måste vara inloggad.");
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.isAdmin) {
    throw new Error("Endast administratörer kan göra detta.");
  }
  return user;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const result = await query<UserRow>(
    `SELECT id::text, email, is_admin, password_hash
     FROM users WHERE email = $1`,
    [normalizeEmail(email)],
  );
  return result.rows[0] ?? null;
}

export async function findUserById(userId: string): Promise<UserRow | null> {
  const result = await query<UserRow>(
    `SELECT id::text, email, is_admin, password_hash
     FROM users WHERE id = $1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

export async function updateUserPassword(
  userId: string,
  passwordHash: string,
): Promise<void> {
  await query("UPDATE users SET password_hash = $1 WHERE id = $2", [
    passwordHash,
    userId,
  ]);
}

export async function destroySessionsForUser(userId: string): Promise<void> {
  await query("DELETE FROM sessions WHERE user_id = $1", [userId]);
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    ...cookieOptions(new Date(0)),
    maxAge: 0,
  });
}

export async function createUser(
  email: string,
  passwordHash: string,
): Promise<SessionUser> {
  const result = await query<UserRow>(
    `INSERT INTO users (email, password_hash, is_admin)
     VALUES ($1, $2, FALSE)
     RETURNING id::text, email, is_admin, password_hash`,
    [normalizeEmail(email), passwordHash],
  );
  const row = result.rows[0];
  return { id: row.id, email: row.email, isAdmin: row.is_admin };
}

export function isOwnerEmail(email: string): boolean {
  return normalizeEmail(email) === OWNER_EMAIL;
}

export function setupCodeMatches(input: string): boolean {
  const expected = process.env.ADMIN_SETUP_CODE;
  if (!expected) {
    return false;
  }

  const inputBuffer = Buffer.from(input);
  const expectedBuffer = Buffer.from(expected);
  if (inputBuffer.length !== expectedBuffer.length) {
    timingSafeEqual(expectedBuffer, expectedBuffer);
    return false;
  }
  return timingSafeEqual(inputBuffer, expectedBuffer);
}

export async function claimAdmin(userId: string): Promise<void> {
  await query("UPDATE users SET is_admin = TRUE WHERE id = $1", [userId]);
}

export async function adminExists(): Promise<boolean> {
  const result = await query<{ exists: boolean }>(
    "SELECT EXISTS(SELECT 1 FROM users WHERE is_admin = TRUE) AS exists",
  );
  return Boolean(result.rows[0]?.exists);
}
