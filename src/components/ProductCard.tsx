"use client";
import Link from "next/link";
import { useRef } from "react";
import type { CardProduct } from "@/lib/catalogue";
import { rupees } from "@/lib/money";

export function ProductCard({ p, lowAt = 5 }: { p: CardProduct; lowAt?: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stock = p.variants.reduce((s, v) => s + v.available, 0);
  const colours = [...new Map(p.variants.map((v) => [v.colour.id, v.colour])).values()];
  const status = stock === 0 ? "Sold out" : stock <= lowAt ? `Only ${stock} left` : "In stock";
  const [first, second] = p.images;
  const dots = <span className="flex gap-1.5">{colours.map((c) => <span key={c.id} title={c.name} aria-label={c.name} role="img" className="size-3 rounded-full border border-silver" style={{ background: c.hex }} />)}</span>;
  return (
    <article className="group flex flex-col gap-3">
      <div className="relative aspect-[4/5] overflow-hidden bg-white">
        <Link href={`/product/${p.slug}`} aria-label={p.name}>
          {first && <img src={first.url} alt={first.alt} loading="lazy" className="absolute inset-0 size-full object-contain transition-transform duration-700 group-hover:scale-[1.03]" />}
          {second && <img src={second.url} alt="" loading="lazy" className="absolute inset-0 size-full bg-white object-contain opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
        </Link>
        {p.limited && <span className="label absolute left-0 top-0 bg-ink px-3 py-1.5 text-ivory">Limited{p.collection && ` · ${p.collection.number}`}</span>}
        <button onClick={() => dialog.current?.showModal()} className="label absolute inset-x-0 bottom-0 border-t border-stone bg-ivory py-3 md:opacity-0 md:focus:opacity-100 md:group-hover:opacity-100">Quick view</button>
      </div>
      <div className="flex justify-between gap-3 text-sm"><Link href={`/product/${p.slug}`}>{p.name}</Link><span>{rupees(p.price)}</span></div>
      <div className="flex items-center justify-between">{dots}<span className="label opacity-70">{status}</span></div>
      <dialog ref={dialog} aria-label={p.name} className="m-auto w-[min(92vw,760px)] border border-ink bg-ivory p-0 backdrop:bg-ink/50">
        <div className="grid sm:grid-cols-2">
          {first && <img src={first.url} alt={first.alt} loading="lazy" className="max-h-[50vh] w-full bg-white object-contain sm:max-h-none" />}
          <div className="flex flex-col gap-4 p-7">
            <button className="label self-end" onClick={() => dialog.current?.close()}>Close</button>
            <h3 className="display text-4xl">{p.name}</h3>
            <p>{rupees(p.price)} · {status}</p>
            {dots}
            <p className="text-sm leading-6">{p.description}</p>
            <Link href={`/product/${p.slug}`} className="btn mt-auto">Choose size</Link>
          </div>
        </div>
      </dialog>
    </article>
  );
}
