import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db } from "@/lib/db";

export const FORECAST_MODEL = "claude-sonnet-5-5";
const TIMEOUT_MS = 45_000;

export const NO_KEY_MESSAGE =
  "Агентът не е конфигуриран (липсва ANTHROPIC_API_KEY) — използват се запазените събития";

const EventSchema = z.object({
  name: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().nullish(),
  venue: z.string().nullish(),
  distanceKm: z.coerce.number().nullish(),
  expectedAttendance: z.coerce.number().nullish(),
  type: z.string().nullish(),
  sourceUrl: z.string().nullish(),
  upliftPct: z.coerce.number().nullish(),
  reasoning: z.string().nullish(),
});
export type AgentEvent = z.infer<typeof EventSchema>;

export type AgentResult = { events: AgentEvent[]; error?: string };

const TYPES = ["concert", "sport", "festival", "conference", "holiday", "private", "other"];

function buildPrompt(city: string, from: string, to: string, restaurantType: string) {
  return `Ти си анализатор на събития за ресторант (${restaurantType}) в град ${city}, България.

Използвай уеб търсене, за да намериш ПУБЛИЧНИ събития в ${city} (и непосредствено до града) в периода ${from} до ${to} включително: концерти, футболни и други спортни мачове, фестивали, конференции и изложения, панаири, празници.

За всяко събитие прецени какъв е очакваният ефект върху продажбите на този ресторант (upliftPct: очаквана промяна в % от 0 до 60, консервативно; близо до мястото и голяма публика = по-висока стойност, малко или далечно събитие = 0-5).

Върни САМО валиден JSON масив (без markdown, без обяснения преди или след него). Всеки обект има точно тези полета:
{"name": string, "date": "YYYY-MM-DD", "startTime": "HH:MM" или null, "venue": string или null, "distanceKm": число (оценка от центъра на града, ако не е известно), "expectedAttendance": цяло число или null, "type": една от ${TYPES.join("|")}, "sourceUrl": string или null, "upliftPct": число 0-60, "reasoning": "едно изречение на български"}

Ако не намериш нищо, върни []. Не измисляй събития, които не си намерил в източници.`;
}

function extractJsonArray(text: string): unknown[] {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end <= start) throw new Error("няма JSON масив в отговора");
  const parsed = JSON.parse(text.slice(start, end + 1));
  if (!Array.isArray(parsed)) throw new Error("отговорът не е масив");
  return parsed;
}

/** Asks Claude (with server-side web search) for public events. Never throws. */
export async function findEvents(opts: {
  city: string;
  from: string; // YYYY-MM-DD
  to: string;
  restaurantType?: string | null;
}): Promise<AgentResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return { events: [], error: NO_KEY_MESSAGE };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const client = new Anthropic({ apiKey, maxRetries: 0 });
    const messages: Anthropic.MessageParam[] = [
      {
        role: "user",
        content: buildPrompt(opts.city, opts.from, opts.to, opts.restaurantType || "ресторант"),
      },
    ];

    let text = "";
    for (let turn = 0; turn < 4; turn++) {
      const res = await client.messages.create(
        {
          model: FORECAST_MODEL,
          max_tokens: 8000,
          tools: [
            {
              type: "web_search_20260209",
              name: "web_search",
              max_uses: 5,
              user_location: { type: "approximate", city: opts.city, country: "BG" },
            },
          ],
          messages,
        },
        { signal: controller.signal }
      );
      if (res.stop_reason === "refusal") throw new Error("моделът отказа заявката");
      text = res.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n");
      if (res.stop_reason === "pause_turn") {
        messages.push({ role: "assistant", content: res.content });
        continue;
      }
      break;
    }

    const raw = extractJsonArray(text);
    const events: AgentEvent[] = [];
    for (const item of raw) {
      const p = EventSchema.safeParse(item);
      if (!p.success) continue;
      const e = p.data;
      if (e.date < opts.from || e.date > opts.to) continue;
      events.push(e);
    }
    return { events };
  } catch (err) {
    const aborted = controller.signal.aborted;
    const msg = aborted
      ? "Агентът не отговори в рамките на 45 секунди"
      : err instanceof Error
        ? err.message
        : String(err);
    return { events: [], error: `Агентът не успя: ${msg}` };
  } finally {
    clearTimeout(timer);
  }
}

/** Replaces previous agent events in [from, to] with the new ones. */
export async function saveAgentEvents(userId: string, events: AgentEvent[], from: string, to: string) {
  const fromD = new Date(new Date(`${from}T00:00:00.000Z`).getTime() - 4 * 3600_000);
  const toD = new Date(`${to}T23:59:59.999Z`);
  await db.event.deleteMany({
    where: { userId, origin: "agent", date: { gte: fromD, lte: toD } },
  });
  if (events.length === 0) return;
  await db.event.createMany({
    data: events.map((e) => ({
      userId,
      name: e.name,
      date: new Date(`${e.date}T00:00:00.000Z`),
      startTime: e.startTime ?? null,
      venue: e.venue ?? null,
      distanceKm: e.distanceKm ?? null,
      expectedAttendance: e.expectedAttendance != null ? Math.round(e.expectedAttendance) : null,
      type: e.type && TYPES.includes(e.type) ? e.type : "other",
      sourceUrl: e.sourceUrl ?? null,
      upliftPct: Math.min(60, Math.max(0, e.upliftPct ?? 0)),
      reasoning: e.reasoning ?? null,
      origin: "agent",
    })),
  });
}
