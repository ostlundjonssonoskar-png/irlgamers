"use client";

import { useState } from "react";

type ObsPanelProps = {
  whipUrl: string;
  token: string;
};

export function ObsPanel({ whipUrl, token }: ObsPanelProps) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState<"server" | "key" | null>(null);

  async function copy(kind: "server" | "key", value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1500);
  }

  return (
    <section className="card space-y-5 p-5">
      <h2 className="text-3xl font-bold text-white">Anslut OBS Studio</h2>
      <p className="text-sm leading-6 text-[#c5d4f2]">
        Använd WHIP i OBS. Det skickar bilden utan extra omkodning hos LiveKit. Gratisplanen har ett tak,
        så håll bithastigheten runt 2500 kbps.
      </p>
      <div className="rounded-[10px] border border-[#c9a227]/70 bg-[#1a1608] px-4 py-4 text-[#f0d56a]">
        Dela aldrig din sändningsnyckel. Den som har den kan sända på din kanal.
      </div>
      <div>
        <p className="mb-2 text-lg font-semibold text-[#8ea2cc]">WHIP-server</p>
        <input
          readOnly
          value={whipUrl}
          className="field font-mono text-sm"
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" className="btn-secondary mt-3" onClick={() => void copy("server", whipUrl)}>
          {copied === "server" ? "Kopierad" : "Kopiera"}
        </button>
      </div>
      <div>
        <p className="mb-2 text-lg font-semibold text-[#8ea2cc]">Bearer-token</p>
        <input
          readOnly
          type={shown ? "text" : "password"}
          value={token}
          className="field font-mono text-sm"
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={() => setShown((value) => !value)}>
            {shown ? "Dölj" : "Visa"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => void copy("key", token)}>
            {copied === "key" ? "Kopierad" : "Kopiera"}
          </button>
        </div>
        <p className="mt-3 text-sm text-[#8ea2cc]">
          Token gäller i sex timmar. Ladda om sidan om OBS säger att nyckeln inte godkänns.
        </p>
      </div>
    </section>
  );
}
