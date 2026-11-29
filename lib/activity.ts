import "server-only";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

/**
 * Records "who did what" for the restaurant's activity feed. Never throws:
 * a failed log write must not break the action that called it.
 */
export async function logActivity(action: string, summary: string, href?: string) {
  try {
    const s = await getSession();
    if (!s) return;
    await db.activityLog.create({
      data: { tenantId: s.tenantId, actorId: s.personId, actorName: s.name, action, summary, href },
    });
  } catch (e) {
    console.error("logActivity failed", e);
  }
}
