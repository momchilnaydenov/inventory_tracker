import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { syncAlerts } from "@/lib/alerts/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Re-checks alerts for every restaurant and pushes new ones. Called by
 * Vercel Cron (vercel.json), which sends `Authorization: Bearer $CRON_SECRET`.
 * Alerts are also refreshed after stock counts, waste, invoices and payroll,
 * and whenever someone opens /alerts, so this is the safety net for things
 * that change with time alone (stale counts, payroll due, busy days).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Restaurants = owners (users without a membership) that have any data.
  const owners = await db.user.findMany({
    where: { membership: null, OR: [{ ingredients: { some: {} } }, { staff: { some: {} } }] },
    select: { id: true },
  });

  let opened = 0;
  let resolved = 0;
  const failed: string[] = [];
  for (const o of owners) {
    try {
      const r = await syncAlerts(o.id);
      opened += r.opened;
      resolved += r.resolved;
    } catch (e) {
      console.error("cron syncAlerts failed", o.id, e);
      failed.push(o.id);
    }
  }
  return NextResponse.json({ restaurants: owners.length, opened, resolved, failed: failed.length });
}
