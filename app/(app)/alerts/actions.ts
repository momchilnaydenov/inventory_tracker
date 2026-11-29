"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { canUseArea } from "@/lib/permissions";
import { kindsForRole } from "@/lib/alerts/sync";

/** "Видях" — hides the alert from the open count until it gets worse or comes back. */
export async function acknowledgeAlert(id: string, _fd: FormData) {
  const s = await getSession();
  if (!s || !canUseArea(s.role, "alerts")) return;
  await db.alert.updateMany({
    where: { id, tenantId: s.tenantId, status: "open", kind: { in: kindsForRole(s.role) } },
    data: { status: "acknowledged", acknowledgedAt: new Date(), acknowledgedById: s.personId },
  });
  revalidatePath("/alerts");
  revalidatePath("/", "layout");
}

export async function acknowledgeAll(_fd: FormData) {
  const s = await getSession();
  if (!s || !canUseArea(s.role, "alerts")) return;
  await db.alert.updateMany({
    where: { tenantId: s.tenantId, status: "open", kind: { in: kindsForRole(s.role) } },
    data: { status: "acknowledged", acknowledgedAt: new Date(), acknowledgedById: s.personId },
  });
  revalidatePath("/alerts");
  revalidatePath("/", "layout");
}
