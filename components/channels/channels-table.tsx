"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ListPagination } from "@/components/ui/list-pagination";
import { useSortableRows } from "@/components/ui/sortable-table";
import { formatShanghaiDateTime } from "@/lib/time";
import { ChannelForm } from "./channel-form";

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

type EditTarget = "add" | { kind: "edit"; channel: Channel } | null;
type TestLog = { id: number; channelId: string; ts: number; ok: boolean; latencyMs: number; errorMsg: string | null };
const pageSize = 20;

export function ChannelsTable() {
  const toast = useToast();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [target, setTarget] = useState<EditTarget>(null);
  const [deleteTarget, setDeleteTarget] = useState<Channel | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Channel | null>(null);
  const [historyRows, setHistoryRows] = useState<TestLog[]>([]);
  const [testing, setTesting] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [enabledFilter, setEnabledFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const { sortedRows, sortHeader, sort } = useSortableRows(channels, {
    name: row => row.name,
    type: row => row.type,
    baseUrl: row => row.baseUrl,
    models: row => row.models.join(","),
    weight: row => row.weight,
    maxConcurrency: row => row.maxConcurrency,
    monitorIntervalSec: row => row.monitorIntervalSec,
    testModel: row => row.testModel,
    status: row => row.status,
    enabled: row => row.enabled,
  }, "weight", "desc");

  async function load() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), query, type: typeFilter, status: statusFilter, enabled: enabledFilter });
    params.set("sort", sort.key);
    params.set("sortDir", sort.dir);
    try {
      const r = await fetch(`/api/channels?${params}`);
      if (r.ok) {
        const data = await r.json();
        setChannels(data.rows ?? []);
        setTotal(data.total ?? 0);
      }
    } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [page, query, typeFilter, statusFilter, enabledFilter, sort.key, sort.dir]);
  useEffect(() => { setPage(1); }, [query, typeFilter, statusFilter, enabledFilter, sort.key, sort.dir]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  async function testAll() {
    if (testing) return;
    setTesting(true);
    const t0 = Date.now();
    try {
      const r = await fetch("/api/channels/test-all", { method: "POST" });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { toast(data.error || "Test failed"); return; }
      const { tested, summary } = data;
      const ms = Date.now() - t0;
      if (tested === 0) {
        toast("No enabled channels to test");
      } else {
        toast(`Tested ${tested} · ${summary.reached} reachable / ${summary.failed} failed · avg ${summary.avgLatencyMs}ms · took ${ms}ms`);
      }
      load();
    } finally {
      setTesting(false);
    }
  }

  async function doDelete(c: Channel) {
    const r = await fetch(`/api/channels/${c.id}`, { method: "DELETE" });
    if (r.ok) {
      toast(`Deleted channel ${c.name}`);
      setDeleteTarget(null);
      load();
    } else {
      const e = await r.json().catch(() => ({}));
      toast(e.error || "Delete failed");
    }
  }

  async function test(c: Channel) {
    const r = await fetch(`/api/channels/${c.id}/test`, { method: "POST" });
    const data = await r.json().catch(() => ({}));
    if (data.reachable) {
      toast(`Test request sent to ${c.name} · ${data.latencyMs}ms`);
    } else {
      toast(`${c.name} · ${data.error || "Failed"}`);
    }
  }

  async function openHistory(c: Channel) {
    setHistoryTarget(c);
    const r = await fetch(`/api/channels/${c.id}/test-logs?limit=50`);
    if (r.ok) setHistoryRows(await r.json());
  }

  async function toggle(c: Channel) {
    const r = await fetch(`/api/channels/${c.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled: !c.enabled }),
    });
    if (r.ok) {
      toast(c.enabled ? `Disabled ${c.name}` : `Enabled ${c.name}`);
      load();
    }
  }

  return (
    <>
      <div className="page-actions">
        <button className="btn" onClick={testAll} disabled={testing}>
          {testing ? "Testing…" : "Test All"}
        </button>
        <button className="btn primary" onClick={() => setTarget("add")}>
          + Add Channel <span className="mono kbd">N</span>
        </button>
      </div>
      <div className="list-toolbar">
        <Input tone="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name / URL / model" />
        <Select value={typeFilter} onChange={setTypeFilter} options={[{ value: "all", label: "All Providers" }, { value: "claude", label: "Claude" }, { value: "openai", label: "OpenAI" }]} />
        <Select value={statusFilter} onChange={setStatusFilter} options={[{ value: "all", label: "All Status" }, { value: "ok", label: "正常" }, { value: "warn", label: "限流" }, { value: "err", label: "降级" }]} />
        <Select value={enabledFilter} onChange={setEnabledFilter} options={[{ value: "all", label: "All Enabled" }, { value: "enabled", label: "已启用" }, { value: "disabled", label: "已停用" }]} />
        <span className="spacer" />
        <span className="mono dim">{loading ? <span className="loading-spinner" aria-label="加载中" /> : `${total} channels`}</span>
      </div>

      <ChannelForm trigger={target} onSaved={() => { setTarget(null); load(); }} />

      {deleteTarget && (
        <div className="modal-backdrop" onClick={() => setDeleteTarget(null)}>
          <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Delete Channel</h2>
              <button className="modal-close" onClick={() => setDeleteTarget(null)} aria-label="Close">×</button>
            </div>
            <div className="modal-body">
              <p className="confirm-text">Delete channel <span className="mono">{deleteTarget.name}</span>?</p>
              <p className="confirm-sub">The channel will no longer route requests or participate in health checks.</p>
            </div>
            <div className="modal-foot">
              <button className="btn ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="btn danger" onClick={() => doDelete(deleteTarget)}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {historyTarget && (
        <div className="modal-backdrop" onClick={() => setHistoryTarget(null)}>
          <div className="modal channel-history-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Test History · {historyTarget.name}</h2>
              <button className="modal-close" onClick={() => setHistoryTarget(null)} aria-label="Close">×</button>
            </div>
            <div className="modal-body">
              {historyRows.length === 0 && <div className="empty">No test records</div>}
              {historyRows.length > 0 && (
                <div className="channel-history-list mono">
                  {historyRows.map(row => (
                    <div className="channel-history-row" key={row.id}>
                      <span>{formatShanghaiDateTime(row.ts)}</span>
                      <span className={row.ok ? "ok" : "err"}>{row.ok ? "Success" : "Failed"}</span>
                      <span>{row.latencyMs || "—"}ms</span>
                      <span title={row.errorMsg ?? ""}>{row.errorMsg ? row.errorMsg.slice(0, 80) : "—"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-foot">
              <button className="btn" onClick={() => setHistoryTarget(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {sortHeader("name", "Name")}
            {sortHeader("type", "Provider")}
            {sortHeader("baseUrl", "Base URL", "channel-base-col")}
            {sortHeader("models", "Models", "channel-models-col")}
            {sortHeader("weight", "Weight")}
            {sortHeader("maxConcurrency", "Concurrency")}
            {sortHeader("monitorIntervalSec", "Monitor")}
            {sortHeader("testModel", "Test Model", "channel-test-model-col")}
            {sortHeader("status", "Status")}
            {sortHeader("enabled", "Enabled")}
            <th className="right channel-actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading && <tr><td colSpan={11} className="empty"><span className="loading-spinner" aria-label="加载中" /></td></tr>}
          {!loading && channels.length === 0 && (
            <tr><td colSpan={11} className="empty">No channels</td></tr>
          )}
          {sortedRows.map(c => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td><span className={`type-pill ${c.type}`}>{c.type}</span></td>
                <td className="mono dim channel-base-cell">{c.baseUrl}</td>
                <td>
                  <div className="models">
                    {c.models.slice(0, 2).map(m => <span className="model" key={m}>{m}</span>)}
                    {c.models.length > 2 && <span className="model dim">+{c.models.length - 2}</span>}
                    {!c.models.length && <span className="dim mono" style={{ fontSize: 11 }}>Not configured</span>}
                  </div>
                </td>
                <td className="mono">{c.weight}</td>
                <td className="mono">{c.maxConcurrency > 0 ? c.maxConcurrency : "Unlimited"}</td>
                <td className="mono">{c.monitorIntervalSec > 0 ? `${c.monitorIntervalSec}s` : "Off"}</td>
                <td className="mono dim channel-test-model-cell">{c.testModel || "Auto"}</td>
                <td>
                  {c.status === "ok"
                    ? <span className="status ok"><span className="dot ok" /><span className="label">Healthy</span></span>
                    : c.status === "warn"
                    ? <span className="status warn"><span className="dot warn" /><span className="label">Throttled</span></span>
                    : <span className="status err"><span className="dot err" /><span className="label">Degraded</span></span>}
                </td>
                <td className="nowrap">
                  <span
                    className={`toggle-label ${c.enabled ? "on" : "off"}`}
                    onClick={() => toggle(c)}
                    title={c.enabled ? "Click to disable" : "Click to enable"}
                  >
                    <span className="dot" />
                    {c.enabled ? "Enabled" : "Disabled"}
                  </span>
                </td>
                <td className="right nowrap">
                  <button className="btn sm ghost" onClick={() => test(c)}>Test</button>
                  <button className="btn sm ghost" onClick={() => openHistory(c)}>History</button>
                  <button className="btn sm ghost" onClick={() => setTarget({ kind: "edit", channel: c })}>Edit</button>
                  <button className="btn sm ghost danger" onClick={() => setDeleteTarget(c)}>Delete</button>
                </td>
              </tr>
          ))}
        </tbody>
      </table>
      </div>
      <ListPagination page={safePage} pageSize={pageSize} total={total} onPageChange={setPage} />
    </>
  );
}
