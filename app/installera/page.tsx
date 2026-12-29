import { InstallAppButton } from "@/components/InstallAppButton";

export default function InstallPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <p className="eyebrow">App</p>
      <h1 className="display mt-2 text-5xl text-[var(--paper)]">Installera appen</h1>
      <p className="mt-3 text-[var(--soft)]">
        IRLGamers kan läggas till på hemskärmen och öppnas som en app.
      </p>
      <div className="mt-6">
        <InstallAppButton />
      </div>
      <section className="panel mt-6 space-y-3 p-5">
        <h2 className="display text-3xl text-[var(--paper)]">Android</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--soft)]">
          <li>Öppna irlgamers.se i Chrome.</li>
          <li>Tryck på Installera appen om knappen visas.</li>
          <li>Annars öppnar du menyn och väljer Installera app eller Lägg till på startskärmen.</li>
        </ol>
      </section>
      <section className="panel mt-4 space-y-3 p-5">
        <h2 className="display text-3xl text-[var(--paper)]">iPhone och iPad</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--soft)]">
          <li>Öppna irlgamers.se i Safari.</li>
          <li>Tryck på Dela.</li>
          <li>Välj Lägg till på hemskärmen.</li>
          <li>Bekräfta med Lägg till.</li>
        </ol>
      </section>
    </main>
  );
}
