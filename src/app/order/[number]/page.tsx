import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { demoPay, requestCancel } from "@/actions/shop";
import { releaseExpired } from "@/lib/orders";
import { rupees } from "@/lib/money";
import { demoMode } from "@/lib/razorpay";
import { PayButton } from "@/components/PayButton";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ number }, { t }, user, s] = await Promise.all([params, searchParams, currentUser(), getSettings()]);
  await releaseExpired();
  const o = await db.order.findUnique({ where: { number }, include: { items: true, payments: true } });
  // Visible only with the secret link, or to the signed-in owner.
  if (!o || !(o.accessToken === t || (user && o.userId === user.id))) notFound();
  const payment = o.payments.find((p) => p.status !== "REFUNDED");
  return (
    <div className="wrap max-w-3xl py-12">
      <p className="label">{o.isDemo && "Demo order · "}Order {o.number}</p>
      <h1 className="display mt-3 text-5xl">{o.status.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase())}</h1>
      {o.status === "PENDING" && (
        <div className="mt-6 flex flex-col items-start gap-3">
          <p>Your items are held until {o.reservedUntil?.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", timeStyle: "short" })}. The order is not confirmed until payment is verified.</p>
          {o.isDemo && demoMode() && <form action={demoPay}><input type="hidden" name="token" value={o.accessToken} /><button className="btn">Simulate payment (demo only)</button></form>}
          {!o.isDemo && payment && <PayButton keyId={process.env.RAZORPAY_KEY_ID!} providerOrderId={payment.providerOrderId} amount={o.total} name={o.fullName} email={o.email} phone={o.phone} />}
        </div>
      )}
      {o.needsRefund && <p className="mt-4">A refund is due on this order. Support will process it.</p>}
      <ul className="mt-8 border-t border-ink text-sm">{o.items.map((i) => <li key={i.id} className="flex justify-between border-b border-stone py-3"><span>{i.name} · {i.detail} × {i.quantity}</span><span>{rupees(i.price * i.quantity)}</span></li>)}</ul>
      <p className="mt-4 text-right text-sm">Discount {rupees(o.discount)} · Shipping {rupees(o.shipping)}<br /><strong>Total {rupees(o.total)}</strong> · {o.method === "COD" ? "Cash on delivery" : payment?.status === "CAPTURED" ? "Paid" : "Not paid"}</p>
      <h2 className="label mt-8">Shipping to</h2><p className="mt-2 text-sm">{o.fullName}, {o.address}, {o.city}, {o.state} {o.pin}</p>
      <p className="mt-3 text-sm">{o.trackingNumber ? `${o.carrier ?? "Carrier"}: ${o.trackingNumber}` : "Tracking details appear once your order ships."}</p>
      <p className="mt-6 text-sm">Keep this page&apos;s link to check your order. {s.supportEmail ? `Support: ${s.supportEmail}` : <Link href="/contact" className="link">Contact support</Link>}</p>
      {["PENDING", "PAYMENT_CONFIRMED", "PROCESSING"].includes(o.status) && (o.cancelRequested ? <p className="mt-6">Cancellation requested.</p> :
        <form action={requestCancel} className="mt-6"><input type="hidden" name="token" value={o.accessToken} /><button className="btn-line">{o.status === "PENDING" ? "Cancel order" : "Request cancellation"}</button></form>)}
    </div>
  );
}
