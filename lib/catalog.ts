import { db } from "./db";

// Active tests for the public catalog: general collection first, then by sort order and name.
export async function listCatalog(limit?: number) {
  return db.test.findMany({
    where: { active: true },
    orderBy: [{ isGeneralCollection: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    ...(limit ? { take: limit } : {}),
  });
}
