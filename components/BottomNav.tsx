"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useTranslation } from "@/lib/i18n/context";
import { TranslationKey } from "@/lib/i18n/dict";

const links: { href: string; key: TranslationKey; icon: string; accent?: boolean }[] = [
  { href: "/", key: "nav_home", icon: "🏠" },
  { href: "/stock", key: "nav_stock", icon: "📦" },
  { href: "/orders/purchase", key: "nav_order", icon: "🛒", accent: true },
  { href: "/ingredients", key: "nav_ingredients", icon: "🥩" },
  { href: "/distributors", key: "nav_distributors", icon: "🚚" },
];

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden border-t border-border/80 bg-card/95 backdrop-blur-md shadow-lg">
      <div className="flex items-end justify-around px-2 pb-safe-bottom">
        {links.map((link) => {
          const active =
            link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className="relative flex flex-1 flex-col items-center"
            >
              <motion.div
                whileTap={{ scale: 0.9 }}
                className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 px-1 py-2 text-xs font-medium transition-colors ${
                  link.accent
                    ? `mx-1 -mt-3 min-h-[60px] rounded-2xl shadow-md ${
                        active ? "bg-terracotta-dark text-white" : "bg-terracotta text-white"
                      }`
                    : active
                    ? "text-terracotta font-semibold"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                <span className={link.accent ? "text-2xl" : "text-xl"}>{link.icon}</span>
                <span className="leading-none">{t(link.key)}</span>
              </motion.div>
              {active && !link.accent && (
                <motion.div
                  layoutId="bottom-nav-active"
                  className="absolute top-0 h-1 w-8 rounded-full bg-terracotta"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}


