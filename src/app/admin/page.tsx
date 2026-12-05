import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { rupees } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export default async function Overview() {
  await requireAdmin();
  const s = await getSettings();
  // Revenue counts verified online payments plus delivered cash orders. Demo orders are excluded.
  const where: Prisma.OrderWhereInput = { isDemo: false, OR: [
    { method: "ONLINE", status: { in: ["PAYMENT_CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"] } },
    { method: "COD", status: "DELIVERED" },
  ] };
  const [count, revenue, best, low] = await Promise.all([
    db.order.count({ where: { isDemo: false, status: { notIn: ["PENDING", "CANCELLED", "REFUNDED"] } } }),
    db.order.aggregate({ where, _sum: { total: true } }),
    db.orderItem.groupBy({ by: ["name"], where: { order: where }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
    db.variant.findMany({ where: { available: { lte: Number(s.lowStockAt) }, product: { status: "ACTIVE" } }, include: { product: true, size: true, colour: true }, orderBy: { available: "asc" } }),
  ]);
  const totals = await db.variant.aggregate({ _sum: { produced: true, available: true, reserved: true, sold: true } });
  return (
    <div className="grid gap-10">
      <dl className="grid grid-cols-2 gap-px bg-silver md:grid-cols-4">
        {[["Orders", count], ["Revenue", rupees(revenue._sum.total ?? 0)], ["Available pieces", totals._sum.available ?? 0], ["Sold pieces", totals._sum.sold ?? 0]].map(([k, v]) => <div key={k} className="bg-ivory p-5"><dt className="label">{k}</dt><dd className="display mt-2 text-4xl">{v}</dd></div>)}
      </dl>
      <p className="text-sm">Produced {totals._sum.produced ?? 0} · Reserved {totals._sum.reserved ?? 0}</p>
      <section><h2 className="label mb-3">Best sellers</h2>{best.length ? best.map((b) => <p key={b.name} className="text-sm">{b.name}: {b._sum.quantity}</p>) : <p className="text-sm">No sales yet.</p>}</section>
      <section><h2 className="label mb-3">Low and sold-out stock</h2>{low.map((v) => <Link key={v.id} href={`/admin/products/${v.productId}`} className="block border-b border-stone py-2 text-sm">{v.product.name} · {v.colour.name} {v.size.label}: {v.available || "sold out"}</Link>)}</section>
    </div>
  );
}
