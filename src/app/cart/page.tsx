import type { Metadata } from "next";
import Link from "next/link";
import { getCart } from "@/lib/cart";
import { setQuantity } from "@/actions/shop";
import { rupees } from "@/lib/money";

export const metadata: Metadata = { title: "Bag", robots: { index: false } };

export default async function Cart() {
  const items = (await getCart())?.items ?? [];
  const subtotal = items.reduce((s, i) => s + i.quantity * i.variant.product.price, 0);
  const problem = items.some((i) => i.quantity > i.variant.available);
  return (
    <div className="wrap max-w-4xl py-12">
      <h1 className="display mb-8 text-6xl">Your bag</h1>
      {!items.length ? <p>Your bag is empty. <Link href="/shop" className="link">Browse the shop</Link></p> : (<>
        <ul className="border-t border-ink">{items.map((i) => (
          <li key={i.id} className="flex gap-4 border-b border-stone py-5">
            <img src={i.variant.product.images[0]?.url} alt="" className="size-24 bg-white object-contain" />
            <div className="min-w-0 flex-1 text-sm">
              <Link href={`/product/${i.variant.product.slug}`}>{i.variant.product.name}</Link>
              <p className="opacity-70">{i.variant.colour.name} / {i.variant.size.label} · {rupees(i.variant.product.price)}</p>
              {i.quantity > i.variant.available && <p className="text-red-800">{i.variant.available ? `Only ${i.variant.available} left` : "Sold out"}</p>}
              <div className="mt-3 flex flex-wrap gap-3">
                <form action={setQuantity} className="flex gap-2"><input type="hidden" name="itemId" value={i.id} /><input key={i.quantity} name="quantity" type="number" min={1} max={10} defaultValue={i.quantity} aria-label="Quantity" className="field w-20" /><button className="label link">Update</button></form>
                <form action={setQuantity}><input type="hidden" name="itemId" value={i.id} /><input type="hidden" name="quantity" value="0" /><button className="label link min-h-11">Remove</button></form>
              </div>
            </div>
            <p className="text-sm">{rupees(i.quantity * i.variant.product.price)}</p>
          </li>
        ))}</ul>
        <div className="mt-8 flex flex-col items-end gap-3">
          <p>Subtotal {rupees(subtotal)}</p><p className="text-sm opacity-70">Shipping and discounts are calculated at checkout.</p>
          {problem ? <p className="text-red-800">Update the items above to continue.</p> : <Link href="/checkout" className="btn">Checkout</Link>}
        </div>
      </>)}
    </div>
  );
}
