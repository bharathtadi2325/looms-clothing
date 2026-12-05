import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getCart } from "@/lib/cart";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { findDiscount, priceOrder } from "@/lib/orders";
import { demoMode, razorpayReady } from "@/lib/razorpay";
import { rupees } from "@/lib/money";
import { placeOrder } from "@/actions/shop";
import { ActionForm } from "@/components/Form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const [cart, user, s, { code }] = await Promise.all([getCart(), currentUser(), getSettings(), searchParams]);
  if (!cart?.items.length) redirect("/cart");
  const subtotal = cart.items.reduce((n, i) => n + i.quantity * i.variant.product.price, 0);
  const discount = await findDiscount(code, subtotal);
  const t = priceOrder(subtotal, discount?.percent ?? 0, Number(s.shippingFee) * 100, Number(s.freeShippingOver) * 100);
  const saved = user ? await db.address.findFirst({ where: { userId: user.id } }) : null;
  const online = s.onlineEnabled === "true" && (razorpayReady() || demoMode());
  const cod = s.codEnabled === "true";
  const field = (name: string, label: string, value = "", type = "text", auto = "") => (
    <label className="label flex flex-col gap-2">{label}<input name={name} type={type} required defaultValue={value} autoComplete={auto} className="field normal-case tracking-normal" /></label>
  );
  return (
    <div className="wrap grid gap-12 py-12 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <h1 className="display mb-8 text-5xl">Checkout</h1>
        <ActionForm action={placeOrder} submit={`Place order · ${rupees(t.total)}`} disabled={!online && !cod} className="grid gap-4">
          <input type="hidden" name="checkoutKey" value={randomUUID()} />
          <input type="hidden" name="discountCode" value={discount?.code ?? ""} />
          {field("fullName", "Full name", saved?.fullName ?? user?.name, "text", "name")}
          {field("email", "Email", user?.email, "email", "email")}
          {field("phone", "Mobile number", saved?.phone, "tel", "tel-national")}
          {field("address", "Shipping address", saved?.line, "text", "street-address")}
          {field("city", "City", saved?.city, "text", "address-level2")}
          {field("state", "State", saved?.state, "text", "address-level1")}
          {field("pin", "PIN code", saved?.pin, "text", "postal-code")}
          <fieldset className="flex flex-col gap-3"><legend className="label mb-2">Payment</legend>
            {online && <label><input type="radio" name="method" value="ONLINE" defaultChecked /> UPI, card or net banking {demoMode() && "(demo)"}</label>}
            {cod && <label><input type="radio" name="method" value="COD" defaultChecked={!online} /> Cash on delivery</label>}
            {!online && !cod && <p>No payment method is configured yet.</p>}
          </fieldset>
        </ActionForm>
      </div>
      <aside className="h-fit border border-ink p-6 text-sm">
        <h2 className="label mb-4">Order summary</h2>
        {cart.items.map((i) => <p key={i.id} className="flex justify-between gap-3 py-1"><span>{i.variant.product.name} · {i.variant.size.label} × {i.quantity}</span><span>{rupees(i.quantity * i.variant.product.price)}</span></p>)}
        <form className="my-5 flex gap-2"><input name="code" defaultValue={code} aria-label="Discount code" placeholder="Discount code" className="field" /><button className="btn-line">Apply</button></form>
        {code && !discount && <p className="text-red-800">That code can&apos;t be applied.</p>}
        {[["Subtotal", t.subtotal], ["Discount", -t.discount], ["Shipping", t.shipping], ["Total", t.total]].map(([k, v]) => <p key={k} className="flex justify-between border-t border-stone py-2"><span>{k}</span><span>{rupees(v as number)}</span></p>)}
        <p className="mt-3 opacity-70">Apply a code before filling in your details.</p>
      </aside>
    </div>
  );
}
