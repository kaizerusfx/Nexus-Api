"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [siteName, setSiteName] = useState("api-proxy");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetch("/api/site").then(r => r.json()).then(data => setSiteName(data.siteName || "api-proxy")).catch(() => null); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Failed to send"); return; }
      setMessage("If that email exists, a reset link has been sent.");
    } finally { setBusy(false); }
  }

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-kicker mono">{siteName} / password recovery</div>
        <h1>Reset Password</h1>
        <p>Enter your registered email to receive a verification code and reset link.</p>
        <div className="field"><label>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoFocus /></div>
        {message && <div className="auth-debug">{message}</div>}
        {error && <div className="auth-error">{error}</div>}
        <button className="btn primary auth-submit" disabled={busy}>{busy ? "Sending…" : "Send Reset Email"}</button>
        <div className="auth-switch"><Link href="/reset-password">Have a code? Reset Password</Link><Link href="/login">Back to Login</Link></div>
      </form>
    </section>
  );
}
