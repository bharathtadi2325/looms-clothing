import { db } from "./db";

// Every editable piece of store content, with its default. Edited at /admin/settings.
export const DEFAULTS = {
  heroTitle: "Beyond the ordinary.",
  heroText: "Limited designs. Distinctive identity. Contemporary menswear.",
  heroImage: "/sample/tee-front.jpg",
  banner: "",
  philosophy: "[Sample copy] We make fewer designs and give each one room to be itself.",
  aboutIntro: "[Sample copy] Add your brand introduction.",
  aboutDesign: "[Sample copy] Add your design philosophy.",
  aboutClothing: "[Sample copy] Describe your clothing identity.",
  aboutLimited: "[Sample copy] Explain your limited-edition policy.",
  aboutQuality: "[To be supplied by the brand owner]",
  supportEmail: "",
  instagram: "",
  faq: "When will my order ship?\n[Add your answer]\n\nCan I exchange a size?\n[Add your answer]",
  shippingInfo: "[Add your shipping policy]",
  returnsInfo: "[Add your returns and exchange policy]",
  privacy: "[Add your privacy policy. Get it reviewed before launch.]",
  terms: "[Add your terms and conditions. Get them reviewed before launch.]",
  newsletterText: "New collections, exclusive releases and restock notes.",
  shippingFee: "0",
  freeShippingOver: "0",
  codEnabled: "false",
  onlineEnabled: "true",
  lowStockAt: "5",
};
export type Settings = typeof DEFAULTS;

export async function getSettings(): Promise<Settings> {
  const rows = await db.setting.findMany();
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}
