import Link from "next/link";
import { GoLiveLink } from "@/components/GoLiveLink";

type EmptyLiveStateProps = {
  signedIn: boolean;
};

export function EmptyLiveState({ signedIn }: EmptyLiveStateProps) {
  return (
    <div className="empty-live">
      <img src="/irlgamers-logo.png" alt="" className="h-14 w-14 rounded-xl" />
      <h2 className="mt-4 text-2xl font-bold text-white">Ingen sänder just nu</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#8ea2cc]">
        När någon går live dyker kanalen upp här automatiskt. Du kan också starta en egen sändning.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <GoLiveLink
          href={signedIn ? "/studio" : "/logga-in?next=/studio"}
          className="btn-primary"
        >
          Gå live
        </GoLiveLink>
        <Link href="/kategorier" className="btn-secondary">
          Bläddra bland kategorier
        </Link>
      </div>
    </div>
  );
}
