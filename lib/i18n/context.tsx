"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Locale, TranslationKey, translations } from "./dict";

type LanguageContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("bg");

  useEffect(() => {
    // Read from cookie on mount
    const match = document.cookie.match(/(?:^|; )NEXT_LOCALE=([^;]*)/);
    if (match && (match[1] === "bg" || match[1] === "en")) {
      setLocaleState(match[1] as Locale);
    }
  }, []);

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
  };

  const t = (key: TranslationKey): string => {
    const dict = translations[locale] || translations.bg;
    return (dict as any)[key] ?? (translations.bg as any)[key] ?? key;
  };

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    // Fallback if rendered outside provider
    return {
      locale: "bg" as Locale,
      setLocale: () => {},
      t: (key: TranslationKey) => translations.bg[key] ?? key,
    };
  }
  return context;
}
