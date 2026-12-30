"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  claimAdmin,
  clearSessionCookie,
  createSession,
  createUser,
  destroySession,
  destroySessionsForUser,
  findUserByEmail,
  findUserById,
  getSessionUser,
  hasAuthSecret,
  isOwnerEmail,
  setupCodeMatches,
  updateUserPassword,
} from "@/lib/auth";
import { ensureChannelForUser, usernameTaken } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { isValidUsername, normalizeUsername } from "@/lib/usernames";
import {
  getEmailFrom,
  hasResendApiKey,
  isAllowedSender,
  sendPasswordResetEmail,
} from "@/lib/email";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  allowPasswordResetRequest,
  consumePasswordResetToken,
  createResetToken,
  hashResetToken,
  storePasswordResetToken,
} from "@/lib/password-reset";
import { siteOrigin } from "@/lib/site";
import { isValidEmail, normalizeEmail } from "@/lib/urls";

export type AuthFormState = {
  error?: string;
  success?: string;
};

const RESET_REQUEST_SUCCESS =
  "Om det finns ett konto med den adressen har vi skickat ett mejl med en länk för att välja ett nytt lösenord.";

function missingConfigError(): string | null {
  if (!hasDatabaseUrl()) {
    return "Databasen är inte konfigurerad ännu. Försök igen senare.";
  }
  if (!hasAuthSecret()) {
    return "Inloggningen är inte konfigurerad ännu. Försök igen senare.";
  }
  return null;
}

export async function signupAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const configError = missingConfigError();
  if (configError) {
    return { error: configError };
  }

  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!isValidUsername(username)) {
    return { error: "Välj ett användarnamn med 3–25 tecken: bokstäver, siffror, bindestreck eller understreck." };
  }
  if (await usernameTaken(username)) {
    return { error: "Användarnamnet är upptaget." };
  }
  if (!isValidEmail(email)) {
    return { error: "Ange en giltig e-postadress." };
  }
  if (password.length < 8) {
    return { error: "Lösenordet måste vara minst 8 tecken." };
  }
  if (password !== confirm) {
    return { error: "Lösenorden matchar inte." };
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    return { error: "Det finns redan ett konto med den e-postadressen." };
  }

  const user = await createUser(email, await hashPassword(password));
  await ensureChannelForUser(user.id, username);
  await createSession(user.id);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const configError = missingConfigError();
  if (configError) {
    return { error: configError };
  }

  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const nextPath = String(formData.get("next") ?? "/");

  if (!isValidEmail(email) || password.length === 0) {
    return { error: "Fel e-post eller lösenord." };
  }

  const user = await findUserByEmail(email);
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return { error: "Fel e-post eller lösenord." };
  }

  await ensureChannelForUser(user.id);
  await createSession(user.id);
  revalidatePath("/", "layout");
  redirect(nextPath.startsWith("/") ? nextPath : "/");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function claimAdminAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const configError = missingConfigError();
  if (configError) {
    return { error: configError };
  }

  const user = await getSessionUser();
  if (!user) {
    return { error: "Logga in först." };
  }
  if (!isOwnerEmail(user.email)) {
    return { error: "Det här kontot kan inte bli administratör." };
  }
  if (!process.env.ADMIN_SETUP_CODE) {
    return { error: "Administratörskoden är inte konfigurerad." };
  }

  const code = String(formData.get("code") ?? "");
  if (!setupCodeMatches(code)) {
    return { error: "Fel installationskod." };
  }

  await claimAdmin(user.id);
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function requestPasswordResetAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const configError = missingConfigError();
  if (configError) {
    return { error: configError };
  }

  const emailConfigured =
    hasResendApiKey() && isAllowedSender(getEmailFrom());
  if (!hasResendApiKey()) {
    console.error("RESEND_API_KEY saknas. Kunde inte skicka återställningsmejl.");
  } else if (!isAllowedSender(getEmailFrom())) {
    console.error("EMAIL_FROM måste vara en adress på irlgamers.se.");
  }

  if (!emailConfigured && process.env.NODE_ENV === "production") {
    return { error: "Det gick inte att skicka mejl just nu. Försök igen senare." };
  }

  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!isValidEmail(email)) {
    return { error: "Ange en giltig e-postadress." };
  }

  try {
    const allowed = await allowPasswordResetRequest(email);
    if (!allowed) {
      return { success: RESET_REQUEST_SUCCESS };
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return { success: RESET_REQUEST_SUCCESS };
    }

    const token = createResetToken();
    await storePasswordResetToken(user.id, hashResetToken(token));
    const resetUrl = `${siteOrigin()}/aterstall-losenord?token=${encodeURIComponent(token)}`;

    if (process.env.NODE_ENV !== "production") {
      console.info(`Återställningslänk för lokal testning: ${resetUrl}`);
    }

    if (!emailConfigured) {
      return { success: RESET_REQUEST_SUCCESS };
    }

    const sent = await sendPasswordResetEmail(user.email, resetUrl);
    if (!sent && process.env.NODE_ENV === "production") {
      await consumePasswordResetToken(token);
    }

    return { success: RESET_REQUEST_SUCCESS };
  } catch (error) {
    console.error("Kunde inte hantera begäran om nytt lösenord.", error);
    return { error: "Något gick fel. Försök igen senare." };
  }
}

export async function resetPasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const configError = missingConfigError();
  if (configError) {
    return { error: configError };
  }

  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) {
    return { error: "Lösenordet måste vara minst 8 tecken." };
  }
  if (password !== confirm) {
    return { error: "Lösenorden matchar inte." };
  }

  const reset = await consumePasswordResetToken(token);
  if (!reset) {
    return {
      error: "Länken är ogiltig eller har gått ut. Begär en ny återställningslänk.",
    };
  }

  await updateUserPassword(reset.user_id, await hashPassword(password));
  await destroySessionsForUser(reset.user_id);
  await clearSessionCookie();
  revalidatePath("/", "layout");
  redirect("/aterstall-losenord/klart");
}

export async function changePasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const configError = missingConfigError();
  if (configError) {
    return { error: configError };
  }

  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return { error: "Logga in först." };
  }

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!currentPassword) {
    return { error: "Ange ditt nuvarande lösenord." };
  }
  if (password.length < 8) {
    return { error: "Lösenordet måste vara minst 8 tecken." };
  }
  if (password !== confirm) {
    return { error: "Lösenorden matchar inte." };
  }

  const user = await findUserById(sessionUser.id);
  if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
    return { error: "Nuvarande lösenord stämmer inte." };
  }

  await updateUserPassword(user.id, await hashPassword(password));
  await destroySessionsForUser(user.id);
  await createSession(user.id);
  revalidatePath("/", "layout");

  return { success: "Ditt lösenord är uppdaterat." };
}
