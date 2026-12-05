"use client";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useState } from "react";

// Google Analytics loads only after the visitor accepts.
export function Analytics({ id }: { id: string }) {
  const [choice, setChoice] = useState<string | null>("unknown");
  useEffect(() => { try { setChoice(localStorage.getItem("ga-consent")); } catch { setChoice(null); } }, []);
  const path = usePathname();
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    // Order and password-reset addresses carry secrets, so they are never reported.
    if (!loaded || path.startsWith("/order") || path.startsWith("/reset-password")) return;
    (window as unknown as { gtag: (...a: unknown[]) => void }).gtag("event", "page_view", { page_location: location.origin + path });
  }, [loaded, path]);
  const decide = (v: string) => { try { localStorage.setItem("ga-consent", v); } catch {} setChoice(v); };
  if (choice === "yes")
    return (<>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`} />
      <Script id="ga" onReady={() => setLoaded(true)}>{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(id)},{send_page_view:false,page_location:location.origin});`}</Script>
    </>);
  if (choice !== null) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex flex-wrap items-center justify-center gap-3 border-t border-ink bg-ivory p-4 text-sm">
      <span>We use analytics cookies to understand how the store is used.</span>
      <button className="btn" onClick={() => decide("yes")}>Accept</button>
      <button className="btn-line" onClick={() => decide("no")}>Decline</button>
    </div>
  );
}
