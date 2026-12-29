export default function TvPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <p className="eyebrow">Android TV</p>
      <h1 className="display mt-2 text-5xl text-[var(--paper)]">IRLGamers för TV</h1>
      <p className="mt-3 text-[var(--soft)]">
        TV-appen öppnar livesajten och styrs med fjärrkontrollens pilknappar.
      </p>
      <a href="/downloads/irlgamers-tv.apk" className="btn-primary mt-6 inline-flex min-h-11 items-center px-5">
        Ladda ner APK
      </a>
      <section className="panel mt-6 space-y-3 p-5">
        <h2 className="display text-3xl text-[var(--paper)]">Installation</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--soft)]">
          <li>Ladda ner APK-filen på en dator eller telefon.</li>
          <li>För över filen till Android TV, till exempel med ett USB-minne eller en filapp.</li>
          <li>Tillåt installation från okända källor för den app du använder för att öppna filen.</li>
          <li>Öppna APK-filen och välj Installera.</li>
          <li>Starta IRLGamers från TV:ns applista. Använd pilarna för att flytta fokus och OK för att välja.</li>
          <li>Bakåtknappen går tillbaka i appen.</li>
        </ol>
      </section>
    </main>
  );
}
