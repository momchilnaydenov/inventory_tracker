import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("stockline123", 10);
  const admin = await db.user.upsert({
    where: { email: "admin@stockline.app" },
    update: {},
    create: {
      email: "admin@stockline.app",
      passwordHash,
      businessName: "The Copper Spoon",
      currency: "USD",
    },
  });

  const ingredientData = [
    { name: "Пилешко филе", unit: "kg", category: "meat", parLevel: 15, costPerUnit: 6.5 },
    { name: "Телешка кайма", unit: "kg", category: "meat", parLevel: 10, costPerUnit: 8.2 },
    { name: "Бекон", unit: "kg", category: "meat", parLevel: 5, costPerUnit: 9.0 },
    { name: "Моцарела", unit: "kg", category: "dairy", parLevel: 8, costPerUnit: 7.5 },
    { name: "Течна сметана", unit: "l", category: "dairy", parLevel: 6, costPerUnit: 3.4 },
    { name: "Краве масло", unit: "kg", category: "dairy", parLevel: 4, costPerUnit: 5.6 },
    { name: "Домати Рома", unit: "kg", category: "produce", parLevel: 12, costPerUnit: 2.1 },
    { name: "Салата Ромен", unit: "kg", category: "produce", parLevel: 6, costPerUnit: 2.8 },
    { name: "Кромид лук", unit: "kg", category: "produce", parLevel: 10, costPerUnit: 1.2 },
    { name: "Чесън", unit: "kg", category: "produce", parLevel: 2, costPerUnit: 4.5 },
    { name: "Брашно 00", unit: "kg", category: "dry_goods", parLevel: 20, costPerUnit: 1.6 },
    { name: "Спагети", unit: "kg", category: "dry_goods", parLevel: 10, costPerUnit: 2.3 },
    { name: "Зехтин", unit: "l", category: "dry_goods", parLevel: 8, costPerUnit: 9.8 },
    { name: "Червено вино", unit: "l", category: "beverage", parLevel: 12, costPerUnit: 6.0 },
    { name: "Светла бира", unit: "piece", category: "bar", parLevel: 48, costPerUnit: 1.4 },
  ];

  const userId = admin.id;

  type IngredientRow = Awaited<ReturnType<typeof db.ingredient.create>>;
  const ingredients: IngredientRow[] = [];
  for (const data of ingredientData) {
    let ing = await db.ingredient.findFirst({ where: { name: data.name } });
    if (!ing) {
      ing = await db.ingredient.create({
        data: {
          ...data,
          userId,
          category: data.category as never,
          unit: data.unit as never,
          currentQuantity: 0,
        },
      });
    }
    ingredients.push(ing);
  }

  const byName = (name: string) => ingredients.find((i) => i.name === name)!;

  const distributorData = [
    {
      name: "Fresh Valley Produce",
      contactName: "Maria Lopez",
      phone: "555-0142",
      email: "maria@freshvalley.example",
      preferredPaymentTerms: "Net 15",
      supplies: ["Домати Рома", "Салата Ромен", "Кромид лук", "Чесън"],
    },
    {
      name: "Union Meat Co.",
      contactName: "Devon Brooks",
      phone: "555-0198",
      email: "orders@unionmeat.example",
      preferredPaymentTerms: "Net 30",
      supplies: ["Пилешко филе", "Телешка кайма", "Бекон"],
    },
    {
      name: "Northgate Dry Goods & Beverage",
      contactName: "Priya Shah",
      phone: "555-0177",
      email: "priya@northgatesupply.example",
      preferredPaymentTerms: "Net 30",
      supplies: [
        "Моцарела",
        "Течна сметана",
        "Краве масло",
        "Брашно 00",
        "Спагети",
        "Зехтин",
        "Червено вино",
        "Светла бира",
      ],
    },
  ];

  const distributors = [];
  for (const d of distributorData) {
    let distributor = await db.distributor.findFirst({ where: { name: d.name } });
    if (!distributor) {
      distributor = await db.distributor.create({
        data: {
          userId,
          name: d.name,
          contactName: d.contactName,
          phone: d.phone,
          email: d.email,
          preferredPaymentTerms: d.preferredPaymentTerms,
        },
      });
    }
    distributors.push({ distributor, supplies: d.supplies });
  }

  const recipeData = [
    {
      name: "Margherita Pizza",
      category: "Mains",
      sellingPrice: 14.5,
      ingredients: [
        ["Брашно 00", 0.25],
        ["Моцарела", 0.15],
        ["Домати Рома", 0.2],
        ["Зехтин", 0.02],
      ],
    },
    {
      name: "Spaghetti Bolognese",
      category: "Mains",
      sellingPrice: 15.0,
      ingredients: [
        ["Спагети", 0.18],
        ["Телешка кайма", 0.2],
        ["Домати Рома", 0.15],
        ["Кромид лук", 0.05],
        ["Чесън", 0.01],
      ],
    },
    {
      name: "Classic Caesar Salad",
      category: "Starters",
      sellingPrice: 9.5,
      ingredients: [
        ["Салата Ромен", 0.2],
        ["Моцарела", 0.03],
      ],
    },
    {
      name: "Bacon Cheeseburger",
      category: "Mains",
      sellingPrice: 16.0,
      ingredients: [
        ["Телешка кайма", 0.18],
        ["Бекон", 0.04],
        ["Моцарела", 0.05],
        ["Кромид лук", 0.03],
      ],
    },
    {
      name: "Grilled Chicken Plate",
      category: "Mains",
      sellingPrice: 17.5,
      ingredients: [
        ["Пилешко филе", 0.25],
        ["Зехтин", 0.01],
        ["Чесън", 0.005],
      ],
    },
    {
      name: "Creamy Alfredo Pasta",
      category: "Mains",
      sellingPrice: 15.5,
      ingredients: [
        ["Спагети", 0.18],
        ["Течна сметана", 0.15],
        ["Краве масло", 0.03],
        ["Моцарела", 0.05],
      ],
    },
    {
      name: "House Red (glass)",
      category: "Beverage",
      sellingPrice: 8.0,
      ingredients: [["Червено вино", 0.15]],
    },
    {
      name: "Craft Lager (pint)",
      category: "Beverage",
      sellingPrice: 6.5,
      ingredients: [["Светла бира", 1]],
    },
  ];

  const recipes = [];
  for (const r of recipeData) {
    let recipe = await db.recipe.findFirst({ where: { name: r.name } });
    if (!recipe) {
      recipe = await db.recipe.create({
        data: {
          userId,
          name: r.name,
          category: r.category,
          sellingPrice: r.sellingPrice,
          ingredients: {
            create: r.ingredients.map(([name, qty]) => ({
              ingredientId: byName(name as string).id,
              quantityRequired: qty as number,
            })),
          },
        },
      });
    }
    recipes.push(recipe);
  }

  const existingInvoiceCount = await db.invoice.count();
  if (existingInvoiceCount === 0) {
    const today = new Date();
    for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
      const date = new Date(today);
      date.setDate(date.getDate() - dayOffset);

      if (dayOffset % 3 === 0) {
        for (const { distributor, supplies } of distributors) {
          const lineItems = supplies.map((name) => {
            const ing = byName(name);
            const quantity = Math.round((ing.parLevel * 0.6 + Math.random() * ing.parLevel * 0.4) * 10) / 10;
            return { ingredientId: ing.id, quantity, unitPrice: ing.costPerUnit };
          });
          const totalAmount = lineItems.reduce((s, li) => s + li.quantity * li.unitPrice, 0);
          const invoice = await db.invoice.create({
            data: {
              distributorId: distributor.id,
              invoiceNumber: `INV-${distributor.id.slice(0, 4).toUpperCase()}-${dayOffset}`,
              date,
              totalAmount,
              lineItems: {
                create: lineItems.map((li) => ({
                  ...li,
                  totalPrice: li.quantity * li.unitPrice,
                })),
              },
            },
          });
          for (const li of lineItems) {
            await db.stockMovement.create({
              data: {
                ingredientId: li.ingredientId,
                quantityChange: li.quantity,
                reason: "invoice",
                referenceId: invoice.id,
                timestamp: date,
              },
            });
            await db.ingredient.update({
              where: { id: li.ingredientId },
              data: { currentQuantity: { increment: li.quantity }, costPerUnit: li.unitPrice },
            });
            await db.distributorIngredient.upsert({
              where: {
                distributorId_ingredientId: {
                  distributorId: distributor.id,
                  ingredientId: li.ingredientId,
                },
              },
              create: {
                distributorId: distributor.id,
                ingredientId: li.ingredientId,
                lastPrice: li.unitPrice,
                lastOrderedAt: date,
                isPreferred: true,
              },
              update: { lastPrice: li.unitPrice, lastOrderedAt: date },
            });
          }
        }
      }

      const ordersToday = 8 + Math.floor(Math.random() * 10);
      for (let i = 0; i < ordersToday; i++) {
        const recipe = recipes[Math.floor(Math.random() * recipes.length)];
        const recipeIngredients = await db.recipeIngredient.findMany({
          where: { recipeId: recipe.id },
        });
        const quantitySold = 1 + Math.floor(Math.random() * 3);
        const orderTime = new Date(date);
        orderTime.setHours(11 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));

        const order = await db.order.create({
          data: { recipeId: recipe.id, quantitySold, date: orderTime },
        });

        for (const ri of recipeIngredients) {
          const change = -ri.quantityRequired * quantitySold;
          await db.stockMovement.create({
            data: {
              ingredientId: ri.ingredientId,
              quantityChange: change,
              reason: "order",
              referenceId: order.id,
              timestamp: orderTime,
            },
          });
          await db.ingredient.update({
            where: { id: ri.ingredientId },
            data: { currentQuantity: { increment: change } },
          });
        }
      }
    }
  }

  console.log("Seed complete.");
  console.log("Login with admin@stockline.app / stockline123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
