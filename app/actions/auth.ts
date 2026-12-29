"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  claimAdmin,
  createSession,
  createUser,
  destroySession,
  findUserByEmail,
  getSessionUser,
  hasAuthSecret,
  isOwnerEmail,
  setupCodeMatches,
} from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { isValidEmail, normalizeEmail } from "@/lib/urls";

export type AuthFormState = {
  error?: string;
};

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
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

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
