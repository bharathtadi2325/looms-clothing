import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { addCategory, addCollection } from "@/actions/admin";

export default async function Products() {
  await requireAdmin();
  const [products, categories, collections] = await Promise.all([
    db.product.findMany({ include: { variants: true }, orderBy: { createdAt: "desc" } }), db.category.findMany(), db.collection.findMany(),
  ]);
  return (
    <div className="grid gap-10">
      <Link href="/admin/products/new" className="btn w-fit">Add product</Link>
      <div>{products.map((p) => <Link key={p.id} href={`/admin/products/${p.id}`} className="grid grid-cols-[1fr_6rem_6rem] gap-3 border-b border-stone py-3 text-sm"><span>{p.name}</span><span>{p.status}</span><span>{p.variants.reduce((s, v) => s + v.available, 0)} left</span></Link>)}</div>
      <section><h2 className="label mb-2">Categories</h2><p className="mb-3 text-sm">{categories.map((c) => c.name).join(", ")}</p><form action={addCategory} className="flex max-w-md gap-2"><input name="name" required aria-label="New category" placeholder="New category" className="field" /><button className="btn">Add</button></form></section>
      <section><h2 className="label mb-2">Collections</h2><p className="mb-3 text-sm">{collections.map((c) => `${c.number} ${c.name}`).join(", ")}</p><form action={addCollection} className="flex max-w-lg gap-2"><input name="number" required aria-label="Number" placeholder="002" className="field w-24" /><input name="name" required aria-label="Name" placeholder="Collection name" className="field" /><button className="btn">Save</button></form></section>
    </div>
  );
}
