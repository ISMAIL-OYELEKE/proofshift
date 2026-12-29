"use client";
import { useEffect, useRef, useState } from "react";
import type { MessageRow } from "@/lib/server/data";
import { Button, Card, Spinner, cx } from "../ui";

type Msg = { id: string; sender: "user" | "manager"; content: string };

export function ManagerChat({ taskId, managerName, initial, disabled }: { taskId: string; managerName: string; initial: MessageRow[]; disabled: boolean }) {
  const [messages, setMessages] = useState<Msg[]>(initial.map((m) => ({ id: m.id, sender: m.sender, content: m.content })));
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    setError(null);
    setBusy(true);
    const replyId = `reply-${Date.now()}`;
    const mineId = `me-${Date.now()}`;
    let delivered = false;
    setMessages((m) => [...m, { id: mineId, sender: "user", content: text }, { id: replyId, sender: "manager", content: "" }]);
    try {
      const res = await fetch(`/api/tasks/${taskId}/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Your message didn't send.");
      }
      delivered = true;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages((m) => m.map((x) => (x.id === replyId ? { ...x, content: reply } : x)));
      }
    } catch (err) {
      // A refused message never reached the manager: take it back out of the
      // chat and put the text back in the box, so it doesn't look sent.
      setMessages((m) => m.filter((x) => x.id !== replyId && (delivered || x.id !== mineId)));
      if (!delivered) setInput(text);
      setError(err instanceof Error ? err.message : "Your message didn't send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <p className="text-sm font-semibold">Ask {managerName.split(" ")[0]}</p>
      <p className="text-xs text-slate-500">Questions about the task? Your manager will clarify, but won&apos;t do it for you.</p>
      {messages.length > 0 && (
        <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
          {messages.map((m) => (
            <div key={m.id} className={cx("flex", m.sender === "user" ? "justify-end" : "justify-start")}>
              <p
                className={cx(
                  "max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm",
                  m.sender === "user" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-800",
                )}
              >
                {m.content || <Spinner />}
              </p>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      )}
      {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {!disabled && (
        <form onSubmit={send} className="mt-4 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1500}
            placeholder={`Message ${managerName.split(" ")[0]}…`}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          <Button type="submit" disabled={busy || !input.trim()} variant="secondary">
            Send
          </Button>
        </form>
      )}
    </Card>
  );
}
