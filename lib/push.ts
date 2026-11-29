import "server-only";
import webpush from "web-push";
import { db } from "@/lib/db";

export type PushPayload = { title: string; body?: string; url?: string; tag?: string };

let configured: boolean | null = null;

/** Web Push needs VAPID keys (see .env.example). Without them push is simply off. */
export function pushConfigured(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (configured = false);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@stockline.app", pub, priv);
  return (configured = true);
}

function sofiaHour(d = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", hourCycle: "h23" }).format(d));
}

export function inQuietHours(from: number | null, to: number | null, hour = sofiaHour()): boolean {
  if (from === null || to === null || from === to) return false;
  return from < to ? hour >= from && hour < to : hour >= from || hour < to;
}

/**
 * Sends to every device of the given people, honouring their on/off switch
 * and quiet hours. Dead subscriptions (410/404) are deleted. Returns how many
 * devices received it.
 */
export async function sendPushToPeople(personIds: string[], payload: PushPayload, opts: { ignoreQuiet?: boolean } = {}) {
  if (!pushConfigured() || personIds.length === 0) return 0;
  const people = await db.user.findMany({
    where: { id: { in: personIds }, notifyPush: true },
    select: { quietFromHour: true, quietToHour: true, pushSubscriptions: true },
  });
  const body = JSON.stringify(payload);
  let sent = 0;
  await Promise.all(
    people.flatMap((p) =>
      !opts.ignoreQuiet && inQuietHours(p.quietFromHour, p.quietToHour)
        ? []
        : p.pushSubscriptions.map(async (sub) => {
            try {
              await webpush.sendNotification(
                { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
                body,
                { TTL: 60 * 60 * 12 },
              );
              sent++;
            } catch (e) {
              const code = (e as { statusCode?: number }).statusCode;
              if (code === 404 || code === 410) {
                await db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
              } else {
                console.error("push failed", code, e);
              }
            }
          }),
    ),
  );
  return sent;
}
