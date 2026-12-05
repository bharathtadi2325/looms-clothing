// All stock movement happens here, inside database transactions. No framework imports, so it is testable.
import { Prisma, type OrderStatus } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { db } from "./db";

export const RESERVE_MINUTES = 20;

export class StockError extends Error {}

type Tx = Prisma.TransactionClient;

/** Atomic: the WHERE clause and the decrement are one statement, so two buyers cannot take the last piece. */
async function take(tx: Tx, variantId: string, qty: number, to: "reserved" | "sold") {
  const r = await tx.variant.updateMany({
    where: { id: variantId, available: { gte: qty }, product: { status: "ACTIVE", releaseDate: { lte: new Date() } } },
    data: { available: { decrement: qty }, [to]: { increment: qty } },
  });
  return r.count === 1;
}

export type NewOrder = {
  checkoutKey: string;
  userId?: string;
  method: "ONLINE" | "COD";
  isDemo: boolean;
  email: string; fullName: string; phone: string; address: string; city: string; state: string; pin: string;
  lines: { variantId: string; quantity: number }[];
  discountCode?: string;
  shippingFee: number;
  freeShippingOver: number;
};

export function priceOrder(subtotal: number, percent: number, fee: number, freeOver: number) {
  const discount = Math.round((subtotal * percent) / 100);
  const shipping = freeOver > 0 && subtotal - discount >= freeOver ? 0 : fee;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

export async function findDiscount(code: string | undefined, subtotal: number) {
  if (!code) return null;
  const d = await db.discountCode.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!d || !d.active || (d.expiresAt && d.expiresAt < new Date()) || subtotal < d.minSubtotal) return null;
  return d;
}

export async function createOrder(input: NewOrder) {
  await releaseExpired();
  const existing = await db.order.findUnique({ where: { checkoutKey: input.checkoutKey } });
  if (existing) return existing;
  if (!input.lines.length) throw new StockError("Your bag is empty.");

  const variants = await db.variant.findMany({
    where: { id: { in: input.lines.map((l) => l.variantId) } },
    include: { product: true, size: true, colour: true },
  });
  // Stable lock order prevents two multi-item orders deadlocking each other.
  const lines = [...input.lines].sort((a, b) => a.variantId.localeCompare(b.variantId)).map((l) => {
    const v = variants.find((x) => x.id === l.variantId);
    if (!v || !Number.isInteger(l.quantity) || l.quantity < 1) throw new StockError("An item in your bag is no longer available.");
    return { ...l, v };
  });
  const subtotal = lines.reduce((s, l) => s + l.v.product.price * l.quantity, 0);
  const code = await findDiscount(input.discountCode, subtotal);
  const totals = priceOrder(subtotal, code?.percent ?? 0, input.shippingFee, input.freeShippingOver);
  const cod = input.method === "COD";

  return db.$transaction(async (tx) => {
    for (const l of lines) {
      if (!(await take(tx, l.variantId, l.quantity, cod ? "sold" : "reserved")))
        throw new StockError(`${l.v.product.name} (${l.v.size.label}) does not have enough stock.`);
    }
    const { lines: _l, discountCode: _d, shippingFee: _s, freeShippingOver: _f, ...customer } = input;
    return tx.order.create({
      data: {
        ...customer,
        ...totals,
        number: `LM-${randomBytes(4).toString("hex").toUpperCase()}`,
        accessToken: randomBytes(24).toString("hex"),
        status: cod ? "PROCESSING" : "PENDING",
        reservedUntil: cod ? null : new Date(Date.now() + RESERVE_MINUTES * 60_000),
        discountCodeId: code?.id,
        items: { create: lines.map((l) => ({
          variantId: l.variantId, quantity: l.quantity, price: l.v.product.price,
          name: l.v.product.name, detail: `${l.v.colour.name} / ${l.v.size.label}`,
        })) },
      },
    });
  });
}

/** Call ONLY after the payment has been verified. Safe to call twice (browser callback + webhook). */
export async function confirmPayment(providerOrderId: string, providerPaymentId: string, amount: number) {
  return db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { providerOrderId } });
    if (!payment || payment.amount !== amount) throw new Error("Payment does not match an order");
    const claimed = await tx.payment.updateMany({
      where: { id: payment.id, status: { in: ["CREATED", "FAILED"] } },
      data: { status: "CAPTURED", providerPaymentId },
    });
    if (!claimed.count) return payment.orderId; // already processed

    // Row lock: expiry or cancellation cannot run on this order at the same time.
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${payment.orderId} FOR UPDATE`;
    const order = await tx.order.findUniqueOrThrow({ where: { id: payment.orderId }, include: { items: true } });

    if (order.status === "PENDING") {
      for (const i of order.items)
        await tx.variant.update({ where: { id: i.variantId }, data: { reserved: { decrement: i.quantity }, sold: { increment: i.quantity } } });
      await tx.order.update({ where: { id: order.id }, data: { status: "PAYMENT_CONFIRMED", reservedUntil: null } });
      return order.id;
    }
    // Money arrived after the reservation was released, or a second payment for a paid order.
    await tx.order.update({ where: { id: order.id }, data: { needsRefund: true } });
    return order.id;
  });
}

/**
 * Cancels an order. Reserved (unpaid) stock always goes back, because it was never sold.
 * Sold stock goes back only if `restock` is true, an explicit administrator decision.
 */
export async function cancelOrder(orderId: string, restock: boolean) {
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, payments: true } });
    const cancellable: OrderStatus[] = ["PENDING", "PAYMENT_CONFIRMED", "PROCESSING"];
    if (!cancellable.includes(order.status)) return;
    for (const i of order.items) {
      if (order.status === "PENDING")
        await tx.variant.update({ where: { id: i.variantId }, data: { reserved: { decrement: i.quantity }, available: { increment: i.quantity } } });
      else if (restock)
        await tx.variant.update({ where: { id: i.variantId }, data: { sold: { decrement: i.quantity }, available: { increment: i.quantity } } });
    }
    await tx.order.update({
      where: { id: orderId },
      data: { status: "CANCELLED", reservedUntil: null, cancelRequested: false, needsRefund: order.payments.some((p) => p.status === "CAPTURED") },
    });
  });
}

export async function releaseExpired() {
  const expired = await db.order.findMany({ where: { status: "PENDING", reservedUntil: { lt: new Date() } }, select: { id: true }, take: 50 });
  for (const o of expired) await cancelOrder(o.id, false);
}
