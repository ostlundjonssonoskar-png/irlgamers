"use client";

import { useState } from "react";

type ObsPanelProps = {
  serverUrl: string;
  streamKey: string;
  rotateAction: (formData: FormData) => Promise<void>;
  returnTo?: string;
  whipUrl?: string | null;
  whipToken?: string | null;
};

export function ObsPanel({
  serverUrl,
  streamKey,
  rotateAction,
  returnTo = "/studio",
  whipUrl,
  whipToken,
}: ObsPanelProps) {
  const [shown, setShown] = useState(false);
  const [whipShown, setWhipShown] = useState(false);
  const [copied, setCopied] = useState<"server" | "key" | "whip" | "token" | null>(null);

  async function copy(kind: "server" | "key" | "whip" | "token", value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1500);
  }

  return (
    <section className="card space-y-5 p-5">
      <h2 className="text-xl font-bold text-white">Anslut OBS Studio</h2>
      <p className="text-sm leading-6 text-[#c5d4f2]">
        I OBS: öppna Inställningar → Ström. Välj tjänst <b>Anpassad</b> (Custom). Klistra in servern och
        din egen streamingnyckel. Låt OBS egen autentisering vara av.
      </p>
      <div className="rounded-[10px] border border-[#c9a227]/70 bg-[#1a1608] px-4 py-4 text-[#f0d56a]">
        Dela aldrig din streamingnyckel. Den som har den kan sända på din kanal.
      </div>
      <div>
        <p className="mb-2 text-lg font-semibold text-[#8ea2cc]">
          {serverUrl.startsWith("rtmps://") ? "Server (RTMPS – krypterad)" : "Server"}
        </p>
        <input
          readOnly
          value={serverUrl}
          className="field font-mono text-sm"
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" className="btn-secondary mt-3" onClick={() => void copy("server", serverUrl)}>
          {copied === "server" ? "Kopierad" : "Kopiera"}
        </button>
      </div>
      <div>
        <p className="mb-2 text-lg font-semibold text-[#8ea2cc]">Streamingnyckel</p>
        <input
          readOnly
          type={shown ? "text" : "password"}
          value={streamKey}
          className="field font-mono text-sm"
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={() => setShown((value) => !value)}>
            {shown ? "Dölj" : "Visa"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => void copy("key", streamKey)}>
            {copied === "key" ? "Kopierad" : "Kopiera"}
          </button>
        </div>
      </div>
      <form action={rotateAction}>
        <input type="hidden" name="next" value={returnTo} />
        <button type="submit" className="w-full rounded-[10px] border border-red-400/40 px-4 py-3 text-sm font-semibold text-red-300">
          Skapa ny nyckel
        </button>
      </form>
      {whipUrl && whipToken ? (
        <details className="rounded-[10px] border border-[#1c2c56] bg-[#0c1733] px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-white">WHIP (valfritt)</summary>
          <p className="mt-3 text-sm leading-6 text-[#c5d4f2]">
            WHIP fungerar fortfarande. Använd det bara om du vill sända med tjänsten WHIP i OBS. Token gäller i
            sex timmar.
          </p>
          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold text-[#8ea2cc]">WHIP-server</p>
            <input
              readOnly
              value={whipUrl}
              className="field font-mono text-sm"
              onFocus={(event) => event.currentTarget.select()}
            />
            <button type="button" className="btn-secondary mt-3" onClick={() => void copy("whip", whipUrl)}>
              {copied === "whip" ? "Kopierad" : "Kopiera"}
            </button>
          </div>
          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold text-[#8ea2cc]">Bearer-token</p>
            <input
              readOnly
              type={whipShown ? "text" : "password"}
              value={whipToken}
              className="field font-mono text-sm"
              onFocus={(event) => event.currentTarget.select()}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-secondary" onClick={() => setWhipShown((value) => !value)}>
                {whipShown ? "Dölj" : "Visa"}
              </button>
              <button type="button" className="btn-secondary" onClick={() => void copy("token", whipToken)}>
                {copied === "token" ? "Kopierad" : "Kopiera"}
              </button>
            </div>
          </div>
        </details>
      ) : null}
    </section>
  );
}
