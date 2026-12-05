import { headers } from "next/headers";

// In-memory: correct for a single Fly machine. Move to a shared store before running several.
const hits = new Map<string, { n: number; reset: number }>();

export async function rateLimit(name: string, max = 5, windowMs = 60_000) {
  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("fly-client-ip") ?? "local";
  const key = `${name}:${ip}`;
  const now = Date.now();
  if (hits.size > 10_000) hits.clear();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
  else if (++entry.n > max) throw new Error("Too many attempts. Please wait a minute.");
}
