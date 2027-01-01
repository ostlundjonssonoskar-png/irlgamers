"use client";

import { useState } from "react";

type SrtPanelProps = {
  srtUrl: string;
  streamId: string;
  passphrase: string;
};

export function SrtPanel({ srtUrl, streamId, passphrase }: SrtPanelProps) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState<"url" | "id" | "passphrase" | null>(null);

  async function copy(kind: "url" | "id" | "passphrase", value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1500);
  }

  return (
    <section className="card space-y-5 p-5">
      <h2 className="text-xl font-bold text-white">Anslut med SRT</h2>
      <p className="text-sm leading-6 text-[#c5d4f2]">
        SRT passar när nätet är ojämnt. I OBS: öppna Inställningar → Ström, välj tjänst{" "}
        <b>Anpassad</b> och klistra in SRT-adressen i Server. Lämna Streamingnyckel tom, eftersom
        Stream ID och lösenfras redan finns i adressen.
      </p>
      <div className="rounded-[10px] border border-[#c9a227]/70 bg-[#1a1608] px-4 py-4 text-[#f0d56a]">
        Dela aldrig SRT-adressen eller lösenfrasen. Den som har dem kan sända på din kanal.
      </div>
      <div>
        <p className="mb-2 text-lg font-semibold text-[#8ea2cc]">SRT-adress</p>
        <input
          readOnly
          type={shown ? "text" : "password"}
          value={srtUrl}
          aria-label="SRT-adress"
          className="field font-mono text-sm"
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={() => setShown((value) => !value)}>
            {shown ? "Dölj" : "Visa"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => void copy("url", srtUrl)}>
            {copied === "url" ? "Kopierad" : "Kopiera"}
          </button>
        </div>
      </div>
      <div>
        <p className="mb-2 text-lg font-semibold text-[#8ea2cc]">Stream ID</p>
        <input
          readOnly
          type={shown ? "text" : "password"}
          value={streamId}
          aria-label="Stream ID"
          className="field font-mono text-sm"
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" className="btn-secondary mt-3" onClick={() => void copy("id", streamId)}>
          {copied === "id" ? "Kopierad" : "Kopiera"}
        </button>
      </div>
      <div>
        <p className="mb-2 text-lg font-semibold text-[#8ea2cc]">Lösenfras</p>
        <input
          readOnly
          type={shown ? "text" : "password"}
          value={passphrase}
          aria-label="Lösenfras"
          className="field font-mono text-sm"
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          type="button"
          className="btn-secondary mt-3"
          onClick={() => void copy("passphrase", passphrase)}
        >
          {copied === "passphrase" ? "Kopierad" : "Kopiera"}
        </button>
      </div>
      <p className="text-sm leading-6 text-[#8ea2cc]">
        Om kodaren frågar efter läge, välj caller. Krypteringsnyckelns storlek är 128 bitar, eller 16
        om fältet heter pbkeylen. Byt streamingnyckel ovan om du behöver en ny SRT-adress.
      </p>
    </section>
  );
}
