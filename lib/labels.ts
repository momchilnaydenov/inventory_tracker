import type { IngredientCategory, Unit } from "@/app/generated/prisma/enums";
import { Locale } from "./i18n/dict";
import {
  INGREDIENT_CATEGORY_TRANSLATIONS,
  localizeCategory,
  localizeUnit,
  localizeIngredient,
  localizeDish,
  localizeDishCategory,
  localizeRisk,
  localizeReason,
} from "./i18n/localize";

export const CATEGORY_LABELS = Object.fromEntries(
  Object.entries(INGREDIENT_CATEGORY_TRANSLATIONS).map(([k, v]) => [k, v.bg]),
) as Record<IngredientCategory, string>;

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as IngredientCategory[];

export function categoryLabel(c: string, locale: Locale = "bg"): string {
  return localizeCategory(c, locale);
}

export const UNIT_LABELS: Record<Unit, string> = {
  kg: "кг",
  l: "л",
  piece: "бр",
  g: "г",
  ml: "мл",
  pack: "оп",
};

export const UNITS = Object.keys(UNIT_LABELS) as Unit[];

export function unitLabel(u: string, locale: Locale = "bg"): string {
  return localizeUnit(u, locale);
}

export function ingredientName(name: string, locale: Locale = "bg"): string {
  return localizeIngredient(name, locale);
}

export function dishName(name: string, locale: Locale = "bg"): string {
  return localizeDish(name, locale);
}

export function dishCategory(category: string, locale: Locale = "bg"): string {
  return localizeDishCategory(category, locale);
}

export function roundUp(qty: number, decimals = 2): number {
  if (qty == null || isNaN(qty)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.ceil(qty * factor) / factor;
}

export function roundUpQty(qty: number, unit?: string): number {
  if (unit === "piece") {
    return Math.ceil(qty);
  }
  return roundUp(qty, 2);
}

export function formatQtyVal(qty: number, unit?: string): string {
  if (qty == null || isNaN(qty)) return "0.00";
  const rounded = roundUpQty(qty, unit);
  if (unit === "piece") {
    return `${rounded}`;
  }
  return rounded.toFixed(2);
}

export function formatIngredientQty(qty: number, unit: string, locale: Locale = "bg"): string {
  return `${formatQtyVal(qty, unit)} ${unitLabel(unit, locale)}`;
}

export const MOVEMENT_REASON_LABELS: Record<string, string> = {
  invoice: "Доставка",
  order: "Продажба",
  manual_adjustment: "Ръчна корекция",
  waste: "Брак",
};

export function movementReasonLabel(reason: string, locale: Locale = "bg"): string {
  return localizeReason(reason, locale);
}


