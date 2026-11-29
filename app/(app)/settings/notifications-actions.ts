"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sendPushToPeople, pushConfigured } from "@/lib/push";

type SubJSON = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function saveSubscription(sub: SubJSON, userAgent: string): Promise<{ error?: string }> {
  const s = await getSession();
  if (!s) return { error: "Не сте влезли" };
  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth || !sub.endpoint.startsWith("https://")) {
    return { error: "Невалиден абонамент" };
  }
  await db.pushSubscription.upsert({
    where: { endpoint: sub.endpoint },
    create: { userId: s.personId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent: userAgent.slice(0, 200) },
    update: { userId: s.personId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
  });
  await db.user.update({ where: { id: s.personId }, data: { notifyPush: true } });
  revalidatePath("/settings");
  return {};
}

export async function removeSubscription(endpoint: string) {
  const s = await getSession();
  if (!s) return;
  await db.pushSubscription.deleteMany({ where: { endpoint, userId: s.personId } });
  revalidatePath("/settings");
}

export async function sendTestPush(): Promise<{ error?: string; sent?: number }> {
  const s = await getSession();
  if (!s) return { error: "Не сте влезли" };
  if (!pushConfigured()) return { error: "Известията не са настроени на сървъра (липсват VAPID ключове)." };
  const sent = await sendPushToPeople(
    [s.personId],
    { title: "StockLine работи", body: "Така ще изглеждат известията.", url: "/alerts", tag: "test" },
    { ignoreQuiet: true },
  );
  return sent > 0 ? { sent } : { error: "Не стигна до нито едно устройство. Включете известията отново." };
}

export async function saveNotificationPrefs(fd: FormData) {
  const s = await getSession();
  if (!s) return;
  const hour = (v: FormDataEntryValue | null) => {
    const n = Number(v);
    return v === null || v === "" || !Number.isInteger(n) || n < 0 || n > 23 ? null : n;
  };
  const from = hour(fd.get("quietFrom"));
  const to = hour(fd.get("quietTo"));
  await db.user.update({
    where: { id: s.personId },
    data: {
      notifyPush: fd.get("notifyPush") === "on",
      quietFromHour: from !== null && to !== null ? from : null,
      quietToHour: from !== null && to !== null ? to : null,
    },
  });
  revalidatePath("/settings");
}
