import Link from "next/link";
import { db } from "@/lib/db";
import { cardInclude, live, stockOf } from "@/lib/catalogue";
import { getSettings } from "@/lib/settings";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { Logo } from "@/components/Logo";

export default async function Home() {
  const [s, latest, limited] = await Promise.all([
    getSettings(),
    db.product.findMany({ where: live(), include: cardInclude, orderBy: { releaseDate: "desc" }, take: 4 }),
    db.product.findMany({ where: { ...live(), limited: true }, include: cardInclude, orderBy: { releaseDate: "desc" }, take: 6 }),
  ]);
  const campaign = latest[0]?.images ?? [];
  return (
    <>
      <section className="grid border-b border-stone lg:min-h-[calc(100svh-4rem)] lg:grid-cols-2">
        <div className="flex flex-col justify-between gap-12 px-5 py-10 md:px-10">
          <Logo variant="mark" className="w-16" />
          <div>
            <h1 className="display text-[clamp(3.5rem,9vw,9rem)]">{s.heroTitle}</h1>
            <p className="mt-6 max-w-md leading-7">{s.heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/shop" className="btn">Shop collection</Link><Link href="/shop?sort=newest" className="btn-line">Discover new arrivals</Link></div>
          </div>
          <Logo className="w-full max-w-sm" />
        </div>
        <div className="flex items-center overflow-hidden bg-white"><img src={s.heroImage} alt="LOOMS campaign" fetchPriority="high" className="page-in max-h-[85svh] w-full object-contain" /></div>
      </section>

      <section className="wrap py-20">
        <div className="mb-10 flex items-end justify-between gap-4"><h2 className="display text-5xl md:text-7xl">New arrivals</h2><Link href="/shop" className="label link">View all</Link></div>
        {latest.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{latest.map((p) => <ProductCard key={p.id} p={p} lowAt={Number(s.lowStockAt)} />)}</div> : <p>The first drop is coming soon.</p>}
      </section>

      {limited.length > 0 && (
        <section className="bg-stone py-20"><div className="wrap">
          <p className="label">Exclusive drops</p><h2 className="display mb-10 mt-3 text-5xl md:text-7xl">Limited edition</h2>
          <ul className="border-t border-ink">
            {limited.map((p) => (
              <li key={p.id} className="border-b border-ink">
                <Link href={`/product/${p.slug}`} className="grid gap-2 py-6 transition-[padding] hover:pl-3 md:grid-cols-[8rem_1fr_14rem_10rem] md:items-baseline">
                  <span className="label">No. {p.collection?.number ?? "—"}</span>
                  <span className="display text-3xl md:text-4xl">{p.name}</span>
                  <span className="text-sm">Released {p.releaseDate.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}</span>
                  <span className="label md:text-right">{stockOf(p) ? `${stockOf(p)} available` : "Sold out"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div></section>
      )}

      <section className="wrap grid items-center gap-10 py-24 md:grid-cols-2">
        <Reveal>{campaign[2] && <img src={campaign[2].url} alt={campaign[2].alt} loading="lazy" className="w-full" />}</Reveal>
        <Reveal><p className="label">Our philosophy</p><p className="display mt-5 text-4xl md:text-6xl">{s.philosophy}</p><Link href="/about" className="label link mt-8 inline-block">About LOOMS</Link></Reveal>
      </section>

      {campaign.length > 1 && (
        <section className="grid gap-px bg-stone md:grid-cols-2" aria-label="Campaign">
          {campaign.slice(0, 2).map((i) => <Reveal key={i.id} className="bg-white"><img src={i.url} alt={i.alt} loading="lazy" className="w-full" /></Reveal>)}
        </section>
      )}
    </>
  );
}
