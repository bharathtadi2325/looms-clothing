import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { disableDiscount, saveDiscount, saveSettings } from "@/actions/admin";
import { DEFAULTS, getSettings } from "@/lib/settings";

export default async function Store() {
  await requireAdmin();
  const [s, codes] = await Promise.all([getSettings(), db.discountCode.findMany()]);
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <form action={saveSettings} className="grid content-start gap-3">
        <p className="text-sm">Shipping amounts are in rupees. Use true or false for the payment switches. A free-shipping value of 0 turns it off.</p>
        {(Object.keys(DEFAULTS) as (keyof typeof DEFAULTS)[]).map((k) => <label key={k} className="label flex flex-col gap-1">{k.replace(/([A-Z])/g, " $1")}<textarea name={k} defaultValue={s[k]} rows={DEFAULTS[k].length > 40 ? 3 : 1} className="field normal-case tracking-normal" /></label>)}
        <button className="btn">Save</button>
      </form>
      <section className="grid content-start gap-3"><h2 className="label">Discount codes</h2>
        {codes.map((c) => <form key={c.id} action={disableDiscount} className="flex justify-between text-sm"><input type="hidden" name="id" value={c.id} /><span>{c.code} · {c.percent}% {c.active ? "" : "(off)"}</span>{c.active && <button className="link">Disable</button>}</form>)}
        <form action={saveDiscount} className="grid gap-2"><input name="code" required placeholder="Code" aria-label="Code" className="field" /><input name="percent" type="number" min={1} max={90} required placeholder="Percent off" aria-label="Percent off" className="field" /><input name="min" type="number" min={0} placeholder="Minimum subtotal (₹)" aria-label="Minimum subtotal" className="field" /><button className="btn">Save code</button></form>
      </section>
    </div>
  );
}
