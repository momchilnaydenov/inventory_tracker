-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "IngredientCategory" ADD VALUE 'frozen';
ALTER TYPE "IngredientCategory" ADD VALUE 'bakery';
ALTER TYPE "IngredientCategory" ADD VALUE 'cleaning';
ALTER TYPE "IngredientCategory" ADD VALUE 'other';

-- AlterEnum
ALTER TYPE "Unit" ADD VALUE 'pack';

-- AlterTable
ALTER TABLE "Distributor" ADD COLUMN     "category" "IngredientCategory",
ADD COLUMN     "deliveryDays" TEXT,
ADD COLUMN     "minOrderAmount" DOUBLE PRECISION,
ADD COLUMN     "viber" TEXT;

-- AlterTable
ALTER TABLE "DistributorIngredient" ADD COLUMN     "isPreferred" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN     "coverDays" INTEGER NOT NULL DEFAULT 7,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "leadTimeDays" INTEGER NOT NULL DEFAULT 1;

-- Data: rename seed ingredients to Bulgarian
UPDATE "Ingredient" SET "name" = 'Пилешко филе' WHERE "name" = 'Chicken breast';
UPDATE "Ingredient" SET "name" = 'Телешка кайма' WHERE "name" = 'Ground beef';
UPDATE "Ingredient" SET "name" = 'Бекон' WHERE "name" = 'Bacon';
UPDATE "Ingredient" SET "name" = 'Моцарела' WHERE "name" = 'Mozzarella';
UPDATE "Ingredient" SET "name" = 'Течна сметана' WHERE "name" = 'Heavy cream';
UPDATE "Ingredient" SET "name" = 'Краве масло' WHERE "name" = 'Butter';
UPDATE "Ingredient" SET "name" = 'Домати Рома' WHERE "name" = 'Roma tomatoes';
UPDATE "Ingredient" SET "name" = 'Салата Ромен' WHERE "name" = 'Romaine lettuce';
UPDATE "Ingredient" SET "name" = 'Кромид лук' WHERE "name" = 'Yellow onions';
UPDATE "Ingredient" SET "name" = 'Чесън' WHERE "name" = 'Garlic';
UPDATE "Ingredient" SET "name" = 'Брашно 00' WHERE "name" = '00 flour';
UPDATE "Ingredient" SET "name" = 'Спагети' WHERE "name" = 'Spaghetti';
UPDATE "Ingredient" SET "name" = 'Зехтин' WHERE "name" = 'Olive oil';
UPDATE "Ingredient" SET "name" = 'Червено вино' WHERE "name" = 'House red wine';
UPDATE "Ingredient" SET "name" = 'Светла бира' WHERE "name" = 'Craft lager';

-- Data: mark the only linked distributor as preferred
UPDATE "DistributorIngredient" d SET "isPreferred" = true WHERE (SELECT count(*) FROM "DistributorIngredient" x WHERE x."ingredientId" = d."ingredientId") = 1;
