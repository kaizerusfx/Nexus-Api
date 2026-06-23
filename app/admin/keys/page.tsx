import { PageHead } from "@/components/page-head";
import { db, schema } from "@/lib/db";
import { KeysTable } from "@/components/keys/keys-table";
import { requireAdmin } from "@/lib/auth";
import { usePostgres } from "@/lib/db/runtime";

export const dynamic = "force-dynamic";

export default async function AdminKeysPage() {
  await requireAdmin();
  const all = usePostgres()
    ? await (async () => {
      const { pgDb, pgSchema } = await import("@/lib/db/pg");
      return pgDb.select().from(pgSchema.keys);
    })()
    : db.select().from(schema.keys).all();
  const active = all.filter(k => k.status === "active").length;
  const disabled = all.length - active;

  return (
    <div className="container data-container">
      <PageHead
        title="Manage API Keys"
        sub={
          <>
            <span>{all.length} Keys</span>
            <span className="sep">/</span>
            <span>{active} Active</span>
            <span className="sep">/</span>
            <span>{disabled} Disabled</span>
          </>
        }
      />
      <KeysTable mode="admin" />
    </div>
  );
}
