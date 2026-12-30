"use client";

import { FormEvent, useEffect, useState } from "react";

type ChatMessage = {
  id: string;
  body: string;
  name: string;
};

type LiveChatProps = {
  channel: string;
  signedIn: boolean;
  isAdmin: boolean;
};

export function LiveChat({ channel, signedIn, isAdmin }: LiveChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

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

  async function remove(id: string) {
    await fetch(`/api/chat?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setMessages((current) => current.filter((message) => message.id !== id));
  }

  return (
    <aside className="flex min-h-[18rem] flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel)] lg:min-h-[28rem]">
      <h2 className="border-b border-[var(--line)] px-4 py-3 text-sm font-semibold text-white">
        Chatt
      </h2>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3 text-sm">
        {messages.length === 0 ? (
          <p className="text-[var(--muted)]">Inga meddelanden än.</p>
        ) : (
          messages.map((message) => (
            <p key={message.id} className="text-[var(--soft)]">
              <span className="text-[var(--lime)]">{message.name}</span> {message.body}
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
