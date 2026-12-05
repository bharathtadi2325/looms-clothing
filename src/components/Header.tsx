"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";

const main = [["Home", "/"], ["New Arrivals", "/shop?sort=newest"], ["Collections", "/collections"], ["About LOOMS", "/about"]];

export function Header({ bag }: { bag: number }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const tools = [["Search", "/shop#search"], ["Wishlist", "/wishlist"], ["Account", "/account"]];
  return (
    <header className="sticky top-0 z-30 border-b border-stone bg-ivory/95 backdrop-blur">
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-3"><Logo variant="mark" className="h-8" /><Logo className="h-4" /></Link>
        <nav aria-label="Main" className="label hidden gap-8 lg:flex">{main.map(([t, h]) => <Link key={t} href={h} className="hover:underline underline-offset-8">{t}</Link>)}</nav>
        <div className="label flex items-center gap-5">
          {tools.map(([t, h]) => <Link key={t} href={h} className="hidden hover:underline underline-offset-8 md:inline">{t}</Link>)}
          <Link href="/cart" className="py-3">Bag ({bag})</Link>
          <button className="label py-3 lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
        </div>
      </div>
      {open && (
        <nav id="menu" aria-label="Mobile" className="page-in wrap flex h-[calc(100dvh-4rem)] flex-col gap-4 overflow-auto bg-ivory py-8">
          {[...main, ...tools, ["Contact", "/contact"]].map(([t, h]) => <Link key={t} href={h} onClick={() => setOpen(false)} className="display text-4xl">{t}</Link>)}
        </nav>
      )}
    </header>
  );
}
