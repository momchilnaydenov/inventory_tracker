import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import { allowQuestion } from "@/lib/assistant/rate-limit";
import { systemPrompt } from "@/lib/assistant/prompt";
import { TOOL_DEFS, runTool, type AssistantLink } from "@/lib/assistant/tools";
import { askGroq, GroqError } from "@/lib/assistant/groq";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-sonnet-5-5";
const MAX_ITERATIONS = 6;
const MAX_TOKENS = 1500;

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) }))
    .min(1)
    .max(20),
});

const json = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const userId = await requireUserId("assistant");
  if (!userId) return json("Моля, влезте в профила си.", 401);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.messages[parsed.data.messages.length - 1].role !== "user") {
    return json("Невалидна заявка.", 400);
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  if (!apiKey && !groqKey) {
    return json("Асистентът не е конфигуриран — добавете GROQ_API_KEY или ANTHROPIC_API_KEY", 503);
  }

  if (!allowQuestion(userId)) {
    return json("Достигнахте лимита от 20 въпроса на час. Опитайте отново по-късно.", 429);
  }

  const user = await db.user.findUnique({ where: { id: userId }, select: { businessName: true } });
  const system = systemPrompt(user?.businessName ?? "Ресторант", new Date().toISOString().slice(0, 10));
  const links: AssistantLink[] = [];

  // Groq (open models) when there is no Anthropic key.
  if (!apiKey && groqKey) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (o: object) => controller.enqueue(encoder.encode(JSON.stringify(o) + "\n"));
        try {
          const text = await askGroq({ apiKey: groqKey, userId, system, history: parsed.data.messages, links });
          send({ t: "text", d: text });
          if (links.length) send({ t: "links", links });
          send({ t: "done" });
        } catch (e) {
          console.error("groq assistant failed", e instanceof GroqError ? `${e.status} ${e.message}` : e);
          send({
            t: "error",
            m:
              e instanceof GroqError && e.status === 429
                ? "Асистентът е претоварен. Опитайте след минута."
                : "Възникна грешка при връзката с асистента. Опитайте отново.",
          });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const client = new Anthropic({ apiKey, maxRetries: 1 });
  const messages: Anthropic.MessageParam[] = parsed.data.messages;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(encoder.encode(JSON.stringify(o) + "\n"));
      try {
        let finished = false;
        for (let i = 0; i < MAX_ITERATIONS; i++) {
          const s = client.messages.stream({
            model: MODEL,
            max_tokens: MAX_TOKENS,
            system,
            tools: TOOL_DEFS,
            output_config: { effort: "low" },
            messages,
          });
          s.on("text", (d) => send({ t: "text", d }));
          const msg = await s.finalMessage();
          if (msg.stop_reason !== "tool_use") {
            if (msg.stop_reason === "max_tokens") send({ t: "text", d: "…" });
            if (msg.stop_reason === "refusal") send({ t: "text", d: "Не мога да помогна с този въпрос." });
            finished = true;
            break;
          }
          messages.push({ role: "assistant", content: msg.content });
          const results: Anthropic.ToolResultBlockParam[] = [];
          for (const b of msg.content) {
            if (b.type !== "tool_use") continue;
            try {
              const out = await runTool(userId, b.name, b.input, links);
              results.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(out) });
            } catch {
              results.push({ type: "tool_result", tool_use_id: b.id, content: "Грешка при извличане на данните.", is_error: true });
            }
          }
          messages.push({ role: "user", content: results });
        }
        if (!finished) send({ t: "text", d: "\n\nНе успях да завърша отговора. Опитайте с по-конкретен въпрос." });
        if (links.length) send({ t: "links", links });
        send({ t: "done" });
      } catch (e) {
        const status = e instanceof Anthropic.APIError ? e.status : undefined;
        send({
          t: "error",
          m:
            status === 429
              ? "Асистентът е претоварен. Опитайте след малко."
              : "Възникна грешка при връзката с асистента. Опитайте отново.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
