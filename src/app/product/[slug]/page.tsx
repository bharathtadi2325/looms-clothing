import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { cardInclude, live, stockOf } from "@/lib/catalogue";
import { currentUser } from "@/lib/auth";
import { rupees } from "@/lib/money";
import { toggleWishlist } from "@/actions/shop";
import { Gallery, Purchase } from "@/components/Purchase";
import { ProductCard } from "@/components/ProductCard";

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => db.product.findFirst({ where: { slug, ...live() }, include: cardInclude }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return {};
  return { title: p.name, description: p.description.slice(0, 155), alternates: { canonical: `/product/${p.slug}` }, openGraph: { images: p.images.slice(0, 1).map((i) => i.url) } };
}

export default async function ProductPage({ params }: Props) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const user = await currentUser();
  const saved = user ? Boolean(await db.wishlistItem.findUnique({ where: { userId_productId: { userId: user.id, productId: p.id } } })) : false;
  const related = await db.product.findMany({ where: { ...live(), id: { not: p.id }, categoryId: p.categoryId }, include: cardInclude, take: 4 });
  const variants = [...p.variants].sort((a, b) => a.size.position - b.size.position).map((v) => ({ id: v.id, size: v.size.label, colour: v.colour.name, hex: v.colour.hex, available: v.available }));
  const produced = p.variants.reduce((s, v) => s + v.produced, 0);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, sku: p.id,
    image: p.images.map((i) => new URL(i.url, process.env.SITE_URL || "http://localhost:3000").href),
    offers: { "@type": "Offer", priceCurrency: "INR", price: p.price / 100, availability: `https://schema.org/${stockOf(p) ? "InStock" : "SoldOut"}` },
  };
  return (
    <div className="wrap py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
        <Gallery images={p.images} />
        <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
          {p.limited && <p className="label">LOOMS {p.collection?.number} · Limited edition · {produced} pieces made</p>}
          <h1 className="display text-5xl md:text-6xl">{p.name}</h1>
          <p className="text-xl">{rupees(p.price)}</p>
          <p className="leading-7">{p.description}</p>
          <Purchase variants={variants} />
          <form action={toggleWishlist}><input type="hidden" name="productId" value={p.id} /><button className="btn-line w-full">{saved ? "Remove from wishlist" : "Add to wishlist"}</button></form>
          <div>{[["Size guide", p.sizeGuide], ["Fabric", p.fabric], ["Fit", p.fit], ["Care", p.care]].map(([t, body]) => body && (
            <details key={t} className="border-t border-stone py-4"><summary className="label cursor-pointer">{t}</summary><p className="prose-box pt-3 text-sm">{body}</p></details>
          ))}</div>
        </div>
      </div>
      {related.length > 0 && <section className="mt-24"><h2 className="display mb-8 text-4xl">Related pieces</h2><div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>}
    </div>
  );
}
