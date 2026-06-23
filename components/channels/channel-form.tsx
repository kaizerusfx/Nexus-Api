"use client";

import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/toast";
import { Select } from "@/components/ui/select";

const PREDEFINED: Record<"claude" | "openai", string[]> = {
  claude: ["claude-opus-4-7", "claude-sonnet-4-5", "claude-haiku-4-5"],
  openai: ["gpt-5", "gpt-5-mini", "gpt-4.1", "gpt-4.1-mini"],
};

type Channel = {
  id: string;
  name: string;
  type: "claude" | "openai";
  baseUrl: string;
  weight: number;
  maxConcurrency: number;
  monitorIntervalSec: number;
  testModel: string;
  models: string[];
  status: "ok" | "warn" | "err";
  p50Ms: number;
  errRate: number;
  enabled: boolean;
};

export function ChannelForm({
  trigger,             // "add" 时不传 / 传 "add"；"edit" 时传整个 channel
  onSaved,
}: {
  trigger?: "add" | { kind: "edit"; channel: Channel } | null;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"claude" | "openai">("claude");
  const [baseUrl, setBaseUrl] = useState("");
  const [weight, setWeight] = useState("1");
  const [maxConcurrency, setMaxConcurrency] = useState("0");
  const [monitorIntervalSec, setMonitorIntervalSec] = useState("0");
  const [testModel, setTestModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [customModel, setCustomModel] = useState("");
  const [fetchingModels, setFetchingModels] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  // 由父组件通过 trigger 打开
  useEffect(() => {
    if (!trigger) return;
    if (trigger === "add") {
      setEditingId(null);
      setName(""); setType("claude"); setBaseUrl(""); setWeight("1"); setMaxConcurrency("0"); setMonitorIntervalSec("0");
      setApiKey(""); setModels([]); setCustomModel(""); setTestModel("");
      setOpen(true);
    } else if (trigger.kind === "edit") {
      const c = trigger.channel;
      setEditingId(c.id);
      setName(c.name);
      setType(c.type);
      setBaseUrl(c.baseUrl);
      setWeight(String(c.weight));
      setMaxConcurrency(String(c.maxConcurrency ?? 0));
      setMonitorIntervalSec(String(c.monitorIntervalSec ?? 0));
      setTestModel(c.testModel ?? "");
      setApiKey("");            // 不回显密钥，留空保持原值
      setModels(c.models);
      setCustomModel("");
      setOpen(true);
    }
  }, [trigger]);

  useEffect(() => {
    if (!open) return;
    firstFieldRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() { setOpen(false); }

  function addCustomModel() {
    const m = customModel.trim();
    if (!m || models.includes(m)) return;
    setModels(prev => [...prev, m]);
    setCustomModel("");
  }

  async function submit() {
    if (!name.trim()) { toast("Please enter a name"); return; }
    if (!baseUrl.trim()) { toast("Please enter a base URL"); return; }
    setBusy(true);
    try {
      const isEdit = !!editingId;
      const payload: Record<string, unknown> = {
        name, type, baseUrl,
        weight: Number(weight) || 1,
        maxConcurrency: Math.max(0, Number(maxConcurrency) || 0),
        monitorIntervalSec: Math.max(0, Number(monitorIntervalSec) || 0),
        testModel,
        models,
      };
      if (apiKey) payload.apiKey = apiKey; // 仅当用户输入了新密钥

      const r = await fetch(
        isEdit ? `/api/channels/${editingId}` : "/api/channels",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await r.json();
      if (!r.ok) { toast(data.error || "Save failed"); return; }
      toast(isEdit ? `Updated ${name}` : "Channel saved. Added to health check queue.");
      onSaved();
      close();
    } finally {
      setBusy(false);
    }
  }

  async function fetchModels() {
    if (!baseUrl.trim()) { toast("Please enter a base URL"); return; }
    if (!editingId && !apiKey.trim()) { toast("Please enter an API key"); return; }
    setFetchingModels(true);
    try {
      const r = await fetch("/api/channels/models", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: editingId, type, baseUrl, apiKey }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { toast(data.error || "Fetch failed"); return; }
      setModels(data.models ?? []);
      toast(`Fetched ${data.models?.length ?? 0} models`);
    } finally {
      setFetchingModels(false);
    }
  }

  const isEdit = !!editingId;

  return (
    <>
      {open && (
        <div className="modal-backdrop" onClick={close}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h2>{isEdit ? "Edit Channel" : "Add Channel"}</h2>
              <button className="modal-close" onClick={close} aria-label="Close">×</button>
            </div>
            <div className="modal-body">
              <div className="field">
                <label>名称</label>
                <input
                  ref={firstFieldRef}
                  type="text"
                  placeholder="e.g. Anthropic Direct"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>
              <div className="field-row">
                <div className="field">
                  <label>服务商</label>
                  <Select
                    className="fill-select"
                    value={type}
                    onChange={v => setType(v as "claude" | "openai")}
                    options={[
                      { value: "claude", label: "claude" },
                      { value: "openai", label: "openai" },
                    ]}
                  />
                </div>
                <div className="field" style={{ maxWidth: 110 }}>
                  <label>权重</label>
                  <input
                    type="text"
                    className="mono"
                    placeholder="1"
                    value={weight}
                    onChange={e => setWeight(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
                <div className="field" style={{ maxWidth: 130 }}>
                  <label>最大并发</label>
                  <input
                    type="text"
                    className="mono"
                    placeholder="0 = unlimited"
                    value={maxConcurrency}
                    onChange={e => setMaxConcurrency(e.target.value.replace(/\D/g, ""))}
                  />
                  <div className="hint">0 means unlimited.</div>
                </div>
              </div>
              <div className="field-row">
                <div className="field" style={{ maxWidth: 170 }}>
                  <label>定时监控间隔</label>
                  <input
                    type="text"
                    className="mono"
                    placeholder="0 = off"
                    value={monitorIntervalSec}
                    onChange={e => setMonitorIntervalSec(e.target.value.replace(/\D/g, ""))}
                  />
                  <div className="hint">In seconds. e.g. 15 = test every 15s. 0 = off.</div>
                </div>
                <div className="field">
                  <label>测试模型</label>
                  <Select
                    className="fill-select"
                    value={testModel || "__auto"}
                    onChange={v => setTestModel(v === "__auto" ? "" : v)}
                    options={[
                      { value: "__auto", label: "Auto (first model)" },
                      ...models.filter(m => m !== "*").map(m => ({ value: m, label: m })),
                    ]}
                  />
                  <div className="hint">Used for health checks. Sends a minimal model request.</div>
                </div>
              </div>
              <div className="field">
                <label>基础地址</label>
                <input
                  type="text"
                  className="mono"
                  placeholder="https://api.anthropic.com"
                  value={baseUrl}
                  onChange={e => setBaseUrl(e.target.value)}
                />
              </div>
              <div className="field">
                <label>API 密钥</label>
                <input
                  type="text"
                  className="mono"
                  placeholder={isEdit ? "Leave empty to keep current" : "sk-…"}
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                />
                {isEdit && <div className="hint">For security, existing key is not shown when editing.</div>}
              </div>
              <ModelMultiSelect
                value={models}
                onChange={setModels}
                predefined={PREDEFINED[type]}
                customModel={customModel}
                onCustomModelChange={setCustomModel}
                onAddCustom={addCustomModel}
                onFetchModels={fetchModels}
                fetchingModels={fetchingModels}
              />
            </div>
            <div className="modal-foot">
              <button className="btn ghost" onClick={close}>Cancel</button>
              <button className="btn primary" onClick={submit} disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ModelMultiSelect({
  value, onChange, predefined,
  customModel, onCustomModelChange, onAddCustom,
  onFetchModels, fetchingModels,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  predefined: string[];
  customModel: string;
  onCustomModelChange: (s: string) => void;
  onAddCustom: () => void;
  onFetchModels: () => void;
  fetchingModels: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const q = customModel.trim().toLowerCase();
  const filtered = predefined.filter(m => {
    if (value.includes(m)) return false;
    if (!q) return true;
    return m.toLowerCase().includes(q);
  });

  useEffect(() => {
    if (!open) return;
    setHighlight(0);
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open]);

  function pick(m: string) {
    onChange([...value, m]);
    onCustomModelChange("");
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (open && filtered[highlight]) pick(filtered[highlight]);
      else if (customModel.trim()) onAddCustom();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHighlight(h => Math.min(filtered.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight(h => Math.max(0, h - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showEmpty = open && filtered.length === 0;
  const canAdd = !!customModel.trim();

  return (
    <fieldset className="model-picker">
      <legend>
        Models <span className="dim mono" style={{ fontSize: 10, fontWeight: 400 }}>{value.length} selected</span>
      </legend>

      <div className="model-tools">
        <button type="button" className="btn sm ghost" onClick={onFetchModels} disabled={fetchingModels}>
          {fetchingModels ? "Fetching…" : "Fetch from Upstream"}
        </button>
      </div>

      <div className="model-add-row" ref={wrapRef}>
        <div className={`combo ${open ? "open" : ""}`}>
          <input
            type="text"
            className="mono"
            placeholder="Select preset or type custom + Enter"
            value={customModel}
            onChange={e => { onCustomModelChange(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
          />
          <button
            type="button"
            className="combo-toggle"
            onClick={() => setOpen(o => !o)}
            aria-label="Show presets"
          />
          {open && (
            <div className="combo-menu">
              {showEmpty ? (
                <div className="combo-empty mono">No matches. Press Enter to add custom.</div>
              ) : (
                filtered.map((m, i) => (
                  <div
                    key={m}
                    className={`combo-item mono ${i === highlight ? "active" : ""}`}
                    onMouseEnter={() => setHighlight(i)}
                    onMouseDown={e => { e.preventDefault(); pick(m); }}
                  >
                    <span>{m}</span>
                    <span className="dim">Preset</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn sm"
          onClick={() => { if (canAdd) { onAddCustom(); setOpen(false); } }}
          disabled={!canAdd}
        >+ Add</button>
      </div>

      {value.length > 0 && (
        <div className="model-custom-list">
          {value.map(m => (
            <span key={m} className="chip-removable">
              <span className="mono">{m}</span>
              <button
                type="button"
                aria-label="移除"
                onClick={() => onChange(value.filter(x => x !== m))}
              >×</button>
            </span>
          ))}
        </div>
      )}
    </fieldset>
  );
}
