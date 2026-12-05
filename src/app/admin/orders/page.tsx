import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { adminCancel, adminRefund, updateOrder } from "@/actions/admin";
import { releaseExpired } from "@/lib/orders";
import { rupees } from "@/lib/money";

export default async function Orders() {
  await requireAdmin();
  await releaseExpired();
  const orders = await db.order.findMany({ include: { items: true, payments: true }, orderBy: { createdAt: "desc" }, take: 100 });
  if (!orders.length) return <p>No orders yet.</p>;
  return (
    <div>{orders.map((o) => (
      <details key={o.id} className="border-b border-stone py-3 text-sm">
        <summary className="cursor-pointer">{o.number} · {o.status} · {rupees(o.total)} · {o.method} · payment {o.payments.map((p) => p.status).join(", ") || "none"}{o.isDemo && " · DEMO"}{o.cancelRequested && " · CANCEL REQUESTED"}{o.needsRefund && " · REFUND DUE"}</summary>
        <p className="mt-2">{o.fullName} · {o.email} · {o.phone}<br />{o.address}, {o.city}, {o.state} {o.pin}</p>
        {o.items.map((i) => <p key={i.id}>{i.name} {i.detail} × {i.quantity}</p>)}
        <form action={updateOrder} className="mt-3 flex flex-wrap gap-2"><input type="hidden" name="id" value={o.id} />
          <select name="status" defaultValue={o.status} aria-label="Status" className="field w-auto">{["PENDING", "PAYMENT_CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REFUNDED"].map((x) => <option key={x}>{x}</option>)}</select>
          <input name="carrier" defaultValue={o.carrier ?? ""} placeholder="Carrier" aria-label="Carrier" className="field w-40" /><input name="tracking" defaultValue={o.trackingNumber ?? ""} placeholder="Tracking number" aria-label="Tracking number" className="field w-48" /><button className="btn">Update</button>
        </form>
        <p className="mt-1 opacity-70">Status moves forward one step at a time.</p>
        {["PENDING", "PAYMENT_CONFIRMED", "PROCESSING"].includes(o.status) && <form action={adminCancel} className="mt-3 flex flex-wrap items-center gap-3"><input type="hidden" name="id" value={o.id} /><label><input type="checkbox" name="restock" /> Return sold pieces to stock</label><button className="btn-line">Cancel order</button></form>}
        {o.needsRefund && <form action={adminRefund} className="mt-3"><input type="hidden" name="id" value={o.id} /><button className="btn">Refund payment</button></form>}
      </details>
    ))}</div>
  );
}
