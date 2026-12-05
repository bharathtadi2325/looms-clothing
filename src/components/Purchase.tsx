"use client";
import { useState } from "react";
import { addToCart } from "@/actions/shop";
import { ActionForm } from "./Form";

type V = { id: string; size: string; colour: string; hex: string; available: number };

export function Gallery({ images }: { images: { url: string; alt: string }[] }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const current = images[i];
  if (!current) return <div className="aspect-[4/5] bg-stone" />;
  return (
    <div className="flex flex-col gap-3">
      <div className="aspect-[4/5] cursor-zoom-in overflow-hidden bg-white lg:aspect-auto lg:h-[calc(100svh-14rem)]"
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}
        onMouseLeave={() => setZoom(null)}>
        <img key={current.url} src={current.url} alt={current.alt} className="page-in size-full object-contain transition-transform duration-300" style={zoom ? { transform: "scale(2)", transformOrigin: zoom } : undefined} />
      </div>
      <div className="flex gap-3 overflow-x-auto">
        {images.map((img, n) => (
          <button key={img.url} onClick={() => setI(n)} aria-label={`Show image ${n + 1}`} aria-current={n === i} className={`w-20 shrink-0 border bg-white ${n === i ? "border-ink" : "border-transparent"}`}>
            <img src={img.url} alt="" className="aspect-square w-full object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function Purchase({ variants }: { variants: V[] }) {
  const colours = [...new Map(variants.map((v) => [v.colour, v.hex])).entries()];
  const [colour, setColour] = useState(colours[0]?.[0]);
  const [id, setId] = useState("");
  const sizes = variants.filter((v) => v.colour === colour);
  const chosen = sizes.find((v) => v.id === id);
  const soldOut = variants.every((v) => v.available === 0);
  const pill = "min-h-11 min-w-12 border px-3 text-sm";
  return (
    <ActionForm action={addToCart} submit={soldOut ? "Sold out" : chosen ? "Add to bag" : "Select a size"} disabled={!chosen} className="flex flex-col gap-5">
      <fieldset><legend className="label mb-3">Colour: {colour}</legend>
        <div className="flex gap-3">{colours.map(([name, hex]) => <button type="button" key={name} aria-label={name} aria-pressed={name === colour} onClick={() => { setColour(name); setId(""); }} className={`size-11 rounded-full border-2 ${name === colour ? "border-ink" : "border-stone"}`} style={{ background: hex }} />)}</div>
      </fieldset>
      <fieldset><legend className="label mb-3">Size</legend>
        <div className="flex flex-wrap gap-2">{sizes.map((v) => <button type="button" key={v.id} disabled={!v.available} aria-pressed={v.id === id} onClick={() => setId(v.id)} className={`${pill} ${v.id === id ? "border-ink bg-ink text-ivory" : "border-silver"} disabled:cursor-not-allowed disabled:line-through disabled:opacity-40`}>{v.size}<span className="sr-only">{v.available ? "" : " sold out"}</span></button>)}</div>
      </fieldset>
      <p className="text-sm" aria-live="polite">{chosen ? `${chosen.available} available` : soldOut ? "SOLD OUT" : "Struck-through sizes are sold out."}</p>
      <label className="label flex items-center gap-4">Quantity<input name="quantity" type="number" min={1} max={Math.min(10, chosen?.available ?? 10)} defaultValue={1} className="field w-24" /></label>
      <input type="hidden" name="variantId" value={id} />
    </ActionForm>
  );
}
