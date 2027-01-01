import type { Metadata } from "next";
import Link from "next/link";
import { rotateKeyAction } from "@/app/studio/actions";
import { ObsPanel } from "@/components/ObsPanel";
import { getSessionUser } from "@/lib/auth";
import { ensureChannelForUser } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { liveRtmpUrl } from "@/lib/live-config";
import { createLivekitToken, livekitConfigured, livekitWhipUrl } from "@/lib/livekit";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Streama från PS5",
  description:
    "Så streamar du från PlayStation 5 till IRLGamers med capturekort och OBS Studio. PS5 kan inte sända direkt hit. Stäng av HDCP, koppla HDMI och klistra in din RTMPS-server och streamnyckel.",
};

const needs = [
  "En PS5.",
  "Ett capturekort, till exempel Elgato HD60 X eller 4K X, AVerMedia Live Gamer, eller ett billigare USB HDMI-capturekort.",
  "HDMI-kablar.",
  "En PC eller Mac med OBS Studio. Det går också med en telefon eller surfplatta, en USB-captureadapter och en app som kan sända RTMP.",
];

const wiring = [
  "PS5 HDMI-ut till capturekortets HDMI-in.",
  "Capturekortets HDMI-ut till TV:n, så du fortfarande ser spelet. Det är genomsläppet.",
  "Capturekortets USB till datorn.",
];

const output = [
  ["Upplösning", "1920×1080"],
  ["Bildfrekvens", "30 eller 60 fps"],
  ["Kodare", "x264 eller NVENC"],
  ["Bithastighet", "2000–2500 kbps, CBR"],
  ["Nyckelbildsintervall", "2 sekunder"],
];

const trouble = [
  {
    title: "Svart bild",
    text: "HDCP är troligen på. Stäng av Aktivera HDCP under Inställningar → System → HDMI och välj capturekortet igen i OBS.",
  },
  {
    title: "Fördröjning eller hack",
        text: "Sänk bithastigheten mot 2000 kbps och håll upplösningen på 720p eller 1080p.",
  },
  {
    title: "Inget ljud",
    text: "Kontrollera att capturekortet är en ljudkälla i OBS och att den inte är tystad. Party-chatt följer ofta inte med i HDMI-ljudet.",
  },
];

export default async function Ps5Page() {
  const user = await getSessionUser();
  const channel = user && hasDatabaseUrl() ? await ensureChannelForUser(user.id) : null;
  const serverUrl = liveRtmpUrl();
  const whipUrl = livekitWhipUrl();
  const obsToken =
    channel && livekitConfigured()
      ? await createLivekitToken({
          room: channel.slug,
          identity: `publisher-${channel.id}`,
          name: channel.displayName,
          publish: true,
        })
      : null;

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8ea2cc]">PlayStation 5</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">Streama från PS5</h1>
      <p className="mt-3 text-sm leading-6 text-[#c5d4f2]">
        PS5 kan inte sända direkt till IRLGamers. Den inbyggda sändningen går bara till Twitch och YouTube.
        För att hamna här behöver du ett capturekort som tar HDMI-bilden från konsolen och skickar den vidare med OBS Studio.
      </p>

      <h2 className="mt-10 text-lg font-bold text-white">Det här behöver du</h2>
      <ul className="mt-4 space-y-3">
        {needs.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6 text-[#c5d4f2]">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2f7bff]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-bold text-white">Viktig inställning på PS5</h2>
      <div className="mt-4 rounded-[10px] border border-amber-300/40 bg-amber-400/10 px-4 py-4 text-sm leading-6 text-amber-50">
        <p>
          Öppna <b>Inställningar → System → HDMI</b> och stäng av <b>Aktivera HDCP</b>. Annars blir bilden svart i capturekortet.
        </p>
        <p className="mt-2">1080p och 60 bilder per sekund rekommenderas. Det räcker för de flesta sändningar och är lättare för capturekortet.</p>
      </div>

      <h2 className="mt-10 text-lg font-bold text-white">Koppla ihop</h2>
      <ol className="mt-4 space-y-3">
        {wiring.map((step, index) => (
          <li key={step} className="flex gap-3 text-sm leading-6 text-[#c5d4f2]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#142347] text-xs font-bold text-white">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 text-lg font-bold text-white">Ställ in OBS Studio</h2>
      <ol className="mt-4 space-y-3">
        {[
          "Lägg till en källa: Videoinspelningsenhet. Välj capturekortet.",
          "Lägg till ljudet från samma enhet, så spelet hörs. Det kan heta ljudenhet under källan, eller en egen ljudkälla.",
          "Öppna Inställningar → Ström. I en del versioner heter fliken Sändning. Välj tjänst Anpassad (Custom).",
          "Server: klistra in adressen från rutan Server (RTMPS) längre ner.",
          "Streamnyckel: din egen nyckel från samma ruta när du är inloggad. Låt OBS egen autentisering vara av.",
        ].map((step, index) => (
          <li key={step} className="flex gap-3 text-sm leading-6 text-[#c5d4f2]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#142347] text-xs font-bold text-white">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <h3 className="mt-6 text-base font-semibold text-white">Rekommenderad utmatning</h3>
      <dl className="mt-3 divide-y divide-[#1c2c56] overflow-hidden rounded-[10px] border border-[#1c2c56]">
        {output.map(([label, value]) => (
          <div key={label} className="grid gap-1 bg-[#0c1733] px-4 py-3 sm:grid-cols-[11rem_1fr] sm:items-center">
            <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[#8ea2cc]">{label}</dt>
            <dd className="text-sm text-white">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm leading-6 text-[#8ea2cc]">
        Under Utmatning väljer du avancerat läge, bithastighetskontroll CBR och nyckelbildsintervall 2 sekunder.
        H.264 syns hos flest tittare.
      </p>

      <div className="mt-10">
        {!user ? (
          <section className="card p-5">
            <h2 className="text-lg font-bold text-white">Din server och streamnyckel</h2>
            <p className="mt-2 text-sm leading-6 text-[#c5d4f2]">
              Logga in för att se din RTMPS-server och privata streamingnyckel.
            </p>
            <Link href="/logga-in?next=/ps5" className="btn-primary mt-4">
              Logga in
            </Link>
          </section>
        ) : !channel ? (
          <section className="card p-5">
            <h2 className="text-lg font-bold text-white">Skapa en kanal först</h2>
            <p className="mt-2 text-sm leading-6 text-[#c5d4f2]">
              Du behöver en kanal innan servern och streamnyckeln kan visas.
            </p>
            <Link href="/studio" className="btn-primary mt-4">
              Skapa kanal
            </Link>
          </section>
        ) : serverUrl && channel.streamKey ? (
          <ObsPanel
            serverUrl={serverUrl}
            streamKey={channel.streamKey}
            rotateAction={rotateKeyAction}
            returnTo="/ps5"
            whipUrl={whipUrl}
            whipToken={obsToken}
          />
        ) : (
          <p className="text-sm text-[#8ea2cc]">Streamingnyckeln kan inte visas just nu.</p>
        )}
      </div>

      <h2 className="mt-10 text-lg font-bold text-white">Headset och party-chatt</h2>
      <p className="mt-3 text-sm leading-6 text-[#c5d4f2]">
        Party-chatten går oftast bara till headsetet. Capturekortet tar ljudet som kommer i HDMI-kabeln, och det är speljudet.
        Rösterna följer inte alltid med.
      </p>
      <ul className="mt-4 space-y-3">
        <li className="flex gap-3 text-sm leading-6 text-[#c5d4f2]">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2f7bff]" />
          <span>
            En Chat Link-kabel, till exempel Elgato Chat Link, kan skicka headsetljudet till capturekortets ljudingång om kortet har en sådan.
          </span>
        </li>
        <li className="flex gap-3 text-sm leading-6 text-[#c5d4f2]">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2f7bff]" />
          <span>I OBS ska ljudkällan vara capturekortet, inte bara datorns mikrofon.</span>
        </li>
        <li className="flex gap-3 text-sm leading-6 text-[#c5d4f2]">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2f7bff]" />
          <span>Lyssna i OBS innan du går live, så du hör både spel och chatt.</span>
        </li>
      </ul>

      <h2 className="mt-10 text-lg font-bold text-white">Felsökning</h2>
      <div className="mt-4 space-y-3">
        {trouble.map((item) => (
          <section key={item.title} className="rounded-[10px] border border-[#1c2c56] bg-[#0c1733] px-4 py-4">
            <h3 className="text-sm font-semibold text-white">{item.title}</h3>
            <p className="mt-1 text-sm leading-6 text-[#c5d4f2]">{item.text}</p>
          </section>
        ))}
      </div>

      <p className="mt-10 text-sm leading-6 text-[#8ea2cc]">
        Samma server och streamingnyckel används när du sänder från datorn utan PS5. De finns i{" "}
        <Link href="/studio" className="font-semibold text-white underline">
          studion
        </Link>
        .
      </p>
    </article>
  );
}
