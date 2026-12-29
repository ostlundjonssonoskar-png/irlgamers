import { logoutAction } from "@/app/actions/auth";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button type="submit" className="btn-secondary min-h-10 px-4 text-sm">
        Logga ut
      </button>
    </form>
  );
}
