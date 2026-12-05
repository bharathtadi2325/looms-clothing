import { createHmac, timingSafeEqual } from "node:crypto";

export const razorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
export const demoMode = () => !razorpayReady() && process.env.PAYMENT_DEMO === "true";

export function validSignature(payload: string, signature: string, secret: string | undefined) {
  if (!secret) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

async function api<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64"),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Payment provider error (${res.status})`);
  return res.json() as Promise<T>;
}

export const createProviderOrder = (amount: number, receipt: string) =>
  api<{ id: string }>("/orders", { amount, currency: "INR", receipt, payment_capture: 1 });
export const refundPayment = (paymentId: string, amount: number) => api(`/payments/${paymentId}/refund`, { amount });
