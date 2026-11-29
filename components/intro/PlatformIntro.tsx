"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Drawer } from "vaul";
import {
  Home, Package, ShoppingCart, BarChart3, Users, Bell, Sparkles, Store, ChevronLeft, ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { canUseArea, type Area } from "@/lib/permissions";
import { useRole } from "@/components/nav/RoleContext";
import { logoutAction } from "@/app/(app)/actions";
import { OPEN_INTRO_EVENT } from "./events";

const SEEN_KEY = "stockline:intro-seen:v1";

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
    points: ["Сканирайте фактура със снимка — редовете се попълват сами", "Импорт на съставки от CSV"],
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
    area: "sales",
    href: "/orders",
    text: "Продажби, рецепти със себестойност, печалба по ястия и прогноза за оборота според събитията в града.",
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

export function PlatformIntro({ isDemo }: { isDemo: boolean }) {
  const role = useRole();
  const steps = useMemo(() => STEPS.filter((s) => !s.area || canUseArea(role, s.area)), [role]);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);

  // First visit on this device: open once. Storage may be unavailable
  // (private mode); then the intro simply opens every visit.
  useEffect(() => {
    let seen = false;
    try {
      seen = window.localStorage.getItem(SEEN_KEY) === "1";
    } catch {}
    if (!seen) {
      const t = setTimeout(() => setOpen(true), 400);
      return () => clearTimeout(t);
    }
  }, []);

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
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {}
  }

  const step = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  const Icon = step.icon;

  return (
    <Drawer.Root open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-lg flex-col rounded-t-3xl bg-bg px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] outline-none">
          <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />

          {i === 0 && isDemo && (
            <p className="mb-4 rounded-xl bg-terracotta/10 px-3 py-2 text-sm text-terracotta">
              Разглеждате демо ресторанта „Бистро Демо“ с примерни данни. Пипайте свободно — нищо не е истинско.
            </p>
          )}

          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
              <Icon className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="text-sm text-fg-muted">
                {i + 1} от {steps.length}
              </p>
              <Drawer.Title className="text-xl font-semibold leading-tight">{step.title}</Drawer.Title>
            </div>
          </div>

          <Drawer.Description className="mt-4 text-base leading-relaxed">{step.text}</Drawer.Description>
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
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
