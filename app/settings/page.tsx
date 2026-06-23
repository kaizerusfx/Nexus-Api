import { SettingsForm } from "@/components/settings/settings-form";
import { requireAdmin } from "@/lib/auth";

export default async function SettingsPage() {
  await requireAdmin();
  return (
    <section>
      <div className="section-title">
        <h1>System Settings</h1>
        <p>Manage debug, retry, and other runtime configurations.</p>
      </div>
      <SettingsForm />
    </section>
  );
}
