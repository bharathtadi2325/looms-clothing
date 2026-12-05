import type { Prisma } from "@prisma/client";
import { db } from "./db";

export const cardInclude = {
  images: { orderBy: { position: "asc" } },
  variants: { include: { colour: true, size: true } },
  collection: true,
} satisfies Prisma.ProductInclude;

export type CardProduct = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export const live = (): Prisma.ProductWhereInput => ({ status: "ACTIVE", releaseDate: { lte: new Date() } });
export const stockOf = (p: { variants: { available: number }[] }) => p.variants.reduce((s, v) => s + v.available, 0);

export type Filters = { q?: string; category?: string; size?: string; colour?: string; min?: string; max?: string; sort?: string };

export async function searchProducts(f: Filters) {
  const variant: Prisma.VariantWhereInput = {};
  if (f.size) variant.size = { label: f.size };
  if (f.colour) variant.colour = { name: f.colour };
  const price: Prisma.IntFilter = {};
  if (Number(f.min) > 0) price.gte = Math.round(Number(f.min) * 100);
  if (Number(f.max) > 0) price.lte = Math.round(Number(f.max) * 100);

  const products = await db.product.findMany({
    where: {
      ...live(),
      ...(f.q && { OR: [{ name: { contains: f.q, mode: "insensitive" } }, { description: { contains: f.q, mode: "insensitive" } }] }),
      ...(f.category && { category: { slug: f.category } }),
      ...((f.size || f.colour) && { variants: { some: variant } }),
      price,
    },
    include: cardInclude,
    orderBy: { releaseDate: "desc" },
  });
  // Fine for a limited-drop catalogue. Move into SQL with pagination if it grows to hundreds of designs.
  const sold = (p: CardProduct) => p.variants.reduce((s, v) => s + v.sold, 0);
  const by: Record<string, (a: CardProduct, b: CardProduct) => number> = {
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    popular: (a, b) => sold(b) - sold(a),
    availability: (a, b) => stockOf(b) - stockOf(a),
  };
  return f.sort && by[f.sort] ? products.sort(by[f.sort]) : products;
}
