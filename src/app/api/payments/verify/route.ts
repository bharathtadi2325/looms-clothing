import { z } from "zod";
import { db } from "@/lib/db";
import { confirmPayment } from "@/lib/orders";
import { validSignature } from "@/lib/razorpay";

const body = z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() });

export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success || !validSignature(`${p.data.razorpay_order_id}|${p.data.razorpay_payment_id}`, p.data.razorpay_signature, process.env.RAZORPAY_KEY_SECRET))
    return Response.json({ ok: false }, { status: 400 });
  const payment = await db.payment.findUnique({ where: { providerOrderId: p.data.razorpay_order_id } });
  if (!payment) return Response.json({ ok: false }, { status: 404 });
  await confirmPayment(payment.providerOrderId, p.data.razorpay_payment_id, payment.amount);
  return Response.json({ ok: true });
}
