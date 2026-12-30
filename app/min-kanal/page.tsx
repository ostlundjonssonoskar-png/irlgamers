import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureChannelForUser } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function MyChannelPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/min-kanal");
  }
  if (!hasDatabaseUrl()) {
    redirect("/");
  }
  const channel = await ensureChannelForUser(user.id);
  redirect(`/kanal/${channel.slug}`);
}
