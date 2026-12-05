import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="wrap py-8">
      <nav aria-label="Admin" className="label mb-8 flex flex-wrap gap-6 border-b border-ink pb-4">
        {[["Overview", "/admin"], ["Products", "/admin/products"], ["Orders", "/admin/orders"], ["Customers", "/admin/customers"], ["Store", "/admin/settings"]].map(([t, h]) => <Link key={t} href={h}>{t}</Link>)}
      </nav>
      {children}
    </div>
  );
}
