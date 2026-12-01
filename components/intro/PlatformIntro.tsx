"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Home, Package, ShoppingCart, BarChart3, Users, Bell, Sparkles, Store, ChevronLeft, ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { canUseArea, type Area } from "@/lib/permissions";
import { useRole } from "@/components/nav/RoleContext";
import { logoutAction } from "@/app/(app)/actions";
import { INTRO_SEEN_COOKIE, OPEN_INTRO_EVENT } from "./events";


type Step = { icon: LucideIcon; title: string; text: string; href?: string; area?: Area; points?: string[] };

const STEPS: Step[] = [
  {
    icon: Store,
    title: "Целият ресторант в джоба ви",
    text: "StockLine отговаря всеки ден на един въпрос: какво да поръчам, от кого и колко е спешно. И показва склада, парите и екипа — денонощно, от телефона.",
  },
  {
    icon: Home,
    title: "Начало",
    area: "dashboard",
    href: "/",
    text: "Сутрешният преглед: колко доставчика да потърсите днес, кои съставки свършват и какво стои излишно.",
    points: ["Червено — свършва преди следващата доставка", "Жълто — скоро", "Зелено — спокойно"],
  },
  {
    icon: Package,
    title: "Склад",
    area: "stock",
    href: "/stock",
    text: "Бройте наличностите направо от телефона и отчитайте брака. Системата сама изчислява за колко дни ви стига всяка съставка.",
    points: ["Снимайте рафтовете — количествата се разпознават сами", "Сканирайте фактура със снимка — редовете се попълват сами"],
  },
  {
    icon: ShoppingCart,
    title: "Поръчай",
    area: "purchasing",
    href: "/orders/purchase",
    text: "Умната поръчка събира всичко нужно, групира го по доставчик и предлага количества.",
    points: ["Изпращане по Вайбър или имейл с едно докосване", "PDF за доставчика"],
  },
  {
    icon: BarChart3,
    title: "Анализ",
    area: "profit",
    href: "/profit",
    text: "Колко печелите и от кои ястия, плюс прогноза за оборота според събитията в града.",
    points: ["Продажби: докоснете ястие при всяка продажба", "Меню: ястия, съставки и себестойност на порция"],
  },
  {
    icon: Users,
    title: "Екип",
    area: "payroll",
    href: "/payroll",
    text: "Персонал, смени и заплати по българските правила. Поканете колегите си — всеки вижда само своето.",
    points: ["Управител, готвач или персонал", "Всяко действие остава в „Активност“"],
  },
  {
    icon: Bell,
    title: "Известия",
    area: "alerts",
    href: "/alerts",
    text: "Камбанката горе и телефонът ви казват кога нещо изисква внимание — дори когато не сте в ресторанта.",
    points: ["Свършващи продукти, неброен склад, чакащи фактури, заплати", "Тихи часове за нощта"],
  },
  {
    icon: Sparkles,
    title: "Асистент",
    area: "assistant",
    text: "Питайте на български: „Какво да поръчам за петък?“ или „Каква беше печалбата миналата седмица?“ — бутонът „+“ долу вдясно.",
  },
];

export function PlatformIntro({ isDemo, initialOpen }: { isDemo: boolean; initialOpen: boolean }) {
  const role = useRole();
  const steps = useMemo(() => STEPS.filter((s) => !s.area || canUseArea(role, s.area)), [role]);
  // The server reads the "seen" cookie, so a first visit renders already open:
  // no waiting for the page to load before the walkthrough appears.
  const [open, setOpen] = useState(initialOpen);
  const [i, setI] = useState(0);

  useEffect(() => {
    const onOpen = () => {
      setI(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_INTRO_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_INTRO_EVENT, onOpen);
  }, []);

  function close() {
    setOpen(false);
    // One year; read by app/(app)/layout.tsx.
    document.cookie = `${INTRO_SEEN_COOKIE}=1; path=/; max-age=31536000; samesite=lax`;
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!open) return null;
  const step = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  const Icon = step.icon;

  return (
    // Plain markup (no portal) so the server renders it: it is on screen with
    // the first paint, before any JavaScript has loaded.
    <>
        <div className="animate-fade-in fixed inset-0 z-50 bg-black/40" onClick={close} aria-hidden />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="intro-title"
          aria-describedby="intro-text"
          className="animate-sheet-up fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90vh] max-w-lg flex-col overflow-y-auto rounded-t-3xl bg-bg px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl"
        >
          <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />

          {i === 0 && isDemo && (
            <p className="mb-4 rounded-xl bg-terracotta/10 px-3 py-2 text-sm text-terracotta">
              Разглеждате демо ресторанта „Бистро Демо“ с примерни данни. Пипайте свободно — нищо не е истинско.
            </p>
          )}

          {/* re-keyed per step so each screen fades in */}
          <div key={i} className="animate-fade-in">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
              <Icon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-fg-muted">
                {i + 1} от {steps.length}
              </p>
              <h2 id="intro-title" className="text-xl font-semibold leading-tight">{step.title}</h2>
            </div>
          </div>

          <p id="intro-text" className="mt-4 text-base leading-relaxed">{step.text}</p>
          {step.points && (
            <ul className="mt-3 flex flex-col gap-1.5">
              {step.points.map((p) => (
                <li key={p} className="flex gap-2 text-base text-fg-muted">
                  <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta" />
                  {p}
                </li>
              ))}
            </ul>
          )}
          {step.href && (
            <Link href={step.href} onClick={close} className="mt-3 inline-flex min-h-11 items-center text-base font-medium text-terracotta hover:underline">
              Отвори „{step.title}“ →
            </Link>
          )}

          </div>

          <div className="mt-5 flex justify-center gap-1.5" aria-hidden>
            {steps.map((s, n) => (
              <span key={s.title} className={`h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-terracotta" : "w-1.5 bg-border"}`} />
            ))}
          </div>

          <div className="mt-5 flex gap-2">
            {i > 0 ? (
              <button
                type="button"
                onClick={() => setI(i - 1)}
                aria-label="Назад"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-white hover:bg-card-alt"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            ) : (
              <button type="button" onClick={close} className="min-h-12 shrink-0 rounded-full px-4 text-base font-medium text-fg-muted hover:text-fg">
                Пропусни
              </button>
            )}
            <button
              type="button"
              onClick={() => (last ? close() : setI(i + 1))}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-1 rounded-full bg-terracotta px-5 text-base font-semibold text-white hover:bg-terracotta-dark"
            >
              {last ? "Започни" : "Напред"}
              {!last && <ChevronRight className="h-5 w-5" />}
            </button>
          </div>

          {last && isDemo && (
            <form action={logoutAction} onSubmit={close} className="mt-2">
              <button type="submit" className="min-h-11 w-full rounded-full text-base font-medium text-fg-muted hover:text-fg">
                Имате акаунт? Влезте с него
              </button>
            </form>
          )}
        </div>
    </>
  );
}
