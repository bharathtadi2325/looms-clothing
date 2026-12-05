import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { cardInclude, live } from "@/lib/catalogue";
import { currentUser } from "@/lib/auth";
import { toggleWishlist } from "@/actions/shop";
import { ProductCard } from "@/components/ProductCard";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function Wishlist() {
  const user = await currentUser();
  if (!user) return <div className="wrap py-24 text-center"><h1 className="display text-5xl">Wishlist</h1><p className="mt-4">Sign in to save pieces across visits.</p><Link href="/login" className="btn mt-8">Sign in</Link></div>;
  const items = await db.wishlistItem.findMany({ where: { userId: user.id, product: live() }, include: { product: { include: cardInclude } } });
  return (
    <div className="wrap py-12">
      <h1 className="display mb-10 text-6xl">Wishlist</h1>
      {!items.length && <p>Nothing saved yet. <Link href="/shop" className="link">Browse the shop</Link></p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{items.map(({ product }) => (
        <div key={product.id} className="flex flex-col gap-2">
          <ProductCard p={product} />
          {/* A size must be chosen before a piece can go into the bag. */}
          <Link href={`/product/${product.slug}`} className="btn">Choose size and move to bag</Link>
          <form action={toggleWishlist}><input type="hidden" name="productId" value={product.id} /><button className="label link w-full py-2">Remove</button></form>
        </div>
      ))}</div>
    </div>
  );
}
