import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { listCatalog } from "@/lib/catalog";

// Needs .env.test (TEST database). Test rows are named "ZZTEST ..." and removed after each test.
const names = (rows: { name: string }[]) => rows.map((r) => r.name).filter((n) => n.startsWith("ZZTEST"));

beforeEach(async () => {
  await db.test.deleteMany({ where: { name: { startsWith: "ZZTEST" } } });
});
afterAll(async () => {
  await db.test.deleteMany({ where: { name: { startsWith: "ZZTEST" } } });
  await db.$disconnect();
});

describe("F02 catalog", () => {
  it("1. lists active tests with name and fixed price", async () => {
    await db.test.create({ data: { name: "ZZTEST Widal", priceNaira: 3500 } });
    const row = (await listCatalog()).find((t) => t.name === "ZZTEST Widal");
    expect(row?.priceNaira).toBe(3500);
  });

  it("hides inactive tests", async () => {
    await db.test.create({ data: { name: "ZZTEST Hidden", priceNaira: 1000, active: false } });
    await db.test.create({ data: { name: "ZZTEST Visible", priceNaira: 1000 } });
    expect(names(await listCatalog())).toEqual(["ZZTEST Visible"]);
  });

  it("2. includes general sample collection as an item with its own price, listed first", async () => {
    await db.test.create({ data: { name: "ZZTEST AAA Test", priceNaira: 2000 } });
    await db.test.create({ data: { name: "ZZTEST General collection", priceNaira: 1500, isGeneralCollection: true } });
    const list = await listCatalog();
    const general = list.find((t) => t.name === "ZZTEST General collection");
    expect(general?.priceNaira).toBe(1500);
    expect(list.findIndex((t) => t.isGeneralCollection)).toBeLessThan(list.findIndex((t) => t.name === "ZZTEST AAA Test"));
  });

  it("3. shows the new price after a price change", async () => {
    const t = await db.test.create({ data: { name: "ZZTEST Price change", priceNaira: 1000 } });
    expect((await listCatalog()).find((x) => x.id === t.id)?.priceNaira).toBe(1000);
    await db.test.update({ where: { id: t.id }, data: { priceNaira: 1500 } });
    expect((await listCatalog()).find((x) => x.id === t.id)?.priceNaira).toBe(1500);
  });

  it("respects the limit used by the home page preview", async () => {
    for (const n of ["A", "B", "C"]) await db.test.create({ data: { name: `ZZTEST ${n}`, priceNaira: 100 } });
    expect((await listCatalog(2)).length).toBe(2);
  });
});
