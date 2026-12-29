import { logoutAction } from "@/app/actions/auth";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className="rounded-full border border-white/15 px-3 py-1.5 text-sm text-zinc-200 transition hover:border-white/40 hover:bg-white/5"
      >
        Logga ut
      </button>
    </form>
  );
}
