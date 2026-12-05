// SAMPLE DATA for development. Names, prices and stock are placeholders, not real figures.
import { db } from "../src/lib/db";

const categories = ["Oversized T-shirts", "Premium T-shirts", "Polo T-shirts", "Sweatshirts", "Hoodies", "Casual Shirts", "Trousers"];
for (const name of categories) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await db.category.upsert({ where: { slug }, create: { name, slug }, update: {} });
}
const collection = await db.collection.upsert({ where: { number: "001" }, create: { number: "001", name: "Sample Drop", slug: "001-sample-drop", description: "Sample collection. Replace in admin." }, update: {} });
const colour = await db.colour.upsert({ where: { name: "Oxblood" }, create: { name: "Oxblood", hex: "#6E0A16" }, update: {} });
const category = await db.category.findUniqueOrThrow({ where: { slug: "premium-t-shirts" } });

if (!(await db.product.findUnique({ where: { slug: "sample-coupe-tee" } }))) {
  const product = await db.product.create({ data: {
    name: "[Sample] Coupe Tee", slug: "sample-coupe-tee", price: 99900, limited: true, status: "ACTIVE",
    categoryId: category.id, collectionId: collection.id,
    description: "Sample description. Oxblood tee with a wraparound coupe graphic.",
    fabric: "[Add fabric details]", fit: "[Add fit information]", care: "[Add care instructions]", sizeGuide: "[Add measurements for each size]",
    images: { create: [
      { url: "/sample/tee-front.jpg", alt: "Oxblood tee, front, with car graphic", position: 0 },
      { url: "/sample/tee-back.jpg", alt: "Oxblood tee, back, with car graphic", position: 1 },
      { url: "/sample/tee-detail.jpg", alt: "Close-up of the car graphic", position: 2 },
    ] },
  } });
  // Placeholder quantities so the shop can be tried. XL is zero to show the sold-out state.
  for (const [i, [label, qty]] of ([["S", 3], ["M", 3], ["L", 3], ["XL", 0]] as const).entries()) {
    const size = await db.size.upsert({ where: { label }, create: { label, position: i }, update: { position: i } });
    await db.variant.create({ data: { productId: product.id, sizeId: size.id, colourId: colour.id, sku: `SAMPLE-001-${label}`, produced: qty, available: qty } });
  }
}
console.log("Sample data ready.");
await db.$disconnect();
