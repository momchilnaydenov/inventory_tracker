-- Per-restaurant data ownership: add userId to the root tables, backfill
-- existing rows to the admin user (or the oldest user), then enforce NOT NULL.

-- Add nullable columns
ALTER TABLE "Ingredient" ADD COLUMN "userId" TEXT;
ALTER TABLE "Distributor" ADD COLUMN "userId" TEXT;
ALTER TABLE "Recipe" ADD COLUMN "userId" TEXT;

-- Backfill + enforce. Fails loudly if there is no user to own existing rows.
DO $$
DECLARE
  owner_id TEXT;
BEGIN
  SELECT id INTO owner_id FROM "User" WHERE email = 'admin@stockline.app';
  IF owner_id IS NULL THEN
    SELECT id INTO owner_id FROM "User" ORDER BY "createdAt" ASC LIMIT 1;
  END IF;

  IF owner_id IS NULL THEN
    IF EXISTS (SELECT 1 FROM "Ingredient")
       OR EXISTS (SELECT 1 FROM "Distributor")
       OR EXISTS (SELECT 1 FROM "Recipe") THEN
      RAISE EXCEPTION 'per_restaurant_ownership: no user exists to own existing rows';
    END IF;
  ELSE
    UPDATE "Ingredient" SET "userId" = owner_id WHERE "userId" IS NULL;
    UPDATE "Distributor" SET "userId" = owner_id WHERE "userId" IS NULL;
    UPDATE "Recipe" SET "userId" = owner_id WHERE "userId" IS NULL;
  END IF;
END $$;

ALTER TABLE "Ingredient" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "Distributor" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "Recipe" ALTER COLUMN "userId" SET NOT NULL;

-- Indexes
CREATE INDEX "Ingredient_userId_idx" ON "Ingredient"("userId");
CREATE INDEX "Distributor_userId_idx" ON "Distributor"("userId");
CREATE INDEX "Recipe_userId_idx" ON "Recipe"("userId");

-- Foreign keys
ALTER TABLE "Ingredient" ADD CONSTRAINT "Ingredient_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Distributor" ADD CONSTRAINT "Distributor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Recipe" ADD CONSTRAINT "Recipe_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
