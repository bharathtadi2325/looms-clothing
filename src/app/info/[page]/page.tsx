import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";

const pages = { shipping: ["Shipping", "shippingInfo"], returns: ["Returns and exchanges", "returnsInfo"], privacy: ["Privacy policy", "privacy"], terms: ["Terms and conditions", "terms"] } as const;

export default async function Info({ params }: { params: Promise<{ page: string }> }) {
  const entry = pages[(await params).page as keyof typeof pages];
  if (!entry) notFound();
  const s = await getSettings();
  return <div className="wrap py-16"><h1 className="display mb-8 text-5xl">{entry[0]}</h1><p className="prose-box">{s[entry[1]]}</p></div>;
}
