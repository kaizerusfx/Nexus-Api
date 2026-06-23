"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

export default function VerifyEmailPage() {
  return <Suspense><VerifyEmailForm /></Suspense>;
}

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [siteName, setSiteName] = useState("api-proxy");
  const [code, setCode] = useState("");
  const [error, setError] = useState(searchParams.get("error") ?? "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = searchParams.get("token");
    if (token) window.location.href = `/api/auth/verify-email?token=${encodeURIComponent(token)}`;
  }, [searchParams]);
  useEffect(() => { fetch("/api/site").then(r => r.json()).then(data => setSiteName(data.siteName || "api-proxy")).catch(() => null); }, []);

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
    } finally { setBusy(false); }
  }

  async function resend() {
    if (!email) { setError("请输入邮箱"); return; }
    const res = await fetch("/api/auth/resend-verification", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Failed to send"); return; }
    setError("");
  }

  return (
    <section className="auth-page">
      <form className="auth-card" onSubmit={verify}>
        <div className="auth-kicker mono">{siteName} / verify email</div>
        <h1>Verify Email</h1>
        <p>Enter your registered email and the verification code. The link in the email can also activate your account.</p>
        <div className="field"><label>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div className="field"><label>Code</label><input className="mono" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} /></div>
        {error && <div className="auth-error">{error}</div>}
        <button className="btn primary auth-submit" disabled={busy}>{busy ? "Verifying…" : "Verify & Sign In"}</button>
        <div className="auth-switch"><button type="button" onClick={resend}>Resend Code</button><Link href="/login">Back to Login</Link></div>
      </form>
    </section>
  );
}
