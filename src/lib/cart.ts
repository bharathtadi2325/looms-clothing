import { cookies } from "next/headers";
import { db } from "./db";

export const CART_COOKIE = "looms_cart";

export async function getCart() {
  const id = (await cookies()).get(CART_COOKIE)?.value;
  if (!id) return null;
  return db.cart.findUnique({
    where: { id },
    include: { items: { orderBy: { id: "asc" }, include: { variant: { include: {
      size: true, colour: true, product: { include: { images: { orderBy: { position: "asc" }, take: 1 } } },
    } } } } },
  });
}
