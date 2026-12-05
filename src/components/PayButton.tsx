"use client";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useState } from "react";

type Props = { keyId: string; providerOrderId: string; amount: number; name: string; email: string; phone: string };
declare global { interface Window { Razorpay?: new (o: object) => { open(): void; on(e: string, f: () => void): void } } }

export function PayButton(p: Props) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  function pay() {
    const rz = new window.Razorpay!({
      key: p.keyId, order_id: p.providerOrderId, amount: p.amount, currency: "INR", name: "LOOMS",
      prefill: { name: p.name, email: p.email, contact: p.phone },
      handler: async (r: object) => {
        const res = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r) });
        setMessage(res.ok ? "Payment verified." : "We are checking your payment. Refresh shortly before trying again.");
        router.refresh();
      },
    });
    rz.on("payment.failed", () => setMessage("Payment failed. You can try again while your items are reserved."));
    rz.open();
  }
  return (<>
    <Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)} />
    <button className="btn" onClick={pay} disabled={!ready}>Pay now</button>
    <p aria-live="polite" className="text-sm">{message}</p>
  </>);
}
