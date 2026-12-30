import { applyForCreatorProgramAction } from "@/app/studio/actions";
import {
  channelSubPriceLabel,
  CREATOR_PROGRAM,
  paidChannelSubscriptionsEnabled,
  progressRatio,
} from "@/lib/creator-program";
import type {
  ChannelMonetization,
  CreatorEarnings,
  EligibilityProgress,
} from "@/lib/monetization";

function kronor(ore: number): string {
  return `${(ore / 100).toLocaleString("sv-SE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} kr`;
}

function ProgressRow({
  label,
  current,
  required,
  met,
  suffix,
}: {
  label: string;
  current: number;
  required: number;
  met: boolean;
  suffix?: string;
}) {
  const percent = Math.round(progressRatio(current, required) * 100);
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-[var(--soft)]">{label}</span>
        <span className={met ? "font-semibold text-white" : "text-[var(--muted)]"}>
          {current.toLocaleString("sv-SE", { maximumFractionDigits: 1 })}
          {suffix ?? ""} / {required.toLocaleString("sv-SE")}
          {suffix ?? ""}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#142347]">
        <div
          className={`h-full ${met ? "bg-[#2f7bff]" : "bg-[#4a8dff]"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function CreatorProgramPanel({
  monetization,
  progress,
  earnings,
  applyError,
}: {
  monetization: ChannelMonetization;
  progress: EligibilityProgress;
  earnings: CreatorEarnings;
  applyError?: string;
}) {
  const paidOpen = paidChannelSubscriptionsEnabled();

  return (
    <section className="panel space-y-5 p-5">
      <div>
        <p className="eyebrow">Kreatörsprogrammet</p>
        <h2 className="mt-2 text-xl font-bold text-white">Ansök för att få prenumeranter</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Godkända kanaler kan senare ta emot betalda prenumerationer. Utbetalningar till
          kreatörer är inte tillgängliga än, och inga pengar flyttas till ditt konto.
        </p>
      </div>

      <div className="space-y-4">
        <ProgressRow
          label="Följare"
          current={progress.followers}
          required={progress.followersRequired}
          met={progress.followersMet}
        />
        <ProgressRow
          label="Sändningsdagar"
          current={progress.streamDays}
          required={progress.streamDaysRequired}
          met={progress.streamDaysMet}
        />
        <ProgressRow
          label="Snittittare"
          current={progress.averageViewers}
          required={progress.averageViewersRequired}
          met={progress.averageViewersMet}
        />
      </div>
      <p className="text-xs text-[var(--muted)]">
        En sändningsdag räknas när du har sänt i minst {CREATOR_PROGRAM.minSessionSeconds / 60} minuter.
        Snittet räknas från tittare som stannat en stund. Du själv räknas inte.
      </p>

      {applyError ? <p className="text-sm text-rose-300">{applyError}</p> : null}

      {monetization.status === "approved" ? (
        <p className="text-sm font-semibold text-white">Du är godkänd kreatör.</p>
      ) : monetization.status === "applied" ? (
        <p className="text-sm font-semibold text-white">Ansökan väntar på granskning.</p>
      ) : (
        <form action={applyForCreatorProgramAction}>
          <button
            type="submit"
            className="btn-primary min-h-11 px-5 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!progress.eligible}
          >
            Ansök till kreatörsprogrammet
          </button>
          {!progress.eligible ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              Du kan ansöka när alla tre kraven är uppfyllda.
            </p>
          ) : null}
          {monetization.status === "rejected" ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              Den förra ansökan avslogs. Du kan ansöka igen om kraven fortfarande är uppfyllda.
            </p>
          ) : null}
        </form>
      )}

      {monetization.status === "approved" ? (
        <div className="space-y-3 border-t border-[var(--line)] pt-4">
          <h3 className="text-lg font-bold text-white">Intäkter</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8ea2cc]">Prenumerationer</p>
              <p className="mt-1 text-xl font-bold text-white">{kronor(earnings.subscriptionOre)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8ea2cc]">Reklam</p>
              <p className="mt-1 text-xl font-bold text-white">{kronor(earnings.adOre)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8ea2cc]">Prenumeranter</p>
              <p className="mt-1 text-xl font-bold text-white">{earnings.subscriberCount}</p>
            </div>
          </div>
          <p className="text-sm text-[var(--muted)]">
            Registrerad andel: {kronor(earnings.totalOre)}. Standardpriset är {channelSubPriceLabel()} med{" "}
            {CREATOR_PROGRAM.creatorShareBps / 100} % till kreatören. Beloppen är bokförda andelar,
            inte utbetalda pengar.
          </p>
          {!paidOpen ? (
            <p className="text-sm text-[var(--muted)]">
              Betalda kanalprenumerationer är avstängda tills utbetalningar finns på plats.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
