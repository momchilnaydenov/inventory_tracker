import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

const DAY = 24 * 60 * 60 * 1000;

// deterministic RNG so reruns give the same demo data
let seedState = 20261128;
function rnd() {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
}
const r2 = (n: number) => Math.round(n * 100) / 100;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

function at(base: Date, dayOffset: number, hour: number, min = 0) {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, hour, min, 0, 0);
}

type Cat = "produce" | "meat" | "dairy" | "dry_goods" | "beverage" | "bar" | "frozen" | "bakery" | "cleaning" | "other";
type Unit = "kg" | "l" | "piece" | "g" | "ml" | "pack";

// key, name, unit, category, par, cost EUR, lead, distributor index
const ING: [string, string, Unit, Cat, number, number, number, number][] = [
  ["pork", "Свинско месо (бут)", "kg", "meat", 12, 4.9, 2, 0],
  ["beefmince", "Телешка кайма", "kg", "meat", 8, 8.7, 2, 0],
  ["porkmince", "Свинска кайма", "kg", "meat", 12, 5.6, 2, 0],
  ["chickfillet", "Пилешко филе", "kg", "meat", 10, 6.3, 2, 0],
  ["chickleg", "Пилешки бутчета", "kg", "meat", 8, 3.9, 2, 0],
  ["feta", "Сирене бяло краве", "kg", "dairy", 8, 7.4, 1, 1],
  ["kashkaval", "Кашкавал", "kg", "dairy", 4, 9.6, 2, 1],
  ["yogurt", "Кисело мляко", "kg", "dairy", 15, 1.9, 1, 1],
  ["butter", "Краве масло", "kg", "dairy", 3, 8.1, 2, 1],
  ["milk", "Прясно мляко", "l", "dairy", 6, 1.3, 1, 1],
  ["eggs", "Яйца", "piece", "dairy", 60, 0.2, 1, 1],
  ["tomato", "Домати", "kg", "produce", 15, 2.3, 1, 2],
  ["cucumber", "Краставици", "kg", "produce", 15, 1.7, 1, 2],
  ["pepper", "Чушки", "kg", "produce", 10, 2.6, 1, 2],
  ["potato", "Картофи", "kg", "produce", 30, 0.9, 2, 2],
  ["onion", "Кромид лук", "kg", "produce", 10, 0.8, 2, 2],
  ["garlic", "Чесън", "kg", "produce", 1, 5.2, 2, 2],
  ["eggplant", "Патладжани", "kg", "produce", 4, 2.4, 1, 2],
  ["carrot", "Моркови", "kg", "produce", 6, 0.95, 2, 2],
  ["dill", "Копър", "kg", "produce", 1, 6.2, 1, 2],
  ["parsley", "Магданоз", "kg", "produce", 1, 6, 1, 2],
  ["lemon", "Лимони", "kg", "produce", 3, 2.6, 2, 2],
  ["walnut", "Орехи", "kg", "dry_goods", 2, 12.5, 3, 3],
  ["rice", "Ориз", "kg", "dry_goods", 8, 1.8, 3, 3],
  ["flour", "Брашно", "kg", "dry_goods", 25, 0.9, 3, 3],
  ["oil", "Слънчогледово олио", "l", "dry_goods", 15, 1.85, 3, 3],
  ["olive", "Зехтин", "l", "dry_goods", 3, 7.6, 3, 3],
  ["salt", "Сол", "kg", "dry_goods", 5, 0.5, 3, 3],
  ["sugar", "Захар", "kg", "dry_goods", 5, 1.1, 3, 3],
  ["bread", "Хляб (питка)", "piece", "bakery", 40, 0.6, 1, 3],
  ["beer", "Бира светла 500мл", "piece", "bar", 60, 0.95, 2, 4],
  ["redwine", "Червено вино", "l", "bar", 10, 6.1, 3, 4],
  ["whitewine", "Бяло вино", "l", "bar", 10, 5.6, 3, 4],
  ["rakia", "Гроздова ракия", "l", "bar", 5, 9.2, 3, 4],
  ["coffee", "Кафе на зърна", "kg", "beverage", 4, 16.5, 2, 4],
  ["cola", "Безалкохолно (кола) 330мл", "piece", "beverage", 48, 0.55, 2, 4],
  ["water", "Минерална вода 500мл", "piece", "beverage", 72, 0.4, 2, 4],
  ["fries", "Замразени картофи", "kg", "frozen", 15, 1.7, 3, 3],
  ["soap", "Препарат за съдове", "l", "cleaning", 10, 2.6, 3, 3],
  ["napkins", "Хартиени салфетки", "pack", "other", 20, 1.8, 3, 3],
];

const DIST: { name: string; contactName: string; phone: string; viber: string; email: string; category: Cat; deliveryDays: string; minOrderAmount: number }[] = [
  { name: "Балкан Месо ООД", contactName: "Георги Петров", phone: "+359 888 123 401", viber: "+359888123401", email: "orders@balkanmeso.example", category: "meat", deliveryDays: "Пн, Ср, Пт", minOrderAmount: 150 },
  { name: "Родопа Млечни Продукти", contactName: "Мария Иванова", phone: "+359 887 234 502", viber: "+359887234502", email: "office@rodopa-milk.example", category: "dairy", deliveryDays: "Вт, Чт, Сб", minOrderAmount: 80 },
  { name: "Витоша Плод и Зеленчук", contactName: "Стоян Димитров", phone: "+359 889 345 603", viber: "+359889345603", email: "zakazki@vitosha-fresh.example", category: "produce", deliveryDays: "Всеки ден", minOrderAmount: 60 },
  { name: "Златен Клас Бакалия", contactName: "Елена Колева", phone: "+359 878 456 704", viber: "+359878456704", email: "sales@zlatenklas.example", category: "dry_goods", deliveryDays: "Вт, Пт", minOrderAmount: 200 },
  { name: "Напитки Черно Море", contactName: "Николай Стефанов", phone: "+359 899 567 805", viber: "+359899567805", email: "info@napitki-chm.example", category: "beverage", deliveryDays: "Пн, Чт", minOrderAmount: 250 },
];

// name, category, price, allergens, popularity weight, ingredients [key, qty]
const REC: [string, string, number, string[], number, [string, number][]][] = [
  ["Шопска салата", "Салати", 6.5, ["dairy"], 14, [["tomato", 0.12], ["cucumber", 0.1], ["pepper", 0.05], ["feta", 0.06], ["onion", 0.02], ["oil", 0.01]]],
  ["Таратор", "Салати", 4.5, ["dairy", "nuts"], 7, [["cucumber", 0.1], ["yogurt", 0.2], ["walnut", 0.01], ["dill", 0.005], ["garlic", 0.003], ["oil", 0.01]]],
  ["Кебапчета (4 бр.)", "Основни", 8.5, ["gluten"], 10, [["porkmince", 0.12], ["beefmince", 0.08], ["salt", 0.002], ["bread", 1]]],
  ["Мусака", "Основни", 8.9, ["dairy", "eggs"], 7, [["potato", 0.2], ["porkmince", 0.15], ["eggs", 1], ["yogurt", 0.08], ["onion", 0.03], ["butter", 0.01]]],
  ["Пилешка супа", "Супи", 4.8, ["celery"], 6, [["chickleg", 0.15], ["carrot", 0.05], ["potato", 0.05], ["onion", 0.02], ["parsley", 0.005]]],
  ["Пиле на скара с картофи", "Основни", 11.5, ["sulphites"], 8, [["chickfillet", 0.25], ["fries", 0.2], ["lemon", 0.03], ["olive", 0.01]]],
  ["Свински стек", "Основни", 12.9, [], 7, [["pork", 0.3], ["potato", 0.2], ["garlic", 0.005], ["oil", 0.02]]],
  ["Пълнени чушки", "Основни", 8.2, ["eggs", "dairy"], 5, [["pepper", 0.25], ["porkmince", 0.1], ["rice", 0.03], ["eggs", 1], ["tomato", 0.05], ["yogurt", 0.05]]],
  ["Баница със сирене", "Предястия", 3.6, ["gluten", "dairy", "eggs"], 6, [["flour", 0.08], ["feta", 0.08], ["eggs", 1], ["butter", 0.02], ["oil", 0.01]]],
  ["Плато със сирена и ядки", "Предястия", 9.9, ["dairy", "nuts"], 3, [["kashkaval", 0.08], ["feta", 0.08], ["walnut", 0.03], ["bread", 1]]],
  ["Печен патладжан с домат", "Предястия", 6.2, ["sulphites"], 4, [["eggplant", 0.2], ["tomato", 0.1], ["garlic", 0.004], ["parsley", 0.005], ["olive", 0.01]]],
  ["Еспресо", "Напитки", 1.9, [], 9, [["coffee", 0.008], ["sugar", 0.005]]],
  ["Бира 500мл", "Напитки", 3.2, ["gluten"], 16, [["beer", 1]]],
  ["Червено вино (чаша)", "Напитки", 4.6, ["sulphites"], 6, [["redwine", 0.15]]],
  ["Домашна ракия 50мл", "Напитки", 3.5, [], 6, [["rakia", 0.05]]],
];

// ingredients with no/low recipe use: consumed per dish sold
const EXTRAS: Record<string, number> = {
  soap: 0.004,
  salt: 0.004,
  milk: 0.003,
  whitewine: 0.004,
  cola: 0.25,
  water: 0.4,
  oil: 0.006,
};
// inactive in last 14 days (grey) / overstocked (flour not used by many)
const GREY = new Set(["napkins"]);
// target "days left" per ingredient
const RED = new Set(["chickfillet", "tomato", "eggs", "yogurt"]);
const YELLOW = new Set(["cucumber", "porkmince", "coffee", "beer"]);
const OVERSTOCK = new Set(["flour", "walnut"]);

const STAFF: { name: string; role: string; payType: "monthly" | "hourly" | "daily"; rate: number; hasDzpo: boolean; start: string; kind: "day" | "eve" | "mix" }[] = [
  { name: "Иван Тодоров", role: "Управител", payType: "monthly", rate: 1600, hasDzpo: true, start: "2023-03-01", kind: "mix" },
  { name: "Петър Христов", role: "Главен готвач", payType: "monthly", rate: 1400, hasDzpo: true, start: "2023-05-15", kind: "day" },
  { name: "Георги Маринов", role: "Готвач", payType: "monthly", rate: 950, hasDzpo: true, start: "2024-02-01", kind: "eve" },
  { name: "Димитър Ангелов", role: "Помощник-готвач", payType: "hourly", rate: 6.5, hasDzpo: true, start: "2024-09-10", kind: "mix" },
  { name: "Силвия Георгиева", role: "Сервитьор", payType: "hourly", rate: 5.5, hasDzpo: true, start: "2025-01-20", kind: "eve" },
  { name: "Мартин Василев", role: "Сервитьор", payType: "hourly", rate: 6, hasDzpo: true, start: "2025-04-01", kind: "mix" },
  { name: "Радослав Илиев", role: "Барман", payType: "daily", rate: 62, hasDzpo: true, start: "2024-06-01", kind: "eve" },
  { name: "Стефка Петкова", role: "Мияч", payType: "daily", rate: 46, hasDzpo: false, start: "2022-11-01", kind: "day" },
];

async function main() {
  const t0 = Date.now();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  await db.user.deleteMany({ where: { email: "demo@stockline.app" } });
  const user = await db.user.create({
    data: {
      email: "demo@stockline.app",
      passwordHash: await bcrypt.hash("demo1234", 10),
      businessName: "Бистро Демо",
      currency: "EUR",
      restaurantType: "restaurant",
      city: "София",
      onboardingStep: 7,
      onboardingCompletedAt: now,
    },
  });
  const userId = user.id;

  // ---- ingredients
  const ingId: Record<string, string> = {};
  const ingMeta: Record<string, (typeof ING)[number]> = {};
  const ingData = ING.map((x) => {
    const id = `demo_ing_${x[0]}`;
    ingId[x[0]] = id;
    ingMeta[x[0]] = x;
    return { id, userId, name: x[1], unit: x[2], category: x[3], parLevel: x[4], costPerUnit: x[5], leadTimeDays: x[6], coverDays: 7, currentQuantity: 0 };
  });
  await db.ingredient.createMany({ data: ingData });

  // ---- distributors
  const distIds = DIST.map((_, i) => `demo_dist_${i}`);
  await db.distributor.createMany({ data: DIST.map((d, i) => ({ id: distIds[i], userId, ...d })) });
  const links: { distributorId: string; ingredientId: string; lastPrice: number; isPreferred: boolean; lastOrderedAt: Date }[] = [];
  for (const x of ING) {
    links.push({ distributorId: distIds[x[7]], ingredientId: ingId[x[0]], lastPrice: r2(x[5] * (0.97 + rnd() * 0.06)), isPreferred: true, lastOrderedAt: at(today, -Math.floor(rnd() * 6) - 1, 9) });
  }
  // a few secondary (non-preferred) suppliers for comparison
  for (const [k, d] of [["tomato", 3], ["cucumber", 3], ["feta", 3], ["beer", 3], ["chickfillet", 1], ["yogurt", 3]] as [string, number][]) {
    links.push({ distributorId: distIds[d], ingredientId: ingId[k], lastPrice: r2(ingMeta[k][5] * 1.12), isPreferred: false, lastOrderedAt: at(today, -20, 9) });
  }
  await db.distributorIngredient.createMany({ data: links });

  // ---- recipes
  const recId = REC.map((_, i) => `demo_rec_${i}`);
  await db.recipe.createMany({ data: REC.map((r, i) => ({ id: recId[i], userId, name: r[0], category: r[1], sellingPrice: r[2], allergens: r[3] })) });
  await db.recipeIngredient.createMany({
    data: REC.flatMap((r, i) => r[5].map(([k, q]) => ({ recipeId: recId[i], ingredientId: ingId[k], quantityRequired: q }))),
  });

  // ---- 90 days of sales
  const dayFactor = [1.2, 0.8, 0.9, 0.95, 1.05, 1.5, 1.55]; // Sun..Sat
  const bumps: Record<number, number> = { [-41]: 1.35, [-17]: 1.3 };
  const totalW = REC.reduce((s, r) => s + r[4], 0);
  const BASE = 120;
  const orders: { id: string; date: Date; recipeId: string; quantitySold: number }[] = [];
  const dishesByDay: Record<number, Record<number, number>> = {};
  for (let off = -90; off <= -1; off++) {
    const d = at(today, off, 12);
    const trend = 1 + 0.1 * ((off + 90) / 90);
    const f = dayFactor[d.getDay()] * trend * (bumps[off] ?? 1);
    dishesByDay[off] = {};
    REC.forEach((r, i) => {
      const q = Math.max(0, Math.round(BASE * f * (r[4] / totalW) * (0.88 + rnd() * 0.24)));
      dishesByDay[off][i] = q;
      if (q > 0) orders.push({ id: `demo_ord_${-off}_${i}`, date: d, recipeId: recId[i], quantitySold: q });
    });
  }
  await db.order.createMany({ data: orders });

  // ---- stock movements (last 30 days)
  type Mv = { ingredientId: string; quantityChange: number; reason: "order" | "invoice" | "waste"; timestamp: Date };
  const mvs: Mv[] = [];
  const use14: Record<string, number> = {};
  const cutoff = new Date(now.getTime() - 14 * DAY);
  const keys = ING.map((x) => x[0]);
  keys.forEach((k, ki) => {
    use14[k] = 0;
    const meta = ingMeta[k];
    if (GREY.has(k)) {
      mvs.push({ ingredientId: ingId[k], quantityChange: 10, reason: "invoice", timestamp: at(today, -25, 8) });
      mvs.push({ ingredientId: ingId[k], quantityChange: -2, reason: "waste", timestamp: at(today, -22, 21) });
      return;
    }
    let sum30 = 0;
    const daily: number[] = [];
    for (let off = -30; off <= -1; off++) {
      let used = 0;
      REC.forEach((r, i) => {
        const line = r[5].find(([kk]) => kk === k);
        if (line) used += line[1] * dishesByDay[off][i];
      });
      const dishes = Object.values(dishesByDay[off]).reduce((a, b) => a + b, 0);
      if (EXTRAS[k]) used += EXTRAS[k] * dishes * (0.9 + rnd() * 0.2);
      if (k === "flour") used = (0.4 + rnd() * 0.4) * (dishes / 100);
      used = r3(used);
      daily.push(used);
      sum30 += used;
      if (used > 0) {
        const ts = at(today, off, 23);
        mvs.push({ ingredientId: ingId[k], quantityChange: -used, reason: "order", timestamp: ts });
        if (ts >= cutoff) use14[k] += used;
      }
    }
    // periodic restocks every ~5-7 days
    const period = 5 + (ki % 3);
    const avg = sum30 / 30;
    for (let off = -30 + (ki % period); off <= -1; off += period) {
      mvs.push({ ingredientId: ingId[k], quantityChange: r3(avg * period * 1.05), reason: "invoice", timestamp: at(today, off, 8, 15) });
    }
    // occasional waste for fresh produce
    if (meta[3] === "produce" && ki % 2 === 0) {
      mvs.push({ ingredientId: ingId[k], quantityChange: -r3(avg * 0.4), reason: "waste", timestamp: at(today, -9, 22) });
      if (at(today, -9, 22) >= cutoff) use14[k] += r3(avg * 0.4);
    }
  });
  await db.stockMovement.createMany({ data: mvs });

  // ---- current quantities by target risk
  const ranges = { red: [] as string[], yellow: [] as string[], green: [] as string[], grey: [] as string[] };
  for (const k of keys) {
    const meta = ingMeta[k];
    const lead = meta[6];
    const avgDaily = use14[k] / 14;
    let qty: number;
    if (GREY.has(k)) {
      qty = r2(meta[4] * 1.3);
      ranges.grey.push(meta[1]);
    } else if (OVERSTOCK.has(k)) {
      qty = r2(Math.max(avgDaily * 45, meta[4] * 2));
      ranges.green.push(meta[1] + " (свръхналичност)");
    } else if (RED.has(k)) {
      qty = r2(avgDaily * lead * 0.55);
      ranges.red.push(meta[1]);
    } else if (YELLOW.has(k)) {
      qty = r2(avgDaily * (lead + 1.2));
      ranges.yellow.push(meta[1]);
    } else {
      qty = r2(avgDaily * (lead + 3.5 + rnd() * 6));
      ranges.green.push(meta[1]);
    }
    await db.ingredient.update({ where: { id: ingId[k] }, data: { currentQuantity: qty } });
  }

  // ---- staff + shifts
  const staffIds = STAFF.map((_, i) => `demo_staff_${i}`);
  await db.staff.createMany({
    data: STAFF.map((s, i) => ({ id: staffIds[i], userId, name: s.name, role: s.role, payType: s.payType, rate: s.rate, hasDzpo: s.hasDzpo, startDate: new Date(s.start) })),
  });
  const rosterStart = new Date(2026, 9, 1);
  const shifts: { staffId: string; startAt: Date; endAt: Date; breakMinutes: number }[] = [];
  const nDays = Math.round((today.getTime() - rosterStart.getTime()) / DAY);
  for (let d = 0; d < nDays; d++) {
    STAFF.forEach((s, i) => {
      if ((d + i * 2) % 7 >= 5) return; // 5 on, 2 off, rotating
      const day = new Date(rosterStart.getFullYear(), rosterStart.getMonth(), rosterStart.getDate() + d);
      let startH: number;
      let hours: number;
      const pick = s.kind === "mix" ? (d + i) % 2 : s.kind === "day" ? 0 : 1;
      if (pick === 0) { startH = 9 + ((d + i) % 2); hours = 8.5 + ((d + i) % 2) * 0.5; }
      else { startH = 13 + ((d + i) % 3); hours = 9 + ((d + i) % 2); } // ends ~22:00-00:00
      const startAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startH, 0);
      shifts.push({ staffId: staffIds[i], startAt, endAt: new Date(startAt.getTime() + hours * 3600000), breakMinutes: 30 });
    });
  }
  await db.shift.createMany({ data: shifts });

  // ---- events
  await db.event.createMany({
    data: [
      { userId, name: "Голям концерт в Арена София (демо)", date: at(today, 3, 0), startTime: "20:00", venue: "Арена София", distanceKm: 3.2, expectedAttendance: 12000, type: "concert", upliftPct: 35, reasoning: "Голям концерт на 3 км от заведението. Очаква се засилен трафик преди и след събитието, най-вече бира, ракия и основни ястия.", sourceUrl: null, origin: "seed" },
      { userId, name: "Левски – ЦСКА, дерби (демо)", date: at(today, 7, 0), startTime: "17:30", venue: "Национален стадион Васил Левски", distanceKm: 2.1, expectedAttendance: 38000, type: "sport", upliftPct: 40, reasoning: "Футболно дерби в близост. Фенове обичайно отиват в заведения преди и след мача; очакваме скок в продажбите на бира и скара.", sourceUrl: null, origin: "seed" },
      { userId, name: "Фестивал на виното (демо)", date: at(today, 12, 0), startTime: "16:00", venue: "Борисова градина", distanceKm: 4.5, expectedAttendance: 5000, type: "festival", upliftPct: 18, reasoning: "Двудневен фестивал на открито. Умерено повишение на посещаемостта, особено вечер, с акцент върху вино и предястия.", sourceUrl: null, origin: "seed" },
    ],
  });

  // ---- verification
  const [ni, nd, nr, no, nm, ns, nsh, ne] = await Promise.all([
    db.ingredient.count({ where: { userId } }),
    db.distributor.count({ where: { userId } }),
    db.recipe.count({ where: { userId } }),
    db.order.count({ where: { recipe: { userId } } }),
    db.stockMovement.count({ where: { ingredient: { userId } } }),
    db.staff.count({ where: { userId } }),
    db.shift.count({ where: { staff: { userId } } }),
    db.event.count({ where: { userId } }),
  ]);
  const okPw = await bcrypt.compare("demo1234", (await db.user.findUnique({ where: { id: userId } }))!.passwordHash);
  console.log({ ingredients: ni, distributors: nd, recipes: nr, orders: no, movements: nm, staff: ns, shifts: nsh, events: ne, passwordOk: okPw });
  console.log("red:", ranges.red.join(", "));
  console.log("yellow:", ranges.yellow.join(", "));
  console.log("grey:", ranges.grey.join(", "), "| overstock:", [...OVERSTOCK].join(", "));
  const totals = Object.values(dishesByDay).map((d) => Object.values(d).reduce((a, b) => a + b, 0));
  console.log("dishes/day min/avg/max:", Math.min(...totals), Math.round(totals.reduce((a, b) => a + b, 0) / totals.length), Math.max(...totals));
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
