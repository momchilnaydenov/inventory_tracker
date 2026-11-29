import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

export const STOCK_PHOTO_MODEL = "claude-opus-5-5";

export type KnownIngredient = { id: string; name: string; unit: string; currentQuantity: number };
export type PhotoImage = { mediaType: "image/jpeg" | "image/png" | "image/webp"; base64: string };

const ResultSchema = z.object({
  items: z.array(
    z.object({
      ingredientId: z.string().describe("id from the list, or empty string if the item is not on the list"),
      name: z.string().describe("what is seen, in Bulgarian"),
      quantity: z.number().describe("estimated total amount in the ingredient's unit"),
      unit: z.string(),
      confidence: z.enum(["high", "medium", "low"]),
      note: z.string().describe("how it was estimated, short, Bulgarian; empty if obvious"),
    }),
  ),
  summary: z.string().describe("one or two sentences in Bulgarian about the photos"),
});

export type PhotoCountResult = z.infer<typeof ResultSchema>;

export class PhotoCountError extends Error {}

const SYSTEM = `You help a Bulgarian restaurant count its storage room from photos.
You get photos of shelves, fridges or freezers and the restaurant's ingredient list (id, name, unit, last counted quantity).

For every ingredient you can actually see, estimate the total quantity in THAT ingredient's unit:
- Count packages, bottles, crates, sacks or trays and convert using printed sizes when legible (e.g. 6 bottles × 0.5 л = 3 л; a 10 кг sack about half full ≈ 5 кг).
- If the same item appears in several photos, report it once with the combined amount (do not double count overlapping views).
- Use the last counted quantity only as a sanity check, never as the answer.
- Set confidence: high when items are clearly countable, medium when partly hidden or sizes are assumed, low when guessing.

Report items you see that are NOT on the list with ingredientId "" so the owner can add them.
Do not report ingredients you cannot see. Write names, notes and the summary in Bulgarian.`;

/** Sends the photos to Claude and returns its estimate for each visible ingredient. */
export async function countStockFromPhotos(images: PhotoImage[], ingredients: KnownIngredient[]): Promise<PhotoCountResult> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new PhotoCountError("Разпознаването на снимки не е настроено (липсва ANTHROPIC_API_KEY).");
  }
  const client = new Anthropic({ maxRetries: 1, timeout: 120_000 });

  const list = ingredients
    .map((i) => `${i.id} | ${i.name} | ${i.unit} | последно: ${Math.round(i.currentQuantity * 100) / 100}`)
    .join("\n");

  let response;
  try {
    response = await client.beta.messages.parse({
      model: STOCK_PHOTO_MODEL,
      // If the model declines, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { effort: "medium", format: betaZodOutputFormat(ResultSchema) },
      messages: [
        {
          role: "user",
          content: [
            ...images.map((img) => ({
              type: "image" as const,
              source: { type: "base64" as const, media_type: img.mediaType, data: img.base64 },
            })),
            { type: "text", text: `Списък със съставки (id | име | единица | последно преброено):\n${list}` },
          ],
        },
      ],
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new PhotoCountError("Твърде много заявки. Опитайте след минута.");
    if (e instanceof Anthropic.AuthenticationError) throw new PhotoCountError("Ключът за разпознаване е невалиден.");
    if (e instanceof Anthropic.BadRequestError) throw new PhotoCountError("Снимките не могат да бъдат обработени. Опитайте с по-малко или по-ясни снимки.");
    if (e instanceof Anthropic.APIError) throw new PhotoCountError("Услугата за разпознаване не отговаря. Опитайте отново.");
    throw e;
  }

  if (response.stop_reason === "refusal") throw new PhotoCountError("Снимките не бяха обработени. Опитайте с други снимки.");
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    throw new PhotoCountError("Отговорът беше непълен. Опитайте с по-малко снимки.");
  }

  // Keep only ids that really belong to this restaurant.
  const known = new Set(ingredients.map((i) => i.id));
  const out = response.parsed_output;
  return {
    summary: out.summary,
    items: out.items
      .filter((it) => Number.isFinite(it.quantity) && it.quantity >= 0)
      .map((it) => (it.ingredientId && !known.has(it.ingredientId) ? { ...it, ingredientId: "" } : it)),
  };
}
