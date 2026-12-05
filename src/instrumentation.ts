// Releases expired stock holds every minute, so an abandoned checkout cannot leave a piece looking sold out.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { releaseExpired } = await import("./lib/orders");
  setInterval(() => releaseExpired().catch((e) => console.error("release failed", e)), 60_000).unref();
}
