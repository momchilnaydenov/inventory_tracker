import "server-only";
import { db } from "@/lib/db";
import { getStockStatsMap } from "@/lib/stock-server";
import { ingredientName, unitLabel } from "@/lib/labels";
import { canUseArea, type Area, type Role } from "@/lib/permissions";
import { sendPushToPeople } from "@/lib/push";
import { evaluateAlerts, KIND_AREA, type AlertCandidate, type AlertKind, type AlertSnapshot } from "./rules";

const DAY = 24 * 60 * 60 * 1000;

async function snapshot(tenantId: string, now: Date): Promise<AlertSnapshot> {
  const ingredients = await db.ingredient.findMany({
    where: { userId: tenantId, isActive: true },
    select: { id: true, name: true, unit: true, currentQuantity: true, parLevel: true, leadTimeDays: true, coverDays: true },
  });
  const [stats, lastCount, pendingScans, activeStaff, runs, events] = await Promise.all([
    getStockStatsMap(ingredients),
    db.stockMovement.findFirst({
      where: { reason: "manual_adjustment", ingredient: { userId: tenantId } },
      orderBy: { timestamp: "desc" },
      select: { timestamp: true },
    }),
    db.invoiceScan.findMany({
      where: { userId: tenantId, status: { in: ["pending", "parsed"] } },
      select: { id: true, fileName: true, createdAt: true },
    }),
    db.staff.count({ where: { userId: tenantId, isActive: true } }),
    db.payrollRun.findMany({ where: { userId: tenantId, status: "approved" }, select: { month: true } }),
    db.event.findMany({
      where: { userId: tenantId, date: { gte: new Date(now.getTime() - DAY), lte: new Date(now.getTime() + 4 * DAY) } },
      select: { id: true, name: true, date: true, upliftPct: true },
    }),
  ]);

  return {
    now,
    ingredients: ingredients.map((i) => {
      const s = stats.get(i.id);
      return {
        id: i.id,
        name: ingredientName(i.name),
        unit: unitLabel(i.unit),
        leadTimeDays: i.leadTimeDays,
        risk: s?.risk ?? "grey",
        daysLeft: s?.daysLeft ?? null,
        suggestedQty: s?.suggestedQty ?? 0,
      };
    }),
    lastCountAt: lastCount?.timestamp ?? null,
    pendingScans,
    activeStaff,
    approvedPayrollMonths: runs.map((r) => r.month),
    events,
  };
}

/** Alert kinds a role may see. */
export function kindsForRole(role: Role): AlertKind[] {
  return (Object.keys(KIND_AREA) as AlertKind[]).filter((k) => canUseArea(role, KIND_AREA[k]));
}

/** People in the restaurant (owner + members) whose role can use `area`. */
async function peopleFor(tenantId: string, area: Area): Promise<string[]> {
  const members = await db.membership.findMany({ where: { tenantId }, select: { userId: true, role: true } });
  return [tenantId, ...members.filter((m) => canUseArea(m.role as Role, area)).map((m) => m.userId)];
}

async function notify(tenantId: string, opened: AlertCandidate[]) {
  const pushable = opened.filter((a) => a.severity !== "info" || a.kind === "busy_day");
  if (pushable.length === 0) return;

  // One notification per area per sync, so ten red ingredients are one buzz.
  const byArea = new Map<Area, AlertCandidate[]>();
  for (const a of pushable) {
    const area = KIND_AREA[a.kind];
    byArea.set(area, [...(byArea.get(area) ?? []), a]);
  }
  for (const [area, list] of byArea) {
    const first = list[0];
    const payload =
      list.length === 1
        ? { title: first.title, body: first.body, url: first.href ?? "/alerts", tag: first.key }
        : {
            title: `${list.length} нови известия`,
            body: list.slice(0, 4).map((a) => a.title).join(" · "),
            url: "/alerts",
            tag: `alerts:${area}`,
          };
    await sendPushToPeople(await peopleFor(tenantId, area), payload);
  }
}

/**
 * Re-evaluates every rule for one restaurant: opens new alerts, refreshes
 * ongoing ones, resolves those no longer true, and pushes the newly opened.
 * Safe to call often (page loads, after actions, cron).
 */
export async function syncAlerts(tenantId: string, now = new Date()): Promise<{ opened: number; resolved: number }> {
  const candidates = evaluateAlerts(await snapshot(tenantId, now));
  const existing = await db.alert.findMany({ where: { tenantId } });
  const byKey = new Map(existing.map((a) => [a.key, a]));
  const live = new Set(candidates.map((c) => c.key));
  const opened: AlertCandidate[] = [];

  for (const c of candidates) {
    const prev = byKey.get(c.key);
    const fields = { kind: c.kind, severity: c.severity, title: c.title, body: c.body ?? null, href: c.href ?? null, lastSeenAt: now };
    if (!prev) {
      await db.alert.create({ data: { tenantId, key: c.key, ...fields, firstSeenAt: now, notifiedAt: now } });
      opened.push(c);
    } else if (prev.status === "resolved") {
      await db.alert.update({
        where: { id: prev.id },
        data: { ...fields, status: "open", firstSeenAt: now, resolvedAt: null, acknowledgedAt: null, acknowledgedById: null, notifiedAt: now },
      });
      opened.push(c);
    } else {
      // Still true. Escalation (yellow → red) re-opens an acknowledged alert and notifies again.
      const escalated = prev.severity !== "critical" && c.severity === "critical";
      await db.alert.update({
        where: { id: prev.id },
        data: { ...fields, ...(escalated ? { status: "open", acknowledgedAt: null, acknowledgedById: null, notifiedAt: now } : {}) },
      });
      if (escalated) opened.push(c);
    }
  }

  const gone = existing.filter((a) => a.status !== "resolved" && !live.has(a.key)).map((a) => a.id);
  if (gone.length > 0) {
    await db.alert.updateMany({ where: { id: { in: gone } }, data: { status: "resolved", resolvedAt: now } });
  }

  try {
    await notify(tenantId, opened);
  } catch (e) {
    console.error("alert push failed", e);
  }
  return { opened: opened.length, resolved: gone.length };
}

/** For server actions: refresh alerts without ever failing the action. */
export async function syncAlertsQuietly(tenantId: string) {
  try {
    await syncAlerts(tenantId);
  } catch (e) {
    console.error("syncAlerts failed", e);
  }
}
