"use server";
// Every export re-checks the admin role: server actions are public endpoints.
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { cancelOrder } from "@/lib/orders";
import { razorpayReady, refundPayment } from "@/lib/razorpay";
import { DEFAULTS } from "@/lib/settings";

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = () => revalidatePath("/", "layout");

export async function saveProduct(form: FormData) {
  await requireAdmin();
  const p = z.object({
    name: z.string().min(2), description: z.string().min(1), fabric: z.string(), fit: z.string(), care: z.string(), sizeGuide: z.string(),
    price: z.coerce.number().positive(), categoryId: z.string().min(1), collectionId: z.string(),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]), releaseDate: z.coerce.date(),
  }).parse(Object.fromEntries(form));
  const data = { ...p, price: Math.round(p.price * 100), collectionId: p.collectionId || null, limited: form.get("limited") === "on" };
  const id = str(form, "id");
  const product = id
    ? await db.product.update({ where: { id }, data })
    : await db.product.create({ data: { ...data, slug: `${slugify(p.name)}-${Date.now().toString(36)}` } });
  done();
  redirect(`/admin/products/${product.id}`);
}

export async function deleteProduct(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  // Products with order history are archived so past orders stay intact.
  if (await db.orderItem.count({ where: { variant: { productId: id } } })) await db.product.update({ where: { id }, data: { status: "ARCHIVED" } });
  else await db.product.delete({ where: { id } });
  done();
  redirect("/admin/products");
}

export async function addVariant(form: FormData) {
  await requireAdmin();
  const productId = str(form, "productId");
  const sizeLabel = str(form, "size").toUpperCase();
  const colourName = str(form, "colour");
  const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/).parse(str(form, "hex"));
  const qty = z.coerce.number().int().min(0).max(100000).parse(form.get("quantity"));
  if (!sizeLabel || !colourName) return;
  const size = await db.size.upsert({ where: { label: sizeLabel }, create: { label: sizeLabel }, update: {} });
  const colour = await db.colour.upsert({ where: { name: colourName }, create: { name: colourName, hex }, update: {} });
  await db.variant.upsert({
    where: { productId_sizeId_colourId: { productId, sizeId: size.id, colourId: colour.id } },
    create: { productId, sizeId: size.id, colourId: colour.id, sku: `${productId.slice(-6)}-${slugify(colourName)}-${sizeLabel}`, produced: qty, available: qty },
    update: {},
  });
  done();
}

/** Change stock by a delta: positive adds newly produced pieces, negative removes unsold ones. */
export async function adjustStock(form: FormData) {
  await requireAdmin();
  const delta = z.coerce.number().int().min(-100000).max(100000).parse(form.get("delta"));
  const id = str(form, "variantId");
  const v = await db.variant.findUniqueOrThrow({ where: { id }, include: { product: true } });
  if (!delta) return;
  if (delta > 0 && v.product.limited && form.get("authorise") !== "on") return; // explicit restock authorisation
  await db.variant.updateMany({
    where: { id, ...(delta < 0 && { available: { gte: -delta } }) },
    data: { available: { increment: delta }, produced: { increment: delta } },
  });
  done();
}

export async function addImage(form: FormData) {
  await requireAdmin();
  const productId = str(form, "productId");
  let url = str(form, "url");
  const file = form.get("file");
  if (file instanceof File && file.size) {
    const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
    if (!cloud || !key || !secret) throw new Error("Cloudinary is not configured");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5_000_000) throw new Error("Use a JPG, PNG or WebP under 5 MB");
    const timestamp = String(Math.floor(Date.now() / 1000));
    const body = new FormData();
    body.set("file", file);
    body.set("api_key", key);
    body.set("timestamp", timestamp);
    body.set("allowed_formats", "jpg,png,webp");
    body.set("signature", createHash("sha1").update(`allowed_formats=jpg,png,webp&timestamp=${timestamp}${secret}`).digest("hex"));
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
    if (!res.ok) throw new Error("Upload failed");
    url = ((await res.json()) as { secure_url: string }).secure_url;
  }
  if (!url.startsWith("/") && !url.startsWith("https://res.cloudinary.com/")) return;
  const position = await db.productImage.count({ where: { productId } });
  await db.productImage.create({ data: { productId, url, position, alt: str(form, "alt") || "Product photograph" } });
  done();
}

export async function removeImage(form: FormData) {
  await requireAdmin();
  await db.productImage.delete({ where: { id: str(form, "id") } });
  done();
}

export async function addCategory(form: FormData) {
  await requireAdmin();
  const name = str(form, "name");
  if (name) await db.category.upsert({ where: { name }, create: { name, slug: slugify(name) }, update: {} });
  done();
}

export async function addCollection(form: FormData) {
  await requireAdmin();
  const number = str(form, "number"), name = str(form, "name");
  if (number && name) await db.collection.upsert({ where: { number }, create: { number, name, slug: slugify(`${number}-${name}`) }, update: { name } });
  done();
}

export async function updateOrder(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  const next = str(form, "status") as OrderStatus;
  const order = await db.order.findUniqueOrThrow({ where: { id } });
  // PENDING -> PAYMENT_CONFIRMED is never manual: only a verified payment can do that.
  const allowed: Record<OrderStatus, OrderStatus[]> = {
    PENDING: [], PAYMENT_CONFIRMED: ["PROCESSING"], PROCESSING: ["SHIPPED"], SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
    OUT_FOR_DELIVERY: ["DELIVERED"], DELIVERED: [], CANCELLED: [], REFUNDED: [],
  };
  await db.order.update({
    where: { id },
    data: {
      ...(allowed[order.status].includes(next) && { status: next }),
      carrier: str(form, "carrier") || null,
      trackingNumber: str(form, "tracking") || null,
    },
  });
  done();
}

export async function adminCancel(form: FormData) {
  await requireAdmin();
  await cancelOrder(str(form, "id"), form.get("restock") === "on");
  done();
}

export async function adminRefund(form: FormData) {
  await requireAdmin();
  const order = await db.order.findUniqueOrThrow({ where: { id: str(form, "id") }, include: { payments: true } });
  if (!order.needsRefund) return;
  for (const p of order.payments.filter((x) => x.status === "CAPTURED" && x.providerPaymentId)) {
    const claim = await db.payment.updateMany({ where: { id: p.id, status: "CAPTURED" }, data: { status: "REFUNDED" } });
    if (!claim.count) continue;
    try {
      if (!order.isDemo) {
        if (!razorpayReady()) throw new Error("Razorpay is not configured");
        await refundPayment(p.providerPaymentId!, p.amount);
      }
    } catch (e) {
      await db.payment.update({ where: { id: p.id }, data: { status: "CAPTURED" } });
      throw e;
    }
  }
  await db.order.update({ where: { id: order.id }, data: { needsRefund: false, ...(order.status === "CANCELLED" && { status: "REFUNDED" }) } });
  done();
}

export async function saveDiscount(form: FormData) {
  await requireAdmin();
  const code = str(form, "code").toUpperCase();
  const percent = z.coerce.number().int().min(1).max(90).parse(form.get("percent"));
  const minSubtotal = Math.round(Number(form.get("min") || 0) * 100);
  if (code) await db.discountCode.upsert({ where: { code }, create: { code, percent, minSubtotal }, update: { percent, minSubtotal, active: true } });
  done();
}

export async function disableDiscount(form: FormData) {
  await requireAdmin();
  await db.discountCode.update({ where: { id: str(form, "id") }, data: { active: false } });
  done();
}

export async function saveSettings(form: FormData) {
  await requireAdmin();
  for (const key of Object.keys(DEFAULTS)) {
    const value = str(form, key);
    await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }
  done();
}
