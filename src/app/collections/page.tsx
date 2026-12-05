import type { Metadata } from "next";
import { db } from "@/lib/db";
import { cardInclude, live } from "@/lib/catalogue";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = { title: "Collections" };

export default async function Collections() {
  const collections = await db.collection.findMany({ orderBy: { number: "desc" }, include: { products: { where: live(), include: cardInclude } } });
  return (
    <div className="wrap py-12">
      <h1 className="display text-6xl md:text-8xl">Collections</h1>
      {collections.filter((c) => c.products.length).map((c) => (
        <section key={c.id} className="mt-16 border-t border-ink pt-8">
          <p className="label">LOOMS {c.number}</p><h2 className="display mt-2 text-4xl">{c.name}</h2><p className="mb-8 mt-3 max-w-prose">{c.description}</p>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{c.products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      ))}
    </div>
  );
}
