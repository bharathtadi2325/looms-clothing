import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { deleteAddress, saveAddress } from "@/actions/shop";
import { rupees } from "@/lib/money";
import { ProfileForm, SignOut } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function Account() {
  const user = await requireUser();
  const [orders, addresses] = await Promise.all([
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.address.findMany({ where: { userId: user.id } }),
  ]);
  return (
    <div className="wrap grid gap-12 py-12 lg:grid-cols-2">
      <section>
        <h1 className="display text-5xl">{user.name}</h1><p className="mb-6">{user.email}</p>
        <div className="mb-8 flex flex-wrap gap-3"><Link href="/wishlist" className="btn-line">Wishlist</Link>{user.role === "admin" && <Link href="/admin" className="btn">Admin</Link>}<SignOut /></div>
        <h2 className="label mb-3">Orders</h2>
        {!orders.length && <p className="text-sm">No orders yet.</p>}
        {orders.map((o) => <Link key={o.id} href={`/order/${o.number}`} className="flex justify-between border-b border-stone py-3 text-sm"><span>{o.number}</span><span>{o.status.replaceAll("_", " ")}</span><span>{rupees(o.total)}</span></Link>)}
        <h2 className="label mb-3 mt-10">Profile</h2><ProfileForm name={user.name} />
      </section>
      <section>
        <h2 className="label mb-3">Saved addresses</h2>
        {addresses.map((a) => <form key={a.id} action={deleteAddress} className="flex justify-between gap-3 border-b border-stone py-3 text-sm"><input type="hidden" name="id" value={a.id} /><span>{a.fullName}, {a.line}, {a.city}, {a.state} {a.pin}</span><button className="link">Delete</button></form>)}
        <form action={saveAddress} className="mt-5 grid gap-2">
          {[["fullName", "Full name"], ["phone", "Mobile"], ["line", "Address"], ["city", "City"], ["state", "State"], ["pin", "PIN code"]].map(([n, l]) => <input key={n} name={n} required placeholder={l} aria-label={l} className="field" />)}
          <button className="btn">Add address</button>
        </form>
      </section>
    </div>
  );
}
