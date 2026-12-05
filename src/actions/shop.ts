"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, requireUser } from "@/lib/auth";
import { CART_COOKIE, getCart } from "@/lib/cart";
import { cancelOrder, createOrder, StockError, confirmPayment } from "@/lib/orders";
import { createProviderOrder, demoMode, razorpayReady } from "@/lib/razorpay";
import { getSettings } from "@/lib/settings";
import { rateLimit } from "@/lib/ratelimit";
import { sendEmail } from "@/lib/email";

export type State = { ok?: string; error?: string };

const cookieOpts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 60 };

export async function addToCart(_: State, form: FormData): Promise<State> {
  const variantId = String(form.get("variantId") ?? "");
  const qty = z.coerce.number().int().min(1).max(10).catch(1).parse(form.get("quantity"));
  const variant = await db.variant.findFirst({ where: { id: variantId, product: { status: "ACTIVE", releaseDate: { lte: new Date() } } } });
  if (!variant) return { error: "Choose a colour and size." };

  let cart = await getCart();
  const have = cart?.items.find((i) => i.variantId === variantId)?.quantity ?? 0;
  if (have + qty > variant.available) return { error: variant.available ? `Only ${variant.available} available.` : "Sold out." };
  const cartId = cart?.id ?? (await db.cart.create({ data: {} })).id;
  (await cookies()).set(CART_COOKIE, cartId, cookieOpts);
  await db.cartItem.upsert({
    where: { cartId_variantId: { cartId, variantId } },
    create: { cartId, variantId, quantity: qty },
    update: { quantity: have + qty },
  });
  revalidatePath("/", "layout");
  return { ok: "Added to your bag." };
}

export async function setQuantity(form: FormData) {
  const cart = await getCart();
  const item = cart?.items.find((i) => i.id === form.get("itemId"));
  if (!item) return;
  const qty = Math.min(z.coerce.number().int().min(0).max(10).catch(1).parse(form.get("quantity")), item.variant.available);
  if (qty <= 0) await db.cartItem.delete({ where: { id: item.id } });
  else await db.cartItem.update({ where: { id: item.id }, data: { quantity: qty } });
  revalidatePath("/", "layout");
}

export async function toggleWishlist(form: FormData) {
  const user = await requireUser();
  const productId = String(form.get("productId"));
  const key = { userId_productId: { userId: user.id, productId } };
  if (await db.wishlistItem.findUnique({ where: key })) await db.wishlistItem.delete({ where: key });
  else await db.wishlistItem.create({ data: { userId: user.id, productId } });
  revalidatePath("/", "layout");
}

const checkoutSchema = z.object({
  checkoutKey: z.uuid(),
  fullName: z.string().trim().min(2).max(80),
  email: z.email().max(120),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"),
  address: z.string().trim().min(5).max(250),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pin: z.string().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code"),
  method: z.enum(["ONLINE", "COD"]),
  discountCode: z.string().max(40).optional(),
});

export async function placeOrder(_: State, form: FormData): Promise<State> {
  let url: string;
  try {
    await rateLimit("checkout", 8);
    const parsed = checkoutSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: parsed.error.issues[0].message + ` (${String(parsed.error.issues[0].path[0])})` };
    const data = parsed.data;
    const s = await getSettings();
    if (data.method === "COD" && s.codEnabled !== "true") return { error: "Cash on delivery is not available." };
    if (data.method === "ONLINE" && (s.onlineEnabled !== "true" || !(razorpayReady() || demoMode())))
      return { error: "Online payment is not configured yet." };

    const cart = await getCart();
    if (!cart) return { error: "Your bag is empty." };
    const user = await currentUser();
    const order = await createOrder({
      ...data,
      userId: user?.id,
      isDemo: demoMode() && data.method === "ONLINE",
      lines: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      shippingFee: Number(s.shippingFee) * 100,
      freeShippingOver: Number(s.freeShippingOver) * 100,
    });
    if (order.method === "ONLINE" && razorpayReady() && !(await db.payment.findFirst({ where: { orderId: order.id } }))) {
      try {
        const provider = await createProviderOrder(order.total, order.number);
        await db.payment.create({ data: { orderId: order.id, providerOrderId: provider.id, amount: order.total } });
      } catch (e) {
        await cancelOrder(order.id, false);
        throw e;
      }
    }
    await db.cartItem.deleteMany({ where: { cartId: cart.id } });
    url = `/order/${order.number}?t=${order.accessToken}`;
    if (order.method === "COD") await sendEmail(order.email, `LOOMS order ${order.number}`, `Order placed. ${process.env.SITE_URL}${url}`);
  } catch (e) {
    console.error(e);
    return { error: e instanceof StockError ? e.message : "We could not place the order. Please try again." };
  }
  redirect(url);
}

/** Demo only. Refuses to run when Razorpay keys exist or PAYMENT_DEMO is not "true". */
export async function demoPay(form: FormData) {
  if (!demoMode()) throw new Error("Demo mode is off");
  const order = await db.order.findFirst({ where: { accessToken: String(form.get("token")), isDemo: true, status: "PENDING" } });
  if (!order) return;
  const providerOrderId = `demo_${order.id}`;
  await db.payment.upsert({ where: { providerOrderId }, create: { orderId: order.id, providerOrderId, amount: order.total }, update: {} });
  await confirmPayment(providerOrderId, `demopay_${order.id}`, order.total);
  revalidatePath(`/order/${order.number}`);
}

export async function requestCancel(form: FormData) {
  const order = await db.order.findUnique({ where: { accessToken: String(form.get("token")) } });
  if (!order) return;
  if (order.status === "PENDING") await cancelOrder(order.id, false);
  else if (order.status === "PAYMENT_CONFIRMED" || order.status === "PROCESSING")
    await db.order.update({ where: { id: order.id }, data: { cancelRequested: true } });
  revalidatePath(`/order/${order.number}`);
}

export async function subscribe(_: State, form: FormData): Promise<State> {
  try { await rateLimit("news"); } catch { return { error: "Please wait a minute." }; }
  const email = z.email().safeParse(form.get("email"));
  if (!email.success) return { error: "Enter a valid email." };
  await db.newsletterSubscriber.upsert({ where: { email: email.data.toLowerCase() }, create: { email: email.data.toLowerCase() }, update: {} });
  return { ok: "You're on the list." };
}

export async function contact(_: State, form: FormData): Promise<State> {
  try { await rateLimit("contact", 3); } catch { return { error: "Please wait a minute." }; }
  const p = z.object({ name: z.string().trim().min(2).max(80), email: z.email(), message: z.string().trim().min(10).max(2000) })
    .safeParse(Object.fromEntries(form));
  if (!p.success) return { error: "Check your name, email and message (at least 10 characters)." };
  await db.contactMessage.create({ data: p.data });
  return { ok: "Message received." };
}

export async function saveAddress(form: FormData) {
  const user = await requireUser();
  const p = checkoutSchema.pick({ fullName: true, phone: true, city: true, state: true, pin: true })
    .extend({ line: z.string().trim().min(5).max(250) }).safeParse(Object.fromEntries(form));
  if (p.success) await db.address.create({ data: { ...p.data, userId: user.id } });
  revalidatePath("/account");
}

export async function deleteAddress(form: FormData) {
  const user = await requireUser();
  await db.address.deleteMany({ where: { id: String(form.get("id")), userId: user.id } });
  revalidatePath("/account");
}
