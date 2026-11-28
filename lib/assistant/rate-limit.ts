// Simple in-memory per-user limiter (per server instance).
const WINDOW_MS = 60 * 60 * 1000;
export const MAX_QUESTIONS_PER_HOUR = 20;
const hits = new Map<string, number[]>();

/** Returns true if the request is allowed (and records it). */
export function allowQuestion(userId: string): boolean {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_QUESTIONS_PER_HOUR) {
    hits.set(userId, recent);
    return false;
  }
  recent.push(now);
  hits.set(userId, recent);
  return true;
}
