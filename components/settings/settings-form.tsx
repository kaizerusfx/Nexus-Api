"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Select } from "@/components/ui/select";

type AppSettings = {
  debugModels: boolean;
  proxyMaxRetries: number;
  proxyRetry429: boolean;
  proxyRetry5xx: boolean;
  proxyRetryNetwork: boolean;
  fallbackEnabled: boolean;
  fallbackChannelId: string;
  fallbackModel: string;
  recordAllRequestDetails: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  defaultRateLimitRpm: number;
  defaultRateLimitTpm: number;
  defaultMaxConcurrency: number;
  globalBillingMultiplier: number;
  siteUrl: string;
  siteName: string;
  siteLogoUrl: string;
  announcementEnabled: boolean;
  announcementMode: "marquee" | "modal";
  announcementTitle: string;
  announcementHtml: string;
  smtpEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: "none" | "ssl" | "starttls";
  smtpUser: string;
  smtpPassword: string;
  smtpFromEmail: string;
  smtpFromName: string;
};

type ChannelOption = {
  id: string;
  name: string;
  type: "claude" | "openai";
  enabled: boolean;
  status: string;
  models: string[];
};

const announcementModeOptions = [
  { value: "marquee", label: "Marquee" },
  { value: "modal", label: "Modal" },
];

const smtpSecureOptions = [
  { value: "starttls", label: "STARTTLS" },
  { value: "ssl", label: "SSL/TLS" },
  { value: "none", label: "None" },
];

export function SettingsForm() {
  const toast = useToast();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [channels, setChannels] = useState<ChannelOption[]>([]);
  const [importText, setImportText] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/settings").then(r => r.json()).then(setSettings).catch(() => null);
    fetch("/api/channels").then(r => r.json()).then(data => setChannels(Array.isArray(data) ? data : data.rows ?? [])).catch(() => null);
  }, []);

  async function save() {
    if (!settings) return;
    setBusy(true);
    try {
      const r = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { toast(data.error || "Save failed"); return; }
      setSettings(data);
      toast("Settings saved");
    } finally {
      setBusy(false);
    }
  }

  async function importConfig() {
    if (!importText.trim()) { toast("Please enter config JSON"); return; }
    let parsed: unknown;
    try { parsed = JSON.parse(importText); } catch { toast("Invalid config JSON"); return; }
    const r = await fetch("/api/config/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(parsed) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { toast(data.error || "Import failed"); return; }
    toast(`Imported ${data.imported} config items`);
    setImportText("");
  }

  async function sendTestEmail() {
    if (!testEmail.trim()) { toast("Please enter a test recipient email"); return; }
    const r = await fetch("/api/settings/email/test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to: testEmail }) });
    const data = await r.json().catch(() => ({}));
    toast(r.ok ? "Test email sent" : data.error || "Failed to send");
  }

  if (!settings) return <div className="empty"><span className="loading-spinner" aria-label="Loading" /></div>;

  const fallbackChannel = channels.find(channel => channel.id === settings.fallbackChannelId);
  const fallbackModelOptions = fallbackChannel?.models.map(model => ({ value: model, label: model })) ?? [];

  return (
    <div className="settings-panel">
      <div className="settings-grid">
        <div className="settings-card">
          <h2>Proxy Retry</h2>
        <div className="field">
          <label>最大重试次数</label>
          <input
            className="mono"
            type="text"
            value={settings.proxyMaxRetries}
            onChange={e => setSettings({ ...settings, proxyMaxRetries: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) })}
          />
          <div className="hint">Maximum number of channels to try per request.</div>
        </div>
        <Toggle label="Retry 429" hint="Try alternative channels when upstream is rate-limited." checked={settings.proxyRetry429} onChange={proxyRetry429 => setSettings({ ...settings, proxyRetry429 })} />
        <Toggle label="Retry 5xx" hint="Try alternative channels on upstream server errors." checked={settings.proxyRetry5xx} onChange={proxyRetry5xx => setSettings({ ...settings, proxyRetry5xx })} />
        <Toggle label="Retry Network Errors" hint="Try alternative channels on network failures and timeouts." checked={settings.proxyRetryNetwork} onChange={proxyRetryNetwork => setSettings({ ...settings, proxyRetryNetwork })} />
        </div>

        <div className="settings-card">
          <h2>Fallback</h2>
          <Toggle label="Enable Fallback" hint="When regular channels fail or all retries are exhausted, try a specific fallback channel and model. Not a model mapping." checked={settings.fallbackEnabled} onChange={fallbackEnabled => setSettings({ ...settings, fallbackEnabled })} />
          <div className="field">
            <label>Fallback Channel</label>
            <Select
              className="fill-select"
              value={settings.fallbackChannelId || "__none"}
              onChange={fallbackChannelId => setSettings({ ...settings, fallbackChannelId: fallbackChannelId === "__none" ? "" : fallbackChannelId })}
              options={[
                { value: "__none", label: "No Fallback" },
                ...channels.map(channel => ({
                  value: channel.id,
                  label: `${channel.name} (${channel.type})`,
                  hint: `${channel.enabled ? "Enabled" : "Disabled"} / ${channel.status}`,
                })),
              ]}
            />
            <div className="hint">Requests will be re-converted to the channel protocol. Disabled channels are not used by the proxy.</div>
          </div>
          <div className="field">
            <label>Fallback Model</label>
            <Select
              className="fill-select"
              editable
              value={settings.fallbackModel}
              onChange={fallbackModel => setSettings({ ...settings, fallbackModel })}
              options={fallbackModelOptions}
              placeholder="e.g. claude-sonnet-4-5 or gpt-5-mini"
            />
            <div className="hint">Manual input allowed. This model replaces the request model only when fallback triggers.</div>
          </div>
        </div>

        <div className="settings-card">
          <h2>请求详情</h2>
          <Toggle label="保留所有请求详情" hint="开启后成功请求也会记录脱敏请求头、原始完整请求/响应内容、模型、渠道和 token 信息。" checked={settings.recordAllRequestDetails} onChange={recordAllRequestDetails => setSettings({ ...settings, recordAllRequestDetails })} />
        </div>

        <div className="settings-card">
          <h2>维护模式</h2>
          <Toggle label="启用维护模式" hint="开启后所有模型请求都会返回错误，不再访问上游。" checked={settings.maintenanceMode} onChange={maintenanceMode => setSettings({ ...settings, maintenanceMode })} />
          <div className="field">
            <label>维护消息</label>
            <textarea className="mono" value={settings.maintenanceMessage} onChange={e => setSettings({ ...settings, maintenanceMessage: e.target.value })} />
          </div>
        </div>

        <div className="settings-card settings-announcement-card wide">
          <h2>Announcement</h2>
          <Toggle label="启用公告" hint="开启后在用户后台展示公告，可选择滚动公告或弹窗公告。" checked={settings.announcementEnabled} onChange={announcementEnabled => setSettings({ ...settings, announcementEnabled })} />
          <div className="field-row">
            <div className="field"><label>展示方式</label><Select className="fill-select" value={settings.announcementMode} onChange={announcementMode => setSettings({ ...settings, announcementMode: announcementMode as AppSettings["announcementMode"] })} options={announcementModeOptions} /></div>
            <div className="field"><label>标题</label><input value={settings.announcementTitle} onChange={e => setSettings({ ...settings, announcementTitle: e.target.value })} placeholder="公告" /></div>
          </div>
          <div className="field">
            <label>公告 HTML</label>
            <textarea className="mono announcement-editor" value={settings.announcementHtml} onChange={e => setSettings({ ...settings, announcementHtml: e.target.value })} placeholder="例如：<strong>维护通知</strong>：今晚 23:00 将进行系统升级。" />
            <div className="hint">支持基础 HTML。系统会移除 script、iframe、事件属性和 javascript 链接。</div>
          </div>
        </div>

      </div>

      <div className="settings-lower-grid">
        <div className="settings-card settings-mail-card">
          <h2>网站与邮件</h2>
          <div className="field"><label>网站名称</label><input value={settings.siteName} onChange={e => setSettings({ ...settings, siteName: e.target.value })} /></div>
          <div className="field"><label>网站地址</label><input className="mono" value={settings.siteUrl} onChange={e => setSettings({ ...settings, siteUrl: e.target.value })} placeholder="https://example.com" /></div>
          <div className="field"><label>网站 Logo URL</label><input className="mono" value={settings.siteLogoUrl} onChange={e => setSettings({ ...settings, siteLogoUrl: e.target.value })} placeholder="https://example.com/logo.svg" /><div className="hint">用于顶部品牌和浏览器标签页图标；留空使用默认圆点。</div></div>
          <Toggle label="启用 SMTP" hint="注册邮箱验证会通过该 SMTP 发送验证码和验证链接。" checked={settings.smtpEnabled} onChange={smtpEnabled => setSettings({ ...settings, smtpEnabled })} />
          <div className="field-row"><div className="field"><label>SMTP Host</label><input className="mono" value={settings.smtpHost} onChange={e => setSettings({ ...settings, smtpHost: e.target.value })} /></div><div className="field"><label>Port</label><input className="mono" value={settings.smtpPort} onChange={e => setSettings({ ...settings, smtpPort: Number(e.target.value.replace(/\D/g, "")) || 587 })} /></div></div>
          <div className="field-row"><div className="field"><label>Encryption</label><Select className="fill-select" value={settings.smtpSecure} onChange={smtpSecure => setSettings({ ...settings, smtpSecure: smtpSecure as AppSettings["smtpSecure"] })} options={smtpSecureOptions} /></div><div className="field"><label>SMTP 用户</label><input className="mono" value={settings.smtpUser} onChange={e => setSettings({ ...settings, smtpUser: e.target.value })} /></div></div>
          <div className="field"><label>SMTP 密码 / 授权码</label><input className="mono" type="password" value={settings.smtpPassword === "__configured__" ? "" : settings.smtpPassword} placeholder={settings.smtpPassword === "__configured__" ? "已配置，留空不修改" : ""} onChange={e => setSettings({ ...settings, smtpPassword: e.target.value })} /></div>
          <div className="field-row"><div className="field"><label>From Email</label><input className="mono" value={settings.smtpFromEmail} onChange={e => setSettings({ ...settings, smtpFromEmail: e.target.value })} /></div><div className="field"><label>From Name</label><input value={settings.smtpFromName} onChange={e => setSettings({ ...settings, smtpFromName: e.target.value })} /></div></div>
          <div className="field-row"><div className="field"><label>Test Recipient Email</label><input className="mono" value={testEmail} onChange={e => setTestEmail(e.target.value)} /></div><div className="field"><label>&nbsp;</label><button className="btn" type="button" onClick={sendTestEmail}>Send Test Email</button></div></div>
        </div>

        <div className="settings-side-stack">
          <div className="settings-card">
            <h2>Config Import/Export</h2>
            <div className="page-actions" style={{ margin: 0 }}>
              <a className="btn" href="/api/config/export" target="_blank">Export Config</a>
            </div>
            <div className="field">
              <label>Import Config JSON</label>
              <textarea className="mono" value={importText} onChange={e => setImportText(e.target.value)} placeholder="Paste JSON from /api/config/export to restore channels, mappings, pricing, and settings. Sanitized keys will not be restored." />
            </div>
            <button className="btn" type="button" onClick={importConfig}>Import Config</button>
          </div>

          <div className="settings-card">
            <h2>Log Export</h2>
            <div className="page-actions settings-export-actions" style={{ margin: 0 }}>
              <a className="btn" href="/api/export?type=request_logs&format=csv" target="_blank">Request Logs CSV</a>
              <a className="btn" href="/api/export?type=channel_test_logs&format=csv" target="_blank">Channel Tests CSV</a>
              <a className="btn" href="/api/export?type=activities&format=csv" target="_blank">Audit Logs CSV</a>
            </div>
          </div>

          <div className="settings-card">
            <h2>Default User Limits</h2>
            <div className="field-row"><div className="field"><LabelHelp label="Default RPM" help="Requests Per Minute — max requests allowed per minute." /><input className="mono" value={settings.defaultRateLimitRpm || ""} placeholder="No limit" onChange={e => setSettings({ ...settings, defaultRateLimitRpm: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></div><div className="field"><LabelHelp label="Default TPM" help="Tokens Per Minute — max input + output tokens allowed per minute." /><input className="mono" value={settings.defaultRateLimitTpm || ""} placeholder="No limit" onChange={e => setSettings({ ...settings, defaultRateLimitTpm: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></div></div>
            <div className="field"><LabelHelp label="Max Concurrency" help="Maximum number of concurrent requests allowed per user." /><input className="mono" value={settings.defaultMaxConcurrency || ""} placeholder="No limit" onChange={e => setSettings({ ...settings, defaultMaxConcurrency: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></div>
            <div className="field"><LabelHelp label="Global Billing Multiplier" help="All calculated costs are multiplied by this factor, affecting displayed costs and user quota deductions." /><input className="mono" value={settings.globalBillingMultiplier} placeholder="1" onChange={e => setSettings({ ...settings, globalBillingMultiplier: Math.max(0, Number(e.target.value.replace(/[^\d.]/g, "")) || 0) })} /></div>
            <div className="hint">Defaults apply when a user has no individual configuration. Empty or 0 means no limit.</div>
          </div>
        </div>
      </div>

      <div className="page-actions">
        <button className="btn primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save Settings"}</button>
      </div>
    </div>
  );
}

function LabelHelp({ label, help }: { label: string; help: string }) {
  return (
    <label className="label-help">
      <span>{label}</span>
      <span className="help-dot" tabIndex={0} aria-label={help}>?</span>
      <span className="help-tip">{help}</span>
    </label>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="settings-toggle">
      <div>
        <div className="settings-toggle-label">{label}</div>
        <div className="hint">{hint}</div>
      </div>
      <button className={`toggle-label ${checked ? "on" : "off"}`} type="button" onClick={() => onChange(!checked)}>
        <span className="dot" />{checked ? "On" : "Off"}
      </button>
    </div>
  );
}
