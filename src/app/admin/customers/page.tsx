import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { rupees } from "@/lib/money";

export default async function Customers() {
  await requireAdmin();
  const [users, subscribers, messages] = await Promise.all([
    db.user.findMany({ include: { orders: { orderBy: { createdAt: "desc" } } }, take: 200 }),
    db.newsletterSubscriber.findMany({ take: 500 }), db.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return (
    <div className="grid gap-10 text-sm">
      <section><h2 className="label mb-3">Accounts</h2>{users.map((u) => <details key={u.id} className="border-b border-stone py-2"><summary>{u.name} · {u.email} · {u.orders.length} orders</summary>{u.orders.map((o) => <p key={o.id}>{o.number} · {o.status} · {rupees(o.total)}</p>)}</details>)}</section>
      <section><h2 className="label mb-3">Newsletter subscribers ({subscribers.length})</h2><p className="break-words">{subscribers.map((x) => x.email).join(", ")}</p></section>
      <section><h2 className="label mb-3">Contact messages</h2>{messages.map((m) => <p key={m.id} className="border-b border-stone py-2">{m.name} ({m.email}): {m.message}</p>)}</section>
    </div>
  );
}
