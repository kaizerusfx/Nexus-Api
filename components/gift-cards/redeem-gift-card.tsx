"use client";

import { useState } from "react";
import { useToast } from "@/components/toast";

export function RedeemGiftCard({ embedded = false }: { embedded?: boolean }) {
  const toast = useToast();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ amountUsd: number; quotaUsd: number } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/gift-cards/redeem", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { toast(data.error || "Redemption failed"); return; }
      setResult({ amountUsd: data.amountUsd, quotaUsd: data.quotaUsd });
      setCode("");
      toast(`Added $${Number(data.amountUsd).toFixed(2)} to your balance`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={`${embedded ? "" : "section "}gift-card-redeem`} onSubmit={submit}>
      {!embedded && <h2>Redeem Gift Card</h2>}
      {!embedded && <p className="dim">Enter the gift card code. Upon successful redemption, the amount will be added to your account.</p>}
      <div className="field"><label>Gift Card Code</label><input className="mono" value={code} onChange={e => setCode(e.target.value)} placeholder="GC-XXXX-XXXX-XXXX-XXXX" autoFocus /></div>
      <button className="btn primary" disabled={busy}>{busy ? "Redeeming…" : "Redeem Gift Card"}</button>
      {result && <div className="gift-card-success mono">Added ${result.amountUsd.toFixed(2)}. Balance: ${result.quotaUsd.toFixed(2)}</div>}
    </form>
  );
}
