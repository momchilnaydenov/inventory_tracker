// Pure fuzzy-matching helpers (safe for server and client).
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(s: string): string[] {
  return normalizeText(s)
    .split(" ")
    .filter((t) => t.length > 1 && !/^\d+$/.test(t));
}

function tokenSim(a: string, b: string): number {
  if (a === b) return 1;
  const min = Math.min(a.length, b.length);
  if (min >= 4 && (a.startsWith(b) || b.startsWith(a))) return 0.85;
  // common prefix of >= 4 chars (handles Bulgarian plural/definite endings)
  let p = 0;
  while (p < min && a[p] === b[p]) p++;
  if (p >= 4 && p / Math.max(a.length, b.length) >= 0.6) return 0.7;
  return 0;
}

export function similarity(a: string, b: string): number {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.length === 0 || tb.length === 0) return 0;
  let sum = 0;
  for (const x of ta) {
    let best = 0;
    for (const y of tb) best = Math.max(best, tokenSim(x, y));
    sum += best;
  }
  const score = sum / Math.max(ta.length, tb.length);
  // containment bonus
  if (na.includes(nb) || nb.includes(na)) return Math.max(score, 0.8);
  return score;
}

export function bestMatch<T extends { id: string; name: string }>(
  query: string,
  options: T[],
  threshold = 0.5
): T | null {
  let best: T | null = null;
  let bestScore = 0;
  for (const o of options) {
    const s = similarity(query, o.name);
    if (s > bestScore) {
      bestScore = s;
      best = o;
    }
  }
  return bestScore >= threshold ? best : null;
}

export type UnitEnum = "kg" | "l" | "piece" | "g" | "ml" | "pack";

export function mapUnit(raw: string | null | undefined): UnitEnum {
  const u = (raw ?? "").toLowerCase().replace(/[.\s]/g, "");
  if (u.startsWith("кг") || u === "kg") return "kg";
  if (u === "л" || u.startsWith("лит") || u === "l") return "l";
  if (u === "мл" || u === "ml") return "ml";
  if (u === "г" || u === "гр" || u === "g") return "g";
  if (u.startsWith("оп") || u.startsWith("пак")) return "pack";
  return "piece";
}
