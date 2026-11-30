import Link from "next/link";
import { listCatalog } from "@/lib/catalog";
import { formatNaira } from "@/lib/money";
import { Card } from "@/components/ui/card";

// Always read fresh prices (F02 criterion 3)
export const dynamic = "force-dynamic";

export const metadata = { title: "Tests and prices | La Graceful Medical Laboratory" };

export default async function CatalogPage() {
  const tests = await listCatalog();
  return (
    <Card>
      <h1 className="mb-1 font-heading text-3xl font-bold uppercase text-primary">Tests and prices</h1>
      <p className="mb-4 text-sm text-muted-foreground">All prices are fixed and in naira.</p>
      {tests.length === 0 ? (
        <p>The test list is being updated. Please check back soon.</p>
      ) : (
        <ul className="divide-y divide-border" data-testid="catalog-list">
          {tests.map((t) => (
            <li key={t.id} className="flex items-start justify-between gap-4 py-3">
              <span className="min-w-0 break-words">
                {t.name}
                {t.isGeneralCollection && <span className="ml-2 rounded bg-tint px-2 py-0.5 text-xs text-primary">Sample collection</span>}
              </span>
              <span className="shrink-0 font-semibold">{formatNaira(t.priceNaira)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-sm">
        <Link href="/register" className="font-semibold text-primary underline">
          Create an account
        </Link>{" "}
        to book a test.
      </p>
    </Card>
  );
}
