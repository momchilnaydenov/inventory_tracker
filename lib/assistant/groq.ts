import "server-only";
import { TOOL_DEFS, runTool, type AssistantLink } from "./tools";

// Groq serves open models through an OpenAI-compatible API. Used for the
// chat assistant when GROQ_API_KEY is set and ANTHROPIC_API_KEY is not.
export const GROQ_MODEL = "openai/gpt-oss-120b";
const URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_ITERATIONS = 6;

type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };
type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

export class GroqError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Same tools as the Anthropic path, in OpenAI "function" format.
const TOOLS = TOOL_DEFS.map((t) => ({
  type: "function" as const,
  function: { name: t.name, description: t.description, parameters: t.input_schema },
}));

async function complete(apiKey: string, messages: ChatMessage[]) {
  const res = await fetch(URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      tools: TOOLS,
      tool_choice: "auto",
      reasoning_effort: "low",
      max_completion_tokens: 1500,
      temperature: 0.3,
    }),
    signal: AbortSignal.timeout(45_000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new GroqError(res.status, data?.error?.message ?? `HTTP ${res.status}`);
  const choice = data?.choices?.[0];
  return {
    message: choice?.message as { content: string | null; tool_calls?: ToolCall[] },
    finish: choice?.finish_reason as string,
  };
}

const TOOL_NAMES = TOOL_DEFS.map((t) => t.name).join("|");
const LEAKED_CALL = new RegExp(`\\b(${TOOL_NAMES})\\s*\\((\\{[^)]*\\})\\)`, "g");

/**
 * Open models sometimes write a tool call into the answer text instead of
 * calling it, e.g. `suggest_link({label:"Поръчки", path:"/orders/purchase"})`.
 * Run suggest_link ones (they only add a button) and remove all of them from the text.
 */
async function rescueLeakedCalls(text: string, userId: string, links: AssistantLink[]): Promise<string> {
  for (const m of text.matchAll(LEAKED_CALL)) {
    if (m[1] !== "suggest_link") continue;
    // Accept JS-style objects: quote bare keys before parsing.
    const jsonish = m[2].replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":');
    try {
      await runTool(userId, "suggest_link", JSON.parse(jsonish), links);
    } catch {}
  }
  return text.replace(LEAKED_CALL, "").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Runs the tool loop and returns the final answer text. Tool calls read the
 * restaurant's own data (scoped by userId) exactly like the Anthropic path.
 */
export async function askGroq(opts: {
  apiKey: string;
  userId: string;
  system: string;
  history: { role: "user" | "assistant"; content: string }[];
  links: AssistantLink[];
}): Promise<string> {
  const messages: ChatMessage[] = [{ role: "system", content: opts.system }, ...opts.history];

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const { message, finish } = await complete(opts.apiKey, messages);
    const calls = message?.tool_calls ?? [];
    if (calls.length === 0) {
      const text = await rescueLeakedCalls((message?.content ?? "").trim(), opts.userId, opts.links);
      if (finish === "length") return `${text}…`;
      return text || "Нямам отговор на този въпрос.";
    }
    messages.push({ role: "assistant", content: message.content ?? null, tool_calls: calls });
    for (const call of calls) {
      let content: string;
      try {
        const args = call.function.arguments ? JSON.parse(call.function.arguments) : {};
        content = JSON.stringify(await runTool(opts.userId, call.function.name, args, opts.links));
      } catch {
        content = JSON.stringify({ error: "Грешка при извличане на данните." });
      }
      messages.push({ role: "tool", tool_call_id: call.id, content });
    }
  }
  return "Не успях да завърша отговора. Опитайте с по-конкретен въпрос.";
}
