"use client";
import { startTransition, useActionState } from "react";
import type { State } from "@/actions/shop";

export function ActionForm({ action, children, className, submit, disabled }: {
  action: (s: State, f: FormData) => Promise<State>; children: React.ReactNode; className?: string; submit: string; disabled?: boolean;
}) {
  const [state, run, pending] = useActionState(action, {});
  return (
    // onSubmit instead of action= keeps what the customer typed if there is an error.
    <form className={className} onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => run(data)); }}>
      {children}
      <button className="btn w-full" disabled={pending || disabled}>{pending ? "Please wait…" : submit}</button>
      <p aria-live="polite" className={`min-h-5 text-sm ${state.error ? "text-red-800" : ""}`}>{state.error ?? state.ok}</p>
    </form>
  );
}
