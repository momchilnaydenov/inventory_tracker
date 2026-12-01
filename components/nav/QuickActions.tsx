"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Drawer } from "vaul";
import { Plus, Camera, ScanLine, ClipboardList, Trash2, Receipt, Sparkles, type LucideIcon } from "lucide-react";
import { openAssistant } from "@/lib/assistant/events";
import { canOpenPath, canUseArea } from "@/lib/permissions";
import { useRole } from "./RoleContext";

type Action = { label: string; hint: string; icon: LucideIcon; href?: string };

const ACTIONS: Action[] = [
  { label: "Снимай склада", hint: "Наличности от снимки на рафтовете", icon: Camera, href: "/stock/photo" },
  { label: "Сканирай фактура", hint: "Снимка на фактурата от доставчик", icon: ScanLine, href: "/invoices/scan" },
  { label: "Преброй наличности", hint: "Обнови количествата на склад", icon: ClipboardList, href: "/stock" },
  { label: "Отчети брак", hint: "Изхвърлени или развалени продукти", icon: Trash2, href: "/stock/waste" },
  { label: "Въведи продажба", hint: "Запиши продадени ястия", icon: Receipt, href: "/orders" },
  { label: "Попитай асистента", hint: "Въпроси за склад, поръчки и печалба", icon: Sparkles },
];

export function QuickActions() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const role = useRole();
  const actions = ACTIONS.filter((a) => (a.href ? canOpenPath(role, a.href) : canUseArea(role, "assistant")));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const row =
    "flex min-h-16 w-full items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-card-alt";

  const inner = (a: Action) => (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-terracotta/10 text-terracotta">
        <a.icon className="h-6 w-6" />
      </span>
      <span className="min-w-0">
        <span className="block text-base font-semibold">{a.label}</span>
        <span className="block text-sm text-fg-muted">{a.hint}</span>
      </span>
    </>
  );

  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Trigger asChild>
        <button
          type="button"
          aria-label="Бързи действия"
          className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 flex h-14 w-14 items-center justify-center rounded-full bg-terracotta text-white shadow-lg transition-transform active:scale-95 md:bottom-6 md:right-6"
        >
          <Plus className={`h-7 w-7 transition-transform duration-200 ${open ? "rotate-45" : ""}`} />
        </button>
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-lg flex-col rounded-t-3xl bg-bg px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] outline-none">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-border" />
          <Drawer.Title className="mb-3 text-lg font-semibold">Бързи действия</Drawer.Title>
          <Drawer.Description className="sr-only">Изберете действие</Drawer.Description>
          <div className="flex flex-col gap-2">
            {actions.map((a) =>
              a.href ? (
                <Link key={a.label} href={a.href} onClick={() => setOpen(false)} className={row}>
                  {inner(a)}
                </Link>
              ) : (
                <button
                  key={a.label}
                  type="button"
                  className={row}
                  onClick={() => {
                    setOpen(false);
                    setTimeout(() => openAssistant(), 150);
                  }}
                >
                  {inner(a)}
                </button>
              ),
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
