"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Select } from "@/components/ui/select";

type Key = {
  id: string;
  name: string;
  userId: string;
  prefix: string;
  channelScope: "all" | "claude" | "openai";
  status: "active" | "disabled";
  quota: number;
  used: number;
  createdAt: number;
  lastUsedAt: number | null;
};

type User = { id: string; username: string; displayName: string };

export function KeyForm({ onCreated, allowUserSelect = false }: { onCreated: (k: Key & { fullKey: string }) => void; allowUserSelect?: boolean }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [quota, setQuota] = useState("");
  const [channelScope, setChannelScope] = useState("all");
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!allowUserSelect) return;
    fetch("/api/users").then(r => r.ok ? r.json() : []).then(setUsers).catch(() => null);
  }, [allowUserSelect]);

  async function submit() {
    if (!name.trim()) { toast("Please enter a name"); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          quota: quota ? Number(quota) : 0,
          channelScope,
          userId: allowUserSelect ? userId : undefined,
        }),
      });
      const data = await r.json();
      if (!r.ok) { toast(data.error || "Generation failed"); return; }
      toast(`Generated ${data.prefix}…`);
      onCreated(data);
      setName("");
      setQuota("");
      setChannelScope("all");
      setUserId("");
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-actions">
        <button className="btn primary" onClick={() => setOpen(o => !o)}>
          + New Key <span className="mono kbd">N</span>
        </button>
      </div>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Create API Key</h2>
              <button className="modal-close" onClick={() => setOpen(false)} aria-label="Close">×</button>
            </div>
            <div className="modal-body">
              <div className="field">
                <label>名称</label>
                <input
                  type="text"
                  placeholder="e.g. Mobile Production"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoFocus
                />
                <div className="hint">Only visible to team members.</div>
              </div>
              {allowUserSelect && (
                <div className="field-row">
                  <div className="field">
                    <label>归属用户</label>
                    <Select
                      className="fill-select"
                      value={userId || "__none"}
                      onChange={v => setUserId(v === "__none" ? "" : v)}
                      options={[{ value: "__none", label: "Default (current admin)" }, ...users.map(u => ({ value: u.id, label: `${u.displayName} (${u.username})` }))]}
                    />
                  </div>
                </div>
              )}
              <div className="field-row">
                <div className="field">
                  <label>配额 (Token/天)</label>
                  <input
                    type="text"
                    className="mono"
                    placeholder="No limit"
                    value={quota}
                    onChange={e => setQuota(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
                <div className="field">
                  <label>允许的渠道</label>
                  <Select
                    value={channelScope}
                    onChange={setChannelScope}
                    options={[
                      { value: "all",    label: "All" },
                      { value: "claude", label: "Claude" },
                      { value: "openai", label: "OpenAI" },
                    ]}
                  />
                </div>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn primary" onClick={submit} disabled={busy}>
                {busy ? "Generating…" : "Generate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
