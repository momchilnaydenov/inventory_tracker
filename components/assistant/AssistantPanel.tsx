"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Drawer } from "vaul";
import { Loader2, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { OPEN_ASSISTANT_EVENT, type OpenAssistantDetail } from "@/lib/assistant/events";

type ChatLink = { label: string; path: string };
type Msg = { role: "user" | "assistant"; content: string; links?: ChatLink[]; error?: boolean };

const EXAMPLES = [
  "Какво трябва да поръчам днес?",
  "Кои съставки свършват?",
  "Каква е печалбата тази седмица?",
  "Колко струва персоналът този месец?",
];

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}

function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        if (bullet) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span aria-hidden>•</span>
              <span className="min-w-0 flex-1">{renderInline(bullet[1])}</span>
            </div>
          );
        }
        if (line.trim() === "") return <div key={i} className="h-1" />;
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

export default function AssistantPanel() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const messagesRef = useRef<Msg[]>([]);
  const streamingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const update = useCallback((fn: (m: Msg[]) => Msg[]) => {
    messagesRef.current = fn(messagesRef.current);
    setMessages(messagesRef.current);
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const q = raw.trim().slice(0, 2000);
      if (!q || streamingRef.current) return;
      streamingRef.current = true;
      setStreaming(true);
      setInput("");

      // History sent to the server: completed turns only (no error bubbles).
      const history = messagesRef.current
        .filter((m) => !m.error && m.content)
        .map((m) => ({ role: m.role, content: m.content }))
        .slice(-18);
      update((m) => [...m, { role: "user", content: q }, { role: "assistant", content: "" }]);

      const fail = (text: string) =>
        update((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: text, error: true };
          return copy;
        });

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: [...history, { role: "user", content: q }] }),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => null);
          fail(data?.error ?? "Възникна грешка. Опитайте отново.");
          return;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        const handle = (line: string) => {
          if (!line.trim()) return;
          let ev: { t: string; d?: string; m?: string; links?: ChatLink[] };
          try {
            ev = JSON.parse(line);
          } catch {
            return;
          }
          if (ev.t === "text" && ev.d) {
            update((m) => {
              const copy = [...m];
              const last = copy[copy.length - 1];
              copy[copy.length - 1] = { ...last, content: last.content + ev.d };
              return copy;
            });
          } else if (ev.t === "links" && ev.links) {
            update((m) => {
              const copy = [...m];
              copy[copy.length - 1] = { ...copy[copy.length - 1], links: ev.links };
              return copy;
            });
          } else if (ev.t === "error") {
            update((m) => {
              const copy = [...m];
              const last = copy[copy.length - 1];
              copy[copy.length - 1] = last.content
                ? { ...last, content: last.content + "\n\n" + (ev.m ?? "Грешка.") }
                : { role: "assistant", content: ev.m ?? "Грешка.", error: true };
              return copy;
            });
          }
        };
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          lines.forEach(handle);
        }
        handle(buf);
      } catch (e) {
        if ((e as Error).name !== "AbortError") fail("Няма връзка със сървъра. Опитайте отново.");
      } finally {
        streamingRef.current = false;
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [update]
  );

  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true);
      const prompt = (e as CustomEvent<OpenAssistantDetail>).detail?.prompt;
      if (prompt) void send(prompt);
    };
    window.addEventListener(OPEN_ASSISTANT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, onOpen);
  }, [send]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  const reset = () => {
    abortRef.current?.abort();
    messagesRef.current = [];
    setMessages([]);
    streamingRef.current = false;
    setStreaming(false);
  };

  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[60] bg-black/40" />
        <Drawer.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[61] mx-auto flex h-[85dvh] max-w-xl flex-col rounded-t-2xl border border-border bg-card outline-none"
        >
          <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-border" />
          <header className="flex shrink-0 items-center gap-2 px-4 py-2">
            <Sparkles className="h-5 w-5 text-terracotta" aria-hidden />
            <Drawer.Title className="flex-1 text-lg font-semibold">Асистент</Drawer.Title>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={reset}
                className="flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm text-fg-muted"
              >
                <RotateCcw className="h-4 w-4" aria-hidden /> Нов разговор
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Затвори"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-fg-muted"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 pb-3" data-vaul-no-drag>
            {messages.length === 0 ? (
              <div className="pt-4">
                <p className="text-base text-fg-muted">Попитайте ме за наличности, поръчки, печалба или персонал.</p>
                <div className="mt-4 flex flex-col gap-2">
                  {EXAMPLES.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void send(q)}
                      className="min-h-11 rounded-xl border border-border bg-card-alt px-4 py-2 text-left text-base"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => {
                const isLast = i === messages.length - 1;
                return (
                  <div key={i} className={`animate-fade-up ${m.role === "user" ? "flex justify-end" : "flex justify-start"}`}>
                    <div className="max-w-[88%]">
                      <div
                        className={
                          m.role === "user"
                            ? "rounded-2xl rounded-br-md bg-terracotta px-4 py-2.5 text-base text-white"
                            : m.error
                              ? "rounded-2xl rounded-bl-md border border-brick/40 bg-card-alt px-4 py-2.5 text-base text-brick"
                              : "rounded-2xl rounded-bl-md bg-card-alt px-4 py-2.5 text-base text-fg"
                        }
                      >
                        {m.role === "assistant" && !m.content && isLast && streaming ? (
                          <span className="flex items-center gap-2 text-fg-muted">
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Мисля…
                          </span>
                        ) : m.role === "assistant" ? (
                          <RichText text={m.content} />
                        ) : (
                          <span className="whitespace-pre-wrap">{m.content}</span>
                        )}
                      </div>
                      {m.links && m.links.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {m.links.map((l) => (
                            <Link
                              key={l.path}
                              href={l.path}
                              onClick={() => setOpen(false)}
                              className="flex min-h-11 items-center rounded-full border border-terracotta px-4 text-sm font-medium text-terracotta"
                            >
                              {l.label} →
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex shrink-0 items-center gap-2 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={streaming}
              maxLength={2000}
              placeholder="Напишете въпрос…"
              enterKeyHint="send"
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-bg px-4 text-base outline-none focus:border-terracotta disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              aria-label="Изпрати"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-terracotta text-white disabled:opacity-50"
            >
              {streaming ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </button>
          </form>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
