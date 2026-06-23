"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ListPagination } from "@/components/ui/list-pagination";
import { useSortableRows } from "@/components/ui/sortable-table";
import { useToast } from "@/components/toast";
import { formatShanghaiDate } from "@/lib/time";

type Role = "super_admin" | "admin" | "user";
type User = { id: string; username: string; displayName: string; email: string; role: Role; status: "pending" | "active" | "disabled"; createdAt: number; updatedAt: number; quotaUsd: number; usedUsd: number };
type UserQuota = { quotaUsd: number; usedUsd: number; rateLimitRpm: number; rateLimitTpm: number; maxConcurrency: number };

const roleOptions = [
  { value: "super_admin", label: "Super Admin" },
  { value: "admin", label: "Admin" },
  { value: "user", label: "User" },
];

const pageSize = 20;

function fmtUsd(value: number) {
  return `$${value.toFixed(4)}`;
}

function userBalance(row: User) {
  return Math.max(0, row.quotaUsd - row.usedUsd);
}

export function UsersTable() {
  const toast = useToast();
  const router = useRouter();
  const [rows, setRows] = useState<User[]>([]);
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("user");
  const [quotaTarget, setQuotaTarget] = useState<User | null>(null);
  const [quota, setQuota] = useState<UserQuota | null>(null);
  const [quotaDeltaMode, setQuotaDeltaMode] = useState("increase");
  const [quotaDelta, setQuotaDelta] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const { sortedRows, sortHeader, sort } = useSortableRows(rows, {
    username: row => row.username,
    displayName: row => row.displayName,
    email: row => row.email,
    balance: row => userBalance(row),
    role: row => row.role,
    status: row => row.status,
    createdAt: row => row.createdAt,
  }, "username");

  useEffect(() => { load(); }, [page, query, roleFilter, statusFilter, sort.key, sort.dir]);
  useEffect(() => { setPage(1); }, [query, roleFilter, statusFilter, sort.key, sort.dir]);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), query, role: roleFilter, status: statusFilter });
    params.set("sort", sort.key);
    params.set("sortDir", sort.dir);
    try {
      const r = await fetch(`/api/users?${params}`);
      if (r.ok) {
        const data = await r.json();
        setRows(data.rows ?? []);
        setTotal(data.total ?? 0);
      }
    } finally { setLoading(false); }
  }

  async function create() {
    const r = await fetch("/api/users", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, displayName, email, role }) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { toast(data.error || "Create failed"); return; }
    toast("User created");
    setUsername(""); setDisplayName(""); setEmail(""); setRole("user"); setOpen(false); load();
  }

  async function patch(row: User, body: Partial<User>) {
    const r = await fetch(`/api/users/${row.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) { toast("User updated"); load(); }
  }

  async function remove(row: User) {
    const r = await fetch(`/api/users/${row.id}`, { method: "DELETE" });
    if (r.ok) { toast("User deleted"); load(); }
  }

  async function openQuota(row: User) {
    setQuotaTarget(row);
    setQuotaDeltaMode("increase");
    setQuotaDelta("");
    const r = await fetch(`/api/users/${row.id}/quota`);
    if (r.ok) setQuota(await r.json());
  }

  async function saveQuota() {
    if (!quotaTarget || !quota) return;
    const delta = quotaDelta.trim() ? Number(quotaDelta) : 0;
    if (quotaDelta.trim() && (!Number.isFinite(delta) || delta <= 0)) { toast("Please enter a valid adjustment amount"); return; }
    const quotaUsd = quotaDeltaMode === "decrease" ? Math.max(0, quota.quotaUsd - delta) : quota.quotaUsd + delta;
    const r = await fetch(`/api/users/${quotaTarget.id}/quota`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...quota, quotaUsd }) });
    if (r.ok) { toast("Quota updated"); setQuotaTarget(null); setQuota(null); setQuotaDelta(""); load(); }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  return (
    <>
      <div className="page-actions"><button className="btn primary" onClick={() => setOpen(true)}>+ 新建用户</button></div>
      <div className="list-toolbar">
        <Input tone="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索用户名 / 显示名 / 邮箱" />
        <Select value={roleFilter} onChange={setRoleFilter} options={[{ value: "all", label: "All Roles" }, ...roleOptions]} />
        <Select value={statusFilter} onChange={setStatusFilter} options={[{ value: "all", label: "All Status" }, { value: "pending", label: "待验证" }, { value: "active", label: "启用" }, { value: "disabled", label: "停用" }]} />
        <span className="spacer" />
        <span className="mono dim">{loading ? <span className="loading-spinner" aria-label="加载中" /> : `${total} users`}</span>
      </div>
      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head"><h2>新建用户</h2><button className="modal-close" onClick={() => setOpen(false)}>×</button></div>
            <div className="modal-body">
              <div className="field"><label>Username</label><input className="mono" value={username} onChange={e => setUsername(e.target.value)} /></div>
              <div className="field"><label>Display Name</label><input value={displayName} onChange={e => setDisplayName(e.target.value)} /></div>
              <div className="field"><label>Email</label><input className="mono" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" /></div>
              <div className="field"><label>Role</label><Select className="fill-select" value={role} onChange={v => setRole(v as Role)} options={roleOptions} /></div>
            </div>
            <div className="modal-foot"><button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn primary" onClick={create}>Create</button></div>
          </div>
        </div>
      )}

      {quotaTarget && quota && (
        <div className="modal-backdrop" onClick={() => setQuotaTarget(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head"><h2>User Quota · {quotaTarget.displayName}</h2><button className="modal-close" onClick={() => setQuotaTarget(null)}>×</button></div>
            <div className="modal-body">
              <div className="field-row"><div className="field"><label>Current Quota ($)</label><input className="mono" value={quota.quotaUsd.toFixed(4)} disabled /></div><div className="field"><label>Adjustment Type</label><Select className="fill-select" value={quotaDeltaMode} onChange={setQuotaDeltaMode} options={[{ value: "increase", label: "Increase" }, { value: "decrease", label: "Decrease" }]} /></div><div className="field"><label>Adjustment Amount ($)</label><input className="mono" value={quotaDelta} placeholder="No change" onChange={e => setQuotaDelta(e.target.value.replace(/[^\d.]/g, ""))} /></div></div>
              <div className="hint mono">Adjusted quota: ${(quotaDeltaMode === "decrease" ? Math.max(0, quota.quotaUsd - (Number(quotaDelta) || 0)) : quota.quotaUsd + (Number(quotaDelta) || 0)).toFixed(4)}</div>
              <div className="field-row"><div className="field"><label>RPM</label><input className="mono" value={quota.rateLimitRpm || ""} placeholder="使用系统默认" onChange={e => setQuota({ ...quota, rateLimitRpm: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></div><div className="field"><label>TPM</label><input className="mono" value={quota.rateLimitTpm || ""} placeholder="使用系统默认" onChange={e => setQuota({ ...quota, rateLimitTpm: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></div><div className="field"><label>最大并发</label><input className="mono" value={quota.maxConcurrency || ""} placeholder="使用系统默认" onChange={e => setQuota({ ...quota, maxConcurrency: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></div></div>
              <div className="hint">Leave empty or 0 to use system defaults.</div>
              <div className="hint mono">Used: ${quota.usedUsd.toFixed(4)}</div>
            </div>
            <div className="modal-foot"><button className="btn ghost" onClick={() => setQuotaTarget(null)}>Cancel</button><button className="btn primary" onClick={saveQuota}>Save</button></div>
          </div>
        </div>
      )}

      <div className="table-wrap">
      <table className="table users-table">
        <thead><tr>{sortHeader("username", "Username")}{sortHeader("displayName", "Display Name")}{sortHeader("email", "Email")}{sortHeader("balance", "Balance")}{sortHeader("role", "Role")}{sortHeader("status", "Status")}{sortHeader("createdAt", "Created")}<th className="right">Actions</th></tr></thead>
        <tbody>
          {loading && <tr><td colSpan={8} className="empty"><span className="loading-spinner" aria-label="加载中" /></td></tr>}
          {!loading && rows.length === 0 && <tr><td colSpan={8} className="empty">No matching users</td></tr>}
          {sortedRows.map(row => (
            <tr className="clickable-row" key={row.id} onClick={() => router.push(`/users/${row.id}`)}>
              <td className="mono"><Link href={`/users/${row.id}`}>{row.username}</Link></td>
              <td>{row.displayName}</td>
              <td className="mono dim">{row.email || "—"}</td>
              <td className="mono nowrap users-balance-cell">{fmtUsd(userBalance(row))} <span className="dim">Remaining</span></td>
              <td className="users-control-cell" onClick={e => e.stopPropagation()}><Select size="sm" value={row.role} onChange={v => patch(row, { role: v as Role })} options={roleOptions} /></td>
              <td className="users-control-cell users-status-cell" onClick={e => e.stopPropagation()}><button className={`toggle-label ${row.status === "active" ? "on" : "off"}`} onClick={() => patch(row, { status: row.status === "active" ? "disabled" : "active" })}><span className="dot" />{row.status === "pending" ? "Pending" : row.status === "active" ? "Active" : "Disabled"}</button></td>
              <td className="mono dim">{formatShanghaiDate(row.createdAt)}</td>
              <td className="right users-actions-cell" onClick={e => e.stopPropagation()}><span className="users-actions"><button className="btn sm ghost" onClick={() => openQuota(row)}>Quota</button><button className="btn sm ghost danger" onClick={() => remove(row)}>Delete</button></span></td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <ListPagination page={safePage} pageSize={pageSize} total={total} onPageChange={setPage} />
    </>
  );
}
