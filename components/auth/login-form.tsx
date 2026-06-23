"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [siteName, setSiteName] = useState("api-proxy");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetch("/api/site").then(r => r.json()).then(data => setSiteName(data.siteName || "api-proxy")).catch(() => null); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ account, password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Login failed"); return; }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-kicker mono">{siteName} / sign in</div>
        <h1>Sign In to {siteName}</h1>
        <p>Welcome back. Sign in to manage your account and services.</p>
        <div className="field"><label>Username or Email</label><input value={account} onChange={e => setAccount(e.target.value)} autoFocus /></div>
        <div className="field"><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} /></div>
        {error && <div className="auth-error">{error}</div>}
        <button className="btn primary auth-submit" disabled={busy}>{busy ? "Signing in…" : "Sign In"}</button>
        <div className="auth-switch"><Link href="/forgot-password">Forgot Password</Link><span>No account?</span><Link href="/register">Sign Up</Link></div>
      </form>
    </section>
  );
}
