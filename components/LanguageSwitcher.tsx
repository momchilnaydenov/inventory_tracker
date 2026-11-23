"use client";

import { motion } from "framer-motion";
import { useTranslation } from "@/lib/i18n/context";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale } = useTranslation();

  return (
    <div className={`inline-flex items-center rounded-full border border-border bg-card p-1 shadow-sm ${className ?? ""}`}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.95 }}
        onClick={() => setLocale("bg")}
        className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all ${
          locale === "bg"
            ? "bg-terracotta text-white shadow-xs"
            : "text-fg-muted hover:text-fg"
        }`}
      >
        <span>🇧🇬</span>
        <span>BG</span>
      </motion.button>

      <motion.button
        type="button"
        whileTap={{ scale: 0.95 }}
        onClick={() => setLocale("en")}
        className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all ${
          locale === "en"
            ? "bg-terracotta text-white shadow-xs"
            : "text-fg-muted hover:text-fg"
        }`}
      >
        <span>🇬🇧</span>
        <span>EN</span>
      </motion.button>
    </div>
  );
}
