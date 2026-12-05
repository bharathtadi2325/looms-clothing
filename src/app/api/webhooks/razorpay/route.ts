import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { confirmPayment } from "@/lib/orders";
import { validSignature } from "@/lib/razorpay";

// In Razorpay, subscribe this URL to: payment.captured and payment.failed.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-razorpay-signature") ?? "", process.env.RAZORPAY_WEBHOOK_SECRET))
    return new Response("Bad signature", { status: 400 });
  const event = JSON.parse(raw);
  const p = event.payload?.payment?.entity;
  if (!p?.order_id) return new Response("ignored");
  if (event.event === "payment.captured") {
    const orderId = await confirmPayment(p.order_id, p.id, p.amount);
    const order = await db.order.findUnique({ where: { id: orderId } });
    if (order) await sendEmail(order.email, `LOOMS order ${order.number}`, `Payment received. ${process.env.SITE_URL}/order/${order.number}?t=${order.accessToken}`);
  } else if (event.event === "payment.failed") {
    await db.payment.updateMany({ where: { providerOrderId: p.order_id, status: "CREATED" }, data: { status: "FAILED" } });
  }
  return new Response("ok");
}
