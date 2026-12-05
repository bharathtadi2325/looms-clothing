import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { searchProducts, type Filters } from "@/lib/catalogue";
import { getSettings } from "@/lib/settings";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = { title: "Shop", alternates: { canonical: "/shop" } };

export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const f = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "string")) as Filters;
  const [products, categories, sizes, colours, s] = await Promise.all([
    searchProducts(f), db.category.findMany({ orderBy: { name: "asc" } }), db.size.findMany({ orderBy: { position: "asc" } }), db.colour.findMany({ orderBy: { name: "asc" } }), getSettings(),
  ]);
  const select = (name: keyof Filters, label: string, options: [string, string][]) => (
    <label className="label flex flex-col gap-2">{label}
      <select name={name} defaultValue={f[name] ?? ""} className="field normal-case tracking-normal"><option value="">All</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </label>
  );
  return (
    <div className="wrap py-12">
      <h1 className="display text-6xl md:text-8xl">Shop</h1>
      <form key={JSON.stringify(f)} action="/shop" className="my-10 grid grid-cols-2 items-end gap-3 border-y border-stone py-6 md:grid-cols-4 xl:grid-cols-8">
        <label id="search" className="label col-span-2 flex flex-col gap-2">Search<input name="q" type="search" defaultValue={f.q} className="field" /></label>
        {select("category", "Category", categories.map((c) => [c.slug, c.name]))}
        {select("size", "Size", sizes.map((x) => [x.label, x.label]))}
        {select("colour", "Colour", colours.map((c) => [c.name, c.name]))}
        <label className="label flex flex-col gap-2">Min ₹<input name="min" type="number" min={0} defaultValue={f.min} className="field" /></label>
        <label className="label flex flex-col gap-2">Max ₹<input name="max" type="number" min={0} defaultValue={f.max} className="field" /></label>
        {select("sort", "Sort", [["newest", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["popular", "Popularity"], ["availability", "Availability"]])}
        <button className="btn col-span-2">Apply</button>
        <Link href="/shop" className="label link col-span-2 self-center">Clear filters</Link>
      </form>
      {products.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 xl:grid-cols-4">{products.map((p) => <ProductCard key={p.id} p={p} lowAt={Number(s.lowStockAt)} />)}</div> : <p className="py-20 text-center">Nothing matches those filters.</p>}
    </div>
  );
}
