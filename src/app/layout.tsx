import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/Header";
import { Logo } from "@/components/Logo";
import { Analytics } from "@/components/Analytics";
import { ActionForm } from "@/components/Form";
import { subscribe } from "@/actions/shop";
import { getCart } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { demoMode } from "@/lib/razorpay";

export const dynamic = "force-dynamic"; // stock and bag must always be live

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "LOOMS — Beyond the ordinary", template: "%s — LOOMS" },
  description: "Limited designs. Distinctive identity. Contemporary menswear.",
  openGraph: { siteName: "LOOMS", type: "website", images: ["/brand/icon.png"] },
  icons: { icon: "/brand/icon.png" },
};
export const viewport: Viewport = { themeColor: "#F4F0E8" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [cart, s] = await Promise.all([getCart(), getSettings()]);
  const cols = [
    ["Shop", [["New Arrivals", "/shop?sort=newest"], ["Collections", "/collections"], ["About LOOMS", "/about"]]],
    ["Support", [["Contact", "/contact"], ["Shipping", "/info/shipping"], ["Returns & exchanges", "/info/returns"]]],
    ["Legal", [["Privacy policy", "/info/privacy"], ["Terms & conditions", "/info/terms"]]],
  ] as const;
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3 focus:text-ivory">Skip to content</a>
        {demoMode() && <p className="label bg-silver py-2 text-center">Demo mode: no real payments are taken</p>}
        {s.banner && <p className="label bg-ink py-2 text-center text-ivory">{s.banner}</p>}
        <Header bag={cart?.items.reduce((n, i) => n + i.quantity, 0) ?? 0} />
        <main id="main">{children}</main>
        <footer className="mt-24 border-t border-ink">
          <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr_1.4fr]">
            <div><Logo variant="full" className="w-28" /><p className="display mt-5 text-2xl">Beyond the ordinary.</p></div>
            {cols.map(([title, links]) => <div key={title} className="flex flex-col gap-3 text-sm"><h2 className="label">{title}</h2>{links.map(([t, h]) => <Link key={t} href={h}>{t}</Link>)}</div>)}
            <div className="flex flex-col gap-3">
              <h2 className="label">Newsletter</h2><p className="text-sm">{s.newsletterText}</p>
              <ActionForm action={subscribe} submit="Subscribe" className="flex flex-col gap-2"><input name="email" type="email" required aria-label="Email address" placeholder="Email address" className="field" /></ActionForm>
              {s.instagram.startsWith("https://") && <a href={s.instagram} className="link text-sm" rel="noopener noreferrer" target="_blank">Instagram</a>}
            </div>
          </div>
        </footer>
        {process.env.GA_ID && <Analytics id={process.env.GA_ID} />}
      </body>
    </html>
  );
}
