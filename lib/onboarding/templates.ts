import type { IngredientCategory, Unit } from "@/app/generated/prisma/enums";

export type RestaurantType = "restaurant" | "pizzeria" | "bar" | "cafe" | "fastfood";

export const RESTAURANT_TYPES: { value: RestaurantType; label: string; emoji: string }[] = [
  { value: "restaurant", label: "Ресторант", emoji: "🍽️" },
  { value: "pizzeria", label: "Пицария", emoji: "🍕" },
  { value: "bar", label: "Бар", emoji: "🍸" },
  { value: "cafe", label: "Кафене", emoji: "☕" },
  { value: "fastfood", label: "Бързо хранене", emoji: "🍔" },
];

export type TemplateItem = {
  name: string;
  unit: Unit;
  category: IngredientCategory;
  parLevel: number;
  costPerUnit: number; // rough, EUR
};

type Row = [string, Unit, IngredientCategory, number, number];
const toItems = (rows: Row[]): TemplateItem[] =>
  rows.map(([name, unit, category, parLevel, costPerUnit]) => ({ name, unit, category, parLevel, costPerUnit }));

const COMMON: Row[] = [
  ["Олио слънчогледово", "l", "dry_goods", 20, 1.9],
  ["Сол", "kg", "dry_goods", 10, 0.4],
  ["Захар", "kg", "dry_goods", 10, 1.1],
  ["Брашно", "kg", "dry_goods", 25, 0.9],
  ["Яйца", "piece", "dairy", 120, 0.2],
  ["Прясно мляко", "l", "dairy", 15, 1.2],
  ["Масло", "kg", "dairy", 4, 8.5],
  ["Сирене краве", "kg", "dairy", 8, 7.5],
  ["Домати", "kg", "produce", 15, 2.2],
  ["Краставици", "kg", "produce", 10, 1.8],
  ["Лук", "kg", "produce", 10, 0.9],
  ["Картофи", "kg", "produce", 25, 0.8],
  ["Лимони", "kg", "produce", 3, 2.8],
  ["Вода минерална 0.5л", "piece", "beverage", 96, 0.35],
  ["Кока-Кола 0.33л", "piece", "beverage", 96, 0.55],
  ["Препарат за съдове", "l", "cleaning", 10, 3.2],
  ["Салфетки", "pack", "other", 20, 1.5],
];

const RESTAURANT: Row[] = [
  ["Пилешко филе", "kg", "meat", 15, 6.5],
  ["Пилешко бутче", "kg", "meat", 15, 3.8],
  ["Свинско месо врат", "kg", "meat", 15, 6.2],
  ["Кайма смесена", "kg", "meat", 10, 5.5],
  ["Телешко месо", "kg", "meat", 8, 11],
  ["Бекон", "kg", "meat", 3, 8],
  ["Риба сьомга", "kg", "meat", 4, 16],
  ["Кашкавал", "kg", "dairy", 6, 9.5],
  ["Сметана", "l", "dairy", 4, 4.5],
  ["Топено сирене", "kg", "dairy", 2, 6],
  ["Чушки", "kg", "produce", 8, 2.5],
  ["Моркови", "kg", "produce", 8, 0.9],
  ["Чесън", "kg", "produce", 1, 6],
  ["Магданоз", "pack", "produce", 6, 0.6],
  ["Салата айсберг", "piece", "produce", 10, 1.4],
  ["Гъби печурки", "kg", "produce", 4, 4.5],
  ["Ориз", "kg", "dry_goods", 8, 1.8],
  ["Макарони спагети", "kg", "dry_goods", 8, 1.6],
  ["Консервирани домати", "kg", "dry_goods", 6, 1.7],
  ["Червено вино 0.75л", "piece", "bar", 24, 6],
  ["Бира 0.5л", "piece", "beverage", 120, 0.9],
  ["Хляб", "piece", "bakery", 30, 0.6],
  ["Замразени картофи", "kg", "frozen", 15, 1.8],
];

const PIZZERIA: Row[] = [
  ["Моцарела", "kg", "dairy", 20, 6.8],
  ["Пармезан", "kg", "dairy", 2, 17],
  ["Пилешка шунка", "kg", "meat", 6, 6],
  ["Шунка", "kg", "meat", 6, 7],
  ["Пеперони салам", "kg", "meat", 5, 10],
  ["Бекон", "kg", "meat", 3, 8],
  ["Пилешко филе", "kg", "meat", 6, 6.5],
  ["Тунец консерва", "piece", "dry_goods", 12, 2.2],
  ["Доматен сос за пица", "kg", "dry_goods", 15, 1.9],
  ["Брашно тип 00", "kg", "dry_goods", 50, 1.2],
  ["Мая суха", "pack", "dry_goods", 10, 0.7],
  ["Маслини", "kg", "dry_goods", 3, 4.5],
  ["Орегано", "kg", "dry_goods", 0.5, 12],
  ["Зехтин", "l", "dry_goods", 5, 7.5],
  ["Гъби печурки", "kg", "produce", 5, 4.5],
  ["Чушки", "kg", "produce", 5, 2.5],
  ["Босилек", "pack", "produce", 6, 0.9],
  ["Рукола", "kg", "produce", 1, 9],
  ["Кутии за пица 32см", "piece", "other", 200, 0.28],
  ["Кутии за пица 40см", "piece", "other", 100, 0.38],
  ["Бира 0.5л", "piece", "beverage", 96, 0.9],
  ["Замразено тесто", "kg", "frozen", 20, 1.5],
];

const BAR: Row[] = [
  ["Водка", "piece", "bar", 12, 9],
  ["Уиски", "piece", "bar", 12, 15],
  ["Джин", "piece", "bar", 8, 14],
  ["Ром", "piece", "bar", 8, 12],
  ["Текила", "piece", "bar", 6, 15],
  ["Мастика", "piece", "bar", 6, 8],
  ["Ракия", "piece", "bar", 8, 9],
  ["Ликьор", "piece", "bar", 6, 11],
  ["Просеко", "piece", "bar", 12, 7],
  ["Бяло вино 0.75л", "piece", "bar", 18, 6],
  ["Червено вино 0.75л", "piece", "bar", 18, 6],
  ["Бира наливна 30л", "piece", "beverage", 6, 55],
  ["Бира бутилка 0.33л", "piece", "beverage", 120, 0.85],
  ["Тоник", "piece", "beverage", 72, 0.6],
  ["Газирана вода 0.25л", "piece", "beverage", 96, 0.4],
  ["Сок портокал 1л", "piece", "beverage", 12, 1.6],
  ["Ред Бул", "piece", "beverage", 48, 1.1],
  ["Лайм", "kg", "produce", 3, 5],
  ["Мента", "pack", "produce", 6, 0.9],
  ["Сироп захарен", "l", "bar", 4, 3],
  ["Лед на кубчета", "kg", "frozen", 40, 0.5],
  ["Сламки", "pack", "other", 10, 1.8],
  ["Ядки солени", "kg", "dry_goods", 4, 7],
];

const CAFE: Row[] = [
  ["Кафе на зърна", "kg", "dry_goods", 15, 18],
  ["Мляно кафе", "kg", "dry_goods", 5, 16],
  ["Какао", "kg", "dry_goods", 2, 9],
  ["Чай пакетчета", "pack", "dry_goods", 10, 3.5],
  ["Сироп ванилия", "l", "bar", 3, 6],
  ["Сироп карамел", "l", "bar", 3, 6],
  ["Растително мляко овесено", "l", "dairy", 12, 2.2],
  ["Сметана за разбиване", "l", "dairy", 4, 4.5],
  ["Кисело мляко", "kg", "dairy", 5, 2.2],
  ["Круасани замразени", "piece", "frozen", 60, 0.55],
  ["Кифли", "piece", "bakery", 40, 0.5],
  ["Баничка", "piece", "bakery", 30, 0.9],
  ["Торта парче", "piece", "bakery", 20, 1.6],
  ["Шунка", "kg", "meat", 3, 7],
  ["Кашкавал", "kg", "dairy", 3, 9.5],
  ["Портокали за сок", "kg", "produce", 15, 1.4],
  ["Банани", "kg", "produce", 5, 1.7],
  ["Сок натурален 0.25л", "piece", "beverage", 48, 0.9],
  ["Картонени чаши 8oz", "piece", "other", 500, 0.06],
  ["Капаци за чаши", "piece", "other", 500, 0.03],
  ["Мешалки", "pack", "other", 4, 1.2],
  ["Филтри за кафемашина", "pack", "other", 4, 3],
];

const FASTFOOD: Row[] = [
  ["Кюфтета замразени", "kg", "frozen", 15, 5.5],
  ["Говеждо кайма за бургер", "kg", "meat", 20, 8.5],
  ["Пилешки хапки", "kg", "frozen", 10, 6],
  ["Пилешко филе", "kg", "meat", 15, 6.5],
  ["Дюнер месо", "kg", "meat", 20, 7.5],
  ["Бекон", "kg", "meat", 4, 8],
  ["Хамбургерски питки", "piece", "bakery", 120, 0.3],
  ["Дюнер питки", "piece", "bakery", 100, 0.25],
  ["Хот-дог хлебчета", "piece", "bakery", 60, 0.22],
  ["Замразени картофи за пържене", "kg", "frozen", 40, 1.8],
  ["Чедър резенчета", "kg", "dairy", 4, 8],
  ["Майонеза", "kg", "dry_goods", 6, 3.5],
  ["Кетчуп", "kg", "dry_goods", 6, 2.2],
  ["Горчица", "kg", "dry_goods", 2, 3],
  ["Сос чили", "l", "dry_goods", 3, 4],
  ["Айсберг", "piece", "produce", 10, 1.4],
  ["Кисели краставички", "kg", "dry_goods", 4, 3.2],
  ["Олио за фритюр", "l", "dry_goods", 60, 1.7],
  ["Кутии за бургер", "piece", "other", 300, 0.12],
  ["Хартиени торбички", "piece", "other", 400, 0.06],
  ["Опаковки за картофки", "piece", "other", 400, 0.05],
  ["Фанта 0.33л", "piece", "beverage", 96, 0.55],
];

export const TEMPLATES: Record<RestaurantType, TemplateItem[]> = {
  restaurant: toItems([...RESTAURANT, ...COMMON]),
  pizzeria: toItems([...PIZZERIA, ...COMMON]),
  bar: toItems([...BAR, ...COMMON.filter((r) => ["Лимони", "Салфетки", "Захар", "Вода минерална 0.5л", "Кока-Кола 0.33л", "Препарат за съдове"].includes(r[0]))]).concat(
    toItems([["Вафли и снакс", "pack", "dry_goods", 20, 1], ["Чипс", "pack", "dry_goods", 20, 1.1], ["Портокали", "kg", "produce", 5, 1.4], ["Чаши за еднократна употреба", "piece", "other", 300, 0.05]]),
  ),
  cafe: toItems([...CAFE, ...COMMON.filter((r) => ["Прясно мляко", "Захар", "Яйца", "Масло", "Лимони", "Салфетки", "Вода минерална 0.5л", "Кока-Кола 0.33л", "Препарат за съдове", "Брашно"].includes(r[0]))]),
  fastfood: toItems([...FASTFOOD, ...COMMON.filter((r) => ["Сол", "Лук", "Домати", "Краставици", "Картофи", "Яйца", "Вода минерална 0.5л", "Кока-Кола 0.33л", "Препарат за съдове", "Салфетки"].includes(r[0]))]),
};

export function templateFor(type: string | null | undefined): TemplateItem[] {
  return TEMPLATES[(type as RestaurantType) ?? "restaurant"] ?? TEMPLATES.restaurant;
}
