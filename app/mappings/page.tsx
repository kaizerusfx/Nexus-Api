import { PageHead } from "@/components/page-head";
import { MappingsTable } from "@/components/mappings/mappings-table";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function MappingsPage() {
  await requireAdmin();
  return (
    <div className="container data-container">
      <PageHead
        title="Model Mappings"
        sub={
          <>
            <span>Inbound Model</span>
            <span className="sep">/</span>
            <span>Upstream Model</span>
          </>
        }
      />
      <MappingsTable />
    </div>
  );
}
