// Usage: pnpm db:seed   (reads DATABASE_URL from .env)
// Creates tests that do not exist yet. Existing tests (and prices edited later) are never overwritten.
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const { tests } = JSON.parse(readFileSync(new URL("./catalog-seed.json", import.meta.url), "utf8"));

let created = 0;
for (const t of tests) {
  const result = await db.test.upsert({
    where: { name: t.name },
    update: {},
    create: { name: t.name, priceNaira: t.priceNaira, isGeneralCollection: !!t.isGeneralCollection, sortOrder: t.sortOrder ?? 0 },
  });
  if (result.createdAt.getTime() > Date.now() - 5000) created++;
}
console.log(`Seed done. ${created} new, ${tests.length - created} already existed.`);
console.warn("WARNING: seed names and prices are PLACEHOLDERS. Do not launch before replacing them with the real price list.");
await db.$disconnect();
