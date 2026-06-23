import { UsersTable } from "@/components/users/users-table";
import { requireAdmin } from "@/lib/auth";

export default async function UsersPage() {
  await requireAdmin();
  return (
    <section>
      <div className="section-title">
        <h1>User Management</h1>
        <p>Manage console users and roles — super admin, admin, and user.</p>
      </div>
      <UsersTable />
    </section>
  );
}
