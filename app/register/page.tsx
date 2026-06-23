"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [siteName, setSiteName] = useState("api-proxy");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"form" | "verify">("form");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetch("/api/site").then(r => r.json()).then(data => setSiteName(data.siteName || "api-proxy")).catch(() => null); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, displayName, email, password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Registration failed"); return; }
      if (data.needsVerification === false) {
        router.push("/dashboard");
        router.refresh();
        return;
      }
      setStep("verify");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-email", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, code }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Verification failed"); return; }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (step === "verify") {
    return (
      <section className="auth-page">
        <form className="auth-card" onSubmit={verify}>
          <div className="auth-kicker mono">{siteName} / verify email</div>
          <h1>Verify Email</h1>
          <p>A verification code has been sent to {email}. Enter the 6-digit code or click the link in the email.</p>
          <div className="field"><label>Verification Code</label><input className="mono" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} autoFocus /></div>
          {error && <div className="auth-error">{error}</div>}
          <button className="btn primary auth-submit" disabled={busy}>{busy ? "Verifying…" : "Verify & Sign In"}</button>
          <div className="auth-switch"><button type="button" onClick={() => setStep("form")}>Back to Form</button></div>
        </form>
      </section>
    );
  }

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-kicker mono">{siteName} / create account</div>
        <h1>Create {siteName} Account</h1>
        <p>Welcome! Create an account to get started.</p>
        <div className="field"><label>Username</label><input value={username} onChange={e => setUsername(e.target.value)} autoFocus /></div>
        <div className="field"><label>Display Name</label><input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Defaults to username" /></div>
        <div className="field"><label>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" /></div>
        <div className="field"><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></div>
        {error && <div className="auth-error">{error}</div>}
        <button className="btn primary auth-submit" disabled={busy}>{busy ? "Registering…" : "Register & Sign In"}</button>
        <div className="auth-switch">Already have an account? <Link href="/login">Sign In</Link></div>
      </form>
    </section>
  );
}
