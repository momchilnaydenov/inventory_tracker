import { Locale } from "./dict";

export const DISH_TRANSLATIONS: Record<string, { bg: string; en: string }> = {
  "Margherita Pizza": { bg: "Пица Маргарита", en: "Margherita Pizza" },
  "Spaghetti Bolognese": { bg: "Спагети Болонезе", en: "Spaghetti Bolognese" },
  "Classic Caesar Salad": { bg: "Класическа салата Цезар", en: "Classic Caesar Salad" },
  "Bacon Cheeseburger": { bg: "Чизбургер с бекон", en: "Bacon Cheeseburger" },
  "Grilled Chicken Plate": { bg: "Пилешко филе на скара", en: "Grilled Chicken Plate" },
  "Creamy Alfredo Pasta": { bg: "Паста Алфредо със сметана", en: "Creamy Alfredo Pasta" },
  "House Red (glass)": { bg: "Червено вино (чаша)", en: "House Red (glass)" },
  "Craft Lager (pint)": { bg: "Светла бира (халба)", en: "Craft Lager (pint)" },
};

export const DISH_CATEGORY_TRANSLATIONS: Record<string, { bg: string; en: string }> = {
  Mains: { bg: "Основни ястия", en: "Mains" },
  Starters: { bg: "Предястия & Салати", en: "Starters & Salads" },
  Beverage: { bg: "Напитки", en: "Beverages" },
  Desserts: { bg: "Десерти", en: "Desserts" },
};

export const INGREDIENT_TRANSLATIONS: Record<string, { bg: string; en: string }> = {
  "Chicken breast": { bg: "Пилешко филе", en: "Chicken breast" },
  "Ground beef": { bg: "Телешка кайма", en: "Ground beef" },
  "Bacon": { bg: "Бекон", en: "Bacon" },
  "Mozzarella": { bg: "Моцарела", en: "Mozzarella" },
  "Heavy cream": { bg: "Течна сметана", en: "Heavy cream" },
  "Butter": { bg: "Краве масло", en: "Butter" },
  "Roma tomatoes": { bg: "Домати Рома", en: "Roma tomatoes" },
  "Romaine lettuce": { bg: "Салата Ромен", en: "Romaine lettuce" },
  "Yellow onions": { bg: "Кромид лук", en: "Yellow onions" },
  "Garlic": { bg: "Чесън", en: "Garlic" },
  "00 flour": { bg: "Брашно 00", en: "00 flour" },
  "Spaghetti": { bg: "Спагети", en: "Spaghetti" },
  "Olive oil": { bg: "Зехтин", en: "Olive oil" },
  "House red wine": { bg: "Червено вино", en: "House red wine" },
  "Craft lager": { bg: "Светла бира", en: "Craft lager" },
};

export const INGREDIENT_CATEGORY_TRANSLATIONS: Record<string, { bg: string; en: string }> = {
  produce: { bg: "Плодове и зеленчуци", en: "Produce" },
  meat: { bg: "Месо & Дроби", en: "Meat & Poultry" },
  dairy: { bg: "Млечни продукти", en: "Dairy" },
  dry_goods: { bg: "Сухи стоки & Подправки", en: "Dry Goods" },
  beverage: { bg: "Напитки", en: "Beverages" },
  bar: { bg: "Бар & Алкохол", en: "Bar & Spirits" },
  frozen: { bg: "Замразени", en: "Frozen" },
  bakery: { bg: "Хлебни изделия", en: "Bakery" },
  cleaning: { bg: "Почистващи", en: "Cleaning" },
  other: { bg: "Други", en: "Other" },
};

export const UNIT_TRANSLATIONS: Record<string, { bg: string; en: string }> = {
  kg: { bg: "кг", en: "kg" },
  l: { bg: "л", en: "l" },
  piece: { bg: "бр", en: "pcs" },
  g: { bg: "г", en: "g" },
  ml: { bg: "мл", en: "ml" },
  pack: { bg: "оп", en: "pack" },
};

export const RISK_TRANSLATIONS: Record<string, { bg: string; en: string }> = {
  red: { bg: "Критично", en: "Critical" },
  yellow: { bg: "Внимание", en: "Warning" },
  green: { bg: "Добре", en: "Safe" },
  grey: { bg: "Без данни", en: "No Data" },
};

export const REASON_TRANSLATIONS: Record<string, { bg: string; en: string }> = {
  invoice: { bg: "Доставка", en: "Delivery" },
  order: { bg: "Продажба", en: "Sale" },
  manual_adjustment: { bg: "Ръчна корекция", en: "Manual Adjustment" },
  waste: { bg: "Брак", en: "Spoilage" },
};

export function localizeDish(name: string, locale: Locale): string {
  const match = DISH_TRANSLATIONS[name];
  return match ? match[locale] : name;
}

export function localizeDishCategory(cat: string, locale: Locale): string {
  const match = DISH_CATEGORY_TRANSLATIONS[cat];
  return match ? match[locale] : cat;
}

export function localizeIngredient(name: string, locale: Locale): string {
  const match = INGREDIENT_TRANSLATIONS[name];
  return match ? match[locale] : name;
}

export function localizeCategory(cat: string, locale: Locale): string {
  const match = INGREDIENT_CATEGORY_TRANSLATIONS[cat];
  return match ? match[locale] : cat;
}

export function localizeUnit(unit: string, locale: Locale): string {
  const match = UNIT_TRANSLATIONS[unit];
  return match ? match[locale] : unit;
}

export function localizeRisk(risk: string, locale: Locale): string {
  const match = RISK_TRANSLATIONS[risk];
  return match ? match[locale] : risk;
}

export function localizeReason(reason: string, locale: Locale): string {
  const match = REASON_TRANSLATIONS[reason];
  return match ? match[locale] : reason;
}
