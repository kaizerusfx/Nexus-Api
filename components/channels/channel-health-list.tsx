"use client";

import { useEffect, useState } from "react";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ListPagination } from "@/components/ui/list-pagination";
import { fmtRelativeTime } from "@/lib/utils";

type TestLog = { id: number; ts: number; ok: boolean; latencyMs: number };
type ChannelHealth = { id: string; name: string; type: "claude" | "openai"; status: "ok" | "warn" | "err"; p50Ms: number; testLogs: TestLog[] };
const pageSize = 12;

export function ChannelHealthList({ rows }: { rows: ChannelHealth[] }) {
  const [query, setQuery] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [query, providerFilter, statusFilter]);

  const filtered = rows.filter(row => {
    const q = query.trim().toLowerCase();
    return (!q || row.name.toLowerCase().includes(q)) && (providerFilter === "all" || row.type === providerFilter) && (statusFilter === "all" || row.status === statusFilter);
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <>
      <div className="list-toolbar">
        <Input tone="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search channel name" />
        <Select value={providerFilter} onChange={setProviderFilter} options={[{ value: "all", label: "All Providers" }, { value: "claude", label: "Claude" }, { value: "openai", label: "OpenAI" }]} />
        <Select value={statusFilter} onChange={setStatusFilter} options={[{ value: "all", label: "All Status" }, { value: "ok", label: "Healthy" }, { value: "warn", label: "Throttled" }, { value: "err", label: "Degraded" }]} />
        <span className="spacer" />
        <span className="mono dim">{filtered.length} channels</span>
      </div>
      <div className="channel-health-grid">
        {pageRows.length === 0 && <div className="empty">No matching channels</div>}
        {pageRows.map(c => {
          const latencyPct = Math.min(100, c.p50Ms / 30);
          const statusText = c.status === "ok" ? "Healthy" : c.status === "warn" ? "Throttled" : "Degraded";
          const recentTests = c.testLogs.slice(-36);
          const availability = c.testLogs.length > 0 ? (c.testLogs.filter(log => log.ok).length / c.testLogs.length) * 100 : null;
          const testSlots = Array.from({ length: 36 }, (_, i) => recentTests[i - (36 - recentTests.length)] ?? null);
          return (
            <div className={`channel-health-card ${c.status}`} key={c.id}>
              <div className="channel-health-head"><div><div className="name">{c.name}</div><span className={`type-pill ${c.type}`}>{c.type}</span></div><span className={`status-badge ${c.status}`}><span className="dot" />{statusText}</span></div>
              <div className="channel-health-metrics"><div><span className="label">P50</span><strong className="mono">{c.p50Ms}<small>ms</small></strong></div><div className={`availability-metric ${availability !== null && availability < 99 ? "warn" : ""} ${availability !== null && availability < 95 ? "err" : ""}`}><span className="label">Availability</span><strong className="mono availability-rate">{availability === null ? "—" : <>{availability.toFixed(1)}<small>%</small></>}</strong></div></div>
              <div className="channel-health-track"><i style={{ width: `${latencyPct}%` }} /></div>
              <div className={`channel-test-stripes ${recentTests.length === 0 ? "no-tests" : ""}`} title="Test records for this period">
                {testSlots.map((log, i) => log ? <span key={log.id} className={log.ok ? "ok" : "err"} data-tip={`${log.ok ? "Success" : "Failed"} · ${log.latencyMs}ms · ${fmtRelativeTime(log.ts)}`} aria-label={`${log.ok ? "Success" : "Failed"}, latency ${log.latencyMs}ms, ${fmtRelativeTime(log.ts)}`} /> : <span key={`empty-${i}`} className="empty-stripe" />)}
              </div>
            </div>
          );
        })}
      </div>
      <ListPagination page={safePage} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
    </>
  );
}
