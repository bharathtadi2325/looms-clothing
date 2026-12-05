import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { addImage, addVariant, adjustStock, deleteProduct, removeImage, saveProduct } from "@/actions/admin";

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const p = id === "new" ? null : await db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } }, variants: { include: { size: true, colour: true } } } });
  if (id !== "new" && !p) notFound();
  const [categories, collections] = await Promise.all([db.category.findMany(), db.collection.findMany()]);
  const text = (name: "fabric" | "fit" | "care" | "sizeGuide" | "description", label: string) => <label className="label flex flex-col gap-1">{label}<textarea name={name} rows={3} required={name === "description"} defaultValue={p?.[name]} className="field normal-case tracking-normal" /></label>;
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <form action={saveProduct} className="grid content-start gap-3">
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <label className="label">Name<input name="name" required defaultValue={p?.name} className="field" /></label>
        <label className="label">Price (₹)<input name="price" type="number" step="0.01" min="1" required defaultValue={p ? p.price / 100 : ""} className="field" /></label>
        <label className="label">Category<select name="categoryId" defaultValue={p?.categoryId} className="field">{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="label">Collection<select name="collectionId" defaultValue={p?.collectionId ?? ""} className="field"><option value="">None</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.number} {c.name}</option>)}</select></label>
        <label className="label">Status<select name="status" defaultValue={p?.status ?? "DRAFT"} className="field"><option>DRAFT</option><option>ACTIVE</option><option>ARCHIVED</option></select></label>
        <label className="label">Release date<input name="releaseDate" type="date" required defaultValue={(p?.releaseDate ?? new Date()).toISOString().slice(0, 10)} className="field" /></label>
        <label><input type="checkbox" name="limited" defaultChecked={p?.limited} /> Limited edition</label>
        {text("description", "Description")}{text("fabric", "Fabric")}{text("fit", "Fit")}{text("care", "Care")}{text("sizeGuide", "Size guide")}
        <button className="btn">Save product</button>
      </form>
      {p && (
        <div className="grid content-start gap-10">
          <section><h2 className="label mb-3">Images</h2>
            <div className="flex flex-wrap gap-3">{p.images.map((i) => <form key={i.id} action={removeImage} className="w-24"><input type="hidden" name="id" value={i.id} /><img src={i.url} alt={i.alt} className="aspect-square bg-white object-contain" /><button className="link text-sm">Remove</button></form>)}</div>
            <form action={addImage} className="mt-4 grid gap-2"><input type="hidden" name="productId" value={p.id} /><input type="file" name="file" accept="image/jpeg,image/png,image/webp" aria-label="Image file" /><input name="url" placeholder="or a Cloudinary / local image path" aria-label="Image URL" className="field" /><input name="alt" required placeholder="Describe the image" aria-label="Alt text" className="field" /><button className="btn-line">Add image</button></form>
          </section>
          <section><h2 className="label mb-3">Inventory</h2>
            {p.variants.map((v) => (
              <div key={v.id} className="border-b border-stone py-3 text-sm">
                <p>{v.colour.name} / {v.size.label}: made {v.produced} · available {v.available} · reserved {v.reserved} · sold {v.sold}</p>
                <form action={adjustStock} className="mt-2 flex flex-wrap items-center gap-2"><input type="hidden" name="variantId" value={v.id} /><input name="delta" type="number" required aria-label="Change in stock" placeholder="+/-" className="field w-24" />{p.limited && <label><input type="checkbox" name="authorise" /> I authorise restocking this limited piece</label>}<button className="btn-line">Adjust</button></form>
              </div>
            ))}
            <form action={addVariant} className="mt-4 grid grid-cols-2 gap-2"><input type="hidden" name="productId" value={p.id} />
              <input name="size" required placeholder="Size (e.g. M)" aria-label="Size" className="field" /><input name="colour" required placeholder="Colour name" aria-label="Colour name" className="field" />
              <label className="text-sm">Swatch <input name="hex" type="color" defaultValue="#171717" /></label><input name="quantity" type="number" min={0} required placeholder="Pieces produced" aria-label="Pieces produced" className="field" />
              <button className="btn col-span-2">Add size / colour</button>
            </form>
          </section>
          <form action={deleteProduct}><input type="hidden" name="id" value={p.id} /><details><summary className="label cursor-pointer">Delete product</summary><button className="btn-line mt-3">Confirm delete</button></details></form>
        </div>
      )}
    </div>
  );
}
