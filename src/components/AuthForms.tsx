"use client";
import { createAuthClient } from "better-auth/react";
import { useState } from "react";

const client = createAuthClient();

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password"));
    setBusy(true); setMsg("");
    if (mode === "forgot") {
      await client.requestPasswordReset({ email, redirectTo: "/reset-password" });
      setMsg("If that account exists, a reset link has been sent.");
    } else {
      const r = mode === "login" ? await client.signIn.email({ email, password }) : await client.signUp.email({ email, password, name: String(f.get("name")) });
      if (r.error) setMsg(r.error.message ?? "That didn't work.");
      else { window.location.assign("/account"); return; }
    }
    setBusy(false);
  }
  const title = { login: "Sign in", register: "Create account", forgot: "Reset password" }[mode];
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h1 className="display mb-4 text-5xl">{title}</h1>
      {mode === "register" && <input name="name" required placeholder="Name" aria-label="Name" autoComplete="name" className="field" />}
      <input name="email" type="email" required placeholder="Email" aria-label="Email" autoComplete="email" className="field" />
      {mode !== "forgot" && <input name="password" type="password" required minLength={mode === "register" ? 10 : 1} placeholder="Password" aria-label="Password" autoComplete={mode === "login" ? "current-password" : "new-password"} className="field" />}
      <button className="btn" disabled={busy}>{title}</button>
      <p aria-live="polite" className="text-sm">{msg}</p>
      <div className="flex flex-wrap gap-5 text-sm">{(["login", "register", "forgot"] as const).filter((m) => m !== mode).map((m) => <button type="button" key={m} className="link" onClick={() => { setMode(m); setMsg(""); }}>{{ login: "Sign in", register: "Create account", forgot: "Forgot password?" }[m]}</button>)}</div>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [msg, setMsg] = useState("");
  return (
    <form className="flex flex-col gap-3" onSubmit={async (e) => {
      e.preventDefault();
      const r = await client.resetPassword({ token, newPassword: String(new FormData(e.currentTarget).get("password")) });
      setMsg(r.error ? r.error.message ?? "Link expired." : "Password changed. You can sign in now.");
    }}>
      <h1 className="display text-4xl">New password</h1>
      <input name="password" type="password" minLength={10} required aria-label="New password" autoComplete="new-password" className="field" />
      <button className="btn">Save password</button><p aria-live="polite">{msg}</p>
    </form>
  );
}

export function SignOut() {
  return <button className="btn-line" onClick={async () => { await client.signOut(); window.location.assign("/"); }}>Sign out</button>;
}

export function ProfileForm({ name }: { name: string }) {
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-col gap-6">
      <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await client.updateUser({ name: String(new FormData(e.currentTarget).get("name")) }); setMsg(r.error ? "Could not save." : "Name saved."); }}>
        <input name="name" required defaultValue={name} aria-label="Name" className="field" /><button className="btn-line">Save</button>
      </form>
      <form className="flex flex-col gap-2" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const r = await client.changePassword({ currentPassword: String(f.get("current")), newPassword: String(f.get("next")), revokeOtherSessions: true }); setMsg(r.error ? r.error.message ?? "Could not change." : "Password changed."); }}>
        <input name="current" type="password" required placeholder="Current password" aria-label="Current password" className="field" />
        <input name="next" type="password" required minLength={10} placeholder="New password" aria-label="New password" className="field" />
        <button className="btn-line">Change password</button>
      </form>
      <p aria-live="polite" className="text-sm">{msg}</p>
    </div>
  );
}
