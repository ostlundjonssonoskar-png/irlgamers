"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type ChatMessage = {
  id: string;
  body: string;
  name: string;
  kind?: string;
  buyersAmount?: number | null;
};

type LiveChatProps = {
  channel: string;
  signedIn: boolean;
  isAdmin: boolean;
  canSendBuyers: boolean;
  initialBalance: number;
};

const SEND_AMOUNTS = [10, 50, 100, 500];

export function LiveChat({
  channel,
  signedIn,
  isAdmin,
  canSendBuyers,
  initialBalance,
}: LiveChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [balance, setBalance] = useState(initialBalance);
  const [amount, setAmount] = useState(10);
  const [sendingBuyers, setSendingBuyers] = useState(false);

  useEffect(() => {
    let after = "0";
    let active = true;

    async function poll() {
      const response = await fetch(
        `/api/chat?channel=${encodeURIComponent(channel)}&after=${after}`,
        { cache: "no-store" },
      );
      if (!response.ok || !active) {
        return;
      }
      const data = (await response.json()) as { messages?: ChatMessage[] };
      const incoming = data.messages ?? [];
      if (incoming.length > 0) {
        after = incoming[incoming.length - 1]?.id ?? after;
        setMessages((current) => [...current, ...incoming].slice(-200));
      }
    }

    void poll();
    const timer = window.setInterval(() => {
      void poll();
    }, 2000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [channel]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, body: text }),
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "Meddelandet kunde inte skickas.");
      return;
    }
    setText("");
  }

  async function onSendBuyers() {
    setSendingBuyers(true);
    setError("");
    const response = await fetch("/api/buyers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, amount, message: text }),
    });
    const data = (await response.json().catch(() => null)) as { error?: string; balance?: number } | null;
    setSendingBuyers(false);
    if (!response.ok) {
      setError(data?.error ?? "Buyers kunde inte skickas.");
      return;
    }
    setBalance(data?.balance ?? balance);
    setText("");
  }

  async function remove(id: string) {
    await fetch(`/api/chat?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setMessages((current) => current.filter((message) => message.id !== id));
  }

  return (
    <aside className="flex min-h-[18rem] flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel)] lg:min-h-[28rem]">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
        <h2 className="text-sm font-semibold text-white">Chatt</h2>
        {signedIn ? (
          <Link href="/buyers" className="text-xs font-semibold text-[#8eb6ff]">
            {balance} Buyers
          </Link>
        ) : null}
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3 text-sm">
        {messages.length === 0 ? (
          <p className="text-[var(--muted)]">Inga meddelanden än.</p>
        ) : (
          messages.map((message) => (
            <p
              key={message.id}
              className={
                message.kind === "buyers"
                  ? "rounded-lg border border-[#2f7bff]/40 bg-[#2f7bff]/15 px-2 py-1.5 text-white"
                  : "text-[var(--soft)]"
              }
            >
              <span className="text-[var(--lime)]">{message.name}</span>{" "}
              {message.kind === "buyers" ? (
                <span>
                  skickade {message.buyersAmount ?? 0} Buyers
                  {message.body && !message.body.startsWith("skickade ") ? ` · ${message.body}` : ""}
                </span>
              ) : (
                message.body
              )}
              {isAdmin ? (
                <button
                  type="button"
                  className="ml-2 text-xs text-[var(--muted)]"
                  onClick={() => void remove(message.id)}
                >
                  Ta bort
                </button>
              ) : null}
            </p>
          ))
        )}
      </div>
      {signedIn ? (
        <form onSubmit={(event) => void onSubmit(event)} className="border-t border-[var(--line)] p-3">
          <label className="sr-only" htmlFor="chat-message">
            Meddelande
          </label>
          <input
            id="chat-message"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={300}
            className="field"
            placeholder="Skriv i chatten"
          />
          {canSendBuyers ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="buyers-amount">
                Antal Buyers
              </label>
              <select
                id="buyers-amount"
                value={amount}
                onChange={(event) => setAmount(Number(event.target.value))}
                className="field max-w-[8rem]"
              >
                {SEND_AMOUNTS.map((value) => (
                  <option key={value} value={value}>
                    {value} Buyers
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn-secondary min-h-10 px-3"
                disabled={sendingBuyers}
                onClick={() => void onSendBuyers()}
              >
                Skicka Buyers
              </button>
            </div>
          ) : (
            <p className="mt-2 text-xs text-[var(--muted)]">Du kan inte skicka Buyers till din egen kanal.</p>
          )}
          {error ? <p className="mt-2 text-sm text-red-300">{error}</p> : null}
          <button type="submit" className="btn-primary mt-2 min-h-10 w-full">
            Skicka
          </button>
        </form>
      ) : (
        <p className="border-t border-[var(--line)] px-4 py-3 text-sm text-[var(--muted)]">
          Logga in för att chatta.
        </p>
      )}
    </aside>
  );
}
