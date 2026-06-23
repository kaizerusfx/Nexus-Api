"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";

type Me = { id: string; username: string; displayName: string; email: string; role: string; status: string };

export default function AccountPage() {
  const toast = useToast();
  const [me, setMe] = useState<Me | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/me").then(r => r.ok ? r.json() : null).then(data => {
      if (!data) return;
      setMe(data);
      setDisplayName(data.displayName);
      setEmail(data.email);
    }).catch(() => null);
  }, []);

  async function saveProfile() {
    setBusy(true);
    try {
      const r = await fetch("/api/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ displayName, email }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { toast(data.error || "Save failed"); return; }
      setMe(data);
      toast("Profile updated");
    } finally { setBusy(false); }
  }

  async function changePassword() {
    if (newPassword !== confirmPassword) { toast("New passwords do not match"); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ currentPassword, newPassword, confirmPassword }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { toast(data.error || "Update failed"); return; }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast("Password changed");
    } finally { setBusy(false); }
  }

  if (!me) return <div className="empty"><span className="loading-spinner" aria-label="Loading" /></div>;

  return (
    <section className="container account-page">
      <div className="section-title">
        <h1>Account</h1>
        <p>Manage your profile, email, and password.</p>
      </div>

      <div className="account-grid">
        <div className="settings-card">
          <h2>Profile</h2>
          <div className="field"><label>Username</label><input className="mono" value={me.username} disabled /></div>
          <div className="field"><label>Display Name</label><input value={displayName} onChange={e => setDisplayName(e.target.value)} /></div>
          <div className="field"><label>Email</label><input className="mono" type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div className="field-row"><div className="field"><label>Role</label><input className="mono" value={me.role} disabled /></div><div className="field"><label>Status</label><input className="mono" value={me.status} disabled /></div></div>
          <button className="btn primary" type="button" disabled={busy} onClick={saveProfile}>Save Profile</button>
        </div>

        <div className="settings-card">
          <h2>Change Password</h2>
          <div className="field"><label>Current Password</label><input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></div>
          <div className="field"><label>New Password</label><input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 8 characters" /></div>
          <div className="field"><label>Confirm Password</label><input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" /></div>
          <button className="btn" type="button" disabled={busy} onClick={changePassword}>Change Password</button>
        </div>
      </div>
    </section>
  );
}
