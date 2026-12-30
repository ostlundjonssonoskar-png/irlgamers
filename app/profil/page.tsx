import Link from "next/link";
import { redirect } from "next/navigation";
import { changePasswordAction } from "@/app/actions/auth";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { LogoutButton } from "@/components/LogoutButton";
import { getSessionUser } from "@/lib/auth";
import { getBuyersWallet } from "@/lib/buyers";
import { ensureChannelForUser } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import {
  getSubscriptionForUser,
  isActiveSubscription,
  planLabel,
} from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/profil");
  }

  const subscription =
    hasDatabaseUrl() ? await getSubscriptionForUser(user.id) : null;
  const active = isActiveSubscription(subscription);
  const channel = hasDatabaseUrl() ? await ensureChannelForUser(user.id) : null;
  const wallet = hasDatabaseUrl() ? await getBuyersWallet(user.id) : null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-10 sm:px-8">
      <div>
        <p className="eyebrow">Ditt konto</p>
        <h1 className="display mt-4 text-5xl text-[var(--paper)]">Profil</h1>
      </div>
      <section className="panel space-y-3 p-6">
        <p className="text-sm text-[var(--muted)]">E-post</p>
        <p className="text-lg text-[var(--paper)]">{user.email}</p>
        {user.isAdmin ? (
          <p className="text-sm text-[var(--lime)]">Administratör</p>
        ) : null}
      </section>
      <section className="panel space-y-3 p-6">
        <p className="text-sm text-[var(--muted)]">Buyers</p>
        <p className="text-lg text-[var(--paper)]">{wallet?.balance ?? 0} Buyers</p>
        <p className="text-sm text-[var(--muted)]">Mottagna Buyers: {wallet?.received ?? 0}</p>
        <Link href="/buyers" className="btn-secondary mt-2">
          Köp Buyers
        </Link>
      </section>
      <section className="panel space-y-3 p-6">
        <p className="text-sm text-[var(--muted)]">Kanal</p>
        <p className="text-[var(--soft)]">
          {channel
            ? `Din publika kanal är ${channel.displayName}. E-postadressen visas aldrig på kanalen.`
            : "Livesändningar är gratis att titta på."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/min-kanal" className="btn-primary mt-2">
            Min kanal
          </Link>
          <Link href="/studio" className="btn-secondary mt-2">
            Öppna dashboard
          </Link>
        </div>
      </section>
      {subscription ? (
        <section className="panel space-y-3 p-6">
          <p className="text-sm text-[var(--muted)]">Befintlig prenumeration</p>
          <p className="text-lg text-[var(--paper)]">
            {planLabel(subscription.plan, subscription.interval)}
          </p>
          <p className="text-sm text-[var(--muted)]">
            Status: {active ? "aktiv" : subscription.status}
          </p>
          <Link href="/prenumeration" className="btn-secondary mt-2">
            Hantera eller avsluta prenumeration
          </Link>
        </section>
      ) : null}
      <section className="panel space-y-4 p-6">
        <div>
          <p className="text-sm text-[var(--muted)]">Lösenord</p>
          <h2 className="mt-1 text-lg text-[var(--paper)]">Byt lösenord</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Ange ditt nuvarande lösenord och välj sedan ett nytt.
          </p>
        </div>
        <ChangePasswordForm action={changePasswordAction} email={user.email} />
      </section>
      <LogoutButton />
    </main>
  );
}
