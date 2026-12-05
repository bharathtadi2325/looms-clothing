import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "About LOOMS" };

export default async function About() {
  const s = await getSettings();
  const parts = [["Design philosophy", s.aboutDesign], ["Clothing identity", s.aboutClothing], ["Limited editions", s.aboutLimited], ["Quality and craftsmanship", s.aboutQuality]];
  return (
    <div className="wrap py-16">
      <Logo variant="mark" className="w-20" />
      <h1 className="display mt-10 max-w-4xl text-6xl md:text-8xl">Beyond the ordinary.</h1>
      <p className="prose-box mt-8 text-lg">{s.aboutIntro}</p>
      <img src={s.heroImage} alt="LOOMS campaign" className="mt-16 w-full bg-white object-contain" />
      {parts.map(([t, body]) => <Reveal key={t} className="mt-16 grid gap-4 border-t border-stone pt-8 md:grid-cols-2"><h2 className="display text-4xl">{t}</h2><p className="prose-box">{body}</p></Reveal>)}
    </div>
  );
}
