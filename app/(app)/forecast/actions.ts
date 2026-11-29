"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import { runForecast } from "@/lib/forecast/run";

export type ActionState = { ok: boolean; message?: string; agentError?: string };

export async function runForecastAction(): Promise<ActionState> {
  const userId = await requireUserId("forecast");
  if (!userId) return { ok: false, message: "Не сте влезли" };
  const res = await runForecast(userId);
  revalidatePath("/forecast");
  revalidatePath("/");
  revalidatePath("/orders/purchase");
  if (res.status === "failed") return { ok: false, message: res.agentError ?? "Грешка при прогнозата" };
  return { ok: true, message: res.summary, agentError: res.agentError };
}

export async function updateCityAction(city: string): Promise<ActionState> {
  const userId = await requireUserId("forecast");
  if (!userId) return { ok: false, message: "Не сте влезли" };
  const value = city.trim();
  if (!value) return { ok: false, message: "Въведете град" };
  await db.user.update({ where: { id: userId }, data: { city: value } });
  revalidatePath("/forecast");
  return { ok: true };
}

export async function addEventAction(input: {
  name: string;
  date: string;
  type: string;
  upliftPct: number;
}): Promise<ActionState> {
  const userId = await requireUserId("forecast");
  if (!userId) return { ok: false, message: "Не сте влезли" };
  const name = input.name.trim();
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return { ok: false, message: "Въведете име и дата" };
  }
  const upliftPct = Math.min(100, Math.max(-50, Number.isFinite(input.upliftPct) ? input.upliftPct : 0));
  await db.event.create({
    data: {
      userId,
      name,
      date: new Date(`${input.date}T00:00:00.000Z`),
      type: input.type || "other",
      upliftPct,
      origin: "manual",
    },
  });
  revalidatePath("/forecast");
  return { ok: true };
}

export async function deleteEventAction(id: string): Promise<ActionState> {
  const userId = await requireUserId("forecast");
  if (!userId) return { ok: false, message: "Не сте влезли" };
  await db.event.deleteMany({ where: { id, userId } });
  revalidatePath("/forecast");
  return { ok: true };
}
