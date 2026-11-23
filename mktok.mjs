import "dotenv/config";
import jwt from "jsonwebtoken";
import { PrismaClient } from "./app/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const u = await db.user.findFirst({ select: { id: true } });
process.stdout.write(jwt.sign({ sub: u.id }, process.env.JWT_SECRET, { expiresIn: "30d" }));
await db.$disconnect();
