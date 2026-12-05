import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { live } from "@/lib/catalogue";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL || "http://localhost:3000";
  const products = await db.product.findMany({ where: live(), select: { slug: true } });
  return [...["", "/shop", "/collections", "/about", "/contact"], ...products.map((p) => `/product/${p.slug}`)].map((path) => ({ url: base + path }));
}
