// Run against a development database only. Creates and removes its own test records.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../src/lib/db";
import { cancelOrder, confirmPayment, createOrder } from "../src/lib/orders";

const tag = randomUUID().slice(0, 8);
const category = await db.category.create({ data: { name: `t-${tag}`, slug: `t-${tag}` } });
const size = await db.size.create({ data: { label: `T${tag}` } });
const colour = await db.colour.create({ data: { name: `T${tag}`, hex: "#000000" } });
const product = await db.product.create({ data: { name: "Test", slug: `t-${tag}`, description: "t", price: 1000, status: "ACTIVE", categoryId: category.id } });
const v = await db.variant.create({ data: { productId: product.id, sizeId: size.id, colourId: colour.id, sku: tag, produced: 3, available: 3 } });
const input = () => ({ checkoutKey: randomUUID(), method: "ONLINE" as const, isDemo: true, email: "a@b.co", fullName: "Test", phone: "9876543210", address: "Test street", city: "City", state: "State", pin: "560001", lines: [{ variantId: v.id, quantity: 1 }], shippingFee: 0, freeShippingOver: 0 });
const stock = () => db.variant.findUniqueOrThrow({ where: { id: v.id }, select: { available: true, reserved: true, sold: true } });

try {
  const results = await Promise.allSettled(Array.from({ length: 10 }, () => createOrder(input())));
  const orders = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  assert.equal(orders.length, 3, "exactly 3 of 10 buyers succeed");
  assert.deepEqual(await stock(), { available: 0, reserved: 3, sold: 0 });
  console.log("ok  no overselling under concurrency");

  const [a, b] = orders;
  await db.payment.create({ data: { orderId: a.id, providerOrderId: `p-${tag}`, amount: a.total } });
  await assert.rejects(confirmPayment(`p-${tag}`, `x-${tag}`, a.total + 1));
  await Promise.all([confirmPayment(`p-${tag}`, `x-${tag}`, a.total), confirmPayment(`p-${tag}`, `x-${tag}`, a.total)]);
  assert.deepEqual(await stock(), { available: 0, reserved: 2, sold: 1 });
  console.log("ok  duplicate payment confirmation counted once; wrong amount rejected");

  await cancelOrder(b.id, false);
  assert.deepEqual(await stock(), { available: 1, reserved: 1, sold: 1 });
  await cancelOrder(a.id, false);
  assert.deepEqual(await stock(), { available: 1, reserved: 1, sold: 1 });
  console.log("ok  unpaid cancel frees stock; paid cancel does not restock without authorisation");

  const same = input();
  const first = await createOrder(same);
  assert.equal((await createOrder(same)).id, first.id);
  console.log("ok  repeated checkout submission creates one order");
} finally {
  await db.order.deleteMany({ where: { items: { some: { variantId: v.id } } } });
  await db.product.delete({ where: { id: product.id } });
  await db.category.delete({ where: { id: category.id } });
  await db.size.delete({ where: { id: size.id } });
  await db.colour.delete({ where: { id: colour.id } });
  await db.$disconnect();
}
