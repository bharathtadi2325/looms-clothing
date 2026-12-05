import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { contact } from "@/actions/shop";
import { ActionForm } from "@/components/Form";

export const metadata: Metadata = { title: "Contact" };

export default async function Contact() {
  const s = await getSettings();
  return (
    <div className="wrap grid gap-14 py-16 md:grid-cols-2">
      <div>
        <h1 className="display text-6xl">Contact</h1>
        <p className="mt-6">{s.supportEmail ? <>Email: <a className="link" href={`mailto:${s.supportEmail}`}>{s.supportEmail}</a></> : "Support email to be added."}</p>
        {s.instagram.startsWith("https://") && <p><a className="link" href={s.instagram}>Instagram</a></p>}
        <ActionForm action={contact} submit="Send message" className="mt-8 flex flex-col gap-3">
          <input name="name" required placeholder="Name" aria-label="Name" className="field" />
          <input name="email" type="email" required placeholder="Email" aria-label="Email" className="field" />
          <textarea name="message" required minLength={10} rows={5} placeholder="Message" aria-label="Message" className="field" />
        </ActionForm>
      </div>
      <div className="flex flex-col gap-8">
        <section><h2 className="display mb-3 text-3xl">FAQs</h2><p className="prose-box text-sm">{s.faq}</p></section>
        <section><h2 className="display mb-3 text-3xl">Shipping</h2><p className="prose-box text-sm">{s.shippingInfo}</p></section>
        <section><h2 className="display mb-3 text-3xl">Returns and exchanges</h2><p className="prose-box text-sm">{s.returnsInfo}</p></section>
        <Link href="/account" className="link">Track an order from your account</Link>
      </div>
    </div>
  );
}
